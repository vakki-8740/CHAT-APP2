import { useId } from "react";
import { ShieldCheck } from "lucide-react";
import { cn } from "../utils/cn";
import { branding } from "../config/app";

/**
 * BrandMark — CHAT-main-project green Live Chat squircle mark by default,
 * with discreet "youtube" mode for LockPage and "admin" mode for Admin Vault.
 */
export function BrandMark({
    size = 34,
    className,
    markClassName,
    withName = false,
    name = branding.name,
    subtitle = "",
    variant = "chat",
    logoSrc = ""
}) {
    const gradId = useId();
    const radius = Math.max(8, Math.round(size * 0.28));

    const mark =
        variant === "youtube" || logoSrc ? (
            <span
                className={cn(
                    "flex shrink-0 items-center justify-center overflow-hidden bg-card shadow-sm",
                    !withName && className,
                    markClassName
                )}
                style={{ width: size, height: size, borderRadius: radius }}
                aria-hidden="true"
            >
                <img
                    src={logoSrc || "/logo-mark.svg"}
                    alt=""
                    className="size-full object-cover"
                />
            </span>
        ) : variant === "admin" ? (
            <span
                className={cn(
                    "flex shrink-0 items-center justify-center text-white",
                    !withName && className,
                    markClassName
                )}
                style={{
                    width: size,
                    height: size,
                    borderRadius: radius,
                    background: "linear-gradient(160deg, #0a84ff 0%, #5ac8fa 100%)",
                    boxShadow: "0 8px 20px rgba(0, 122, 255, 0.28)"
                }}
                aria-hidden="true"
            >
                <ShieldCheck
                    style={{ width: size * 0.54, height: size * 0.54 }}
                    strokeWidth={2}
                />
            </span>
        ) : (
            <span
                className={cn("brand-mark shrink-0", !withName && className, markClassName)}
                style={{ width: size, height: size, borderRadius: radius }}
                role="img"
                aria-label={name}
            >
                <svg viewBox="0 0 48 48" width={size} height={size} fill="none" aria-hidden="true">
                    <defs>
                        <linearGradient
                            id={gradId}
                            x1="7"
                            y1="3"
                            x2="42"
                            y2="46"
                            gradientUnits="userSpaceOnUse"
                        >
                            <stop stopColor="#4ADE80" />
                            <stop offset="1" stopColor="#15803D" />
                        </linearGradient>
                    </defs>
                    <rect width="48" height="48" rx="13.5" fill={`url(#${gradId})`} />
                    <g transform="translate(12 12)">
                        <path
                            d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 13.8214 2.48697 15.5291 3.33782 17L2.5 21.5L7 20.6622C8.47087 21.513 10.1786 22 12 22Z"
                            stroke="#ffffff"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <circle cx="12" cy="12" r="2.15" fill="#ffffff" />
                    </g>
                </svg>
            </span>
        );

    if (!withName) return mark;

    return (
        <span className={cn("inline-flex items-center gap-2.5", className)}>
            {mark}
            <span className="min-w-0">
                <span className="block truncate text-[16px] font-semibold tracking-[-0.015em] leading-tight text-ink">
                    {name}
                </span>
                {subtitle ? (
                    <span className="block truncate text-[12px] font-normal text-muted">
                        {subtitle}
                    </span>
                ) : null}
            </span>
        </span>
    );
}
