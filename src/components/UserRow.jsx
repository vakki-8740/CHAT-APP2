import { Link } from "react-router-dom";
import { DoubleCheck } from "iconoir-react";
import { Avatar } from "./Avatar";
import { isOnline } from "../services/userService";
import { formatListTime } from "../utils/format";
import { cn } from "../utils/cn";

function previewText(chat, currentUid, fallbackSubtitle = "") {
    if (!chat?.lastMessage) {
        return fallbackSubtitle || "Tap to start chatting";
    }
    const { lastMessage } = chat;
    if (lastMessage.deletedForEveryone) return "Message deleted";
    const body =
        lastMessage.type === "image"
            ? "📷 Photo"
            : lastMessage.type === "voice"
              ? "🎤 Voice note"
              : lastMessage.type === "video"
                ? `🎬 ${lastMessage.fileName || "Video"}`
                : lastMessage.text || "Message";
    return lastMessage.senderId === currentUid ? `You: ${body}` : body;
}

export function UserRow({ user, to, currentUid, className }) {
    const unread = Number(user.chat?.unread?.[currentUid] || 0);
    const mine = user.chat?.lastMessage?.senderId === currentUid;
    const online = isOnline(user);

    return (
        <li>
            <Link
                to={to}
                className={cn("user-row", unread > 0 && "has-unread", className)}
            >
                <Avatar
                    name={user.displayName}
                    src={user.photoURL}
                    uid={user.uid}
                    size="md"
                    online={online}
                />
                <span className="user-main">
                    <span className="user-line">
                        <span className="user-name">{user.displayName || "User"}</span>
                        <span className="user-time">
                            {formatListTime(user.chat?.lastMessage?.createdAt)}
                        </span>
                    </span>
                    <span className="user-line">
                        <span className="user-preview">
                            {mine ? (
                                <DoubleCheck
                                    width={14}
                                    height={14}
                                    strokeWidth={2}
                                    className="shrink-0 text-accent"
                                />
                            ) : null}
                            <span className="truncate">
                                {previewText(user.chat, currentUid, user.mobileNumber || "")}
                            </span>
                        </span>
                        {unread > 0 ? (
                            <span className="unread-badge">{unread > 99 ? "99+" : unread}</span>
                        ) : null}
                    </span>
                </span>
            </Link>
        </li>
    );
}
