import { ErrorPopup } from "../components/ErrorPopup";
import { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { BrandMark } from "../components/BrandMark";
import { ThemeToggle } from "../components/ThemeToggle";
import { PasswordInput } from "../components/PasswordInput";
import { Spinner } from "../components/LoadingScreen";
import { signInAdmin } from "./adminAuth";

export default function AdminLoginPage({ onAuthenticated }) {
    const [pin, setPin] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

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
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="flex min-h-[100dvh] flex-col">
            <header className="safe-top flex items-center justify-between border-b border-line bg-card/80 px-4 py-3 backdrop-blur">
                <BrandMark size={32} withName subtitle="Admin Vault & Control Panel" />
                <ThemeToggle />
            </header>

            <main className="flex flex-1 items-center justify-center px-4 pb-10">
                <div className="animate-fade-in w-full max-w-sm">
                    <div className="mb-6">
                        <span className="mb-3 flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                            <ShieldCheck className="size-5" />
                        </span>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Admin Control Panel
                        </h1>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                            Enter the Admin password to view all users, permanent chats, images,
                            voice packs and call records.
                        </p>
                    </div>

                    <div className="panel space-y-4 p-5">
                        <div className="relative">
                            <KeyRound className="pointer-events-none absolute left-3 top-[38px] size-4 text-muted" />
                            <PasswordInput label="Admin password" autoComplete="current-password" disabled={busy} placeholder="Enter admin password" value={pin} onChange={(event) => handlePinChange(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") handleSubmit(); }} />
                        </div>

                        <ErrorPopup message={error} onDismiss={() => setError("")} />

                        <button
                            type="button"
                            onClick={handleSubmit}
                            className="btn btn-primary btn-full"
                            disabled={busy}
                        >
                            {busy ? <Spinner className="size-4" /> : null}
                            {busy ? "Verifying Admin…" : "Open Admin Panel"}
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
}
