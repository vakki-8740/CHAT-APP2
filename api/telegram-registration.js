import { corsHeaders, extractBearerToken, jsonResponse, readEnv, verifyFirebaseUser } from "./_lib/videoBackend.js";
import { readTelegramConfig, sendTelegramMessage } from "./_lib/telegramBackend.js";

export const config = { runtime: "edge" };
export default async function handler(request) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders("*") });
    if (request.method !== "POST") return jsonResponse(405, { error: "Method not allowed." });
    const user = await verifyFirebaseUser(request, { allowPending: true });
    if (!user || user.approvalStatus !== "pending") return jsonResponse(403, { error: "A pending account is required." });
    const config = await readTelegramConfig();
    if (!config.configured || !config.botToken || !config.chatId) return jsonResponse(200, { ok: false, skipped: "not-configured" });
    // Create-only marker prevents repeated requests by the same account.
    const project = readEnv("VITE_FIREBASE_PROJECT_ID", "chat-app2-5cd36");
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(project)}/databases/(default)/documents/registrationNotices/${encodeURIComponent(user.uid)}?currentDocument.exists=false`;
    try {
        const marker = await fetch(url, { method: "PATCH", headers: { Authorization: `Bearer ${extractBearerToken(request)}`, "Content-Type": "application/json" }, body: JSON.stringify({ fields: { uid: { stringValue: user.uid } } }) });
        if (!marker.ok) return jsonResponse(200, { ok: false, skipped: "already-notified-or-unavailable" });
        await sendTelegramMessage({ botToken: config.botToken, chatId: config.chatId, text: `New account approval request: ${user.displayName || "New user"}. Open Admin Panel → Users to review.` });
        return jsonResponse(200, { ok: true });
    } catch { return jsonResponse(200, { ok: false, skipped: "send-failed" }); }
}
