import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const bundle = process.argv[2];
const srv = await serve({ "/": fileURLToPath(new URL("pane.html", import.meta.url)), "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
const errors = []; page.on("pageerror", (e) => errors.push(e.message));
await page.goto(srv.base + "/"); await page.evaluate(() => localStorage.clear()); await page.reload();
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
await page.evaluate(() => window.dispatchEvent(new PointerEvent("pointermove", { pointerType: "pen", pointerId: 1 })));
await page.waitForTimeout(800);
const cur = () => page.evaluate(() => document.querySelector(".pen-task-title strong")?.textContent ?? "not in pane");
// scratch=true swipes on the scratchpad overlay's canvas instead of the question's pad.
const gesture = (type, dx, dy, ms, scratch = false) => page.evaluate(async ({ type, dx, dy, ms, scratch }) => {
  const c = scratch
    ? document.querySelector("#pen-scratch-backdrop canvas")
    : [...document.querySelectorAll("pen-input")].find((x) => x.offsetParent !== null && x.pad.el.getBoundingClientRect().height > 0).pad.canvas;
  const r = c.getBoundingClientRect(); const x0 = r.left + r.width / 2, y0 = r.top + Math.min(150, r.height / 2);
  const ev = (t, x, y, buttons) => c.dispatchEvent(new PointerEvent(t, { pointerId: 21, pointerType: type, isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons, pressure: buttons ? 0.5 : 0, width: 8, height: 8 }));
  ev("pointerdown", x0, y0, 1);
  for (let i = 1; i <= 6; i++) { ev("pointermove", x0 + (dx * i) / 6, y0 + (dy * i) / 6, 1); await new Promise((r) => setTimeout(r, ms / 6)); }
  ev("pointerup", x0 + dx, y0 + dy, 0);
}, { type, dx, dy, ms, scratch });
let allOk = true;
const expect = async (step, want) => {
  const got = await cur();
  const ok = got === want;
  allOk &&= ok;
  console.log(step.padEnd(40), got, ok ? "ok" : `FAIL (want ${want})`);
};
await gesture("touch", -200, 10, 120); await page.waitForTimeout(100); await expect("swipe outside pane", "not in pane");
await page.evaluate(() => window.PenSheet.enterTaskPane("q1")); await page.waitForTimeout(100); await expect("enter q1", "1 / 3");
await gesture("touch", -200, 10, 120); await page.waitForTimeout(100); await expect("fast left swipe", "2 / 3");
await gesture("touch", 200, -15, 120); await page.waitForTimeout(100); await expect("fast right swipe", "1 / 3");
await gesture("touch", 20, -200, 120); await page.waitForTimeout(100); await expect("vertical drag", "1 / 3");
await gesture("touch", -200, 0, 1200); await page.waitForTimeout(100); await expect("slow swipe 1.2s", "1 / 3");
await page.waitForTimeout(800);
const before = await page.evaluate(() => document.querySelector("[name=q1]").pad.strokes.length);
await gesture("pen", -200, 0, 120); await page.waitForTimeout(100); await expect("pen stroke sideways", "1 / 3");
const drew = (await page.evaluate(() => document.querySelector("[name=q1]").pad.strokes.length)) > before;
console.log("pen stroke drew ink:", drew); allOk &&= drew;
await page.waitForTimeout(800);
await page.keyboard.press("Alt+s"); await page.waitForTimeout(200);
const scratchOpen = await page.evaluate(() => Boolean(document.querySelector("#pen-scratch-backdrop canvas")));
console.log("scratchpad open:", scratchOpen); allOk &&= scratchOpen;
await gesture("touch", -200, 5, 120, true); await page.waitForTimeout(100); await expect("swipe on the scratchpad", "1 / 3");
console.log("errors", JSON.stringify(errors));
console.log(allOk && !errors.length ? "SWIPE ALL_OK" : "SWIPE FAILED");
await browser.close(); srv.close();
