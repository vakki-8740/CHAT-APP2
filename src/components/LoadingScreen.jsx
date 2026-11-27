import { Loader2 } from "lucide-react";
import { cn } from "../utils/cn";

export function Spinner({ className }) {
    return <Loader2 className={cn("animate-spin", className)} aria-hidden="true" />;
}

export function LoadingScreen({ label = "Loading…", inline = false }) {
    if (inline) {
        return (
            <div className="flex items-center justify-center gap-2 px-4 py-10 text-[13px] text-muted">
                <Spinner className="size-4 text-accent" />
                <span>{label}</span>
            </div>
        );
    }
    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="size-6 rounded-full border-2 border-line border-t-accent animate-spin" />
            <p className="text-[13px] text-muted">{label}</p>
        </div>
    );
}

export function ListSkeleton({ rows = 6 }) {
    return (
        <div className="divide-y divide-[var(--hairline-soft)]" aria-hidden="true">
            {Array.from({ length: rows }).map((_, index) => (
                <div key={index} className="flex items-center gap-3 px-4 py-3">
                    <span className="size-11 shrink-0 animate-pulse rounded-full bg-fill" />
                    <div className="flex-1 space-y-2">
                        <span className="block h-3.5 w-1/3 animate-pulse rounded-md bg-fill" />
                        <span className="block h-2.5 w-2/3 animate-pulse rounded-md bg-fill" />
                    </div>
                </div>
            ))}
        </div>
    );
}
