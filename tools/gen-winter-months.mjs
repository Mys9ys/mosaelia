import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { DEC_ART, JAN_ART } from "./winter-calendar-art.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "js");

function emit(exportName, items) {
    let out = 'import { createLevel as level } from "./levels.js";\n\nfunction g(...rows) {\n    return rows.map((row) => row.trim().split(/\\s+/));\n}\n\nexport const ' + exportName + " = [\n";
    for (const item of items) {
        const grid = item.rows.map((r) => `        "${r}"`).join(",\n");
        out += `    level("${item.id}", "${item.title}", g(\n${grid}\n    ), 2, 3),\n`;
    }
    return `${out.slice(0, -2)}\n];\n`;
}

if (DEC_ART.length !== 31 || JAN_ART.length !== 31) {
    throw new Error(`expected 31 days each, got dec=${DEC_ART.length} jan=${JAN_ART.length}`);
}

for (const [name, pack] of [["DEC", DEC_ART], ["JAN", JAN_ART]]) {
    for (const item of pack) {
        const lens = item.rows.map((r) => r.trim().split(/\s+/).length);
        const cols = lens[0];
        if (lens.some((l) => l !== cols)) {
            throw new Error(`uneven grid ${name} ${item.id}: ${lens.join(",")}`);
        }
    }
}

fs.writeFileSync(path.join(root, "december.js"), emit("DEC_LEVELS", DEC_ART));
fs.writeFileSync(path.join(root, "january.js"), emit("JAN_LEVELS", JAN_ART));
console.log("wrote unique december.js + january.js", DEC_ART.length, JAN_ART.length);