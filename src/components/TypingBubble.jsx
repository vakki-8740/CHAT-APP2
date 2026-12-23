import { Avatar } from "./Avatar";
export function TypingBubble({ peer }) {
    return <div className="typing-arrival mt-3 flex items-end gap-2" role="status" aria-label={`${peer?.displayName || "User"} is typing`}>
        <span className="typing-avatar"><Avatar name={peer?.displayName} src={peer?.photoURL} uid={peer?.uid} size="xs" /></span>
        <span className="relative flex h-9 items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-card px-3 shadow-sm"><span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" /></span>
        <span className="text-[10px] font-medium text-muted">typing</span>
    </div>;
}
