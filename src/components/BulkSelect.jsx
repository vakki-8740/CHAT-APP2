import { useEffect, useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";
import { useToast } from "../context/ToastContext";

export function useBulkSelect({ service, uid, peerUid, messages }) {
    const toast = useToast();
    const [active, setActive] = useState(false);
    const [selected, setSelected] = useState([]);
    const [confirm, setConfirm] = useState("");
    const [busy, setBusy] = useState(false);
    useEffect(() => { setActive(false); setSelected([]); setConfirm(""); }, [peerUid]);
    const selectedMessages = messages.filter((m) => selected.includes(m.id) && !m.status && !m.pending);
    const canEveryone = selectedMessages.length > 0 && selectedMessages.length === selected.length && selectedMessages.every((m) => m.senderId === uid && !m.deletedForEveryone);
    function toggle(id) { setSelected((list) => list.includes(id) ? list.filter((item) => item !== id) : [...list, id]); }
    async function perform() {
        if (busy || !selectedMessages.length || (confirm === "everyone" && !canEveryone)) return;
        setBusy(true);
        let success = 0; const failures = [];
        for (const message of selectedMessages) {
            try {
                if (confirm === "everyone") await service.deleteForEveryone({ uid, otherUid: peerUid, messageId: message.id });
                else await service.deleteForMe({ uid, otherUid: peerUid, messageId: message.id });
                success++;
            } catch { failures.push(message.id); }
        }
        setBusy(false); setConfirm(""); setSelected(failures);
        if (!failures.length) { setActive(false); toast.success(`${success} message${success === 1 ? "" : "s"} deleted.`); }
        else toast.error(`${success} deleted; ${failures.length} failed. Failed messages remain selected; retry.`);
    }
    return { active, setActive, selected, setSelected, confirm, setConfirm, busy, canEveryone, toggle, perform };
}

export function BulkToolbar({ bulk }) {
    return <>
        <div className="flex flex-wrap items-center justify-end gap-2 border-b border-line bg-card px-3 py-2 text-xs">
            {!bulk.active ? <button type="button" className="btn btn-outline btn-sm" onClick={() => bulk.setActive(true)}>Select messages</button> : <>
                <span className="mr-auto font-semibold">{bulk.selected.length} selected</span>
                <button type="button" className="btn btn-outline btn-sm" disabled={!bulk.selected.length || bulk.busy} onClick={() => bulk.setConfirm("me")}>Delete for me</button>
                <button type="button" className="btn btn-outline btn-sm" disabled={!bulk.canEveryone || bulk.busy} title="Only your own undeleted messages can be deleted for everyone" onClick={() => bulk.setConfirm("everyone")}>Delete for everyone</button>
                <button type="button" className="btn btn-ghost btn-sm" disabled={bulk.busy} onClick={() => { bulk.setActive(false); bulk.setSelected([]); }}>Cancel</button>
            </>}
        </div>
        <ConfirmDialog open={Boolean(bulk.confirm)} title={`Delete ${bulk.selected.length} selected?`} description={bulk.confirm === "everyone" ? "Delete your selected messages for both participants?" : "Delete selected messages only from your view?"} confirmLabel={bulk.confirm === "everyone" ? "Delete for everyone" : "Delete for me"} busy={bulk.busy} onConfirm={bulk.perform} onCancel={() => bulk.setConfirm("")} />
    </>;
}
export function BulkRow({ bulk, message, children }) {
    if (!bulk.active || message.status || message.pending) return children;
    const checked = bulk.selected.includes(message.id);
    return <div className="flex items-center gap-2"><input type="checkbox" checked={checked} onChange={() => bulk.toggle(message.id)} aria-label={`Select ${message.type || "message"}`} className="size-5 shrink-0 accent-accent"/><div className="pointer-events-none min-w-0 flex-1">{children}</div></div>;
}
