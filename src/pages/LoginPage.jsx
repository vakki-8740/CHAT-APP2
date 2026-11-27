import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, LockKeyhole, Smartphone } from "lucide-react";
import { BrandMark } from "../components/BrandMark";
import { ThemeToggle } from "../components/ThemeToggle";
import { Field } from "../components/Field";
import { PasswordInput } from "../components/PasswordInput";
import { Spinner } from "../components/LoadingScreen";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";
import { isValidMobile } from "../utils/validation";

export default function LoginPage() {
    const navigate = useNavigate();
    const { firebaseUser, authLoading } = useAuth();
    const [mobileNumber, setMobileNumber] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (!authLoading && firebaseUser) return <Navigate to="/" replace />;

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (!isValidMobile(mobileNumber)) {
            setError("Enter a valid mobile number (7–15 digits).");
            return;
        }
        if (!password) {
            setError("Enter your password.");
            return;
        }

        setSubmitting(true);
        try {
            await authService.login({ mobileNumber, password });
            navigate("/", { replace: true });
        } catch (nextError) {
            setError(nextError.message || "Could not sign in.");
        } finally {
            setSubmitting(false);
        }
    }

    const ready = mobileNumber.trim().length > 0 && password.length > 0 && !submitting;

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
                        Private, real-time messaging, voice notes, video clips &amp; direct calls.
                    </p>
                </aside>

                <section className="auth-panel">
                    <h2 className="auth-heading">Welcome back</h2>
                    <p className="auth-sub">
                        Sign in with your mobile number and password to continue.
                    </p>

                    <form className="auth-form" onSubmit={handleSubmit} noValidate>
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

                        <PasswordInput
                            label="Password"
                            autoComplete="current-password"
                            placeholder="Enter your password"
                            icon={LockKeyhole}
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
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
                            type="submit"
                            className={`primary-btn mt-1 ${ready ? "is-ready" : ""}`}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner className="size-4" />
                                    <span>Signing in…</span>
                                </>
                            ) : (
                                <>
                                    <span>Login</span>
                                    <ArrowRight className="size-4" />
                                </>
                            )}
                        </button>
                    </form>

                    <p className="mt-5 text-center text-[13.5px] text-muted">
                        New here?{" "}
                        <Link
                            to="/register"
                            className="font-semibold text-accent hover:underline"
                        >
                            Create an account
                        </Link>
                    </p>

                    <p className="mt-4 text-center text-[11.5px] leading-relaxed text-muted">
                        Passwords are hashed and stored by Firebase Authentication. They are never
                        saved in the database.
                    </p>
                </section>
            </div>
        </div>
    );
}
