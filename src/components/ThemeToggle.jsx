import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { cn } from "../utils/cn";

export function ThemeToggle({ className = "" }) {
    const { theme, toggleTheme } = useTheme();
    const dark = theme === "dark";

    return (
        <button
            type="button"
            onClick={toggleTheme}
            className={cn(
                "icon-btn is-gray text-muted hover:text-ink",
                className
            )}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            title={dark ? "Light theme" : "Dark theme"}
        >
            {dark ? (
                <Sun className="size-[19px]" strokeWidth={1.9} />
            ) : (
                <Moon className="size-[19px]" strokeWidth={1.9} />
            )}
        </button>
    );
}
