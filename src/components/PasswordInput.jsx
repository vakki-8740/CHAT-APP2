import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "../utils/cn";

export function PasswordInput({ label, error, hint, icon: Icon, className, ...props }) {
    const id = useId();
    const [visible, setVisible] = useState(false);

    if (Icon) {
        return (
            <div className={cn("field", className)}>
                {label ? (
                    <label htmlFor={id} className="field-label mb-0">
                        {label}
                    </label>
                ) : null}
                <div className={cn("field-box", error ? "is-error" : "")}>
                    <Icon className="size-[18px] shrink-0 text-muted" strokeWidth={1.9} />
                    <input
                        id={id}
                        type={visible ? "text" : "password"}
                        className="min-w-0 flex-1 bg-transparent outline-none"
                        aria-invalid={error ? "true" : undefined}
                        {...props}
                    />
                    <button
                        type="button"
                        onClick={() => setVisible((value) => !value)}
                        className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-fill hover:text-accent"
                        aria-label={visible ? "Hide password" : "Show password"}
                        aria-pressed={visible}
                    >
                        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                </div>
                {error ? <p className="field-error">{error}</p> : null}
                {!error && hint ? <p className="pl-0.5 text-[11.5px] text-muted">{hint}</p> : null}
            </div>
        );
    }

    return (
        <div className={cn("w-full", className)}>
            {label ? (
                <label htmlFor={id} className="field-label">
                    {label}
                </label>
            ) : null}
            <div className="relative">
                <input
                    id={id}
                    type={visible ? "text" : "password"}
                    className="input pr-11"
                    aria-invalid={error ? "true" : undefined}
                    {...props}
                />
                <button
                    type="button"
                    onClick={() => setVisible((value) => !value)}
                    className="absolute right-1.5 top-1.5 flex size-9 items-center justify-center rounded-full text-muted hover:bg-fill hover:text-accent"
                    aria-label={visible ? "Hide password" : "Show password"}
                    aria-pressed={visible}
                >
                    {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
            </div>
            {error ? <p className="field-error mt-1">{error}</p> : null}
            {!error && hint ? <p className="mt-1 pl-0.5 text-[11.5px] text-muted">{hint}</p> : null}
        </div>
    );
}
