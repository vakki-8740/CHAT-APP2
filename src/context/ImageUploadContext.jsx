import { createContext, useContext, useRef, useState } from "react";
import { X } from "lucide-react";
import { chatService, makeChatId } from "../services/chatService";
import { uploadFile } from "../services/storageAdapter";
import { auth } from "../services/firebase";
import { validateFile } from "../utils/validation";

const Context = createContext(null);
export function useImageUploads() { return useContext(Context); }

export function ImageUploadProvider({ children }) {
    const [jobs, setJobs] = useState([]);
    const serial = useRef(Promise.resolve());
    function patch(id, update) { setJobs((current) => current.map((j) => j.id === id ? { ...j, ...update } : j)); }
    function enqueue({ files, uid, peerUid, replyTo }) {
        if (!files.length) return;
        if (files.length > 20) throw new Error("Select a maximum of 20 photos at once.");
        const invalid = files.map((f) => validateFile(f, "image")).find(Boolean);
        if (invalid) throw new Error(invalid);
        const id = crypto.randomUUID();
        setJobs((current) => [...current, { id, total: files.length, done: 0, failed: 0, current: 0, status: "queued", errors: [] }]);
        serial.current = serial.current.catch(() => {}).then(async () => {
            let done = 0, failed = 0; const errors = [];
            patch(id, { status: "sending" });
            for (const file of files) {
                try {
                    if (auth?.currentUser?.uid !== uid) throw new Error("Account changed or signed out. Sign in and select this photo again.");
                    const { url } = await uploadFile(file, { folder: `chatImages/${makeChatId(uid, peerUid)}`, onProgress: (current) => patch(id, { current }) });
                    if (auth?.currentUser?.uid !== uid) throw new Error("Account changed or signed out. Select this photo again.");
                    await chatService.sendMessage({ uid, otherUid: peerUid, type: "image", imageUrl: url, replyTo });
                    done++;
                } catch (error) { failed++; errors.push(`${file.name}: ${error?.message || "Failed"}`); }
                patch(id, { done, failed, current: 0, errors: [...errors] });
            }
            patch(id, { status: "finished" });
        });
    }
    return <Context.Provider value={{ enqueue }}>{children}
        {jobs.length ? <div className="fixed bottom-20 right-3 z-[60] w-64 space-y-2" aria-live="polite">{jobs.map((job) => <div key={job.id} className="panel p-3 shadow-lg text-xs">
            <div className="flex justify-between gap-2"><strong>Photos · {job.status === "queued" ? "Queued" : job.status === "finished" ? "Finished" : "Sending"}</strong>{job.status === "finished" ? <button type="button" aria-label="Close upload status" onClick={() => setJobs((list) => list.filter((item) => item.id !== job.id))}><X className="size-4" /></button> : null}</div>
            <p className="mt-1">{job.done} sent / {job.total}{job.failed ? ` · ${job.failed} failed` : ""}{job.status === "sending" && job.current ? ` · ${job.current}%` : ""}</p>
            {job.errors.map((error, i) => <p key={i} className="mt-1 break-words text-danger">{error}</p>)}
            {job.failed ? <p className="mt-1 text-muted">Please select failed photos again to retry.</p> : null}
        </div>)}</div> : null}
    </Context.Provider>;
}
