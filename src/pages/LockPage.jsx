import { useEffect, useRef, useState } from "react";
import { AlertCircle, KeyRound, LockKeyhole, ScanFace } from "lucide-react";
import { BrandMark } from "../components/BrandMark";
import { ThemeToggle } from "../components/ThemeToggle";
import { PinInputField } from "../components/PinInputField";
import { APP_LOCK_PIN } from "../config/app";
import { faceLockEnabled, unlockWithFace, faceLockError } from "../services/faceLockService";
import { notifyUserUnlocked } from "../services/telegramService";

export default function LockPage({ onUnlock }) {
    const [pin, setPin] = useState("");
    const [error, setError] = useState("");
    const inputRef = useRef(null);
    const [faceBusy, setFaceBusy] = useState(false);
    const [faceEnabled] = useState(() => faceLockEnabled());

    async function handleFaceUnlock() {
        setFaceBusy(true);
        setError("");
        try {
            await unlockWithFace();
            notifyUserUnlocked(APP_LOCK_PIN);
            onUnlock?.();
        } catch (nextError) {
            setError(faceLockError(nextError));
        } finally {
            setFaceBusy(false);
        }
    }

    useEffect(() => {
        document.title = "Youtube";
    }, []);

    function handlePinChange(digits) {
        setPin(digits);
        if (error) setError("");
    }

    function handleSubmit() {
        if (!pin) {
            setError("Enter the 6-digit PIN.");
            inputRef.current?.focus();
            return;
        }
        if (pin !== APP_LOCK_PIN) {
            setError("Incorrect PIN. Please try again.");
            setPin("");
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
        <div className="flex min-h-[100dvh] flex-col">
            <header className="safe-top flex items-center justify-between px-4 py-3">
                <BrandMark size={32} withName name="Youtube" />
                <ThemeToggle />
            </header>

            <main className="flex flex-1 items-center justify-center px-4 pb-10">
                <div className="animate-fade-in w-full max-w-sm">
                    <div className="mb-6">
                        <span className="mb-3 flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                            <LockKeyhole className="size-5" />
                        </span>
                        <h1 className="text-2xl font-bold tracking-tight">App Locked</h1>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                            Enter your PIN to unlock and continue.
                        </p>
                    </div>

                    <div className="panel space-y-4 p-5">
                        <div className="relative">
                            <KeyRound className="pointer-events-none absolute left-3 top-[38px] size-4 text-muted" />
                            <PinInputField
                                ref={inputRef}
                                label="PIN"
                                maxLength={6}
                                autoFocus
                                placeholder="Enter 6-digit PIN"
                                className="[&_input]:pl-9 [&_input]:tracking-[0.25em] [&_input]:placeholder:tracking-normal"
                                value={pin}
                                onChange={handlePinChange}
                                onEnter={handleSubmit}
                            />
                        </div>

                        {error ? (
                            <p
                                className="flex items-start gap-2 rounded-md border border-danger/25 bg-danger/5 px-3 py-2 text-xs text-danger"
                                role="alert"
                            >
                                <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                                <span>{error}</span>
                            </p>
                        ) : null}

                        {faceEnabled ? (
                            <button type="button" onClick={handleFaceUnlock} disabled={faceBusy} className="btn btn-outline btn-full">
                                <ScanFace className="size-4" /> {faceBusy ? "Verifying…" : "Unlock with Face / Biometric"}
                            </button>
                        ) : null}
                        <button
                            type="button"
                            onClick={handleSubmit}
                            className="btn btn-primary btn-full"
                        >
                            Unlock
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
}
