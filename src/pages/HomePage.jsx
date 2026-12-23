import { useEffect, useMemo, useState } from "react";
import { Bell, SearchX, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useNotificationHistory } from "../hooks/useNotificationHistory";
import { AppHeader } from "../components/AppHeader";
import { ThemeToggle } from "../components/ThemeToggle";
import { SearchBar } from "../components/SearchBar";
import { UserRow } from "../components/UserRow";
import { ListSkeleton } from "../components/LoadingScreen";
import { EmptyState } from "../components/EmptyState";
import { ErrorState } from "../components/ErrorState";
import { MissedMessagesPopup } from "../components/MissedMessagesPopup";
import { useAuth } from "../context/AuthContext";
import { useDirectory } from "../hooks/useDirectory";
import { useMissedMessages } from "../hooks/useMissedMessages";
import { chatService } from "../services/chatService";

export default function HomePage() {
    const { uid, profile } = useAuth();
    const { users, loading, error, reload } = useDirectory(chatService, uid);
    const history = useNotificationHistory(uid);
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(id); }, []);
    const [query, setQuery] = useState("");
    // Offline Missed Messages popup. Read-only: it never marks anything as read,
    // so the unread badges and chat behaviour below are untouched.
    const missed = useMissedMessages();

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return users;
        return users.filter((user) => {
            const name = String(user.displayName || "").toLowerCase();
            const mobile = String(user.mobileNumber || "");
            const digits = needle.replace(/\D/g, "");
            return name.includes(needle) || (digits.length > 0 && mobile.includes(digits));
        });
    }, [users, query]);

    return (
        <>
            <AppHeader
                brand
                subtitle={profile?.displayName ? `Hi, ${profile.displayName}` : "Your conversations"}
                actions={<><Link to="/notifications" title="Notifications" aria-label="Notifications" className="relative flex size-10 items-center justify-center rounded-full text-muted hover:bg-accent-soft hover:text-accent"><Bell className="size-5" />{history.length ? <span className="absolute right-2 top-2 size-2 rounded-full bg-accent" aria-hidden="true" /> : null}</Link><ThemeToggle /></>}
            />

            <div className="px-4 pb-2 pt-4">
                <div className="flex items-baseline justify-between gap-2">
                    <h1 className="text-xl font-bold tracking-tight">Messages</h1>
                    {!loading && !error ? (
                        <span className="text-2xs font-medium text-muted">
                            {users.length} {users.length === 1 ? "person" : "people"}
                        </span>
                    ) : null}
                </div>
                <div className="mt-3">
                    <SearchBar
                        value={query}
                        onChange={setQuery}
                        placeholder="Search by name or mobile number"
                    />
                </div>
            </div>

            {loading ? (
                <ListSkeleton rows={7} />
            ) : error ? (
                <ErrorState
                    title="Could not load chats"
                    message={error}
                    onRetry={reload}
                />
            ) : users.length === 0 ? (
                <EmptyState
                    icon={UsersRound}
                    title="No other users yet"
                    description="When another person registers, they will appear here and you can start a private chat."
                />
            ) : filtered.length === 0 ? (
                <EmptyState
                    icon={SearchX}
                    title="No users found"
                    description="Try a different name or mobile number."
                    action={
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setQuery("")}
                        >
                            Clear search
                        </button>
                    }
                />
            ) : (
                <div className="mt-1 divide-y divide-line border-y border-line bg-card">
                    {filtered.map((user) => (
                        <UserRow
                            key={user.uid}
                            user={user}
                            currentUid={uid}
                            now={now}
                            to={`/chat/${user.uid}`}
                        />
                    ))}
                </div>
            )}

            <MissedMessagesPopup
                open={missed.visible}
                groups={missed.groups}
                counts={missed.counts}
                onClose={missed.dismiss}
            />
        </>
    );
}
