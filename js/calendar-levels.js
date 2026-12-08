import { moscowParts } from "./calendar.js?v=61";
import { OCT_LEVELS } from "./october.js?v=59";
import { NOV_LEVELS } from "./november.js?v=1";
import { DEC_LEVELS } from "./december.js?v=2";
import { JAN_LEVELS } from "./january.js?v=2";

const CALENDAR_START = { y: 2026, m: 10 };

/** Текущий месяц календаря (МСК). */
export function calendarMonthParts() {
    return moscowParts();
}

/** Месяцы календаря в архиве: с октября 2026 до текущего (МСК). */
export function calendarArchiveMonths() {
    const cur = moscowParts();
    const out = [];
    let y = CALENDAR_START.y;
    let m = CALENDAR_START.m;
    while (y < cur.y || (y === cur.y && m <= cur.m)) {
        out.push({ y, m });
        m += 1;
        if (m > 12) {
            m = 1;
            y += 1;
        }
    }
    return out;
}

/** Набор картин для года и месяца. */
export function calendarLevelsFor(y, m) {
    if (m === 12) return DEC_LEVELS;
    if (m === 1) return JAN_LEVELS;
    if (m === 11) return NOV_LEVELS;
    if (m === 10) return OCT_LEVELS;
    return DEC_LEVELS;
}

export function calendarLevelsForIso(iso) {
    const parts = String(iso || "").split("-");
    const y = Number(parts[0]) || moscowParts().y;
    const m = Number(parts[1]) || moscowParts().m;
    return calendarLevelsFor(y, m);
}

/**
 * Календарь вышел с опозданием: эти дни — только через ролик, старые проходы не того месяца не считаем.
 * key: "YYYY-MM", maxDay: число месяца включительно, prefix: id уровня (dec, jan, …).
 */
export const LATE_CALENDAR_DAYS = {
    "2026-11": { maxDay: 30, prefix: "nov" },
    "2026-12": { maxDay: 6, prefix: "dec" }
};

export function calendarLateDayRule(iso) {
    const parts = String(iso || "").split("-");
    if (parts.length < 3) return null;
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    const d = Number(parts[2]);
    const key = `${y}-${String(m).padStart(2, "0")}`;
    const rule = LATE_CALENDAR_DAYS[key];
    if (!rule || d < 1 || d > rule.maxDay) return null;
    return rule;
}

export function calendarDayRecordValid(iso, rec) {
    if (!rec || !Number(rec.moves)) return false;
    const rule = calendarLateDayRule(iso);
    if (!rule) return true;
    const levelId = String(rec.level || "");
    if (!levelId) return false;
    return levelId.startsWith(rule.prefix);
}