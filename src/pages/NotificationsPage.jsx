import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BellRing, Clock3, MessageCircle, Trash2, UserRound } from "lucide-react";
import { AppHeader } from "../components/AppHeader";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useNotificationHistory } from "../hooks/useNotificationHistory";
import { clearHistory, removeHistory } from "../services/notificationHistory";
import { cn } from "../utils/cn";

export default function NotificationsPage() {
    const { uid } = useAuth();
    const toast = useToast();
    const history = useNotificationHistory(uid);
    const [category, setCategory] = useState("status");
    const [clearOpen, setClearOpen] = useState(false);
    const items = useMemo(() => history.filter((item) => item.category === category), [history, category]);
    const boundary = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const groups = [{ title: "Recent · last 7 days", items: items.filter((item) => item.timestamp >= boundary) }, { title: "Earlier", items: items.filter((item) => item.timestamp < boundary) }].filter((group) => group.items.length);
    function clear() {
        if (!clearHistory(uid, category)) toast.error("Could not clear notifications on this browser.");
        setClearOpen(false);
    }
    return <>
        <AppHeader title="Notifications" subtitle="Saved on this browser" backTo="/" actions={<button type="button" title="Clear this category" aria-label="Clear this category" onClick={() => setClearOpen(true)} disabled={!items.length} className="flex size-10 items-center justify-center rounded-full text-muted hover:bg-accent-soft disabled:opacity-35"><Trash2 className="size-5" /></button>} />
        <main className="mx-auto w-full max-w-xl px-4 py-4">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-soft p-1" role="tablist" aria-label="Notification categories">
                {[{ id: "status", label: "Status", icon: UserRound }, { id: "chat", label: "Recent chats", icon: MessageCircle }].map(({ id, label, icon: Icon }) => <button type="button" role="tab" key={id} aria-selected={category === id} onClick={() => setCategory(id)} className={cn("flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold", category === id ? "bg-card text-accent shadow-sm" : "text-muted")}><Icon className="size-4" />{label}</button>)}
            </div>
            <p className="mt-3 text-xs text-muted">This is local notification history, not the chats themselves. Events are collected while this app is open; clearing this list does not delete messages.</p>
            {!items.length ? <div className="flex flex-col items-center gap-2 py-14 text-center text-muted"><BellRing className="size-8 opacity-60" /><p className="text-sm">No {category === "status" ? "status" : "chat"} notifications yet.</p></div> : groups.map((group) => <section key={group.title} className="mt-5"><h2 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted">{group.title}</h2><div className="panel divide-y divide-line">{group.items.map((item) => <article key={item.id} className="flex items-center gap-3 p-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">{category === "status" ? <UserRound className="size-4" /> : <MessageCircle className="size-4" />}</span>
                <Link to={item.route?.startsWith("/") && !item.route.startsWith("//") ? item.route : "/"} className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{item.title}</p><p className="mt-0.5 break-words text-xs text-muted">{item.detail}</p><p className="mt-1 flex items-center gap-1 text-[10px] text-muted"><Clock3 className="size-3" />{new Date(item.timestamp).toLocaleString()}</p></Link>
                <button type="button" title="Remove notification" aria-label="Remove notification" onClick={() => { if (!removeHistory(uid, item.id)) toast.error("Could not remove notification."); }} className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"><Trash2 className="size-4" /></button>
            </article>)}</div></section>)}
        </main>
        <ConfirmDialog open={clearOpen} title={`Clear ${category === "status" ? "status" : "chat"} notifications?`} description="This removes only this category's local notification history. Your chat messages are not deleted." confirmLabel="Clear" onConfirm={clear} onCancel={() => setClearOpen(false)} />
    </>;
}
