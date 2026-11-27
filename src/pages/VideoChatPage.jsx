import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, NavArrowDown, Xmark } from "iconoir-react";
import { Camera, Film, Send, Upload } from "lucide-react";
import { Avatar } from "../components/Avatar";
import { ChatBubble } from "../components/ChatBubble";
import { DayDivider } from "../components/DayDivider";
import { CallButton } from "../components/CallButton";
import { ThemeToggle } from "../components/ThemeToggle";
import { MessageMenu } from "../components/MessageMenu";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { Spinner } from "../components/LoadingScreen";
import { ErrorState } from "../components/ErrorState";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useThread } from "../hooks/useThread";
import { videoService } from "../services/videoService";
import { makeChatId } from "../services/chatService";
import { userService, isOnline } from "../services/userService";
import { uploadVideoToDrive } from "../services/videoUploadService";
import { validateFile } from "../utils/validation";
import { toggleUserReaction } from "../utils/emoji";
import { extractVideoMetadata, formatBytes } from "../utils/files";
import { formatClock, toDate } from "../utils/format";
import { playSound } from "../utils/sounds";

export default function VideoChatPage() {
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
    } = useThread(videoService, uid, peerUid);

    const [replyTo, setReplyTo] = useState(null);
    const [menuMessage, setMenuMessage] = useState(null);
    const [confirm, setConfirm] = useState(null);
    const [confirmBusy, setConfirmBusy] = useState(false);

    const [stagedVideo, setStagedVideo] = useState(null);
    const [preparingVideo, setPreparingVideo] = useState(false);
    const [caption, setCaption] = useState("");

    const [pending, setPending] = useState([]);
    const [uploadState, setUploadState] = useState(null);
    const [nearBottom, setNearBottom] = useState(true);

    const pickerRef = useRef(null);
    const cameraRef = useRef(null);
    const abortRef = useRef(null);
    const scrollRef = useRef(null);
    const bottomRef = useRef(null);
    const previousCount = useRef(0);

    const hasChat = Boolean(chat);
    const latestMessageId = chat?.lastMessage?.id || "";
    const latestSenderId = chat?.lastMessage?.senderId || "";
    const peerReadAt = toDate(chat?.reads?.[peerUid]);

    useEffect(() => {
        if (peerUid === uid) navigate("/video", { replace: true });
    }, [peerUid, uid, navigate]);

    useEffect(() => {
        setPending([]);
        setReplyTo(null);
        setMenuMessage(null);
        setConfirm(null);
        setStagedVideo(null);
        setCaption("");
        setUploadState(null);
        setNearBottom(true);
        abortRef.current?.abort?.();
        previousCount.current = 0;
    }, [peerUid]);

    useEffect(() => {
        return () => {
            abortRef.current?.abort?.();
        };
    }, []);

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
            videoService.markRead({ uid, otherUid: peerUid });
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

    async function handleSelectVideo(file) {
        const validation = validateFile(file, "video");
        if (validation) {
            toast.error(validation);
            return;
        }
        setPreparingVideo(true);
        try {
            const meta = await extractVideoMetadata(file);
            setStagedVideo({
                file,
                fileName: file.name || "video.mp4",
                fileSize: file.size,
                duration: meta.duration || 0,
                posterUrl: meta.posterUrl || ""
            });
        } finally {
            setPreparingVideo(false);
        }
    }

    async function sendVideo({
        file,
        fileName,
        fileSize,
        duration = 0,
        posterUrl = "",
        text = "",
        messageId = "",
        localUrl = ""
    }) {
        if (!file) return;
        const validation = validateFile(file, "video");
        if (validation) {
            toast.error(validation);
            return;
        }

        const id = messageId || videoService.newMessageId(uid, peerUid);
        const local = localUrl || URL.createObjectURL(file);
        const cleanCaption = String(text || "").trim();
        const replySnapshot = replyTo || null;

        setReplyTo(null);
        setStagedVideo(null);
        setCaption("");

        const optimistic = {
            id,
            senderId: uid,
            type: "video",
            text: cleanCaption,
            videoUrl: local,
            posterUrl,
            fileName: fileName || file.name || "video.mp4",
            fileSize: fileSize || file.size || 0,
            duration: Number(duration) || 0,
            replyTo: replySnapshot,
            createdAt: new Date(),
            status: "uploading",
            uploadProgress: 0,
            _file: file,
            _localUrl: local
        };

        setPending((list) => [
            ...list.filter((item) => item.id !== id),
            optimistic
        ]);

        const controller = new AbortController();
        abortRef.current = controller;
        setUploadState({
            messageId: id,
            percent: 0,
            loaded: 0,
            total: file.size,
            fileName: optimistic.fileName
        });

        try {
            const chatKey = makeChatId(uid, peerUid);
            const uploaded = await uploadVideoToDrive(file, {
                chatKey,
                signal: controller.signal,
                onProgress: ({ percent, loaded, total }) => {
                    setUploadState({
                        messageId: id,
                        percent,
                        loaded,
                        total,
                        fileName: optimistic.fileName
                    });
                    setPending((list) =>
                        list.map((item) =>
                            item.id === id ? { ...item, uploadProgress: percent } : item
                        )
                    );
                }
            });

            setPending((list) =>
                list.map((item) =>
                    item.id === id
                        ? {
                              ...item,
                              videoUrl: uploaded.url,
                              status: "sending",
                              uploadProgress: 100
                          }
                        : item
                )
            );

            await videoService.sendMessage({
                uid,
                otherUid: peerUid,
                messageId: id,
                type: "video",
                text: cleanCaption,
                videoUrl: uploaded.url,
                posterUrl,
                fileName: optimistic.fileName,
                fileSize: uploaded.size || optimistic.fileSize,
                driveFileId: uploaded.driveFileId || "",
                duration: optimistic.duration,
                replyTo: replySnapshot,
                chatExists: Boolean(chat)
            });

            playSound("messageSent");
            setPending((list) =>
                list.map((item) => (item.id === id ? { ...item, status: "sent" } : item))
            );
        } catch (nextError) {
            if (nextError?.code === "storage/cancelled") {
                setPending((list) => list.filter((item) => item.id !== id));
                if (local.startsWith("blob:")) URL.revokeObjectURL(local);
                toast.info("Video upload cancelled.");
            } else {
                setPending((list) =>
                    list.map((item) =>
                        item.id === id
                            ? { ...item, status: "failed", error: nextError.message }
                            : item
                    )
                );
                toast.error(nextError.message || "Could not send video.");
            }
        } finally {
            abortRef.current = null;
            setUploadState(null);
        }
    }

    function cancelActiveUpload() {
        abortRef.current?.abort?.();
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
            await videoService.react({ uid, otherUid: peerUid, messageId: message.id, emoji });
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
                await videoService.deletePermanently({
                    uid,
                    otherUid: peerUid,
                    messageId: confirm.message.id
                });
                toast.success("Removed from chat.");
            } else if (confirm.scope === "everyone") {
                await videoService.deleteForEveryone({
                    uid,
                    otherUid: peerUid,
                    messageId: confirm.message.id
                });
                toast.success("Deleted for everyone.");
            } else {
                await videoService.deleteForMe({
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
        const friendly = /permission/i.test(error)
            ? "Firestore rules need to be updated for Video Pack. Open Admin Panel → Copy Firestore Rules and Publish in Firebase Console."
            : error;
        return (
            <div className="app-shell">
                <div className="chat-card">
                    <VideoHeader peer={peer} online={false} subtitle="Video Pack" />
                    <div className="flex flex-1 items-center justify-center">
                        <ErrorState
                            title="Could not open this Video Pack chat"
                            message={friendly}
                            onRetry={retry}
                            retryLabel="Try again"
                        />
                    </div>
                </div>
            </div>
        );
    }

    const isUploading = Boolean(uploadState);
    const online = isOnline(peer);

    return (
        <div className="app-shell">
            <div className="chat-card relative">
                <VideoHeader
                    peer={peer}
                    online={online}
                    subtitle={
                        peerError
                            ? "Profile unavailable"
                            : peer
                              ? "Video Pack · up to 200 MB"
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
                                <Spinner className="size-4 text-accent" /> Loading videos…
                            </div>
                        ) : combined.length === 0 ? (
                            <div className="empty-state py-16">
                                <span className="empty-icon">
                                    <Film className="size-6" strokeWidth={1.8} />
                                </span>
                                <p className="empty-title">
                                    No videos shared yet with {peer?.displayName || "this user"}
                                </p>
                                <p className="empty-text mt-1">
                                    Choose a video from gallery or record one (up to 200 MB). Videos stay permanently playable anytime.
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
                                                sendVideo({
                                                    file: item._file,
                                                    fileName: item.fileName,
                                                    fileSize: item.fileSize,
                                                    duration: item.duration,
                                                    posterUrl: item.posterUrl,
                                                    text: item.text,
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
                                <Film className="size-4 text-accent" />
                            </span>
                            <span className="ctx-body">
                                <span className="ctx-title">
                                    Replying to{" "}
                                    {replyTo.senderId === uid
                                        ? "yourself"
                                        : peer?.displayName || "this user"}
                                </span>
                                <span className="ctx-text">
                                    {replyTo.fileName || replyTo.text || "Video"}
                                </span>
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

                    {uploadState ? (
                        <div className="mb-2 rounded-[16px] border border-[var(--hairline)] bg-[var(--fill-2)] px-3 py-2.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <div className="flex min-w-0 items-center gap-2">
                                    <Spinner className="size-4 shrink-0 text-accent" />
                                    <span className="truncate font-semibold text-ink">
                                        Uploading {uploadState.fileName}
                                    </span>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    <span className="font-bold tabular-nums text-accent">
                                        {uploadState.percent}%
                                    </span>
                                    <button
                                        type="button"
                                        onClick={cancelActiveUpload}
                                        className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-danger hover:bg-[var(--red-tint)]"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
                                <div
                                    className="h-full rounded-full bg-accent transition-all duration-200"
                                    style={{ width: `${Math.max(3, uploadState.percent)}%` }}
                                />
                            </div>
                            <p className="mt-1 text-[10.5px] text-muted tabular-nums">
                                {formatBytes(uploadState.loaded)} / {formatBytes(uploadState.total)}{" "}
                                · Google Drive permanent upload
                            </p>
                        </div>
                    ) : null}

                    {preparingVideo ? (
                        <div className="mb-2 flex items-center gap-2 rounded-[14px] border border-[var(--hairline)] bg-[var(--fill-2)] px-3 py-2 text-xs font-medium text-muted">
                            <Spinner className="size-4 text-accent" />
                            Preparing video preview…
                        </div>
                    ) : null}

                    {stagedVideo && !isUploading ? (
                        <div className="space-y-2 rounded-[16px] border border-accent/35 bg-[var(--fill-2)] p-2.5">
                            <div className="flex items-center gap-2.5">
                                {stagedVideo.posterUrl ? (
                                    <img
                                        src={stagedVideo.posterUrl}
                                        alt=""
                                        className="h-14 w-20 shrink-0 rounded-[10px] bg-black object-cover"
                                    />
                                ) : (
                                    <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
                                        <Film className="size-6" />
                                    </span>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-bold text-ink">
                                        {stagedVideo.fileName}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                                        {formatBytes(stagedVideo.fileSize)} / 200 MB
                                        {stagedVideo.duration > 0
                                            ? ` · ${formatClock(stagedVideo.duration)}`
                                            : ""}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStagedVideo(null);
                                        setCaption("");
                                    }}
                                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-fill text-muted hover:text-ink"
                                    aria-label="Remove selected video"
                                >
                                    <Xmark width={15} height={15} strokeWidth={2.2} />
                                </button>
                            </div>

                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={caption}
                                    onChange={(e) => setCaption(e.target.value)}
                                    maxLength={400}
                                    placeholder="Add a caption (optional)…"
                                    className="input h-10 flex-1 text-sm"
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" && !e.shiftKey) {
                                            e.preventDefault();
                                            sendVideo({
                                                ...stagedVideo,
                                                text: caption
                                            });
                                        }
                                    }}
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        sendVideo({
                                            ...stagedVideo,
                                            text: caption
                                        })
                                    }
                                    className="btn btn-primary h-10 shrink-0 px-4 text-sm"
                                >
                                    <Send className="size-4" /> Send
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <input
                                ref={pickerRef}
                                type="file"
                                accept="video/*,.mp4,.mov,.webm,.mkv,.m4v,.3gp"
                                className="hidden"
                                onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    event.target.value = "";
                                    if (file) handleSelectVideo(file);
                                }}
                            />
                            <input
                                ref={cameraRef}
                                type="file"
                                accept="video/*"
                                capture="environment"
                                className="hidden"
                                onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    event.target.value = "";
                                    if (file) handleSelectVideo(file);
                                }}
                            />

                            <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-2">
                                <button
                                    type="button"
                                    onClick={() => pickerRef.current?.click()}
                                    disabled={isUploading || preparingVideo}
                                    className="flex h-11 items-center justify-center gap-1.5 rounded-[14px] bg-accent px-2.5 text-[13px] font-semibold text-white shadow-[0_6px_16px_rgba(0,122,255,0.24)] transition-opacity hover:opacity-95 disabled:opacity-45 sm:gap-2 sm:px-4 sm:text-sm"
                                >
                                    <Upload className="size-[17px] shrink-0 sm:size-[18px]" />
                                    <span className="truncate">Upload Video</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => cameraRef.current?.click()}
                                    disabled={isUploading || preparingVideo}
                                    className="flex h-11 items-center justify-center gap-1.5 rounded-[14px] border border-[var(--hairline)] bg-[var(--fill-2)] px-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-45 sm:gap-2 sm:px-3 sm:text-sm"
                                >
                                    <Camera className="size-[17px] shrink-0 sm:size-[18px]" />
                                    <span className="truncate">Record</span>
                                </button>
                            </div>
                            <p className="mt-1.5 text-center text-[10.5px] font-medium text-muted">
                                Max 200 MB · MP4, MOV, WebM, MKV · Stored permanently
                            </p>
                        </>
                    )}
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
                              : "Delete video?"
                    }
                    description={
                        confirm?.scope === "permanent"
                            ? "This deleted video placeholder will be removed from both chats."
                            : confirm?.scope === "everyone"
                              ? `This video will be removed for you and ${
                                    peer?.displayName || "the other person"
                                }.`
                              : "This video will be removed only from your view."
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

function VideoHeader({ peer, online, subtitle }) {
    return (
        <header className="chat-header">
            <Link to="/video" className="header-back" aria-label="Back to Video Pack">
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
                    <h1 className="header-name">{peer?.displayName || "Video Pack"}</h1>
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
