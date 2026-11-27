import { useEffect, useRef, useState } from "react";
import { Check, DoubleCheck, MoreHoriz } from "iconoir-react";
import { AlertCircle, Ban, Clock3, ImageOff, RotateCw } from "lucide-react";
import { VoicePlayer } from "./VoicePlayer";
import { VideoPlayerCard } from "./VideoPlayerCard";
import { formatTime } from "../utils/format";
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
    resolveName,
    onMenu,
    onOpenImage,
    onRetry,
    onReact,
    onQuoteClick,
    seen = false,
    isFirstInGroup = true,
    isLastInGroup = true
}) {
    const deleted = Boolean(message.deletedForEveryone);
    const failed = message.status === "failed";
    const sending = message.status === "sending" || message.status === "uploading";
    const showReceipt = mine && !deleted && !failed && !sending;
    const reactions = mergeReactions(message.reactions);
    const [imageBroken, setImageBroken] = useState(false);
    const pressRef = useRef({ timer: null, x: 0, y: 0 });

    useEffect(() => {
        setImageBroken(false);
    }, [message.imageUrl]);

    function clearPress() {
        window.clearTimeout(pressRef.current.timer);
        pressRef.current.timer = null;
    }

    function handlePointerDown(event) {
        if (message.status || (event.pointerType === "mouse" && event.button !== 0)) return;
        pressRef.current.x = event.clientX;
        pressRef.current.y = event.clientY;
        clearPress();
        pressRef.current.timer = window.setTimeout(() => {
            pressRef.current.timer = null;
            onMenu?.(message);
            navigator.vibrate?.(8);
        }, 430);
    }

    function handlePointerMove(event) {
        if (!pressRef.current.timer) return;
        const dx = Math.abs(event.clientX - pressRef.current.x);
        const dy = Math.abs(event.clientY - pressRef.current.y);
        if (dx > 8 || dy > 8) clearPress();
    }

    const isImageMessage = !deleted && message.type === "image" && !imageBroken && Boolean(message.imageUrl);

    return (
        <div
            id={`msg-${message.id}`}
            data-mid={message.id}
            className={cn(
                "row",
                mine ? "me" : "them",
                isFirstInGroup && "group-start"
            )}
        >
            <div className={cn("flex min-w-0 max-w-full flex-col", mine ? "items-end" : "items-start")}>
                <div
                    className={cn(
                        "bubble",
                        mine ? "bubble-me" : "bubble-them",
                        isLastInGroup && "tail",
                        isImageMessage && "has-image"
                    )}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={clearPress}
                    onPointerCancel={clearPress}
                    onPointerLeave={clearPress}
                    onContextMenu={(event) => {
                        if (message.status) return;
                        event.preventDefault();
                        onMenu?.(message);
                    }}
                >
                    {message.replyTo && !deleted ? (
                        <button
                            type="button"
                            className="quote"
                            onClick={() => onQuoteClick?.(message.replyTo.id)}
                        >
                            <span className="quote-bar" />
                            <span className="quote-body">
                                <span className="quote-name">
                                    {message.replyTo.senderId === currentUid
                                        ? "You"
                                        : resolveName(message.replyTo.senderId)}
                                </span>
                                <span className="quote-text">{replyPreview(message.replyTo)}</span>
                            </span>
                        </button>
                    ) : null}

                    {deleted ? (
                        <p className="bubble-text flex items-center gap-1.5 italic opacity-80">
                            <Ban className="size-3.5 shrink-0" /> This message was deleted
                        </p>
                    ) : message.type === "image" ? (
                        imageBroken || !message.imageUrl ? (
                            <p className="bubble-text flex items-center gap-1.5 italic opacity-80">
                                <ImageOff className="size-3.5 shrink-0" /> Photo unavailable
                            </p>
                        ) : (
                            <button
                                type="button"
                                onClick={() =>
                                    message.imageUrl && onOpenImage?.(message.imageUrl)
                                }
                                className="block w-full overflow-hidden rounded-[15px] bg-[#efeff4] p-0 border-0 cursor-zoom-in"
                                aria-label="Open photo"
                            >
                                <img
                                    src={message.imageUrl}
                                    alt={message.text || "Shared photo"}
                                    className="block max-h-[280px] w-full object-cover transition-transform duration-300 active:scale-[0.985]"
                                    loading="lazy"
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
                                <p className="bubble-text mt-1.5">{message.text}</p>
                            ) : null}
                        </div>
                    ) : (
                        <p className="bubble-text">{message.text}</p>
                    )}

                    <span className="meta">
                        {message.editedAt && !deleted ? (
                            <span className="edited">Edited</span>
                        ) : null}
                        {sending ? <Clock3 className="size-3" /> : null}
                        <time>{formatTime(message.createdAt)}</time>
                        {showReceipt ? (
                            seen ? (
                                <DoubleCheck
                                    width={15}
                                    height={15}
                                    strokeWidth={2}
                                    className="tick is-read"
                                    aria-label="Seen"
                                />
                            ) : (
                                <Check
                                    width={14}
                                    height={14}
                                    strokeWidth={2}
                                    className="tick"
                                    aria-label="Sent"
                                />
                            )
                        ) : null}
                    </span>
                </div>

                {reactions.length && !deleted ? (
                    <div className={cn("mt-1 flex flex-wrap gap-1 px-0.5", mine ? "justify-end" : "")}>
                        {reactions.map((reaction) => {
                            const isMine = reaction.uids.includes(currentUid);
                            return (
                                <button
                                    key={reaction.emoji}
                                    type="button"
                                    onClick={() => onReact?.(reaction.emoji)}
                                    className={cn(
                                        "flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors",
                                        isMine
                                            ? "border-accent/40 bg-accent-soft text-accent font-semibold"
                                            : "border-[var(--hairline)] bg-card text-muted hover:border-accent/40"
                                    )}
                                    aria-label={`${reaction.count} reaction ${reaction.emoji}`}
                                >
                                    <span>{reaction.emoji}</span>
                                    {reaction.count > 1 ? (
                                        <span className="text-[11px]">{reaction.count}</span>
                                    ) : null}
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

            {!message.status ? (
                <button
                    type="button"
                    onClick={() => onMenu?.(message)}
                    className={cn("bubble-more", mine && "order-first")}
                    aria-label="Message options"
                >
                    <MoreHoriz width={18} height={18} strokeWidth={2} color="#8E8E93" />
                </button>
            ) : null}
        </div>
    );
}
