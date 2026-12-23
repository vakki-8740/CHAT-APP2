const PREFIX = "chat-notification-history-v1:";
const EVENT = "chat-notification-history-change";
const LIMIT = 300;
function key(uid) { return PREFIX + uid; }
export function readHistory(uid) {
    if (!uid) return [];
    try {
        const value = JSON.parse(localStorage.getItem(key(uid)) || "[]");
        return Array.isArray(value) ? value.filter((item) => item && typeof item.id === "string") : [];
    } catch { return []; }
}
function write(uid, rows) {
    try {
        localStorage.setItem(key(uid), JSON.stringify(rows.slice(0, LIMIT)));
        window.dispatchEvent(new CustomEvent(EVENT, { detail: uid }));
        return true;
    } catch { return false; }
}
export function addHistory(uid, item) {
    if (!uid || !item?.id || !["status", "chat"].includes(item.category)) return false;
    const rows = readHistory(uid);
    if (rows.some((row) => row.id === item.id)) return false;
    return write(uid, [{ id: String(item.id), category: item.category, title: String(item.title || "").slice(0, 80), detail: String(item.detail || "").slice(0, 160), route: String(item.route || "").slice(0, 160), timestamp: Number.isFinite(item.timestamp) && item.timestamp > 0 ? item.timestamp : Date.now() }, ...rows]);
}
export function removeHistory(uid, id) { return write(uid, readHistory(uid).filter((item) => item.id !== id)); }
export function clearHistory(uid, category) { return write(uid, readHistory(uid).filter((item) => item.category !== category)); }
export function subscribeHistory(uid, listener) {
    const update = (event) => { if (event.type === EVENT ? event.detail === uid : event.key === key(uid)) listener(readHistory(uid)); };
    window.addEventListener(EVENT, update); window.addEventListener("storage", update);
    return () => { window.removeEventListener(EVENT, update); window.removeEventListener("storage", update); };
}
