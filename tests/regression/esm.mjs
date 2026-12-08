// `import PenSheet, { PenInput, InkPad, tools } from "pen-sheet"` gives the same objects as the script tag and upgrades the page.
import { chromium } from "playwright-core";
import { CHROME, HERE, REPO } from "./env.mjs";
import { serve } from "./serve.mjs";

const srv = await serve({
  "/": `${HERE}/esm.html`,
  "/dist/pen-sheet.esm.js": `${REPO}/dist/pen-sheet.esm.js`,
  "/dist/pen-sheet.js": `${REPO}/dist/pen-sheet.js`,
});
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(srv.base + "/");
await page.waitForFunction(() => window.esmResult && document.querySelector("pen-input canvas"), null, { timeout: 15000 });
const result = await page.evaluate(() => ({ ...window.esmResult, upgraded: !!customElements.get("pen-input") }));
console.log(JSON.stringify(result));
const ok = Object.values(result).every(Boolean) && errors.length === 0;
console.log(`ESM ${ok ? "ALL_OK" : "FAIL"} errors ${JSON.stringify(errors)}`);
await browser.close();
srv.close();
