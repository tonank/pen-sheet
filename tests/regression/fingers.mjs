import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
// On a stylus tablet only the stylus writes and fingers scroll, from the first touch of the next visit,
// and also when Blink falls back to Touch Events with Android's finger force.
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";

const bundle = process.argv[2];
const dir = new URL(".", import.meta.url);
const f = (n) => fileURLToPath(new URL(n, dir));
const srv = await serve({ "/pane.html": f("pane.html"), "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const errors = [];
const page = await browser.newPage({ viewport: { width: 902, height: 977 } });
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${srv.base}/pane.html`);
await page.evaluate(() => localStorage.clear());
const ready = async () => {
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
};
await ready();

// Each gesture returns how many strokes it added to the first pad.
const gesture = (kind) =>
  page.evaluate((kind) => {
    const pad = document.querySelector("pen-input[name=q1]").pad;
    const c = pad.canvas;
    const r = c.getBoundingClientRect();
    const before = pad.strokes.length;
    const at = (x, y) => ({ clientX: r.left + x, clientY: r.top + y });
    const ptr = (type, id, pointerType, x, y, down) =>
      c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType, isPrimary: true, bubbles: true, cancelable: true, ...at(x, y), buttons: down ? 1 : 0, pressure: down ? 0.5 : 0, width: 10, height: 10 }));
    const touch = (id, x, y, rx, force) => new Touch({ identifier: id, target: c, ...at(x, y), radiusX: rx, radiusY: rx, force });
    const fire = (type, changed, all) => c.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: all, targetTouches: all, changedTouches: changed }));
    if (kind === "finger") {
      ptr("pointerdown", 40, "touch", 80, 80, true);
      ptr("pointermove", 40, "touch", 180, 90, true);
      ptr("pointerup", 40, "touch", 180, 90, false);
    } else if (kind === "pen hover") {
      window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 41, pointerType: "pen", ...at(300, 300), buttons: 0, pressure: 0 }));
    } else if (kind === "pen") {
      ptr("pointerdown", 42, "pen", 80, 140, true);
      ptr("pointermove", 42, "pen", 180, 150, true);
      ptr("pointerup", 42, "pen", 180, 150, false);
    } else {
      // Touch Events only, as when Blink's pointer events wedge: a finger (radius 12, Android force 0.4) or a stylus (radius 1).
      const rx = kind === "fallback finger" ? 12 : 1;
      const a = touch(7, 80, 200, rx, 0.4);
      fire("touchstart", [a], [a]);
      const b = touch(7, 200, 210, rx, 0.45);
      fire("touchmove", [b], [b]);
      fire("touchend", [b], []);
    }
    return pad.strokes.length - before;
  }, kind);
const label = () => page.evaluate(() => document.querySelector("pen-toolbar .pen-fingers")?.textContent ?? null);
await page.evaluate(() => window.dispatchEvent(new Event("blur"))); // settle penDown/palm state between gestures
const wait = () => page.waitForTimeout(800); // past the palm grace after the pen

const out = {};
out.freshFingerDraws = (await gesture("finger")) === 1;
await gesture("pen hover");
out.labelAfterPen = await label();
await wait();
out.fingerScrollsAfterPen = (await gesture("finger")) === 0;
out.penStillWrites = (await gesture("pen")) === 1;
await wait();
out.fallbackFingerScrolls = (await gesture("fallback finger")) === 0;
await wait();
out.fallbackStylusWrites = (await gesture("fallback stylus")) === 1;

await ready();
out.rememberedStylus = await page.evaluate(() => window.PenSheet.tools.penSeen === true);
out.firstFingerAfterReloadScrolls = (await gesture("finger")) === 0;
out.labelAfterReload = await label();

// The menu toggle is remembered: "Finger draws" survives a reload.
await page.evaluate(() => document.querySelector("pen-toolbar .pen-fingers").click());
await ready();
out.toggleRemembered = await page.evaluate(() => window.PenSheet.tools.fingers);
out.fingerDrawsWhenChosen = (await gesture("finger")) === 1;

const ok =
  out.freshFingerDraws && out.labelAfterPen === "Finger scrolls" && out.fingerScrollsAfterPen && out.penStillWrites &&
  out.fallbackFingerScrolls && out.fallbackStylusWrites && out.rememberedStylus && out.firstFingerAfterReloadScrolls &&
  out.labelAfterReload === "Finger scrolls" && out.toggleRemembered === "draw" && out.fingerDrawsWhenChosen;
console.log(JSON.stringify(out));
console.log(ok ? "FINGERS ALL_OK" : "FINGERS FAIL", "errors", JSON.stringify(errors));
await browser.close();
srv.close();
