import { useEffect, useRef, useState } from "react";
import {
    Attachment,
    Check,
    EditPencil,
    Emoji,
    Reply,
    SendDiagonal,
    Xmark
} from "iconoir-react";
import { limits } from "../config/app";
import { isStorageConfigured } from "../config/env";
import { EMOJI_PALETTE } from "../utils/emoji";

export function MessageComposer({
    value,
    onChange,
    onSend,
    onImageSelected,
    replyTo,
    onCancelReply,
    editing,
    onCancelEdit,
    currentUid,
    peerName = "this user",
    disabled = false
}) {
    const areaRef = useRef(null);
    const fileRef = useRef(null);
    const emojiWrapRef = useRef(null);
    const [emojiOpen, setEmojiOpen] = useState(false);

    useEffect(() => {
        const area = areaRef.current;
        if (!area) return;
        area.style.height = "auto";
        area.style.height = `${Math.min(area.scrollHeight, 124)}px`;
    }, [value]);

    useEffect(() => {
        if (replyTo || editing) areaRef.current?.focus();
    }, [replyTo, editing]);

    useEffect(() => {
        if (!emojiOpen) return undefined;
        const onDown = (event) => {
            if (!emojiWrapRef.current?.contains(event.target)) setEmojiOpen(false);
        };
        document.addEventListener("pointerdown", onDown);
        return () => document.removeEventListener("pointerdown", onDown);
    }, [emojiOpen]);

    const overLimit = value.length > limits.messageMaxLength;
    const canSend = !disabled && Boolean(value.trim()) && !overLimit;

    function submit() {
        if (!canSend) return;
        setEmojiOpen(false);
        onSend(value.trim());
    }

    function handleKeyDown(event) {
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit();
        }
    }

    function handleFile(event) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) onImageSelected?.(file);
    }

    function insertEmoji(emoji) {
        const el = areaRef.current;
        const start = el?.selectionStart ?? value.length;
        const end = el?.selectionEnd ?? value.length;
        const next = `${value.slice(0, start)}${emoji}${value.slice(end)}`;
        onChange(next);
        requestAnimationFrame(() => {
            el?.focus();
            const pos = start + emoji.length;
            try {
                el?.setSelectionRange(pos, pos);
            } catch {
                /* ignore */
            }
        });
    }

    return (
        <div className="composer-shell">
            {editing ? (
                <div className="context-bar is-edit">
                    <span className="ctx-icon">
                        <EditPencil width={17} height={17} strokeWidth={2} color="#FF9500" />
                    </span>
                    <span className="ctx-body">
                        <span className="ctx-title">Editing message</span>
                        <span className="ctx-text">{editing.text || "Message"}</span>
                    </span>
                    <button
                        type="button"
                        className="ctx-close"
                        onClick={onCancelEdit}
                        aria-label="Cancel edit"
                    >
                        <Xmark width={16} height={16} strokeWidth={2.2} color="#8E8E93" />
                    </button>
                </div>
            ) : replyTo ? (
                <div className="context-bar">
                    <span className="ctx-icon">
                        <Reply width={17} height={17} strokeWidth={2} color="#007AFF" />
                    </span>
                    <span className="ctx-body">
                        <span className="ctx-title">
                            {replyTo.senderId === currentUid
                                ? "Replying to yourself"
                                : `Replying to ${peerName}`}
                        </span>
                        <span className="ctx-text">
                            {replyTo.type === "image"
                                ? "Photo"
                                : replyTo.type === "voice"
                                  ? "Voice message"
                                  : replyTo.type === "video"
                                    ? replyTo.text || "Video"
                                    : replyTo.text}
                        </span>
                    </span>
                    <button
                        type="button"
                        className="ctx-close"
                        onClick={onCancelReply}
                        aria-label="Cancel reply"
                    >
                        <Xmark width={16} height={16} strokeWidth={2.2} color="#8E8E93" />
                    </button>
                </div>
            ) : null}

            <div className="composer">
                {isStorageConfigured ? (
                    <>
                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFile}
                        />
                        <button
                            type="button"
                            onClick={() => fileRef.current?.click()}
                            className="round-btn is-blue"
                            aria-label="Send a photo"
                            disabled={disabled}
                        >
                            <Attachment width={20} height={20} strokeWidth={1.9} color="#007AFF" />
                        </button>
                    </>
                ) : null}

                <textarea
                    ref={areaRef}
                    rows={1}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={editing ? "Edit your message…" : "Message"}
                    className="composer-input"
                    aria-label="Message"
                    disabled={disabled}
                />

                <div className="emoji-wrap" ref={emojiWrapRef}>
                    <button
                        type="button"
                        className={`round-btn is-gray${emojiOpen ? " is-open" : ""}`}
                        aria-label="Emoji picker"
                        onClick={() => setEmojiOpen((open) => !open)}
                        disabled={disabled}
                    >
                        <Emoji
                            width={20}
                            height={20}
                            strokeWidth={1.9}
                            color={emojiOpen ? "#FF9500" : "#8E8E93"}
                        />
                    </button>
                    {emojiOpen ? (
                        <div className="emoji-pop scrollbar-thin">
                            {EMOJI_PALETTE.map((emoji) => (
                                <button
                                    key={emoji}
                                    type="button"
                                    className="emoji-cell"
                                    onClick={() => insertEmoji(emoji)}
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    ) : null}
                </div>

                <button
                    type="button"
                    onClick={submit}
                    disabled={!canSend}
                    className={`send-btn${canSend ? " is-active" : ""}`}
                    aria-label={editing ? "Save changes" : "Send message"}
                >
                    {editing ? (
                        <Check width={20} height={20} strokeWidth={2.5} color="#ffffff" />
                    ) : (
                        <SendDiagonal width={19} height={19} strokeWidth={2.1} color="#ffffff" />
                    )}
                </button>
            </div>

            {overLimit ? (
                <p className="mt-1 text-right text-[11px] font-medium text-danger">
                    {value.length} / {limits.messageMaxLength} characters
                </p>
            ) : null}
        </div>
    );
}
