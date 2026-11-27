import { useEffect, useState } from "react";
import { Copy, EditPencil, Reply, Trash } from "iconoir-react";
import { Ban, Users } from "lucide-react";
import { MAX_REACTIONS_PER_USER, REACTION_PALETTE, userReactionsFor } from "../utils/emoji";
import { cn } from "../utils/cn";

export function MessageMenu({
    message,
    mine,
    currentUid,
    onClose,
    onReply,
    onEdit,
    onCopy,
    onReact,
    onDeleteForMe,
    onDeleteForEveryone,
    onDeletePermanently
}) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!message) {
            setVisible(false);
            return undefined;
        }
        const raf = requestAnimationFrame(() => setVisible(true));
        const onKey = (event) => {
            if (event.key === "Escape") onClose?.();
        };
        window.addEventListener("keydown", onKey);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("keydown", onKey);
        };
    }, [message, onClose]);

    if (!message) return null;

    const deleted = Boolean(message.deletedForEveryone);
    const currentReactions = userReactionsFor(message.reactions, currentUid);
    const atReactionLimit = currentReactions.length >= MAX_REACTIONS_PER_USER;
    const canCopy = !deleted && message.type === "text" && Boolean(message.text);
    const canEdit = mine && !deleted && message.type === "text";

    const actions = [
        ...(!deleted
            ? [
                  {
                      key: "reply",
                      label: "Reply",
                      tone: "primary",
                      icon: <Reply width={20} height={20} strokeWidth={1.9} color="#007AFF" />,
                      onClick: onReply
                  }
              ]
            : []),
        ...(canCopy
            ? [
                  {
                      key: "copy",
                      label: "Copy text",
                      tone: "primary",
                      icon: <Copy width={20} height={20} strokeWidth={1.9} color="#5AC8FA" />,
                      onClick: onCopy
                  }
              ]
            : []),
        ...(canEdit
            ? [
                  {
                      key: "edit",
                      label: "Edit message",
                      tone: "primary",
                      icon: <EditPencil width={20} height={20} strokeWidth={1.9} color="#FF9500" />,
                      onClick: onEdit
                  }
              ]
            : []),
        {
            key: "delete-me",
            label: "Delete for me",
            tone: "danger",
            icon: <Ban className="size-[19px]" strokeWidth={1.9} color="#FF3B30" />,
            onClick: onDeleteForMe
        },
        ...(mine && deleted
            ? [
                  {
                      key: "delete-permanent",
                      label: "Delete permanently",
                      tone: "danger",
                      icon: <Trash width={20} height={20} strokeWidth={1.9} color="#FF3B30" />,
                      onClick: onDeletePermanently
                  }
              ]
            : []),
        ...(mine && !deleted
            ? [
                  {
                      key: "delete-everyone",
                      label: "Delete for everyone",
                      tone: "danger",
                      icon: <Users className="size-[19px]" strokeWidth={1.9} color="#FF3B30" />,
                      onClick: onDeleteForEveryone
                  }
              ]
            : [])
    ];

    return (
        <div className={cn("sheet-layer", visible && "is-on")}>
            <button
                type="button"
                className="sheet-backdrop"
                aria-label="Close menu"
                onClick={onClose}
            />
            <div className="sheet" role="dialog" aria-modal="true" aria-label="Message actions">
                <div className="sheet-grabber" />

                <div className="sheet-head">
                    <p className="sheet-title">{mine ? "Your message" : "Message options"}</p>
                    <p className="sheet-subtitle">
                        {deleted
                            ? "This message was deleted"
                            : mine
                              ? "React, reply, edit or remove this message"
                              : "React, reply, copy or remove from your view"}
                    </p>
                </div>

                {!deleted ? (
                    <div className="border-b border-[var(--hairline-soft)] py-2.5">
                        <p className="mb-1.5 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-muted">
                            Reactions · {currentReactions.length}/{MAX_REACTIONS_PER_USER}
                        </p>
                        <div className="scrollbar-thin flex snap-x flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain px-3 pb-1 select-none">
                            {REACTION_PALETTE.map((emoji) => {
                                const selected = currentReactions.includes(emoji);
                                return (
                                    <button
                                        key={emoji}
                                        type="button"
                                        onClick={() => onReact(emoji)}
                                        disabled={!selected && atReactionLimit}
                                        className={cn(
                                            "flex size-10 shrink-0 snap-start items-center justify-center rounded-full text-xl transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-35",
                                            selected
                                                ? "bg-accent-soft ring-1 ring-accent"
                                                : "hover:bg-fill"
                                        )}
                                        aria-label={`${selected ? "Remove" : "React with"} ${emoji}`}
                                        aria-pressed={selected}
                                    >
                                        {emoji}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : null}

                <div className="sheet-group">
                    {actions.map((action) => (
                        <button
                            key={action.key}
                            type="button"
                            className={`sheet-action tone-${action.tone}`}
                            onClick={action.onClick}
                        >
                            <span className="sheet-icon">{action.icon}</span>
                            <span className="sheet-label">{action.label}</span>
                        </button>
                    ))}
                </div>

                <button type="button" className="sheet-cancel" onClick={onClose}>
                    Cancel
                </button>
            </div>
        </div>
    );
}
