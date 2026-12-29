// What is still open before the site goes live. Run after `npm run build`.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
const root = path.join(import.meta.dirname, ".."),
  out = path.join(root, "out"),
  open = [],
  broken = [];
const walk = (d) =>
  readdirSync(d).flatMap((f) =>
    statSync(path.join(d, f)).isDirectory() ? walk(path.join(d, f)) : [path.join(d, f)],
  );
if (/href: ""/.test(readFileSync(path.join(root, "src/data/site.ts"), "utf8")))
  open.push("Some social icons have no address yet, so they are not links. Add it in src/data/site.ts.");
if (!existsSync(path.join(out, "index.html"))) broken.push("The site is not built. Run npm run build.");
else {
  for (const f of [
    "og.jpg",
    "sitemap.xml",
    "robots.txt",
    "llms.txt",
    "llms-full.txt",
    "shared/ahsan-ullah-afzal-cv.pdf",
  ])
    if (!existsSync(path.join(out, f))) broken.push(`${f} is missing.`);
  for (const file of walk(out).filter((f) => f.endsWith(".html"))) {
    const html = readFileSync(file, "utf8"),
      page = file.slice(out.length);
    for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g))
      if (!url.startsWith("//") && !existsSync(path.join(out, decodeURI(url))))
        broken.push(`${page} points to ${url}, which does not exist.`);
    const text = html.replace(/<script[\s\S]*?<\/script>/g, "");
    if (/[\u2013\u2014]/.test(text)) broken.push(`${page} has a long dash in its text.`);
    if (/lorem ipsum/i.test(text)) broken.push(`${page} has filler text.`);
  }
}
console.log(broken.length ? `Broken:\n- ${[...new Set(broken)].join("\n- ")}` : "Nothing is broken.");
console.log(open.length ? `\nStill open:\n- ${open.join("\n- ")}` : "\nNothing is open.");
process.exit(broken.length ? 1 : 0);
