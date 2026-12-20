import { useState } from "react";
import { Check, KeyRound, ScanFace, Type, X } from "lucide-react";
import { AppHeader } from "../components/AppHeader";
import { PasswordInput } from "../components/PasswordInput";
import { Spinner } from "../components/LoadingScreen";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authService } from "../services/authService";
import { validatePassword } from "../utils/validation";
import { APP_FONTS, getAppFont } from "../config/fonts";
import { getSavedFont, saveFont } from "../utils/fontPreference";
import { addFaceLock, removeFaceLock, faceLockEnabled, faceLockError } from "../services/faceLockService";

export default function SettingsPage() {
    const { uid } = useAuth();
    const toast = useToast();
    const [fontId, setFontId] = useState(() => getSavedFont(uid));
    const [passwordOpen, setPasswordOpen] = useState(false);
    const [passwordCurrent, setPasswordCurrent] = useState("");
    const [passwordNext, setPasswordNext] = useState("");
    const [passwordConfirm, setPasswordConfirm] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [faceEnabled, setFaceEnabled] = useState(() => faceLockEnabled());
    const [faceBusy, setFaceBusy] = useState(false);
    const [animationEnabled, setAnimationEnabled] = useState(() => { try { return localStorage.getItem("opening-animation") !== "off"; } catch { return true; } });
    function toggleAnimation() { try { const next = !animationEnabled; localStorage.setItem("opening-animation", next ? "on" : "off"); setAnimationEnabled(next); } catch { toast.error("Could not save setting on this browser."); } }
    async function handleFaceLock() {
        setFaceBusy(true);
        try {
            if (faceEnabled) {
                removeFaceLock();
                setFaceEnabled(false);
                toast.success("Face lock removed from this browser.");
            } else {
                await addFaceLock();
                setFaceEnabled(true);
                toast.success("Face / biometric lock enabled on this browser.");
            }
        } catch (nextError) {
            toast.error(faceLockError(nextError));
        } finally {
            setFaceBusy(false);
        }
    }

    function resetPasswordForm() {
        setPasswordCurrent("");
        setPasswordNext("");
        setPasswordConfirm("");
        setPasswordError("");
    }

    async function handlePasswordChange() {
        setPasswordError("");
        if (!passwordCurrent) {
            setPasswordError("Enter your current password.");
            return;
        }
        const passwordValidation = validatePassword(passwordNext);
        if (passwordValidation) {
            setPasswordError(passwordValidation);
            return;
        }
        if (passwordNext !== passwordConfirm) {
            setPasswordError("New passwords do not match.");
            return;
        }

        setPasswordSaving(true);
        try {
            await authService.changePassword({
                currentPassword: passwordCurrent,
                newPassword: passwordNext
            });
            resetPasswordForm();
            setPasswordOpen(false);
            toast.success("Password changed.");
        } catch (nextError) {
            setPasswordError(nextError.message || "Could not change the password.");
        } finally {
            setPasswordSaving(false);
        }
    }

    function togglePasswordForm() {
        resetPasswordForm();
        setPasswordOpen((open) => !open);
    }

    function handleFontChange(nextFontId) {
        if (nextFontId === fontId) return;
        const nextFont = getAppFont(nextFontId);
        document.documentElement.style.setProperty("--app-font-family", nextFont.family);
        if (!saveFont(uid, nextFont.id)) {
            document.documentElement.style.setProperty(
                "--app-font-family",
                getAppFont(fontId).family
            );
            toast.error("Could not save your font choice on this device.");
            return;
        }
        setFontId(nextFont.id);
        toast.success(`${nextFont.name} font applied to your app.`);
    }

    return <><AppHeader title="Settings" subtitle="App and security preferences" /><main className="mx-auto w-full max-w-xl px-4 py-5"><section className="panel mt-4 p-4"><div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-bold">Opening animation</h2><p className="mt-1 text-xs text-muted">Show the Vakkeem and Jasmine animation after unlocking. Saved on this browser.</p></div><button type="button" onClick={toggleAnimation} aria-pressed={animationEnabled} className="btn btn-outline btn-sm">{animationEnabled ? "On" : "Off"}</button></div></section>                <section className="panel mt-4 p-4">
                    <div className="flex items-start gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                            <Type className="size-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-sm font-bold">App text font</h2>
                            <p className="mt-0.5 text-xs text-muted">
                                Choose a style for your app text. It stays saved on this device.
                            </p>
                        </div>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {APP_FONTS.map((font) => {
                            const selected = fontId === font.id;
                            return (
                                <button
                                    key={font.id}
                                    type="button"
                                    onClick={() => handleFontChange(font.id)}
                                    aria-pressed={selected}
                                    className={`rounded-lg border p-3 text-left transition-colors ${
                                        selected
                                            ? "border-accent bg-accent/5 ring-1 ring-accent"
                                            : "border-line hover:border-accent/60"
                                    }`}
                                    style={{ fontFamily: font.family }}
                                >
                                    <span className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-semibold">{font.name}</span>
                                        {selected ? (
                                            <Check className="size-4 shrink-0 text-accent" aria-label="Selected" />
                                        ) : null}
                                    </span>
                                    <span className="mt-0.5 block text-2xs text-muted">
                                        {font.style}
                                    </span>
                                    <span className="mt-2 block truncate text-sm">
                                        Clear, comfortable reading · साफ़ पढ़ाई
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    <p className="mt-2 text-2xs text-muted" aria-live="polite">
                        Saved on this device for this account · applies across chat, voice, video, and profile.
                    </p>
                </section>

                <section className="panel mt-4 p-4">
                    <div className="flex items-start gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent"><ScanFace className="size-4" /></div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-sm font-bold">Face / biometric lock</h2>
                            <p className="mt-1 text-xs leading-relaxed text-muted">Use this device’s Face ID or biometric to unlock the app. Your device may also offer fingerprint or device PIN. Set up separately for each browser and device; your app PIN remains available.</p>
                            <p className="mt-1 text-xs text-muted">{faceEnabled ? "Enabled on this browser" : "Not enabled on this browser"}</p>
                            <button type="button" onClick={handleFaceLock} disabled={faceBusy} className="btn btn-outline btn-sm mt-3">
                                {faceBusy ? <Spinner className="size-3.5" /> : <ScanFace className="size-3.5" />}
                                {faceBusy ? "Please wait…" : faceEnabled ? "Remove face lock" : "Add face lock"}
                            </button>
                        </div>
                    </div>
                </section>

                <section className="panel mt-4 p-4">
                    {passwordOpen ? (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="text-sm font-bold">Change password</h2>
                                <button
                                    type="button"
                                    onClick={togglePasswordForm}
                                    className="btn btn-ghost btn-sm"
                                    disabled={passwordSaving}
                                >
                                    <X className="size-3.5" /> Cancel
                                </button>
                            </div>
                            <PasswordInput
                                label="Current password"
                                autoComplete="current-password"
                                placeholder="Enter current password"
                                value={passwordCurrent}
                                onChange={(event) => setPasswordCurrent(event.target.value)}
                            />
                            <PasswordInput
                                label="New password"
                                autoComplete="new-password"
                                placeholder="At least 8 characters"
                                value={passwordNext}
                                onChange={(event) => setPasswordNext(event.target.value)}
                                hint="Use 8+ characters with a number."
                            />
                            <PasswordInput
                                label="Confirm new password"
                                autoComplete="new-password"
                                placeholder="Repeat new password"
                                value={passwordConfirm}
                                onChange={(event) => setPasswordConfirm(event.target.value)}
                            />
                            {passwordError ? (
                                <p className="text-xs text-danger" role="alert">
                                    {passwordError}
                                </p>
                            ) : null}
                            <button
                                type="button"
                                className="btn btn-primary btn-full"
                                onClick={handlePasswordChange}
                                disabled={passwordSaving}
                            >
                                {passwordSaving ? <Spinner className="size-4" /> : null}
                                {passwordSaving ? "Updating…" : "Update password"}
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-bold">Password</h2>
                                <p className="mt-0.5 text-xs text-muted">
                                    Change your sign-in password.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={togglePasswordForm}
                                className="btn btn-outline btn-sm"
                            >
                                <KeyRound className="size-3.5" /> Change
                            </button>
                        </div>
                    )}
                </section>

</main></>;
}
