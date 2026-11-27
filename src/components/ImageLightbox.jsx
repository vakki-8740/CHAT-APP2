import { useEffect, useState } from "react";
import { Download, Xmark } from "iconoir-react";
import { extensionForMime } from "../utils/files";
import { dataUrlToObjectUrl } from "../utils/media";
import { cn } from "../utils/cn";

function downloadExtension(src) {
    if (typeof src !== "string" || !src.startsWith("data:")) return "jpg";
    const mime = src.slice(5).split(";")[0];
    const ext = extensionForMime(mime);
    return ext === "img" || ext === "bin" ? "jpg" : ext;
}

export function ImageLightbox({ src, onClose }) {
    const [downloadHref, setDownloadHref] = useState("");
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!src) {
            setDownloadHref("");
            setVisible(false);
            return undefined;
        }
        const raf = requestAnimationFrame(() => setVisible(true));
        if (/^https?:\/\//i.test(src)) {
            setDownloadHref(src);
            return () => cancelAnimationFrame(raf);
        }
        if (src.startsWith("data:image/")) {
            const objectUrl = dataUrlToObjectUrl(src);
            setDownloadHref(objectUrl || src);
            return () => {
                cancelAnimationFrame(raf);
                if (objectUrl) URL.revokeObjectURL(objectUrl);
            };
        }
        setDownloadHref("");
        return () => cancelAnimationFrame(raf);
    }, [src]);

    useEffect(() => {
        if (!src) return undefined;
        const onKey = (event) => {
            if (event.key === "Escape") onClose?.();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [src, onClose]);

    if (!src) return null;
    const isHttp = /^https?:\/\//i.test(src);

    return (
        <div
            className={cn("lightbox", visible && "is-on")}
            role="dialog"
            aria-modal="true"
            aria-label="Photo preview"
            onMouseDown={onClose}
        >
            <div className="lb-top" onMouseDown={(event) => event.stopPropagation()}>
                <button
                    type="button"
                    onClick={onClose}
                    className="lb-btn"
                    aria-label="Close image"
                >
                    <Xmark width={18} height={18} strokeWidth={2.2} color="#111" />
                </button>
                {downloadHref ? (
                    <a
                        className="lb-btn"
                        href={downloadHref}
                        download={`photo.${downloadExtension(src)}`}
                        target={isHttp ? "_blank" : undefined}
                        rel={isHttp ? "noreferrer" : undefined}
                        aria-label="Download image"
                    >
                        <Download width={17} height={17} strokeWidth={2} color="#007AFF" />
                    </a>
                ) : null}
            </div>
            <img
                src={src}
                alt="Shared photo preview"
                className="lb-img"
                onMouseDown={(event) => event.stopPropagation()}
            />
        </div>
    );
}
