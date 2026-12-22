import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { userService } from "../services/userService";

// Web presence is best-effort: pagehide writes can be lost and multi-tab sessions
// share one profile. A timestamp timeout provides eventual offline detection.
export function PresenceTracker({ uid }) {
    const location = useLocation();
    const pathRef = useRef(location.pathname);
    const publishRef = useRef(() => {});
    useEffect(() => {
        if (!uid) return undefined;
        const publish = (forceOffline = false) => {
            const match = pathRef.current.match(/^\/(?:chat|voice|video)\/([^/]+)\/?$/);
            const active = !forceOffline && document.visibilityState === "visible" && Boolean(match);
            userService.setPresence(uid, { state: forceOffline ? "offline" : active ? "online" : "gone", peerUid: active ? decodeURIComponent(match[1]) : "" });
        };
        publishRef.current = publish;
        const visibility = () => publish();
        const hide = () => publish(true);
        document.addEventListener("visibilitychange", visibility);
        window.addEventListener("pagehide", hide);
        const timer = window.setInterval(() => publish(), 30000);
        publish();
        return () => {
            clearInterval(timer);
            document.removeEventListener("visibilitychange", visibility);
            window.removeEventListener("pagehide", hide);
            publishRef.current = () => {};
            publish(true);
        };
    }, [uid]);
    useEffect(() => { pathRef.current = location.pathname; publishRef.current(); }, [location.pathname]);
    return null;
}
