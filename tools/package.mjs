import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { zipSync, strToU8 } from "fflate";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const files = [
  "Galpi.html",
  "galpi.mjs",
  "README.md",
  "THIRD_PARTY_NOTICES.txt",
  "LICENSE",
  "hello.py",
  "docs/workspace.png",
  "docs/conflict.png",
];
const pack = {};
const sums = [];
for (const name of [...files, "examples/lessons.json"]) {
  const bytes =
    name === "examples/lessons.json"
      ? execFileSync(process.execPath, ["galpi.mjs", "sample"])
      : readFileSync(name);
  sums.push(createHash("sha256").update(bytes).digest("hex") + "  " + name);
  pack["Galpi/" + name] = bytes;
}
pack["Galpi/SHA256SUMS.txt"] = strToU8(sums.join("\n") + "\n");
const version = JSON.parse(readFileSync("package.json", "utf8")).version;
mkdirSync("dist", { recursive: true });
const out = "dist/Galpi-" + version + ".zip";
writeFileSync(out, zipSync(pack, { level: 9, mtime: new Date(2000, 0, 1) }));
console.log(out);
