import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { DEC_ART, JAN_ART } from "./winter-calendar-art.mjs";
import { NOV_ART } from "./november-calendar-art.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "js");

function emit(exportName, items) {
    let out = 'import { createLevel as level } from "./levels.js";\n\nfunction g(...rows) {\n    return rows.map((row) => row.trim().split(/\\s+/));\n}\n\nexport const ' + exportName + " = [\n";
    for (const item of items) {
        const grid = item.rows.map((r) => `        "${r}"`).join(",\n");
        out += `    level("${item.id}", "${item.title}", g(\n${grid}\n    ), 2, 3),\n`;
    }
    return `${out.slice(0, -2)}\n];\n`;
}

function validate(name, pack) {
    for (const item of pack) {
        const lens = item.rows.map((r) => r.trim().split(/\s+/).length);
        const cols = lens[0];
        if (lens.some((l) => l !== cols)) {
            throw new Error(`uneven grid ${name} ${item.id}: ${lens.join(",")}`);
        }
    }
}

if (DEC_ART.length !== 31 || JAN_ART.length !== 31 || NOV_ART.length !== 30) {
    throw new Error(`bad counts dec=${DEC_ART.length} nov=${NOV_ART.length} jan=${JAN_ART.length}`);
}

for (const [name, pack] of [["DEC", DEC_ART], ["NOV", NOV_ART], ["JAN", JAN_ART]]) {
    validate(name, pack);
}

fs.writeFileSync(path.join(root, "december.js"), emit("DEC_LEVELS", DEC_ART));
fs.writeFileSync(path.join(root, "november.js"), emit("NOV_LEVELS", NOV_ART));
fs.writeFileSync(path.join(root, "january.js"), emit("JAN_LEVELS", JAN_ART));
console.log("wrote december, november, january", DEC_ART.length, NOV_ART.length, JAN_ART.length);