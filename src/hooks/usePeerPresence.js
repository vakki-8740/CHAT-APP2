import { useEffect, useState } from "react";
import { isOnline } from "../services/userService";

export function presenceFor(profile, viewerUid, now = Date.now()) {
    const presence = profile?.presence;
    if (!presence) return isOnline(profile, 90000) ? "gone" : "offline";
    const timestamp = presence.updatedAt?.toDate?.()?.getTime();
    if (!timestamp || now - timestamp > 90000 || presence.state === "offline") return "offline";
    return presence.state === "online" && presence.peerUid === viewerUid ? "online" : "gone";
}

export function usePeerPresence(peer, viewerUid) {
    const [tick, setTick] = useState(() => Date.now());
    useEffect(() => { const timer = window.setInterval(() => setTick(Date.now()), 10000); return () => clearInterval(timer); }, []);
    return presenceFor(peer, viewerUid, tick);
}
