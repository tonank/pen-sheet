import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const srv = await serve({ "/": fileURLToPath(new URL("wrap.html", import.meta.url)), "/pen-sheet.js": process.argv[2] });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage();
await page.goto(srv.base + "/"); await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.band));
const r = await page.evaluate(() => {
  const ctx = document.createElement("canvas").getContext("2d");
  const fonts = ["Georgia", "'Times New Roman'", "serif", "'Courier New'"];
  return [...document.querySelectorAll("pen-input")].map((p) => {
    const lines = [...new DOMParser().parseFromString(p.pad.band.svg, "image/svg+xml").querySelectorAll("text")].map((t) => t.textContent);
    const per = Object.fromEntries(fonts.map((f) => { ctx.font = `30px ${f}`; const w = lines.map((l) => 30 + ctx.measureText(l).width); return [f, { max: Math.round(Math.max(...w)), fill: Math.round((w.slice(0, -1).reduce((a, b) => a + b, 0) / Math.max(1, w.length - 1)) / 10) }]; }));
    return { name: p.name, lines: lines.length, ...per };
  });
});
for (const x of r) console.log(JSON.stringify(x));
const worst = Math.max(...r.flatMap((x) => ["Georgia", "'Times New Roman'", "serif"].map((f) => x[f].max)));
console.log("worst right edge (serif fonts):", worst, worst <= 970 ? "OK" : "OVERFLOW");
await browser.close(); srv.close();
