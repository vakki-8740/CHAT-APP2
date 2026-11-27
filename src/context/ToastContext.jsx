import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle, InfoCircle, WarningTriangle, Xmark } from "iconoir-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const remove = useCallback((id) => {
        setToasts((list) => list.filter((toast) => toast.id !== id));
    }, []);

    const push = useCallback(
        (message, type = "info") => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            setToasts((list) => [...list.slice(-1), { id, message, type }]);
            const duration = type === "error" ? 4200 : 2500;
            window.setTimeout(() => remove(id), duration);
            return id;
        },
        [remove]
    );

    const value = useMemo(
        () => ({
            push,
            success: (message) => push(message, "success"),
            error: (message) => push(message, "error"),
            info: (message) => push(message, "info")
        }),
        [push]
    );

    return (
        <ToastContext.Provider value={value}>
            {children}
            {toasts.length > 0 ? (
                <div className="toast-layer" role="status" aria-live="polite">
                    {toasts.map((toast) => (
                        <div key={toast.id} className="toast">
                            {toast.type === "error" ? (
                                <WarningTriangle
                                    width={16}
                                    height={16}
                                    strokeWidth={2}
                                    color="#FF9500"
                                    className="shrink-0"
                                />
                            ) : toast.type === "success" ? (
                                <CheckCircle
                                    width={16}
                                    height={16}
                                    strokeWidth={2}
                                    color="#34C759"
                                    className="shrink-0"
                                />
                            ) : (
                                <InfoCircle
                                    width={16}
                                    height={16}
                                    strokeWidth={2}
                                    color="#5AC8FA"
                                    className="shrink-0"
                                />
                            )}
                            <span className="truncate">{toast.message}</span>
                            <button
                                type="button"
                                onClick={() => remove(toast.id)}
                                className="ml-1 flex size-5 shrink-0 items-center justify-center rounded-full text-white/60 hover:text-white"
                                aria-label="Dismiss notification"
                            >
                                <Xmark width={13} height={13} strokeWidth={2.4} />
                            </button>
                        </div>
                    ))}
                </div>
            ) : null}
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) throw new Error("useToast must be used inside ToastProvider");
    return context;
}
