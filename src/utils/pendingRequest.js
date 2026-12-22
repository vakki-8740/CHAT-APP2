const KEY = "chat-pending-registration-v1";
export function getPendingRequest() { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } }
export function clearPendingRequest(uid) { try { if (getPendingRequest() === uid) localStorage.removeItem(KEY); } catch { /* browser storage unavailable */ } }
export async function submitOneRequest(createRequest) {
    async function run() {
        let pending;
        try {
            pending = localStorage.getItem(KEY);
            // Make sure this browser can remember the request before creating it.
            localStorage.setItem(`${KEY}-test`, "1");
            localStorage.removeItem(`${KEY}-test`);
        } catch { throw new Error("Browser storage is required to submit a registration request."); }
        if (pending) throw new Error("A request is already pending in this browser. Sign in to that account to check its status.");
        const profile = await createRequest();
        localStorage.setItem(KEY, profile.uid);
        return profile;
    }
    if (navigator.locks?.request) return navigator.locks.request(KEY, run);
    return run();
}
