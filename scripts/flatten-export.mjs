// Next writes the page prefetch files into folders when it exports on Windows (`__next.contact/__PAGE__.txt`),
// but the browser asks for `__next.contact.__PAGE__.txt`. This adds the files under the names the browser uses.
import { copyFile, readdir } from "node:fs/promises";
import path from "node:path";
const out = path.join(import.meta.dirname, "..", "out");
let made = 0;
for (const file of await readdir(out, { recursive: true, withFileTypes: true })) {
  if (!file.isFile() || !file.name.endsWith(".txt")) continue;
  const parts = path.relative(out, path.join(file.parentPath, file.name)).split(path.sep);
  const start = parts.findIndex((p) => p.startsWith("__next."));
  if (start < 0 || start === parts.length - 1) continue;
  await copyFile(
    path.join(out, ...parts),
    path.join(out, ...parts.slice(0, start), parts.slice(start).join(".")),
  );
  made++;
}
console.log(`${made} prefetch files renamed for the browser`);
