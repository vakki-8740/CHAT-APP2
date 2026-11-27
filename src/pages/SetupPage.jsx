import { DatabaseZap, ExternalLink } from "lucide-react";
import { BrandMark } from "../components/BrandMark";
import { ThemeToggle } from "../components/ThemeToggle";

const ENV_LINES = [
    "VITE_FIREBASE_API_KEY=...",
    "VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com",
    "VITE_FIREBASE_PROJECT_ID=your-project",
    "VITE_FIREBASE_APP_ID=...",
    "VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app"
];

export default function SetupPage() {
    return (
        <div className="auth-shell">
            <div className="w-full max-w-lg rounded-[26px] border border-[var(--hairline)] bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
                <div className="flex items-center justify-between gap-3">
                    <BrandMark size={40} withName />
                    <ThemeToggle />
                </div>

                <span className="mt-6 flex size-12 items-center justify-center rounded-[14px] bg-accent-soft text-accent">
                    <DatabaseZap className="size-6" />
                </span>
                <h1 className="mt-4 text-[22px] font-bold tracking-[-0.025em] text-ink">
                    Connect your Firebase project
                </h1>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">
                    The app is installed but not connected yet. Create a{" "}
                    <code className="rounded bg-fill px-1.5 py-0.5 text-xs text-ink">.env</code>{" "}
                    file in the project folder with your Firebase web app keys, then restart the dev
                    server. No data or features are simulated without it.
                </p>

                <div className="mt-5 rounded-[16px] border border-[var(--hairline)] bg-[var(--fill-2)] p-4">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        .env
                    </p>
                    <pre className="overflow-x-auto text-xs leading-relaxed text-ink">
                        {ENV_LINES.join("\n")}
                    </pre>
                </div>

                <ol className="mt-5 space-y-1.5 text-[13.5px] text-muted">
                    <li>1. Open Firebase Console → Authentication → enable Email/Password.</li>
                    <li>2. Create a Cloud Firestore database.</li>
                    <li>3. Enable Storage for images and voice notes (or use the HTTP uploader).</li>
                    <li>4. Deploy the included rules: firestore.rules and storage.rules.</li>
                </ol>

                <a
                    className="btn btn-outline btn-sm mt-5"
                    href="https://console.firebase.google.com/"
                    target="_blank"
                    rel="noreferrer"
                >
                    Open Firebase Console <ExternalLink className="size-3.5" />
                </a>
            </div>
        </div>
    );
}
