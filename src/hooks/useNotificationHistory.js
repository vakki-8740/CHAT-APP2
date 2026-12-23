import { useEffect, useState } from "react";
import { readHistory, subscribeHistory } from "../services/notificationHistory";
export function useNotificationHistory(uid) {
    const [history, setHistory] = useState(() => readHistory(uid));
    useEffect(() => { setHistory(readHistory(uid)); return subscribeHistory(uid, setHistory); }, [uid]);
    return history;
}
