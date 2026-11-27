import { useMemo, useState } from "react";
import { SearchX, UsersRound } from "lucide-react";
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
    const [query, setQuery] = useState("");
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
        <div className="min-h-full bg-card">
            <AppHeader
                brand
                subtitle={profile?.displayName ? `Hi, ${profile.displayName}` : "Your conversations"}
                actions={<ThemeToggle />}
            />

            <div className="inbox-head flex items-baseline justify-between gap-2 pt-3 sm:pt-4">
                <h1 className="inbox-title">Messages</h1>
                {!loading && !error ? (
                    <span className="inbox-sub shrink-0">
                        {users.length} {users.length === 1 ? "person" : "people"}
                    </span>
                ) : null}
            </div>

            <div className="inbox-tools pt-3">
                <SearchBar
                    value={query}
                    onChange={setQuery}
                    placeholder="Search by name or mobile number"
                />
            </div>

            <div className="inbox-body">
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
                    <ul className="user-list">
                        {filtered.map((user) => (
                            <UserRow
                                key={user.uid}
                                user={user}
                                currentUid={uid}
                                to={`/chat/${user.uid}`}
                            />
                        ))}
                    </ul>
                )}
            </div>

            <MissedMessagesPopup
                open={missed.visible}
                groups={missed.groups}
                counts={missed.counts}
                onClose={missed.dismiss}
            />
        </div>
    );
}
