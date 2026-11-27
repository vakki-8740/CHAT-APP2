import { useEffect, useState } from "react";
import { cn } from "../utils/cn";
import { initialsFrom } from "../utils/format";

const TONES = ["tone-1", "tone-2", "tone-3", "tone-4", "tone-5", "tone-6"];

const SIZES = {
    xs: "size-7 text-[10.5px]",
    sm: "size-10 text-[13.5px]",
    md: "size-11 text-[14.5px]",
    lg: "size-16 text-lg",
    xl: "size-24 text-2xl"
};

function toneFor(seed) {
    const value = String(seed || "");
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
        hash = (hash * 31 + value.charCodeAt(index)) % 997;
    }
    return TONES[hash % TONES.length];
}

export function Avatar({ name, src, uid, size = "md", online = false, className }) {
    const [failed, setFailed] = useState(false);

    useEffect(() => setFailed(false), [src]);

    const showImage = Boolean(src) && !failed;

    return (
        <span className={cn("relative inline-flex shrink-0", className)}>
            <span
                className={cn(
                    "avatar flex items-center justify-center overflow-hidden rounded-full font-semibold tracking-[0.01em] text-white select-none",
                    SIZES[size] || SIZES.md,
                    showImage ? "!bg-fill !shadow-none" : toneFor(uid || name)
                )}
                aria-hidden="true"
            >
                {showImage ? (
                    <img
                        src={src}
                        alt=""
                        className="size-full object-cover"
                        loading="lazy"
                        onError={() => setFailed(true)}
                    />
                ) : (
                    initialsFrom(name)
                )}
            </span>
            {online ? (
                <span
                    className="avatar-dot"
                    style={
                        size === "xs"
                            ? { width: 9, height: 9, right: -1, bottom: -1 }
                            : undefined
                    }
                />
            ) : null}
        </span>
    );
}
