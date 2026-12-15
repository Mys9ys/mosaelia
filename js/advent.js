import { MONTHS_RU, todayIso } from "./calendar.js?v=60";

export const ADVENT_LENGTH = 14;
const PREVIEW_DAYS = 3;
const CATCHUP_DAYS = 14;

export const ADVENT_CHESTS = [
    "advent-chest-wood.jpg",
    "advent-chest-peach.jpg",
    "advent-chest-silver.jpg",
    "advent-chest-rose.jpg",
    "advent-chest-emerald.jpg",
    "advent-chest-ruby.jpg",
    "advent-chest-gold.jpg"
];

export const ADVENT_REWARDS = [
    { coins: 25 },
    { shuffles: 1 },
    { coins: 30 },
    { undos: 1 },
    { coins: 40 },
    { coins: 20, shuffles: 1 },
    { coins: 120, wands: 1, extraTokens: 1 },
    { coins: 30 },
    { undos: 1 },
    { coins: 40 },
    { shuffles: 1 },
    { coins: 50 },
    { wands: 1 },
    { coins: 180, shuffles: 1, undos: 1, wands: 1, extraTokens: 1 }
];

export const ADVENTS = [
    {
        id: "dec2026",
        title: "К новому году",
        lead: "До 31 декабря. Нажми на окошко — увидишь приз. Свой день забирается сразу, пропущенный откроется за ролик.",
        start: "2026-12-18"
    },
    {
        id: "jan2027",
        title: "Рождество",
        lead: "С 1 по 14 января. Нажми на окошко — увидишь приз. Седьмой день — Рождество, четырнадцатый — ещё щедрее.",
        start: "2027-01-01"
    }
];

export function adventIso(start, index) {
    const [y, m, d] = start.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + index));
    const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(dt.getUTCDate()).padStart(2, "0");
    return `${dt.getUTCFullYear()}-${mm}-${dd}`;
}

export function adventEnd(advent) {
    return adventIso(advent.start, ADVENT_LENGTH - 1);
}

export function adventVisible(advent, today = todayIso()) {
    const open = adventIso(advent.start, -PREVIEW_DAYS);
    const close = adventIso(advent.start, ADVENT_LENGTH - 1 + CATCHUP_DAYS);
    return today >= open && today <= close;
}

export function visibleAdvents(today = todayIso()) {
    return ADVENTS.filter((advent) => adventVisible(advent, today));
}

export function adventCurrent(today = todayIso()) {
    const list = visibleAdvents(today);
    return list.find((advent) => today >= advent.start && today <= adventEnd(advent)) || list[0] || null;
}

export function adventDayState(advent, index, claimed, today = todayIso()) {
    if (claimed) return "claimed";
    const iso = adventIso(advent.start, index);
    if (iso > today) return "future";
    if (iso === today) return "ready";
    return "missed";
}

export function adventDateLabel(iso) {
    const [, m, d] = iso.split("-").map(Number);
    return `${d} ${MONTHS_RU[m - 1].slice(0, 3).toLowerCase()}`;
}

export function adventRewardText(reward) {
    const parts = [];
    if (reward.coins) parts.push(`${reward.coins} монет`);
    if (reward.shuffles) parts.push(reward.shuffles > 1 ? `перемешать ×${reward.shuffles}` : "перемешать");
    if (reward.undos) parts.push(reward.undos > 1 ? `отмена ×${reward.undos}` : "отмена");
    if (reward.wands) parts.push(reward.wands > 1 ? `палочка ×${reward.wands}` : "палочка");
    if (reward.extraTokens) parts.push(reward.extraTokens > 1 ? `слот ×${reward.extraTokens}` : "слот");
    return parts.join(", ");
}
