import { DEC_ART, JAN_ART } from "./winter-calendar-art.mjs";

for (const [name, pack] of [["DEC", DEC_ART], ["JAN", JAN_ART]]) {
    for (const item of pack) {
        const lens = item.rows.map((r) => r.trim().split(/\s+/).length);
        const cols = lens[0];
        if (lens.some((l) => l !== cols)) {
            console.log(name, item.id, item.title, "expected", cols, "got", lens.join(","));
        }
    }
}