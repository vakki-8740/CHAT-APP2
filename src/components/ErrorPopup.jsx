import { AlertCircle, X } from "lucide-react";
import { NoticeMotion } from "./NoticeMotion";
export function ErrorPopup({ message, onDismiss }) {
    if (!message) return null;
    return <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex justify-center px-3" role="alert">
        <NoticeMotion key={message} onDismiss={onDismiss} className="pointer-events-auto w-full max-w-sm rounded-lg border border-line bg-card shadow-card">
            {(close) => <div className="flex items-start gap-2.5 px-3 py-2.5"><AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" /><p className="flex-1 text-sm leading-snug">{message}</p><button type="button" onClick={close} className="rounded p-0.5 text-muted" aria-label="Dismiss error"><X className="size-4" /></button></div>}
        </NoticeMotion>
    </div>;
}
