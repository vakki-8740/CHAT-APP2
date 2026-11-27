import { Link } from "react-router-dom";
import { ArrowLeft } from "iconoir-react";
import { BrandMark } from "./BrandMark";
import { cn } from "../utils/cn";

export function AppHeader({
    brand = false,
    title,
    subtitle,
    backTo,
    onBack,
    actions,
    className
}) {
    return (
        <header
            className={cn(
                "chat-header sticky top-0 z-30",
                brand ? "admin-top" : "px-3.5",
                className
            )}
        >
            {backTo ? (
                <Link to={backTo} className="header-back" aria-label="Back">
                    <ArrowLeft width={22} height={22} strokeWidth={2} color="#007AFF" />
                </Link>
            ) : onBack ? (
                <button type="button" onClick={onBack} className="header-back" aria-label="Back">
                    <ArrowLeft width={22} height={22} strokeWidth={2} color="#007AFF" />
                </button>
            ) : brand ? (
                <BrandMark size={38} withName subtitle={subtitle} />
            ) : null}

            {!brand && (title || subtitle) ? (
                <div className="header-text min-w-0 flex-1 px-1">
                    <h1 className="header-name">{title}</h1>
                    {subtitle ? <p className="header-status">{subtitle}</p> : null}
                </div>
            ) : (
                <span className="flex-1" />
            )}

            {actions ? <div className="header-actions">{actions}</div> : null}
        </header>
    );
}
