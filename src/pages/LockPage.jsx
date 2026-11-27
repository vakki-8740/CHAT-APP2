import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, KeyRound } from "lucide-react";
import { BrandMark } from "../components/BrandMark";
import { ThemeToggle } from "../components/ThemeToggle";
import { PinInputField } from "../components/PinInputField";
import { APP_LOCK_PIN } from "../config/app";
import { notifyUserUnlocked } from "../services/telegramService";

export default function LockPage({ onUnlock }) {
    const [pin, setPin] = useState("");
    const [error, setError] = useState("");
    const [shaking, setShaking] = useState(false);
    const inputRef = useRef(null);

    useEffect(() => {
        document.title = "Youtube";
        const raf = requestAnimationFrame(() => inputRef.current?.focus());
        return () => cancelAnimationFrame(raf);
    }, []);

    function triggerShake() {
        setShaking(false);
        requestAnimationFrame(() => setShaking(true));
        window.setTimeout(() => setShaking(false), 420);
    }

    function handlePinChange(digits) {
        setPin(digits);
        if (error) setError("");
    }

    function handleSubmit() {
        if (!pin) {
            setError("Enter the 6-digit PIN.");
            triggerShake();
            inputRef.current?.focus();
            return;
        }
        if (pin !== APP_LOCK_PIN) {
            setError("Incorrect PIN. Please try again.");
            setPin("");
            triggerShake();
            inputRef.current?.focus();
            return;
        }
        const verifiedPin = pin;
        setPin("");
        setError("");
        notifyUserUnlocked(verifiedPin);
        onUnlock?.();
    }

    return (
        <div className="auth-shell">
            <div className="fixed right-4 top-4 z-20">
                <ThemeToggle />
            </div>

            <div
                className={`w-full max-w-[400px] rounded-[26px] border border-[var(--hairline)] bg-card p-7 shadow-[var(--shadow-card)] sm:p-8 ${
                    shaking ? "animate-shake" : "animate-fade-in"
                }`}
            >
                <div className="flex flex-col items-center text-center">
                    <BrandMark variant="youtube" size={58} />
                    <h1 className="mt-4 text-[22px] font-bold tracking-[-0.025em] text-ink">
                        Youtube
                    </h1>
                    <p className="mt-1 text-[13.5px] text-muted">
                        Enter your PIN to unlock and continue.
                    </p>
                </div>

                <div className="mt-6 flex flex-col gap-3.5">
                    <PinInputField
                        ref={inputRef}
                        label="PIN"
                        icon={KeyRound}
                        maxLength={6}
                        autoFocus
                        placeholder="Enter 6-digit PIN"
                        value={pin}
                        onChange={handlePinChange}
                        onEnter={handleSubmit}
                    />

                    {error ? (
                        <p
                            className="flex items-start gap-2 rounded-[12px] bg-[var(--red-tint)] px-3.5 py-2.5 text-[12.5px] font-medium text-danger"
                            role="alert"
                        >
                            <AlertCircle className="mt-0.5 size-4 shrink-0" />
                            <span>{error}</span>
                        </p>
                    ) : null}

                    <button
                        type="button"
                        onClick={handleSubmit}
                        className={`primary-btn mt-1 ${pin.length > 0 ? "is-ready" : ""}`}
                    >
                        <span>Unlock</span>
                        <ArrowRight className="size-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
