import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { recordReactionUse, toggleUserReaction, userReactionsFor } from "../utils/emoji";

// Immediate local UI plus Firestore's per-user field writes. Server failures
// roll back; the other user only sees a reaction after it syncs over the network.
export function useInstantReactions({ service, uid, peerUid, messages, toast }) {
    const scope = `${uid || ""}:${peerUid || ""}`;
    const store = useRef({ scope, entries: new Map(), version: 0 });
    if (store.current.scope !== scope) store.current = { scope, entries: new Map(), version: 0 };
    const [revision, setRevision] = useState(0);
    const mounted = useRef(false);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
    const refresh = () => { if (mounted.current) setRevision((value) => value + 1); };

    const react = useCallback((message, emoji) => {
        if (!message || message.deletedForEveryone || message.status || !uid || !peerUid) return;
        const currentStore = store.current;
        const entry = currentStore.entries.get(message.id);
        const base = { ...message.reactions };
        if (entry) {
            if (entry.desired.length) base[uid] = entry.desired;
            else delete base[uid];
        }
        const result = toggleUserReaction(base, uid, emoji);
        if (!result.ok) { toast.error("You can add up to 5 different reactions to one message."); return; }
        if (result.added) recordReactionUse(emoji);
        const version = ++currentStore.version;
        currentStore.entries.set(message.id, { desired: result.reactions, version, acked: false });
        refresh();
        Promise.resolve().then(() => service.setOwnReactions({
            uid, otherUid: peerUid, messageId: message.id, reactions: result.reactions,
            receiverId: message.senderId, addedEmoji: result.added ? emoji : ""
        })).then(() => {
            if (store.current !== currentStore || !mounted.current) return;
            const latest = currentStore.entries.get(message.id);
            if (latest?.version === version) { latest.acked = true; refresh(); }
        }).catch((error) => {
            if (store.current !== currentStore || !mounted.current) return;
            const latest = currentStore.entries.get(message.id);
            if (latest?.version === version) {
                currentStore.entries.delete(message.id);
                refresh();
                toast.error(error?.message || "Could not update the reaction. Try again.");
            }
        });
    }, [service, uid, peerUid, toast]);

    useEffect(() => {
        const entries = store.current.entries;
        let changed = false;
        for (const [id, entry] of entries) {
            const message = messages.find((item) => item.id === id);
            if (entry.acked && message && JSON.stringify(userReactionsFor(message.reactions, uid)) === JSON.stringify(entry.desired)) {
                entries.delete(id);
                changed = true;
            }
        }
        if (changed) refresh();
    }, [messages, uid, revision]);

    const visibleMessages = useMemo(() => messages.map((message) => {
        const entry = store.current.entries.get(message.id);
        if (!entry) return message;
        const reactions = { ...message.reactions };
        if (entry.desired.length) reactions[uid] = entry.desired;
        else delete reactions[uid];
        return { ...message, reactions };
    }), [messages, uid, revision, scope]);

    return { messages: visibleMessages, react };
}
