import { useEffect, useRef, useState } from "react";
import {
    AlertCircle,
    Ban,
    Check,
    CheckCheck,
    Clock3,
    ImageOff,
    Reply,
    RotateCw
} from "lucide-react";
import { Avatar } from "./Avatar";
import { VoicePlayer } from "./VoicePlayer";
import { VideoPlayerCard } from "./VideoPlayerCard";
import { formatTime, toDate } from "../utils/format";
import { mergeReactions } from "../utils/emoji";
import { cn } from "../utils/cn";

function replyPreview(replyTo) {
    if (!replyTo) return "";
    if (replyTo.type === "image") return "Photo";
    if (replyTo.type === "voice") return "Voice message";
    if (replyTo.type === "video") {
        return replyTo.text ? `Video · ${replyTo.text}` : "Video";
    }
    return replyTo.text || "Message";
}

export function ChatBubble({
    message,
    mine,
    currentUid,
    peer,
    resolveName,
    onMenu,
    onReply,
    onOpenImage,
    onRetry,
    onReact,
    seen = false
}) {
    const deleted = Boolean(message.deletedForEveryone);
    const failed = message.status === "failed";
    const sending = message.status === "sending" || message.status === "uploading";
    const showReceipt = mine && !deleted && !failed && !sending;
    const reactions = mergeReactions(message.reactions);
    const [imageBroken, setImageBroken] = useState(false);
    const gesture = useRef(null);
    const timer = useRef(null);
    const suppressClickUntil = useRef(0);
    const [swipeOffset, setSwipeOffset] = useState(0);
    const [receiptFlash, setReceiptFlash] = useState(false);
    const priorSeen = useRef(seen);
    useEffect(() => {
        const date = toDate(message.createdAt);
        const recent = date && Date.now() - date.getTime() < 60000;
        let timer;
        if (seen && !priorSeen.current && recent) {
            setReceiptFlash(true);
            timer = window.setTimeout(() => setReceiptFlash(false), 700);
        }
        priorSeen.current = seen;
        return () => window.clearTimeout(timer);
    }, [seen, message.createdAt]);
    const canAct = !message.status;

    function clearGesture() {
        window.clearTimeout(timer.current);
        timer.current = null;
        gesture.current = null;
        setSwipeOffset(0);
    }
    useEffect(() => () => window.clearTimeout(timer.current), []);

    function handlePointerDown(event) {
        if (!canAct || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
        if (event.target.closest("input, select, textarea, a")) return;
        const interactive = Boolean(event.target.closest("button:not([data-message-image])"));
        gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, moved: false, interactive, opened: false };
        timer.current = window.setTimeout(() => {
            const state = gesture.current;
            if (!state || state.moved) return;
            state.opened = true;
            suppressClickUntil.current = Date.now() + 1000;
            onMenu?.(message);
        }, 550);
    }
    function handlePointerMove(event) {
        const state = gesture.current;
        if (!state || state.id !== event.pointerId || state.opened) return;
        const dx = event.clientX - state.x;
        const dy = event.clientY - state.y;
        if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
            state.moved = true;
            window.clearTimeout(timer.current);
        }
        if (!state.interactive && !deleted && onReply && dx < -10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            state.dx = dx;
            setSwipeOffset(Math.max(-80, dx));
        } else if (Math.abs(dy) > Math.abs(dx)) {
            state.dx = 0;
            setSwipeOffset(0);
        }
    }
    function handlePointerUp(event) {
        const state = gesture.current;
        if (!state || state.id !== event.pointerId) return;
        const shouldReply = !state.opened && !state.interactive && !deleted && state.dx <= -60;
        if (shouldReply) {
            suppressClickUntil.current = Date.now() + 1000;
            onReply?.(message);
        }
        clearGesture();
    }
    function handleContextMenu(event) {
        if (!canAct || event.target.closest("input, textarea, select")) return;
        event.preventDefault();
        clearGesture();
        suppressClickUntil.current = Date.now() + 1000;
        onMenu?.(message);
    }
    function handleKeyDown(event) {
        if (!canAct || event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " " || event.key === "ContextMenu") {
            event.preventDefault();
            onMenu?.(message);
        }
    }


    useEffect(() => {
        setImageBroken(false);
    }, [message.imageUrl]);

    return (
        <div className={cn("flex w-full items-end gap-1.5", mine ? "justify-end" : "justify-start")}>
            {!mine ? (
                <Avatar
                    name={peer?.displayName}
                    src={peer?.photoURL}
                    uid={peer?.uid}
                    size="xs"
                    className="mb-0.5"
                />
            ) : null}

            <div className={cn("flex max-w-[82%] flex-col", mine ? "items-end" : "items-start")}>
                <div
                    tabIndex={canAct ? 0 : undefined}
                    aria-label={canAct ? "Message. Hold for actions or swipe left to reply. Press Enter for actions." : undefined}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={(event) => { if (event.pointerType === "mouse" && gesture.current) handlePointerUp(event); }}
                    onPointerCancel={clearGesture}
                    onContextMenu={handleContextMenu}
                    onKeyDown={handleKeyDown}
                    onClickCapture={(event) => { if (Date.now() < suppressClickUntil.current) { event.preventDefault(); event.stopPropagation(); suppressClickUntil.current = 0; } }}
                    style={{ touchAction: "pan-y", transform: `translateX(${swipeOffset}px)`, transition: swipeOffset ? "none" : "transform 180ms ease" }}
                    className={cn(
                        "relative select-none rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                        mine
                            ? "rounded-br-md bg-accent text-white"
                            : "rounded-bl-md border border-line bg-card text-ink"
                    )}
                >
                    {swipeOffset < -10 ? <Reply className="absolute -right-7 top-1/2 size-4 -translate-y-1/2 text-accent" aria-hidden="true" /> : null}
                    {message.replyTo && !deleted ? (
                        <div
                            className={cn(
                                "mb-1.5 rounded-md border-l-2 px-2 py-1 text-xs",
                                mine
                                    ? "border-white/60 bg-black/10 text-white/85"
                                    : "border-accent bg-accent-soft text-muted"
                            )}
                        >
                            <p className="font-semibold">
                                {message.replyTo.senderId === currentUid
                                    ? "You"
                                    : resolveName(message.replyTo.senderId)}
                            </p>
                            <p className="line-clamp-2 break-words">
                                {replyPreview(message.replyTo)}
                            </p>
                        </div>
                    ) : null}

                    {deleted ? (
                        <p className="flex items-center gap-1.5 italic opacity-80">
                            <Ban className="size-3.5 shrink-0" /> This message was deleted
                        </p>
                    ) : message.type === "image" ? (
                        imageBroken || !message.imageUrl ? (
                            <p className="flex items-center gap-1.5 italic opacity-80">
                                <ImageOff className="size-3.5 shrink-0" /> Photo unavailable
                            </p>
                        ) : (
                            <button
                                type="button"
                                data-message-image="true"
                                onClick={() =>
                                    message.imageUrl && onOpenImage?.(message.imageUrl)
                                }
                                className="block overflow-hidden rounded-lg"
                                aria-label="Open photo"
                            >
                                <img
                                    src={message.imageUrl}
                                    alt={message.text || "Shared photo"}
                                    className="max-h-72 w-auto max-w-full object-cover"
                                    loading="lazy"
                                    draggable="false"
                                    onError={() => setImageBroken(true)}
                                />
                            </button>
                        )
                    ) : message.type === "voice" ? (
                        <VoicePlayer
                            src={message.audioUrl}
                            duration={message.duration}
                            tone={mine ? "onAccent" : "default"}
                        />
                    ) : message.type === "video" ? (
                        <div>
                            <VideoPlayerCard
                                src={message.videoUrl}
                                poster={message.posterUrl}
                                fileName={message.fileName}
                                fileSize={message.fileSize}
                                duration={message.duration}
                                uploading={message.status === "uploading"}
                                uploadProgress={message.uploadProgress}
                                tone={mine ? "onAccent" : "default"}
                            />
                            {message.text ? (
                                <p className="mt-1.5 whitespace-pre-wrap break-words text-sm">
                                    {message.text}
                                </p>
                            ) : null}
                        </div>
                    ) : (
                        <p className="whitespace-pre-wrap break-words">{message.text}</p>
                    )}

                    <p
                        className={cn(
                            "mt-1 flex items-center justify-end gap-1 text-[10px] leading-none",
                            mine ? "text-white/70" : "text-muted"
                        )}
                    >
                        {sending ? <Clock3 className="size-3" /> : null}
                        <span>{formatTime(message.createdAt)}</span>
                        {showReceipt ? (
                            seen ? (
                                <span className={receiptFlash ? "receipt-pop" : "inline-flex"} title="Seen"><CheckCheck className="size-4 text-sky-100" aria-label="Seen" /></span>
                            ) : (
                                <span className={toDate(message.createdAt) && Date.now() - toDate(message.createdAt).getTime() < 5000 ? "receipt-pop" : "inline-flex"} title="Sent, not yet seen"><Check className="size-3.5 text-white/65" aria-label="Sent, not yet seen" /></span>
                            )
                        ) : null}
                        {message.editedAt && !deleted ? <span>· edited</span> : null}
                        {message.restoredAt && !deleted ? <span>· restored</span> : null}
                    </p>
                </div>

                {reactions.length && !deleted ? (
                    <div className={cn("mt-1 flex flex-wrap gap-1", mine ? "justify-end" : "")}>
                        {reactions.map((reaction) => {
                            const isMine = reaction.uids.includes(currentUid);
                            return (
                                <button
                                    key={reaction.emoji}
                                    type="button"
                                    onClick={() => onReact?.(reaction.emoji)}
                                    className={cn(
                                        "flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs",
                                        isMine
                                            ? "border-accent bg-accent-soft text-accent"
                                            : "border-line bg-card text-muted hover:border-accent"
                                    )}
                                    aria-label={`${reaction.count} reaction ${reaction.emoji}`}
                                >
                                    <span>{reaction.emoji}</span>
                                    {reaction.count > 1 ? <span>{reaction.count}</span> : null}
                                </button>
                            );
                        })}
                    </div>
                ) : null}

                {failed ? (
                    <button
                        type="button"
                        onClick={() => onRetry?.(message)}
                        className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-danger hover:underline"
                    >
                        <AlertCircle className="size-3" /> Not sent · Retry
                        <RotateCw className="size-3" />
                    </button>
                ) : null}
            </div>


        </div>
    );
}
