import { UsersRound } from "lucide-react";

export function EmptyState({ icon: Icon = UsersRound, title, description, action, compact = false }) {
    return (
        <div className={`empty-state ${compact ? "py-10" : "py-16"}`}>
            <span className="empty-icon">
                <Icon className="size-6" strokeWidth={1.8} />
            </span>
            <h2 className="empty-title">{title}</h2>
            {description ? <p className="empty-text mt-1">{description}</p> : null}
            {action ? <div className="mt-4">{action}</div> : null}
        </div>
    );
}
