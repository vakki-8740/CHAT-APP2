import { useMemo, useState } from "react";
import { Mic, SearchX } from "lucide-react";
import { AppHeader } from "../components/AppHeader";
import { ThemeToggle } from "../components/ThemeToggle";
import { SearchBar } from "../components/SearchBar";
import { UserRow } from "../components/UserRow";
import { ListSkeleton } from "../components/LoadingScreen";
import { EmptyState } from "../components/EmptyState";
import { ErrorState } from "../components/ErrorState";
import { useAuth } from "../context/AuthContext";
import { useDirectory } from "../hooks/useDirectory";
import { voiceService } from "../services/voiceService";

export default function VoicePackPage() {
    const { uid } = useAuth();
    const { users, loading, error, reload } = useDirectory(voiceService, uid);
    const [query, setQuery] = useState("");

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
            <AppHeader brand subtitle="Voice notes · separate from chats" actions={<ThemeToggle />} />

            <div className="inbox-head flex items-baseline justify-between gap-2 pt-3 sm:pt-4">
                <h1 className="inbox-title">Voice Pack</h1>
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
                    placeholder="Search people for voice notes"
                />
            </div>

            <div className="inbox-body">
                {loading ? (
                    <ListSkeleton rows={7} />
                ) : error ? (
                    <ErrorState title="Could not load Voice Pack" message={error} onRetry={reload} />
                ) : users.length === 0 ? (
                    <EmptyState
                        icon={Mic}
                        title="No one to talk to yet"
                        description="Voice Pack lists every registered user. As soon as someone joins, you can send them a voice note."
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
                                to={`/voice/${user.uid}`}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
