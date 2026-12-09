import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const [bundle, out] = process.argv.slice(2);
const srv = await serve({ "/": fileURLToPath(new URL("frac.html", import.meta.url)), "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 900, height: 1200 } }); const errors = []; page.on("pageerror", (e) => errors.push(e.message));
await page.goto(srv.base + "/"); await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.band));
const r = await page.evaluate(() => [...document.querySelectorAll("pen-input")].map((p) => `${p.name}: ${p.pad.band.text} h=${p.pad.band.height}`));
r.forEach((x) => console.log(x));
// Aa from the keyboard on a problem pad opens the typing box below the printed problem.
const below = await page.evaluate(() => { const pad = document.querySelector("pen-input").pad; pad.typeBelow(); const ta = pad.el.querySelector("textarea.pen-type"); const gap = ta ? Math.round((ta.getBoundingClientRect().top - pad.canvas.getBoundingClientRect().top) / pad.scale - pad.band.height) : null; ta?.blur(); return gap; });
console.log("typed below the problem by", below);
console.log("FRACTIONS", r.slice(0, 4).every((x) => x.includes("stacked fractions") && x.includes("h=154")) && !r[4].includes("stacked") && r[1].includes("2 1/3") && Number.isFinite(below) && below >= 0 ? "OK" : "FAIL", "errors", JSON.stringify(errors));
if (out) await page.screenshot({ path: out, fullPage: true });
await browser.close(); srv.close();
