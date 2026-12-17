import { guestId, setGuestId } from "./stats.js?v=103";
import { writeLocal } from "./platform/local.js?v=103";

let session = null;
let providers = { vk: false, yandex: false, group: false, groupApp: false, groupId: "" };
let saveTimer = 0;

export function authAllowed() {
    const host = location.hostname;
    const web = host === "mosaelia.ru"
        || host.endsWith(".mosaelia.ru")
        || host === "mosaelia.loc"
        || host === "localhost"
        || host === "127.0.0.1";
    if (!web) return false;
    const query = new URLSearchParams(location.search);
    if (query.get("platform") === "yandex" || query.get("platform") === "vk") return false;
    if (/[?&]vk_/.test(location.search || "")) return false;
    return true;
}

export function accountState() {
    return { session, providers };
}

export function accountDisplayName() {
    return session?.name || "";
}

function authUrl(file) {
    return new URL(file, new URL("stats/", location.href)).href;
}

function canAskAuth() {
    const host = location.hostname;
    return host === "mosaelia.ru"
        || host.endsWith(".mosaelia.ru")
        || host === "mosaelia.loc"
        || host === "localhost"
        || host === "127.0.0.1";
}

export async function loadAuthProviders() {
    if (!canAskAuth()) {
        providers = { vk: false, yandex: false, group: false, groupApp: false, groupId: "" };
        return;
    }
    try {
        const ctrl = typeof AbortController === "function" ? new AbortController() : null;
        const timer = setTimeout(() => ctrl && ctrl.abort(), 8000);
        const res = await fetch(authUrl("auth-config.php"), {
            credentials: "include",
            signal: ctrl ? ctrl.signal : undefined
        });
        clearTimeout(timer);
        if (!res.ok) return;
        const data = await res.json();
        providers = {
            vk: Boolean(data?.vk),
            yandex: Boolean(data?.yandex),
            group: Boolean(data?.group),
            groupApp: Boolean(data?.group_app),
            groupId: String(data?.group_id || "")
        };
    } catch {
        providers = { vk: false, yandex: false, group: false, groupApp: false, groupId: "" };
    }
}

function mergeSaves(local, remote) {
    if (!local) return remote || null;
    if (!remote) return local;
    const completed = [...new Set([...(local.completed || []), ...(remote.completed || [])])];
    const frames = [...new Set([...(local.framesOwned || []), ...(remote.framesOwned || [])])];
    const owned = frames.length ? frames : ["oak"];
    const frame = owned.includes(remote.frame) ? remote.frame : (local.frame || "oak");
    const cal = { ...(local.calDays || {}) };
    for (const [iso, rec] of Object.entries(remote.calDays || {})) {
        const prev = cal[iso];
        if (!prev || (rec?.moves && (!prev.moves || rec.moves < prev.moves))) cal[iso] = rec;
        else if (rec?.clean && !prev.clean) cal[iso] = { ...prev, clean: true };
    }
    const bestMoves = { ...(local.bestMoves || {}) };
    for (const [id, moves] of Object.entries(remote.bestMoves || {})) {
        const n = Number(moves);
        if (n > 0 && (!bestMoves[id] || n < bestMoves[id])) bestMoves[id] = n;
    }
    const bestStars = { ...(local.bestStars || {}) };
    for (const [id, stars] of Object.entries(remote.bestStars || {})) {
        bestStars[id] = Math.max(Number(bestStars[id]) || 0, Number(stars) || 0);
    }
    return {
        ...local,
        ...remote,
        coins: Math.max(Number(local.coins) || 0, Number(remote.coins) || 0),
        unlocked: Math.max(Number(local.unlocked) || 0, Number(remote.unlocked) || 0),
        completed,
        framesOwned: owned,
        frame,
        calDays: cal,
        bestMoves,
        bestStars,
        cleanRuns: { ...(local.cleanRuns || {}), ...(remote.cleanRuns || {}) },
        mute: Boolean(local.mute),
        seenHowto: Boolean(local.seenHowto || remote.seenHowto),
        shuffles: Math.max(Number(local.shuffles) || 0, Number(remote.shuffles) || 0),
        undos: Math.max(Number(local.undos) || 0, Number(remote.undos) || 0),
        wands: Math.max(Number(local.wands) || 0, Number(remote.wands) || 0),
        extraTokens: Math.max(Number(local.extraTokens) || 0, Number(remote.extraTokens) || 0),
        advent: mergeAdvent(local.advent, remote.advent),
        vkGroup: Boolean(local.vkGroup || remote.vkGroup)
    };
}

function mergeAdvent(local, remote) {
    const out = { ...(local && typeof local === "object" ? local : {}) };
    for (const [id, days] of Object.entries(remote && typeof remote === "object" ? remote : {})) {
        if (!days || typeof days !== "object") continue;
        const prev = { ...(out[id] && typeof out[id] === "object" ? out[id] : {}) };
        for (const [key, value] of Object.entries(days)) {
            if (value) prev[key] = 1;
        }
        out[id] = prev;
    }
    return out;
}

export async function pullAccount(local) {
    if (!authAllowed()) return null;
    await loadAuthProviders();
    try {
        const res = await fetch(authUrl("auth-me.php"), { credentials: "include" });
        if (!res.ok) {
            session = null;
            return null;
        }
        const data = await res.json();
        if (!data?.id) return null;
        setGuestId(data.id);
        session = {
            id: data.id,
            name: String(data.name || ""),
            vk: Boolean(data.vk),
            yandex: Boolean(data.yandex)
        };
        if (!data.save) return local;
        const merged = mergeSaves(local, data.save);
        writeLocal(merged);
        queueAccountSave(merged);
        return merged;
    } catch {
        return null;
    }
}

export function queueAccountSave(data) {
    if (!session || !data) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        const body = JSON.stringify(data);
        fetch(authUrl("auth-save.php"), {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body
        }).catch(() => {});
    }, 700);
}

export function startLogin(provider) {
    const url = new URL(authUrl("auth-start.php"));
    url.searchParams.set("provider", provider);
    url.searchParams.set("id", guestId());
    location.href = url.href;
}

export async function claimVkGroup(extra = {}) {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 12000);
    try {
        const res = await fetch(authUrl("auth-group.php"), {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id: guestId(),
                vk_query: String(extra.query || location.search || ""),
                vk_token: String(extra.token || "")
            }),
            signal: ctrl ? ctrl.signal : undefined
        });
        if (!res.ok) return { ok: false };
        return await res.json();
    } finally {
        clearTimeout(timer);
    }
}

export async function logoutAccount() {
    try {
        await fetch(authUrl("auth-logout.php"), { method: "POST", credentials: "include" });
    } catch {
        /* cookie clear is best-effort */
    }
    session = null;
}
