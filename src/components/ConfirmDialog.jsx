import { useEffect, useState } from "react";
import { Spinner } from "./LoadingScreen";
import { cn } from "../utils/cn";

export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    tone = "danger",
    busy = false,
    onConfirm,
    onCancel
}) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!open) {
            setVisible(false);
            return undefined;
        }
        const raf = requestAnimationFrame(() => setVisible(true));
        const onKey = (event) => {
            if (event.key === "Escape" && !busy) onCancel?.();
        };
        window.addEventListener("keydown", onKey);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("keydown", onKey);
        };
    }, [open, busy, onCancel]);

    if (!open) return null;

    return (
        <div className={cn("dialog-layer", visible && "is-on")}>
            <button
                type="button"
                className="dialog-backdrop"
                aria-label="Close dialog"
                onClick={() => !busy && onCancel?.()}
            />
            <div className="dialog" role="alertdialog" aria-modal="true" aria-label={title}>
                <div className="dialog-body">
                    <h2 className="dialog-title">{title}</h2>
                    {description ? <p className="dialog-text">{description}</p> : null}
                </div>
                <div className="dialog-actions">
                    <button
                        type="button"
                        className="d-btn"
                        onClick={onCancel}
                        disabled={busy}
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        className={cn(
                            "d-btn flex items-center justify-center gap-1.5",
                            tone === "danger" ? "d-btn-danger" : "d-btn-primary"
                        )}
                        onClick={onConfirm}
                        disabled={busy}
                    >
                        {busy ? <Spinner className="size-4" /> : null}
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
