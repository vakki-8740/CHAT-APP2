import { useEffect } from "react";
import { userService } from "../services/userService";
import { addHistory } from "../services/notificationHistory";
import { presenceFor } from "../hooks/usePeerPresence";
import { useToast } from "../context/ToastContext";

export function StatusHistoryTracker({ uid }) {
    const toast = useToast();
    useEffect(() => {
        if (!uid) return undefined;
        let initialized = false, profiles = [];
        const previous = new Map();
        const check = () => {
            const now = Date.now();
            for (const user of profiles) {
                const state = presenceFor(user, uid, now);
                const last = previous.get(user.uid);
                if (initialized && last && state !== last) {
                    const name = user.displayName || "User";
                    // Gone is transient and remains an on-screen notification only.
                    const stamp = user.presence?.updatedAt?.toMillis?.() || now;
                    if (state !== "gone") addHistory(uid, { id: `status:${user.uid}:${state}:${stamp}`, category: "status", title: name, detail: state === "online" ? "Came online in your chat" : "Went offline", route: `/chat/${user.uid}` });
                    toast.info(`${name} is ${state === "gone" ? "gone from this chat" : state}.`);
                }
                previous.set(user.uid, state);
            }
            initialized = true;
        };
        const unsubscribe = userService.subscribeUsers((list) => {
            profiles = list.filter((user) => user.uid !== uid && (!user.approvalStatus || user.approvalStatus === "approved") && (!user.accountState || user.accountState === "active") && !["aarav menta", "riya shama"].includes(String(user.displayName || "").trim().replace(/\s+/g, " ").toLowerCase()));
            check();
        }, () => {});
        const timer = window.setInterval(check, 10000);
        return () => { unsubscribe(); clearInterval(timer); };
    }, [uid, toast]);
    return null;
}
