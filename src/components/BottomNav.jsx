import { NavLink } from "react-router-dom";
import { Film, Mic, MessageSquareText, UserRound } from "lucide-react";
import { isStorageConfigured } from "../config/env";
import { cn } from "../utils/cn";

const ITEMS = [
    { to: "/", label: "Chats", icon: MessageSquareText, end: true },
    { to: "/voice", label: "Voice", icon: Mic, end: false },
    { to: "/video", label: "Video", icon: Film, end: false },
    { to: "/profile", label: "Profile", icon: UserRound, end: false }
];

export function BottomNav() {
    const items = isStorageConfigured
        ? ITEMS
        : ITEMS.filter((item) => item.to !== "/voice" && item.to !== "/video");

    return (
        <nav
            className="safe-bottom flex-none border-t border-[var(--hairline-soft)] backdrop-blur-md"
            style={{ background: "var(--nav-glass)" }}
            aria-label="Main navigation"
        >
            <div className="flex w-full items-stretch">
                {items.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={end}
                        className={({ isActive }) =>
                            cn(
                                "flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold transition-colors",
                                isActive ? "text-accent" : "text-muted hover:text-ink"
                            )
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <Icon
                                    className={cn("size-[21px]", isActive && "stroke-[2.2]")}
                                    strokeWidth={1.85}
                                />
                                <span>{label}</span>
                            </>
                        )}
                    </NavLink>
                ))}
            </div>
        </nav>
    );
}
