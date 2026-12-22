import { useCallback, useRef } from "react";

export function enqueueInOrder(queues, key, action) {
    const previous = queues.get(key) || Promise.resolve();
    const task = previous.catch(() => {}).then(action);
    queues.set(key, task);
    task.finally(() => { if (queues.get(key) === task) queues.delete(key); }).catch(() => {});
    return task;
}

// A user's rapid taps are serialized per message so each tap is applied once
// to Firestore's latest transaction state, rather than toggling a stale snapshot.
export function useReactionQueue({ service, uid, peerUid, toast, setMenuMessage }) {
    const queues = useRef(new Map());
    return useCallback((message, emoji) => {
        if (!message || !uid || !peerUid) return;
        const key = `${peerUid}:${message.id}`;
        enqueueInOrder(queues.current, key, async () => {
            try {
                const result = await service.react({ uid, otherUid: peerUid, messageId: message.id, emoji });
                setMenuMessage((current) => {
                    if (current?.id !== message.id) return current;
                    const next = { ...current.reactions };
                    if (result.reactions.length) next[uid] = result.reactions;
                    else delete next[uid];
                    return { ...current, reactions: next };
                });
            } catch (error) {
                toast.error(error?.message || "Could not update the reaction.");
            }
        });
    }, [service, uid, peerUid, toast, setMenuMessage]);
}
