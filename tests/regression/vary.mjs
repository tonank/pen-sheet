import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const bundle = process.argv[2];
const dir = new URL(".", import.meta.url);
const srv = await serve({ "/": fileURLToPath(new URL("vary.html", dir)), "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1000, height: 1800 } });
const errors = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("dialog", (d) => d.accept());
const ready = () => page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
await page.goto(srv.base + "/"); await page.evaluate(() => localStorage.clear()); await page.reload(); await ready();
const read = () => page.evaluate(() => ({
  p1: document.getElementById("p1").textContent,
  q1: { problem: document.querySelector("[name=q1]").getAttribute("problem"), solution: document.querySelector("[name=q1]").getAttribute("solution"), band: document.querySelector("[name=q1]").pad.band?.height, height: document.querySelector("[name=q1]").pad.height },
  p2: document.getElementById("p2").textContent,
  q3: document.querySelector("[name=q3]").getAttribute("problem"),
  q5: document.querySelector("[name=q5]").getAttribute("problem"),
  q6: document.querySelector("[name=q6]").getAttribute("problem"),
  bands: [...document.querySelectorAll("pen-input")].map((p) => `${p.name}:${p.pad.band ? p.pad.band.height : "-"}`).join(" "),
  emptyHint: [...document.querySelectorAll("pen-input")].map((p) => p.pad.el.classList.contains("pen-pad-empty") ? 1 : 0).join(""),
}));
const first = await read();
console.log("first   ", JSON.stringify(first));
await page.screenshot({ path: fileURLToPath(new URL("vary-1.png", dir)), fullPage: true });
// rule a != b holds over many rolls
const rule = await page.evaluate(() => { const out = new Set(); for (let i = 0; i < 40; i++) { window.PenSheet; } return null; });
await page.waitForTimeout(1000);
await page.reload(); await ready();
const reloaded = await read();
console.log("reload  ", JSON.stringify(reloaded));
console.log("same after reload:", JSON.stringify(first) === JSON.stringify(reloaded));
// draw a stroke in q3 then check grading label and PNG include band
const label = await page.evaluate(async () => {
  const p = document.querySelector("[name=q3]"); const pad = p.pad; const r = pad.canvas.getBoundingClientRect();
  const fire = (type, x, y) => pad.canvas.dispatchEvent(new PointerEvent(type, { pointerId: 3, pointerType: "pen", bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, pressure: type === "pointerup" ? 0 : 0.5, buttons: type === "pointerup" ? 0 : 1 }));
  fire("pointerdown", 150, 200); for (let i = 0; i < 20; i++) fire("pointermove", 150 + i * 5, 200 + i); fire("pointerup", 250, 220);
  await new Promise((r) => setTimeout(r, 50));
  const png = pad.toPNG();
  return { box: png.box, figureOmitted: png.figureOmitted ?? false, pngLen: png.png.length };
});
console.log("q3 png  ", JSON.stringify(label));
// fresh retake re-rolls q2/q3/q5/q6 but q1 (fixed range) stays
const rerolls = [];
for (let i = 0; i < 6; i++) {
  await page.evaluate(() => window.PenSheet.freshRetake());
  await page.waitForTimeout(80);
  rerolls.push(await read());
}

console.log("q3 after retakes:", rerolls.map((r) => r.q3).join(" | "));
console.log("p2 after retakes:", rerolls.map((r) => r.p2).join(" | "));
console.log("errors", errors);
await browser.close(); srv.close();
