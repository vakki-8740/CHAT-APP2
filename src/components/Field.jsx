import { useId } from "react";
import { cn } from "../utils/cn";

export function Field({
    label,
    error,
    hint,
    icon: Icon,
    prefix,
    className,
    inputClassName,
    as = "input",
    ...props
}) {
    const id = useId();
    const Element = as === "textarea" ? "textarea" : "input";

    if (Icon || prefix) {
        return (
            <div className={cn("field", className)}>
                {label ? (
                    <label htmlFor={id} className="field-label mb-0">
                        {label}
                    </label>
                ) : null}
                <div className={cn("field-box", error ? "is-error" : "")}>
                    {Icon ? (
                        <Icon className="size-[18px] shrink-0 text-muted" strokeWidth={1.9} />
                    ) : null}
                    {prefix ? <span className="field-prefix">{prefix}</span> : null}
                    <Element
                        id={id}
                        className={cn("min-w-0 flex-1 bg-transparent outline-none", inputClassName)}
                        aria-invalid={error ? "true" : undefined}
                        {...props}
                    />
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
            <Element
                id={id}
                className={cn(as === "textarea" ? "input textarea" : "input", inputClassName)}
                aria-invalid={error ? "true" : undefined}
                {...props}
            />
            {error ? <p className="field-error mt-1">{error}</p> : null}
            {!error && hint ? <p className="mt-1 pl-0.5 text-[11.5px] text-muted">{hint}</p> : null}
        </div>
    );
}
