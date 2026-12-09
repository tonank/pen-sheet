import { CHROME, REPO, OUT } from "../env.mjs";
import { chromium } from "playwright-core";
import { serve } from "../serve.mjs";
import fs from "node:fs";
import path from "node:path";

const repo = REPO;
const bundle = `${repo}/dist/pen-sheet.js`;
const outDir = OUT;

// Page with reference drawer, multiple questions, AND an unnamed pen-input
const pageHtml = path.join(outDir, "swipe-cases.html");
fs.writeFileSync(pageHtml, `<!doctype html><html><head><meta charset="utf-8"><title>Swipe Cases</title><script src="/pen-sheet.js"></script></head><body>
<pen-header title="Swipe Test"></pen-header>
<pen-toolbar></pen-toolbar>
<pen-reference title="Formulas">a^2 + b^2 = c^2</pen-reference>
<section><h2>1. First</h2><pen-input name="q1" label="First" paper="ruled" height="300"></pen-input></section>
<section><h2>2. Second</h2><pen-input name="q2" label="Second" paper="ruled" height="300"></pen-input></section>
<section><h2>3. Third</h2><pen-input name="q3" label="Third" paper="ruled" height="300"></pen-input></section>
<div id="extra-wrap"><pen-input label="Unnamed scratch" paper="ruled" height="200"></pen-input></div>
<pen-submit></pen-submit>
</body></html>`);

const srv = await serve({ "/": pageHtml, "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

await page.goto(srv.base + "/");
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));

// Mark stylus seen so finger enters "pan" mode
await page.evaluate(() => window.dispatchEvent(new PointerEvent("pointermove", { pointerType: "pen", pointerId: 1 })));
await page.waitForTimeout(800);

const cur = () => page.evaluate(() => document.querySelector(".pen-task-title strong")?.textContent ?? "not in pane");

async function swipeOn(selector, { type = "touch", dx = -200, dy = 0, ms = 120, pointerId = 21, width = 8, height = 8, cancel = false } = {}) {
  await page.evaluate(async ({ selector, type, dx, dy, ms, pointerId, width, height, cancel }) => {
    const c = document.querySelector(selector);
    const r = c.getBoundingClientRect();
    const x0 = r.left + r.width / 2;
    const y0 = r.top + Math.min(120, r.height / 2);
    const ev = (t, x, y, buttons) => c.dispatchEvent(new PointerEvent(t, {
      pointerId, pointerType: type, isPrimary: true, bubbles: true, cancelable: true,
      clientX: x, clientY: y, buttons, pressure: buttons ? 0.5 : 0, width, height
    }));
    ev("pointerdown", x0, y0, 1);
    for (let i = 1; i <= 6; i++) {
      ev("pointermove", x0 + (dx * i) / 6, y0 + (dy * i) / 6, 1);
      await new Promise((res) => setTimeout(res, ms / 6));
    }
    ev(cancel ? "pointercancel" : "pointerup", x0 + dx, y0 + dy, 0);
  }, { selector, type, dx, dy, ms, pointerId, width, height, cancel });
}

await page.evaluate(() => window.PenSheet.enterTaskPane("q1"));
await page.waitForTimeout(100);
console.log("Start:", await cur());

// Test 1: Scratchpad swipe
await page.keyboard.press("Alt+s");
await page.waitForTimeout(150);
await swipeOn("#pen-scratch-backdrop canvas", { dx: -200, dy: 0, ms: 120 });
await page.waitForTimeout(100);
console.log("1. Swipe on scratchpad (want 1 / 3):", await cur());
await page.keyboard.press("Escape");
await page.waitForTimeout(100);

// Test 2: Two-finger pinch gesture on question pad!
await page.evaluate(async () => {
  const c = document.querySelector("pen-input[name=q1]").pad.canvas;
  const r = c.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + 120;
  const send = (t, id, x, y, buttons, isPrimary) => c.dispatchEvent(new PointerEvent(t, {
    pointerId: id, pointerType: "touch", isPrimary, bubbles: true, cancelable: true,
    clientX: x, clientY: y, buttons, pressure: buttons ? 0.5 : 0, width: 10, height: 10
  }));
  // Finger 1 down, then Finger 2 down (pinch start)
  send("pointerdown", 31, cx - 20, cy, 1, true);
  await new Promise((res) => setTimeout(res, 20));
  send("pointerdown", 32, cx + 20, cy, 1, false);
  // Pinch outward horizontally by 130px each in 150ms
  for (let i = 1; i <= 5; i++) {
    send("pointermove", 31, cx - 20 - i * 26, cy, 1, true);
    send("pointermove", 32, cx + 20 + i * 26, cy, 1, false);
    await new Promise((res) => setTimeout(res, 25));
  }
  send("pointerup", 31, cx - 150, cy, 0, true);
  send("pointerup", 32, cx + 150, cy, 0, false);
});
await page.waitForTimeout(100);
console.log("2. Two-finger pinch outward on q1 (want 1 / 3):", await cur());

// Reset to q1
await page.evaluate(() => window.PenSheet.enterTaskPane("q1"));
await page.waitForTimeout(100);

// Test 3: U-shaped vertical scroll (down 180px then up 180px while drifting left 110px)
await page.evaluate(async () => {
  const c = document.querySelector("pen-input[name=q1]").pad.canvas;
  const r = c.getBoundingClientRect();
  const x0 = r.left + r.width / 2, y0 = r.top + 120;
  const send = (t, x, y, buttons) => c.dispatchEvent(new PointerEvent(t, {
    pointerId: 41, pointerType: "touch", isPrimary: true, bubbles: true, cancelable: true,
    clientX: x, clientY: y, buttons, pressure: buttons ? 0.5 : 0, width: 10, height: 10
  }));
  send("pointerdown", x0, y0, 1);
  await new Promise((res) => setTimeout(res, 50));
  send("pointermove", x0 - 55, y0 + 180, 1);
  await new Promise((res) => setTimeout(res, 50));
  send("pointermove", x0 - 110, y0 + 10, 1);
  await new Promise((res) => setTimeout(res, 50));
  send("pointerup", x0 - 110, y0 + 10, 0);
});
await page.waitForTimeout(100);
console.log("3. Down-180px-then-up-180px + 110px left drift (want 1 / 3):", await cur());

// Reset to q1
await page.evaluate(() => window.PenSheet.enterTaskPane("q1"));
await page.waitForTimeout(100);

// Test 4: Swipe on unnamed pen-input not in focusGroups
await swipeOn("#extra-wrap canvas", { dx: -200, dy: 0, ms: 120 });
await page.waitForTimeout(100);
console.log("4. Swipe on unnamed pen-input outside pane (want 1 / 3):", await cur());

// Test 5: Swipe while Reference overlay is open (if event somehow fires on q1 or overlay)
await page.keyboard.press("Alt+r");
await page.waitForTimeout(150);
const refOpen = await page.evaluate(() => Boolean(document.getElementById("pen-ref-backdrop")));
await swipeOn("pen-input[name=q1] canvas", { dx: -200, dy: 0, ms: 120 });
await page.waitForTimeout(100);
console.log(`5. Swipe dispatched on q1 while Reference open (${refOpen}) (want 1 / 3):`, await cur());
await page.keyboard.press("Escape");
await page.waitForTimeout(100);

// Reset to q1
await page.evaluate(() => window.PenSheet.enterTaskPane("q1"));
await page.waitForTimeout(100);

// Test 6: pointercancel during horizontal touch drag
await swipeOn("pen-input[name=q1] canvas", { dx: -200, dy: 0, ms: 120, cancel: true });
await page.waitForTimeout(100);
console.log("6. pointercancel horizontal touch (want 1 / 3):", await cur());

// Test 7: Palm touch sideways (width*height = 50*50 = 2500 > 1600)
await swipeOn("pen-input[name=q1] canvas", { dx: -200, dy: 0, ms: 120, width: 50, height: 50 });
await page.waitForTimeout(100);
console.log("7. Palm touch sideways (want 1 / 3):", await cur());

// Test 8: Mouse drag sideways
await swipeOn("pen-input[name=q1] canvas", { type: "mouse", dx: -200, dy: 0, ms: 120 });
await page.waitForTimeout(100);
console.log("8. Mouse drag sideways (want 1 / 3):", await cur());

// Test 9: Pen stroke sideways
await swipeOn("pen-input[name=q1] canvas", { type: "pen", dx: -200, dy: 0, ms: 120 });
await page.waitForTimeout(100);
console.log("9. Pen stroke sideways (want 1 / 3):", await cur());

// Test 10: Touch swipe within PALM_GRACE_MS (immediately after pen stroke)
await swipeOn("pen-input[name=q1] canvas", { type: "touch", dx: -200, dy: 0, ms: 120 });
await page.waitForTimeout(100);
console.log("10. Touch swipe within 700ms palm grace (want 1 / 3):", await cur());

// Test 11: Read-only pad after grading (can student swipe between questions in review?)
await page.waitForTimeout(800);
await page.evaluate(() => {
  document.querySelector("pen-input[name=q1]").pad.setReadOnly(true);
});
await swipeOn("pen-input[name=q1] canvas", { type: "touch", dx: -200, dy: 0, ms: 120 });
await page.waitForTimeout(100);
console.log("11. Touch swipe on readOnly pad (review mode):", await cur());

// Test 12: Swipe while toolbar menu is open (verify menu IS open before swipe)
await page.evaluate(() => {
  document.querySelector("pen-input[name=q1]").pad.setReadOnly(false);
  document.querySelector("pen-toolbar .pen-more")?.click();
});
await page.waitForTimeout(100);
const menuWasOpen = await page.evaluate(() => {
  const pop = document.querySelector("pen-toolbar .pen-popover");
  return Boolean(pop && !pop.hidden);
});
await swipeOn("pen-input[name=q1] canvas", { type: "touch", dx: -200, dy: 0, ms: 120 });
await page.waitForTimeout(100);
console.log(`12. Swipe while toolbar menu open (menuWasOpen=${menuWasOpen}) (want 1 / 3):`, await cur());

// Reset to q1 and also test Question Navigator popover open
await page.evaluate(() => {
  window.PenSheet.enterTaskPane("q1");
  document.querySelector("pen-toolbar .pen-nav-btn")?.click();
});
await page.waitForTimeout(100);
const navWasOpen = await page.evaluate(() => {
  const pop = document.querySelector("pen-toolbar .pen-nav-popover");
  return Boolean(pop && !pop.hidden);
});
await swipeOn("pen-input[name=q1] canvas", { type: "touch", dx: -200, dy: 0, ms: 120 });
await page.waitForTimeout(100);
console.log(`13. Swipe while nav popover open (navWasOpen=${navWasOpen}) (want 1 / 3):`, await cur());

console.log("errors:", JSON.stringify(errors));
await browser.close();
srv.close();
