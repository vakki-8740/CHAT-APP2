import { WarningTriangle } from "iconoir-react";

export function ErrorState({
    title = "Something went wrong",
    message,
    onRetry,
    retryLabel = "Try again"
}) {
    return (
        <div className="empty-state py-14">
            <span
                className="empty-icon"
                style={{ background: "var(--red-tint)", color: "var(--red)" }}
            >
                <WarningTriangle width={26} height={26} strokeWidth={1.9} />
            </span>
            <h2 className="empty-title">{title}</h2>
            {message ? <p className="empty-text mt-1 max-w-sm">{message}</p> : null}
            {onRetry ? (
                <button type="button" className="btn btn-outline btn-sm mt-4" onClick={onRetry}>
                    {retryLabel}
                </button>
            ) : null}
        </div>
    );
}
