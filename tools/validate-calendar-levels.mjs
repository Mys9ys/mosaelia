import { createRequire } from "module";
import { pathToFileURL } from "url";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "js");

async function load(name) {
    const url = pathToFileURL(path.join(root, name)).href;
    return import(url);
}

try {
    const { DEC_LEVELS } = await load("december.js");
    const { NOV_LEVELS } = await load("november.js");
    const { JAN_LEVELS } = await load("january.js");
    const {
        calendarLevelsForIso,
        calendarArchiveMonths,
        calendarTeaserMonths,
        calendarMonthsForPager
    } = await load("calendar-levels.js");
    const { moscowParts } = await load("calendar.js");
    console.log("dec", DEC_LEVELS.length, "nov", NOV_LEVELS.length, "jan", JAN_LEVELS.length);
    for (const pack of [DEC_LEVELS, NOV_LEVELS, JAN_LEVELS]) {
        for (const lv of pack) {
            if (!lv.pieces?.length) throw new Error(`empty pieces ${lv.id}`);
        }
    }
    console.log("calendar dec sample", calendarLevelsForIso("2026-12-07")[6]?.id);
    console.log("archive months", calendarArchiveMonths().length, "teasers", calendarTeaserMonths().length);
    const curPager = calendarMonthsForPager(moscowParts().y);
    if (curPager.some((p) => p.teaser && p.m === 1)) {
        console.log("jan teaser on current year strip ok");
    }
    if (calendarLevelsForIso("2026-11-15")[14]?.id !== "nov15") {
        throw new Error("nov mapping failed");
    }
    console.log("ok");
} catch (err) {
    console.error("FAIL", err);
    process.exit(1);
}