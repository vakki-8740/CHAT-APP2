import { cn } from "../utils/cn";
const styles = {
    online: { dot: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400", label: "Online" },
    gone: { dot: "bg-amber-500", text: "text-amber-600 dark:text-amber-400", label: "Gone" },
    offline: { dot: "bg-slate-400", text: "text-muted", label: "Offline" }
};
export function PresenceBadge({ state, className }) {
    const info = styles[state] || styles.offline;
    return <span className={cn("inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold", info.text, className)}><span className={cn("size-2 rounded-full", info.dot)} aria-hidden="true" />{info.label}</span>;
}
