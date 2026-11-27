import { useRef, useState } from "react";
import { AlertCircle, ArrowRight, KeyRound } from "lucide-react";
import { BrandMark } from "../components/BrandMark";
import { ThemeToggle } from "../components/ThemeToggle";
import { PinInputField } from "../components/PinInputField";
import { Spinner } from "../components/LoadingScreen";
import { signInAdmin } from "./adminAuth";

export default function AdminLoginPage({ onAuthenticated }) {
    const [pin, setPin] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const inputRef = useRef(null);

    function handlePinChange(digits) {
        setPin(digits);
        if (error) setError("");
    }

    async function handleSubmit() {
        if (busy) return;
        setError("");
        setBusy(true);
        try {
            const adminUser = await signInAdmin(pin);
            setPin("");
            onAuthenticated?.(adminUser);
        } catch (err) {
            setError(err?.message || "Could not unlock Admin Panel.");
            setPin("");
            inputRef.current?.focus();
        } finally {
            setBusy(false);
        }
    }

    const ready = pin.length > 0 && !busy;

    return (
        <div className="auth-shell">
            <div className="auth-card animate-fade-in">
                <div className="auth-top-toggle">
                    <ThemeToggle />
                </div>

                <aside className="auth-brand">
                    <BrandMark
                        variant="admin"
                        size={66}
                        className="brand-mark auth-brand-mark shadow-[0_10px_26px_rgba(0,122,255,0.28)]"
                    />
                    <h1 className="auth-name">Admin Vault</h1>
                    <p className="auth-subtitle">
                        Review registered users, permanent conversations, photos, voice packs,
                        Google Drive videos, and call logs in one place.
                    </p>
                </aside>

                <section className="auth-panel">
                    <h2 className="auth-heading">Admin Control Panel</h2>
                    <p className="auth-sub">Enter the Admin PIN to unlock the vault.</p>

                    <div className="auth-form">
                        <PinInputField
                            ref={inputRef}
                            label="Admin PIN"
                            icon={KeyRound}
                            maxLength={12}
                            autoFocus
                            disabled={busy}
                            placeholder="Enter Admin PIN"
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
                            className={`primary-btn mt-1 ${ready ? "is-ready" : ""}`}
                            disabled={busy}
                        >
                            {busy ? (
                                <>
                                    <Spinner className="size-4" />
                                    <span>Verifying Admin…</span>
                                </>
                            ) : (
                                <>
                                    <span>Open Admin Panel</span>
                                    <ArrowRight className="size-4" />
                                </>
                            )}
                        </button>
                    </div>
                </section>
            </div>
        </div>
    );
}
