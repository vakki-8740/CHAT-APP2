import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, LockKeyhole, Smartphone, UserRound } from "lucide-react";
import { BrandMark } from "../components/BrandMark";
import { ThemeToggle } from "../components/ThemeToggle";
import { Field } from "../components/Field";
import { PasswordInput } from "../components/PasswordInput";
import { Spinner } from "../components/LoadingScreen";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";
import {
    getPasswordStrength,
    isValidMobile,
    validateDisplayName,
    validatePassword
} from "../utils/validation";
import { cn } from "../utils/cn";

const STRENGTH_LABELS = ["Too weak", "Weak", "Fair", "Good", "Strong"];

export default function RegisterPage() {
    const navigate = useNavigate();
    const { firebaseUser, authLoading } = useAuth();
    const [displayName, setDisplayName] = useState("");
    const [mobileNumber, setMobileNumber] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (!authLoading && firebaseUser) return <Navigate to="/" replace />;

    const strength = getPasswordStrength(password);

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        const nameError = validateDisplayName(displayName);
        if (nameError) {
            setError(nameError);
            return;
        }
        if (!isValidMobile(mobileNumber)) {
            setError("Enter a valid mobile number (7–15 digits).");
            return;
        }
        const passwordError = validatePassword(password);
        if (passwordError) {
            setError(passwordError);
            return;
        }

        setSubmitting(true);
        try {
            await authService.register({ displayName, mobileNumber, password });
            navigate("/", { replace: true });
        } catch (nextError) {
            setError(nextError.message || "Could not create the account.");
        } finally {
            setSubmitting(false);
        }
    }

    const ready =
        displayName.trim().length > 0 &&
        mobileNumber.trim().length > 0 &&
        password.length > 0 &&
        !submitting;

    return (
        <div className="auth-shell">
            <div className="auth-card animate-fade-in">
                <div className="auth-top-toggle">
                    <ThemeToggle />
                </div>

                <aside className="auth-brand">
                    <BrandMark size={66} className="brand-mark auth-brand-mark" />
                    <h1 className="auth-name">Personal Chat</h1>
                    <p className="auth-subtitle">
                        Your name and mobile number are visible to other users so they can start a
                        chat with you.
                    </p>
                </aside>

                <section className="auth-panel">
                    <h2 className="auth-heading">Create your account</h2>
                    <p className="auth-sub">Set your name, mobile number, and password.</p>

                    <form className="auth-form" onSubmit={handleSubmit} noValidate>
                        <Field
                            label="User name"
                            autoComplete="name"
                            placeholder="Your display name"
                            icon={UserRound}
                            value={displayName}
                            onChange={(event) => setDisplayName(event.target.value)}
                            maxLength={40}
                        />

                        <Field
                            label="Mobile number"
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel"
                            placeholder="98765 43210"
                            icon={Smartphone}
                            value={mobileNumber}
                            onChange={(event) => setMobileNumber(event.target.value)}
                        />

                        <div>
                            <PasswordInput
                                label="Set password"
                                autoComplete="new-password"
                                placeholder="At least 8 characters"
                                icon={LockKeyhole}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                            />

                            {password ? (
                                <div className="mt-2">
                                    <div className="flex gap-1" aria-hidden="true">
                                        {[0, 1, 2, 3].map((index) => (
                                            <span
                                                key={index}
                                                className={cn(
                                                    "h-1 flex-1 rounded-full transition-colors",
                                                    index < strength
                                                        ? strength >= 3
                                                            ? "bg-success"
                                                            : strength === 2
                                                              ? "bg-warn"
                                                              : "bg-danger"
                                                        : "bg-fill"
                                                )}
                                            />
                                        ))}
                                    </div>
                                    <p className="mt-1 text-[11px] text-muted">
                                        {STRENGTH_LABELS[strength]} — use 8+ characters with a number.
                                    </p>
                                </div>
                            ) : null}
                        </div>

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
                            type="submit"
                            className={`primary-btn mt-1 ${ready ? "is-ready" : ""}`}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner className="size-4" />
                                    <span>Creating account…</span>
                                </>
                            ) : (
                                <>
                                    <span>Register</span>
                                    <ArrowRight className="size-4" />
                                </>
                            )}
                        </button>
                    </form>

                    <p className="mt-5 text-center text-[13.5px] text-muted">
                        Already have an account?{" "}
                        <Link to="/login" className="font-semibold text-accent hover:underline">
                            Login
                        </Link>
                    </p>
                </section>
            </div>
        </div>
    );
}
