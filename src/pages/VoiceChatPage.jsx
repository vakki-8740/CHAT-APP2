import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, NavArrowDown, Xmark } from "iconoir-react";
import { Mic, Paperclip } from "lucide-react";
import { Avatar } from "../components/Avatar";
import { ChatBubble } from "../components/ChatBubble";
import { DayDivider } from "../components/DayDivider";
import { CallButton } from "../components/CallButton";
import { ThemeToggle } from "../components/ThemeToggle";
import { VoiceRecorder } from "../components/VoiceRecorder";
import { MessageMenu } from "../components/MessageMenu";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { Spinner } from "../components/LoadingScreen";
import { ErrorState } from "../components/ErrorState";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useThread } from "../hooks/useThread";
import { voiceService } from "../services/voiceService";
import { makeChatId } from "../services/chatService";
import { userService, isOnline } from "../services/userService";
import { storageStatus, uploadFile } from "../services/storageAdapter";
import { validateFile } from "../utils/validation";
import { toggleUserReaction } from "../utils/emoji";
import { toDate } from "../utils/format";
import { getAudioDuration } from "../utils/files";
import { limits } from "../config/app";
import { cn } from "../utils/cn";

export default function VoiceChatPage() {
    const { uid: peerUid } = useParams();
    const { uid, profile } = useAuth();
    const navigate = useNavigate();
    const toast = useToast();

    const [peer, setPeer] = useState(null);
    const [peerError, setPeerError] = useState("");
    const {
        chat,
        messages,
        loading,
        error,
        retry,
        applyReactionPatch,
        clearReactionPatch
    } = useThread(voiceService, uid, peerUid);

    const [replyTo, setReplyTo] = useState(null);
    const [menuMessage, setMenuMessage] = useState(null);
    const [confirm, setConfirm] = useState(null);
    const [confirmBusy, setConfirmBusy] = useState(false);
    const [pending, setPending] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [voiceActive, setVoiceActive] = useState(false);
    const [nearBottom, setNearBottom] = useState(true);

    const fileRef = useRef(null);
    const scrollRef = useRef(null);
    const bottomRef = useRef(null);
    const previousCount = useRef(0);

    const hasChat = Boolean(chat);
    const latestMessageId = chat?.lastMessage?.id || "";
    const latestSenderId = chat?.lastMessage?.senderId || "";
    const peerReadAt = toDate(chat?.reads?.[peerUid]);

    useEffect(() => {
        if (peerUid === uid) navigate("/voice", { replace: true });
    }, [peerUid, uid, navigate]);

    useEffect(() => {
        setPending([]);
        setReplyTo(null);
        setMenuMessage(null);
        setConfirm(null);
        setVoiceActive(false);
        setNearBottom(true);
        previousCount.current = 0;
    }, [peerUid]);

    useEffect(() => {
        if (!peerUid) return undefined;
        setPeer(null);
        setPeerError("");
        return userService.subscribeProfile(peerUid, setPeer, (nextError) =>
            setPeerError(nextError.message)
        );
    }, [peerUid]);

    useEffect(() => {
        if (!uid || !peerUid || !hasChat || !latestMessageId) return undefined;
        if (latestSenderId === uid) return undefined;

        const markRead = () => {
            if (document.visibilityState !== "visible") return;
            voiceService.markRead({ uid, otherUid: peerUid });
        };

        markRead();
        document.addEventListener("visibilitychange", markRead);
        window.addEventListener("focus", markRead);
        return () => {
            document.removeEventListener("visibilitychange", markRead);
            window.removeEventListener("focus", markRead);
        };
    }, [uid, peerUid, hasChat, latestMessageId, latestSenderId]);

    useEffect(() => {
        setPending((list) => {
            const keep = list.filter(
                (item) =>
                    !messages.some(
                        (message) => message.id === item.id && !message.pending
                    )
            );
            for (const item of list) {
                if (!keep.includes(item) && item._localUrl?.startsWith("blob:")) {
                    URL.revokeObjectURL(item._localUrl);
                }
            }
            return keep;
        });
    }, [messages]);

    useEffect(() => {
        if (loading) return;
        const total = messages.length + pending.length;
        if (total !== previousCount.current) {
            const initial = previousCount.current === 0;
            if (initial || nearBottom) {
                bottomRef.current?.scrollIntoView({
                    block: "end",
                    behavior: initial ? "auto" : "smooth"
                });
            }
            previousCount.current = total;
        }
    }, [messages.length, pending.length, loading, nearBottom]);

    const handleScroll = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        setNearBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 140);
    }, []);

    const scrollToMessage = useCallback((id) => {
        if (!id) return;
        const target = document.getElementById(`msg-${id}`);
        if (!target) return;
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        const bubble = target.querySelector(".bubble");
        if (bubble) {
            bubble.classList.remove("is-flash");
            void bubble.offsetWidth;
            bubble.classList.add("is-flash");
            window.setTimeout(() => bubble.classList.remove("is-flash"), 1200);
        }
    }, []);

    const visibleMessages = useMemo(
        () =>
            messages.filter(
                (message) =>
                    !(Array.isArray(message.hiddenFor) && message.hiddenFor.includes(uid)) &&
                    !pending.some((item) => item.id === message.id)
            ),
        [messages, uid, pending]
    );

    const combined = useMemo(() => {
        const list = [...visibleMessages];
        for (const item of pending) {
            if (!list.some((message) => message.id === item.id)) list.push(item);
        }
        return list;
    }, [visibleMessages, pending]);

    function resolveName(id) {
        if (id === uid) return profile?.displayName || "You";
        return peer?.displayName || "User";
    }

    async function sendVoice({ file, duration, messageId, localUrl }) {
        const status = storageStatus();
        if (!status.configured) {
            toast.error(status.message);
            return;
        }
        if (Number(duration) > limits.voiceMaxSeconds + 0.5) {
            toast.error("Voice notes can be up to 5 minutes.");
            return;
        }

        const id = messageId || voiceService.newMessageId(uid, peerUid);
        const local = localUrl || URL.createObjectURL(file);
        const message = {
            id,
            senderId: uid,
            type: "voice",
            text: "",
            audioUrl: local,
            duration: Number(duration) || 0,
            replyTo: replyTo || null,
            createdAt: new Date()
        };
        setReplyTo(null);
        setPending((list) => [
            ...list.filter((item) => item.id !== id),
            { ...message, status: "uploading", _file: file, _localUrl: local }
        ]);
        setUploading(true);

        try {
            let audioUrl = local;
            if (file) {
                const uploaded = await uploadFile(file, {
                    folder: `voiceNotes/${makeChatId(uid, peerUid)}`
                });
                audioUrl = uploaded.url;
            }
            setPending((list) =>
                list.map((item) =>
                    item.id === id ? { ...item, audioUrl, status: "sending" } : item
                )
            );
            await voiceService.sendMessage({
                uid,
                otherUid: peerUid,
                messageId: id,
                type: "voice",
                audioUrl,
                duration: message.duration,
                replyTo: message.replyTo,
                chatExists: Boolean(chat)
            });
            setPending((list) =>
                list.map((item) => (item.id === id ? { ...item, status: "sent" } : item))
            );
        } catch (nextError) {
            setPending((list) =>
                list.map((item) =>
                    item.id === id
                        ? { ...item, status: "failed", error: nextError.message }
                        : item
                )
            );
            toast.error(nextError.message || "Could not send the voice note.");
        } finally {
            setUploading(false);
        }
    }

    async function handleAudioFile(file) {
        const validation = validateFile(file, "audio");
        if (validation) {
            toast.error(validation);
            return;
        }
        const duration = await getAudioDuration(file);
        if (!duration) {
            toast.error("Could not read the audio length.");
            return;
        }
        if (duration > limits.voiceMaxSeconds + 0.5) {
            toast.error("Voice notes can be up to 5 minutes.");
            return;
        }
        await sendVoice({ file, duration });
    }

    async function handleReact(message, emoji) {
        if (!message) return;
        const toggled = toggleUserReaction(message.reactions, uid, emoji);
        if (!toggled.ok) {
            toast.error("You can add up to 5 different reactions to one message.");
            return;
        }

        applyReactionPatch(message.id, uid, toggled.reactionMap);
        setMenuMessage((current) =>
            current?.id === message.id
                ? { ...current, reactions: toggled.reactionMap }
                : current
        );

        try {
            await voiceService.react({ uid, otherUid: peerUid, messageId: message.id, emoji });
        } catch (nextError) {
            clearReactionPatch(message.id);
            setMenuMessage((current) =>
                current?.id === message.id
                    ? { ...current, reactions: message.reactions || {} }
                    : current
            );
            toast.error(nextError.message);
        }
    }

    function handleReply(message) {
        setMenuMessage(null);
        setReplyTo(message);
    }

    async function handleDelete() {
        if (!confirm) return;
        setConfirmBusy(true);
        try {
            if (confirm.scope === "permanent") {
                await voiceService.deletePermanently({
                    uid,
                    otherUid: peerUid,
                    messageId: confirm.message.id
                });
                toast.success("Deleted permanently.");
            } else if (confirm.scope === "everyone") {
                await voiceService.deleteForEveryone({
                    uid,
                    otherUid: peerUid,
                    messageId: confirm.message.id
                });
                toast.success("Deleted for everyone.");
            } else {
                await voiceService.deleteForMe({
                    uid,
                    otherUid: peerUid,
                    messageId: confirm.message.id
                });
                toast.success("Deleted for you.");
            }
            setConfirm(null);
        } catch (nextError) {
            toast.error(nextError.message);
        } finally {
            setConfirmBusy(false);
        }
    }

    if (error) {
        return (
            <div className="app-shell">
                <div className="chat-card">
                    <VoiceHeader peer={peer} online={false} subtitle="Voice Pack" />
                    <div className="flex flex-1 items-center justify-center">
                        <ErrorState
                            title="Could not open this Voice Pack chat"
                            message={error}
                            onRetry={retry}
                            retryLabel="Try again"
                        />
                    </div>
                </div>
            </div>
        );
    }

    const online = isOnline(peer);

    return (
        <div className="app-shell">
            <div className="chat-card relative">
                <VoiceHeader
                    peer={peer}
                    online={online}
                    subtitle={
                        peerError
                            ? "Profile unavailable"
                            : peer
                              ? "Voice messages only"
                              : "Loading…"
                    }
                />

                <div className="list-wrap">
                    <div
                        ref={scrollRef}
                        onScroll={handleScroll}
                        className="message-scroll scrollbar-thin"
                    >
                        <div className="message-inner">
                        {loading ? (
                            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
                                <Spinner className="size-4 text-accent" /> Loading voice notes…
                            </div>
                        ) : combined.length === 0 ? (
                            <div className="empty-state py-16">
                                <span className="empty-icon">
                                    <Mic className="size-6" strokeWidth={1.8} />
                                </span>
                                <p className="empty-title">
                                    No voice notes yet with {peer?.displayName || "this user"}
                                </p>
                                <p className="empty-text mt-1">
                                    Tap Record to leave a voice message, or attach an audio file.
                                </p>
                            </div>
                        ) : (
                            combined.map((message, index) => {
                                const previous = combined[index - 1];
                                const next = combined[index + 1];
                                const currentDay = toDate(message.createdAt)?.toDateString();
                                const previousDay = toDate(previous?.createdAt)?.toDateString();
                                const nextDay = toDate(next?.createdAt)?.toDateString();
                                const showDay = index === 0 || currentDay !== previousDay;

                                const isFirstInGroup =
                                    showDay ||
                                    !previous ||
                                    previous.senderId !== message.senderId;
                                const isLastInGroup =
                                    !next ||
                                    currentDay !== nextDay ||
                                    next.senderId !== message.senderId;

                                const messageDate = toDate(message.createdAt);
                                const seen =
                                    !message.status &&
                                    Boolean(peerReadAt) &&
                                    Boolean(messageDate) &&
                                    messageDate <= peerReadAt;

                                return (
                                    <div key={message.id}>
                                        {showDay ? (
                                            <DayDivider value={message.createdAt} />
                                        ) : null}
                                        <ChatBubble
                                            message={message}
                                            mine={message.senderId === uid}
                                            currentUid={uid}
                                            resolveName={resolveName}
                                            seen={seen}
                                            isFirstInGroup={isFirstInGroup}
                                            isLastInGroup={isLastInGroup}
                                            onMenu={setMenuMessage}
                                            onQuoteClick={scrollToMessage}
                                            onRetry={(item) =>
                                                sendVoice({
                                                    file: item._file,
                                                    duration: item.duration,
                                                    messageId: item.id,
                                                    localUrl: item._localUrl
                                                })
                                            }
                                            onReact={(emoji) => handleReact(message, emoji)}
                                        />
                                    </div>
                                );
                            })
                        )}
                        <div ref={bottomRef} className="h-1" />
                    </div>
                </div>

                {!nearBottom ? (
                    <button
                        type="button"
                        onClick={() =>
                            bottomRef.current?.scrollIntoView({ block: "end", behavior: "smooth" })
                        }
                        className="scroll-fab"
                        aria-label="Scroll to latest messages"
                    >
                        <NavArrowDown width={18} height={18} strokeWidth={2.2} color="#007AFF" />
                    </button>
                ) : null}
                </div>

                <div className="composer-shell">
                    {replyTo ? (
                        <div className="context-bar">
                            <span className="ctx-icon">
                                <Mic className="size-4 text-accent" />
                            </span>
                            <span className="ctx-body">
                                <span className="ctx-title">
                                    Replying to{" "}
                                    {replyTo.senderId === uid
                                        ? "yourself"
                                        : peer?.displayName || "this user"}
                                </span>
                                <span className="ctx-text">Voice message</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => setReplyTo(null)}
                                className="ctx-close"
                                aria-label="Cancel reply"
                            >
                                <Xmark width={16} height={16} strokeWidth={2.2} color="#8E8E93" />
                            </button>
                        </div>
                    ) : null}

                    {uploading ? (
                        <div className="mb-2 flex items-center gap-2 rounded-[14px] border border-[var(--hairline)] bg-[var(--fill-2)] px-3 py-2 text-xs font-medium text-muted">
                            <Spinner className="size-4 text-accent" />
                            Uploading voice note…
                        </div>
                    ) : null}

                    <input
                        ref={fileRef}
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            event.target.value = "";
                            if (file) handleAudioFile(file);
                        }}
                    />

                    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-2">
                        <button
                            type="button"
                            onClick={() => fileRef.current?.click()}
                            disabled={uploading || voiceActive}
                            className={cn(
                                "flex h-11 items-center justify-center gap-1.5 rounded-[14px] border border-[var(--hairline)] bg-[var(--fill-2)] px-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-40 sm:gap-2 sm:px-3 sm:text-sm",
                                voiceActive ? "hidden" : ""
                            )}
                            aria-label="Attach an audio file"
                        >
                            <Paperclip className="size-[18px]" />
                            Audio file
                        </button>
                        <VoiceRecorder
                            key={peerUid}
                            className={voiceActive ? "col-span-2" : ""}
                            disabled={uploading}
                            onActiveChange={setVoiceActive}
                            onRecorded={({ file, duration, limitReached }) => {
                                if (limitReached) toast.info("5-minute limit reached.");
                                sendVoice({ file, duration });
                            }}
                        />
                    </div>
                    <p className="mt-1.5 text-center text-[10.5px] font-medium text-muted">
                        Up to 5:00 per voice note
                    </p>
                </div>

                <MessageMenu
                    message={menuMessage}
                    mine={menuMessage?.senderId === uid}
                    currentUid={uid}
                    onClose={() => setMenuMessage(null)}
                    onReply={() => handleReply(menuMessage)}
                    onEdit={() => setMenuMessage(null)}
                    onCopy={() => setMenuMessage(null)}
                    onReact={(emoji) => handleReact(menuMessage, emoji)}
                    onDeleteForMe={() => {
                        setMenuMessage(null);
                        setConfirm({ message: menuMessage, scope: "me" });
                    }}
                    onDeleteForEveryone={() => {
                        setMenuMessage(null);
                        setConfirm({ message: menuMessage, scope: "everyone" });
                    }}
                    onDeletePermanently={() => {
                        setMenuMessage(null);
                        setConfirm({ message: menuMessage, scope: "permanent" });
                    }}
                />

                <ConfirmDialog
                    open={Boolean(confirm)}
                    title={
                        confirm?.scope === "permanent"
                            ? "Delete permanently?"
                            : confirm?.scope === "everyone"
                              ? "Delete for everyone?"
                              : "Delete voice note?"
                    }
                    description={
                        confirm?.scope === "permanent"
                            ? "This deleted voice note will be removed from both chats with no trace."
                            : confirm?.scope === "everyone"
                              ? `This voice note will be removed for you and ${
                                    peer?.displayName || "the other person"
                                }. This cannot be undone.`
                              : "This voice note will be removed only from your view."
                    }
                    confirmLabel={
                        confirm?.scope === "permanent"
                            ? "Delete permanently"
                            : confirm?.scope === "everyone"
                              ? "Delete for everyone"
                              : "Delete for me"
                    }
                    busy={confirmBusy}
                    onConfirm={handleDelete}
                    onCancel={() => setConfirm(null)}
                />
            </div>
        </div>
    );
}

function VoiceHeader({ peer, online, subtitle }) {
    return (
        <header className="chat-header">
            <Link to="/voice" className="header-back" aria-label="Back to Voice Pack">
                <ArrowLeft width={22} height={22} strokeWidth={2} color="#007AFF" />
            </Link>

            <div className="header-person">
                <Avatar
                    name={peer?.displayName}
                    src={peer?.photoURL}
                    uid={peer?.uid}
                    size="sm"
                    online={online}
                />
                <div className="header-text">
                    <h1 className="header-name">{peer?.displayName || "Voice Pack"}</h1>
                    <p className={`header-status${online ? " is-online" : ""}`}>
                        {online ? <span className="online-dot" /> : null}
                        <span className="truncate">{subtitle}</span>
                    </p>
                </div>
            </div>

            <div className="header-actions">
                <CallButton peer={peer} />
                <ThemeToggle />
            </div>
        </header>
    );
}
