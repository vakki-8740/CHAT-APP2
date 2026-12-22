import { useEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { ConfirmDialog } from "./ConfirmDialog";

export function LogoutFlow({ onCancel, onLogout }) {
    const [step, setStep] = useState(1);
    const [remaining, setRemaining] = useState(5);
    const [closing, setClosing] = useState(false);
    const timers = useRef([]);
    const cancelled = useRef(false);
    const callbacks = useRef({ onCancel, onLogout });
    callbacks.current = { onCancel, onLogout };

    useEffect(() => {
        if (step !== 3) return undefined;
        cancelled.current = false;
        const deadline = Date.now() + 5000;
        setRemaining(5);
        timers.current.push(window.setInterval(() => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 100));
        timers.current.push(window.setTimeout(() => setClosing(true), 4750));
        timers.current.push(window.setTimeout(() => {
            if (cancelled.current) return;
            cancelled.current = true;
            callbacks.current.onCancel();
            callbacks.current.onLogout();
        }, 5000));
        return () => { timers.current.forEach((id) => { window.clearTimeout(id); window.clearInterval(id); }); timers.current = []; };
    }, [step]);

    function cancelCountdown() {
        if (cancelled.current) return;
        cancelled.current = true;
        timers.current.forEach((id) => { window.clearTimeout(id); window.clearInterval(id); });
        timers.current = [];
        setClosing(true);
        timers.current.push(window.setTimeout(() => callbacks.current.onCancel(), 250));
    }
    if (step < 3) return <ConfirmDialog open title={step === 1 ? "Log out?" : "Confirm log out again"} description={step === 1 ? "Do you want to log out of this account?" : "Are you sure? You will need to sign in again."} confirmLabel={step === 1 ? "Continue" : "Yes, log out"} cancelLabel="Not now" onConfirm={() => setStep((value) => value + 1)} onCancel={onCancel} />;
    return <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="logout-countdown-title">
        <div className={`logout-countdown w-full max-w-sm rounded-xl border border-line bg-card p-5 shadow-sheet ${closing ? "notice-exit" : "notice-enter"}`}>
            <div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger"><LogOut className="size-5" /></span><div><h2 id="logout-countdown-title" className="text-sm font-bold">Logging out in {remaining} seconds</h2><p className="mt-1 text-xs text-muted">Changed your mind? Cancel before the countdown ends.</p></div></div>
            <button type="button" className="btn btn-outline btn-full mt-4" onClick={cancelCountdown}>Not logout</button>
            <span className="logout-progress" aria-hidden="true" />
        </div>
    </div>;
}
