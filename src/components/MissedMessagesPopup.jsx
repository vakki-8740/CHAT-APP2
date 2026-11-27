import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    BellRing,
    ChevronRight,
    FileText,
    Image as ImageIcon,
    Inbox,
    Mic,
    Paperclip,
    Video,
    X
} from "lucide-react";
import { Avatar } from "./Avatar";
import { formatClock, formatListTime } from "../utils/format";
import { isOnline } from "../services/userService";
import { cn } from "../utils/cn";

const MAX_ITEMS_PER_GROUP = 6;

const TYPE_META = {
    text: { icon: FileText, tone: "bg-accent-soft text-accent", label: "Message" },
    image: { icon: ImageIcon, tone: "bg-accent-soft text-accent", label: "Photo" },
    voice: { icon: Mic, tone: "bg-[var(--green-tint)] text-success", label: "Voice note" },
    video: { icon: Video, tone: "bg-[var(--orange-tint)] text-warn", label: "Video" }
};

function metaFor(type) {
    return (
        TYPE_META[type] || {
            icon: Paperclip,
            tone: "bg-accent-soft text-accent",
            label: "Message"
        }
    );
}

function MissedItem({ message }) {
    const { icon: Icon, tone } = metaFor(message.type);

    return (
        <li className="flex items-center gap-2.5 py-2">
            {message.type === "image" && message.imageUrl ? (
                <img
                    src={message.imageUrl}
                    alt=""
                    loading="lazy"
                    className="size-9 shrink-0 rounded-[10px] border border-[var(--hairline)] object-cover"
                />
            ) : (
                <span
                    className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-[10px]",
                        tone
                    )}
                >
                    <Icon className="size-4" />
                </span>
            )}

            <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium text-ink">
                    {message.preview || metaFor(message.type).label}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                    <span>{metaFor(message.type).label}</span>
                    {message.type === "voice" && message.duration > 0 ? (
                        <>
                            <span aria-hidden="true">&middot;</span>
                            <span>{formatClock(message.duration)}</span>
                        </>
                    ) : null}
                    {message.edited ? (
                        <>
                            <span aria-hidden="true">&middot;</span>
                            <span>edited</span>
                        </>
                    ) : null}
                </span>
            </span>

            <span className="shrink-0 text-[11px] text-muted">
                {formatListTime(message.createdAt)}
            </span>
        </li>
    );
}

function MissedGroup({ group, onOpen }) {
    const name = group.profile?.displayName || "User";
    const shown = group.items.slice(0, MAX_ITEMS_PER_GROUP);
    const hidden = group.items.length - shown.length;

    return (
        <li className="px-4 py-3.5">
            <button
                type="button"
                onClick={() => onOpen(group)}
                className="flex w-full items-center gap-3 text-left transition-opacity hover:opacity-80"
            >
                <Avatar
                    name={name}
                    src={group.profile?.photoURL}
                    uid={group.peerUid}
                    size="md"
                    online={isOnline(group.profile)}
                />
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                        <span className="truncate text-[15.5px] font-semibold leading-tight text-ink">
                            {name}
                        </span>
                        <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                            {group.kindLabel}
                        </span>
                    </span>
                    <span className="mt-0.5 block text-[12px] text-muted">
                        {group.items.length} missed {group.items.length === 1 ? "item" : "items"}
                        {group.items[group.items.length - 1]?.createdAt
                            ? ` · last ${formatListTime(group.items[group.items.length - 1].createdAt)}`
                            : ""}
                    </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted" />
            </button>

            <ul className="mt-2.5 divide-y divide-[var(--hairline-soft)] border-t border-[var(--hairline-soft)] pl-14">
                {shown.map((message) => (
                    <MissedItem key={`${group.key}:${message.id}`} message={message} />
                ))}
            </ul>

            {hidden > 0 ? (
                <button
                    type="button"
                    onClick={() => onOpen(group)}
                    className="mt-1.5 pl-14 text-[12px] font-semibold text-accent hover:underline"
                >
                    + {hidden} more &mdash; tap to open
                </button>
            ) : null}
        </li>
    );
}

export function MissedMessagesPopup({ open, groups, counts, onClose }) {
    const navigate = useNavigate();

    useEffect(() => {
        if (!open) return undefined;
        function onKey(event) {
            if (event.key === "Escape") onClose?.();
        }
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    if (!open) return null;

    function openGroup(group) {
        onClose?.();
        navigate(`${group.route}/${group.peerUid}`);
    }

    const headline =
        counts.total > 0
            ? `${counts.total} missed ${counts.total === 1 ? "message" : "messages"}`
            : "No missed messages";

    return (
        <div
            className="fixed inset-0 z-[80] flex items-end justify-center bg-black/30 px-2 pb-2 backdrop-blur-[1px] sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="missed-popup-title"
            onMouseDown={onClose}
        >
            <div
                className="animate-fade-in flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-[22px] border border-[var(--hairline)] bg-card shadow-sheet"
                onMouseDown={(event) => event.stopPropagation()}
            >
                <div className="flex items-start gap-3 border-b border-[var(--hairline-soft)] px-4 py-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                        <BellRing className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h2
                            id="missed-popup-title"
                            className="text-[16px] font-semibold tracking-[-0.015em] leading-tight"
                        >
                            Missed while you were away
                        </h2>
                        <p className="mt-0.5 text-[12.5px] text-muted">
                            {counts.people > 0
                                ? `${headline} from ${counts.people} ${
                                      counts.people === 1 ? "person" : "people"
                                  }`
                                : headline}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-fill text-muted hover:text-ink"
                        aria-label="Close"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {counts.total > 0 ? (
                    <div className="flex flex-wrap gap-1.5 border-b border-[var(--hairline-soft)] px-4 py-2.5">
                        {Object.entries(counts.byType).map(([type, count]) => {
                            const { icon: Icon, tone, label } = metaFor(type);
                            return (
                                <span
                                    key={type}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold",
                                        tone
                                    )}
                                >
                                    <Icon className="size-3.5" />
                                    {count} {label}
                                    {count === 1 ? "" : "s"}
                                </span>
                            );
                        })}
                    </div>
                ) : null}

                <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
                    {groups.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                            <Inbox className="size-7 text-muted" />
                            <p className="text-[13.5px] text-muted">
                                You are all caught up. Nothing new arrived while you were away.
                            </p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-[var(--hairline-soft)]">
                            {groups.map((group) => (
                                <MissedGroup key={group.key} group={group} onOpen={openGroup} />
                            ))}
                        </ul>
                    )}
                </div>

                <div className="border-t border-[var(--hairline-soft)] px-4 py-3">
                    {groups.length > 0 ? (
                        <p className="mb-2.5 text-center text-[11.5px] text-muted">
                            Tap a person to open the conversation. Badges clear when you open it.
                        </p>
                    ) : null}
                    <button
                        type="button"
                        className="w-full rounded-[14px] bg-fill py-3 text-[15px] font-semibold text-accent transition-colors hover:bg-[var(--hairline)]"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
