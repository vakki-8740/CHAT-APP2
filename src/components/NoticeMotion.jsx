import { useCallback, useEffect, useRef, useState } from "react";
export function NoticeMotion({ children, onDismiss, className = "" }) {
    const [closing, setClosing] = useState(false);
    const dismissRef = useRef(onDismiss);
    dismissRef.current = onDismiss;
    const timerRef = useRef();
    const close = useCallback(() => {
        setClosing(true);
        window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => dismissRef.current?.(), 250);
    }, []);
    useEffect(() => {
        timerRef.current = window.setTimeout(close, 3750);
        return () => window.clearTimeout(timerRef.current);
    }, [close]);
    return <div className={`notice-motion ${closing ? "notice-exit" : "notice-enter"} ${className}`}>
        {children(close)}
        <span aria-hidden="true" className="notice-progress" />
    </div>;
}
