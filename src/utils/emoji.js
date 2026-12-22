export const MAX_REACTIONS_PER_USER = 5;

export const REACTION_PALETTE = [
    "❤️", "😂", "😍", "👍", "🥰", "😘", "😭", "😊", "🔥", "😮",
    "👏", "🙏", "💔", "🤣", "😁", "😢", "🥺", "🤗", "🙂", "😀",
    "😅", "☺️", "🤩", "😚", "🤪", "😜", "😝", "😛", "😋", "🤤",
    "🥲", "🥹", "😔", "😥", "☹️", "🫤", "😕", "😓", "🙄", "😤",
    "😠", "🤨", "🧐", "🙈", "🙊", "😹", "💝", "❤️‍🩹", "💞", "👀",
    "🫦", "👄", "🤦", "🤷", "🙅", "🙆", "🙎", "🙋", "💁", "💐",
    "🌸", "🪷", "🥀", "👩‍❤️‍👨"
];

const REACTION_USAGE_KEY = "chat-app-reaction-usage-v1";
export function recordReactionUse(emoji) {
    if (!REACTION_PALETTE.includes(emoji)) return;
    try {
        const parsed = JSON.parse(localStorage.getItem(REACTION_USAGE_KEY) || "{}");
        const counts = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
        counts[emoji] = Math.min(1000000, (Number(counts[emoji]) || 0) + 1);
        localStorage.setItem(REACTION_USAGE_KEY, JSON.stringify(counts));
    } catch { /* Keep reactions working when local storage is unavailable. */ }
}
export function rankedReactions() {
    let counts = {};
    try { counts = JSON.parse(localStorage.getItem(REACTION_USAGE_KEY) || "{}"); } catch { /* defaults */ }
    if (!counts || typeof counts !== "object" || Array.isArray(counts)) counts = {};
    return REACTION_PALETTE.map((emoji, index) => ({ emoji, index, count: Number(counts[emoji]) || 0 }))
        .sort((a, b) => b.count - a.count || a.index - b.index)
        .map((item) => item.emoji);
}

export const EMOJI_PALETTE = [
    "😀","😄","😁","😆","😅","😂","🙂","😉","😊","😍",
    "😘","😜","🤔","🤗","🤩","😎","😢","😭","😡","😮",
    "👍","👎","👏","🙏","💪","🙌","👌","✌️","🔥","✨",
    "❤️","🧡","💚","💙","💜","🎉","🎁","🌹","☀️","🌙",
    "🍕","☕","⚽","🏆","📌","✅","❌","⏰","📷","🎵"
];

export function userReactionsFor(reactions, uid) {
    if (!reactions || !uid) return [];
    const value = reactions[uid];
    const list = Array.isArray(value) ? value : value ? [value] : [];
    return [...new Set(list.filter((item) => typeof item === "string" && item))].slice(
        0,
        MAX_REACTIONS_PER_USER
    );
}

export function toggleUserReaction(reactionMap, uid, emoji) {
    const current = userReactionsFor(reactionMap, uid);
    const existingIndex = current.indexOf(emoji);
    const added = existingIndex < 0;
    if (added && current.length >= MAX_REACTIONS_PER_USER) {
        return { ok: false, added: false, reactions: current, reactionMap };
    }

    const reactions =
        existingIndex >= 0 ? current.filter((item) => item !== emoji) : [...current, emoji];
    const nextMap = { ...reactionMap };
    if (reactions.length) nextMap[uid] = reactions;
    else delete nextMap[uid];
    return { ok: true, added, reactions, reactionMap: nextMap };
}

export function mergeReactions(reactions) {
    if (!reactions || typeof reactions !== "object") return [];
    const grouped = {};
    for (const [uid, value] of Object.entries(reactions)) {
        const emojiList = Array.isArray(value) ? value : value ? [value] : [];
        for (const emoji of new Set(emojiList)) {
            if (typeof emoji !== "string" || !emoji) continue;
            if (!grouped[emoji]) grouped[emoji] = { emoji, count: 0, uids: [] };
            grouped[emoji].count += 1;
            grouped[emoji].uids.push(uid);
        }
    }
    return Object.values(grouped).sort((a, b) => b.count - a.count);
}
