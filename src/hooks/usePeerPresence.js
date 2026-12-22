import { useEffect, useRef, useState } from "react";
import { useToast } from "../context/ToastContext";
import { isOnline } from "../services/userService";

export function presenceFor(profile, viewerUid, now = Date.now()) {
    const presence = profile?.presence;
    if (!presence) return isOnline(profile, 90000) ? "gone" : "offline";
    const timestamp = presence.updatedAt?.toDate?.()?.getTime();
    if (!timestamp || now - timestamp > 90000 || presence.state === "offline") return "offline";
    return presence.state === "online" && presence.peerUid === viewerUid ? "online" : "gone";
}

export function usePeerPresence(peer, viewerUid, peerUid) {
    const toast = useToast();
    const [tick, setTick] = useState(() => Date.now());
    const previous = useRef({ peerUid: "", value: "" });
    useEffect(() => { const timer = window.setInterval(() => setTick(Date.now()), 10000); return () => clearInterval(timer); }, []);
    const value = presenceFor(peer, viewerUid, tick);
    useEffect(() => {
        if (!peer) return;
        const last = previous.current;
        if (last.peerUid === peerUid && last.value && last.value !== value) {
            toast.info(`${peer.displayName || "User"} is ${value === "gone" ? "gone from this chat" : value}.`);
        }
        previous.current = { peerUid, value };
    }, [peer, peerUid, toast, value]);
    return value;
}
