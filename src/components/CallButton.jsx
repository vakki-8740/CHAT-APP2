import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Phone, Video, X } from "lucide-react";
import { Spinner } from "./LoadingScreen";
import { Avatar } from "./Avatar";
import { useCall } from "../context/CallContext";
import { cn } from "../utils/cn";

const OPTIONS = [
    {
        type: "voice",
        icon: Phone,
        title: "Voice call",
        description: "Clear audio, lower data use"
    },
    {
        type: "video",
        icon: Video,
        title: "Video call",
        description: "Camera and microphone"
    }
];

export function CallButton({ peer, className }) {
    const { startCall, activeCall, incomingCall } = useCall();
    const [open, setOpen] = useState(false);
    const [type, setType] = useState("voice");
    const [busy, setBusy] = useState(false);

    const unavailable = !peer || Boolean(activeCall) || Boolean(incomingCall);

    useEffect(() => {
        if (activeCall || incomingCall) setOpen(false);
    }, [activeCall, incomingCall]);

    async function handleStart() {
        if (!peer || busy) return;
        setBusy(true);
        const started = await startCall(peer, type);
        setBusy(false);
        if (started) setOpen(false);
    }

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                disabled={unavailable}
                className={cn(
                    "icon-btn is-blue text-accent disabled:opacity-40",
                    className
                )}
                aria-label={`Call ${peer?.displayName || "this user"}`}
                title="Voice or video call"
            >
                <Phone className="size-[19px]" strokeWidth={2} />
            </button>

            {open
                ? createPortal(
                      <div
                          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/35 px-3 pb-3 backdrop-blur-[1px] sm:items-center sm:p-4"
                          role="dialog"
                          aria-modal="true"
                          aria-label="Start a call"
                          onMouseDown={() => !busy && setOpen(false)}
                      >
                          <div
                              className="animate-fade-in w-full max-w-sm rounded-[22px] border border-[var(--hairline)] bg-card p-5 shadow-sheet"
                              onMouseDown={(event) => event.stopPropagation()}
                          >
                              <div className="flex items-start gap-3">
                                  <Avatar
                                      name={peer?.displayName}
                                      src={peer?.photoURL}
                                      uid={peer?.uid}
                                      size="md"
                                  />
                                  <div className="min-w-0 flex-1">
                                      <h2 className="truncate text-[16px] font-semibold tracking-[-0.015em]">
                                          Call {peer?.displayName || "user"}
                                      </h2>
                                      <p className="text-[12.5px] text-muted">
                                          Choose a call type, then start the call.
                                      </p>
                                  </div>
                                  <button
                                      type="button"
                                      onClick={() => setOpen(false)}
                                      disabled={busy}
                                      className="flex size-8 items-center justify-center rounded-full bg-fill text-muted hover:text-ink"
                                      aria-label="Close"
                                  >
                                      <X className="size-4" />
                                  </button>
                              </div>

                              <div className="mt-4 grid grid-cols-2 gap-2.5">
                                  {OPTIONS.map((option) => {
                                      const Icon = option.icon;
                                      const selected = type === option.type;
                                      return (
                                          <button
                                              key={option.type}
                                              type="button"
                                              onClick={() => setType(option.type)}
                                              disabled={busy}
                                              aria-pressed={selected}
                                              className={cn(
                                                  "relative rounded-[16px] border p-3.5 text-left transition-all",
                                                  selected
                                                      ? "border-accent bg-accent-soft"
                                                      : "border-[var(--hairline)] bg-[var(--fill-2)] hover:border-accent/50"
                                              )}
                                          >
                                              <span
                                                  className={cn(
                                                      "flex size-9 items-center justify-center rounded-full",
                                                      selected
                                                          ? "bg-accent text-white"
                                                          : "bg-card text-muted"
                                                  )}
                                              >
                                                  <Icon className="size-4" />
                                              </span>
                                              <span className="mt-2.5 block text-sm font-semibold">
                                                  {option.title}
                                              </span>
                                              <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                                                  {option.description}
                                              </span>
                                              {selected ? (
                                                  <CheckCircle2 className="absolute right-2.5 top-2.5 size-4 text-accent" />
                                              ) : null}
                                          </button>
                                      );
                                  })}
                              </div>

                              <button
                                  type="button"
                                  onClick={handleStart}
                                  disabled={busy}
                                  className="primary-btn is-ready mt-4"
                              >
                                  {busy ? (
                                      <Spinner className="size-4" />
                                  ) : type === "video" ? (
                                      <Video className="size-4" />
                                  ) : (
                                      <Phone className="size-4" />
                                  )}
                                  <span>
                                      {busy
                                          ? "Starting…"
                                          : type === "video"
                                            ? "Start video call"
                                            : "Start voice call"}
                                  </span>
                              </button>
                          </div>
                      </div>,
                      document.body
                  )
                : null}
        </>
    );
}
