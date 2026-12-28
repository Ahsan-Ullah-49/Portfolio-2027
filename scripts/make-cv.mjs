// Prints cv/cv.html to the PDF that the site links to. Needs Playwright: node scripts/make-cv.mjs <folder with node_modules/playwright-core> <chromium executable>
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [from, executablePath] = process.argv.slice(2);
const { chromium } = createRequire(pathToFileURL(resolve(from, "x.js")))("playwright-core");
const browser = await chromium.launch({ executablePath });
const page = await browser.newPage();
await page.goto(pathToFileURL(resolve("cv/cv.html")).href, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
console.log(
  "content height mm",
  await page.evaluate(() => (document.body.scrollHeight / 96) * 25.4),
  "font",
  await page.evaluate(() => document.fonts.check('700 12px "Mona Sans"')),
);
await page.pdf({
  path: "public/shared/ahsan-ullah-afzal-cv.pdf",
  format: "A4",
  printBackground: true,
  tagged: true,
});
await browser.close();
