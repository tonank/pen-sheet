import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";

const bundle = process.argv[2];
const shotDir = process.argv[3];
const dir = new URL(".", import.meta.url);
const f = (n) => fileURLToPath(new URL(n, dir));
const srv = await serve({ "/pane.html": f("pane.html"), "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const errors = [];

const page = await browser.newPage({ viewport: { width: 902, height: 977 } });
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${srv.base}/pane.html`);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));

// 1. Test Touch-event fallback & non-duplication
const touchRes = await page.evaluate(() => {
  const pi = document.querySelector("pen-input[name=q1]");
  const pad = pi.pad;
  const c = pad.canvas;
  const r = c.getBoundingClientRect();
  const makeTouch = (id, x, y, rx, ry, force) =>
    new Touch({ identifier: id, target: c, clientX: r.left + x, clientY: r.top + y, radiusX: rx, radiusY: ry, force });
  const fireTouch = (type, changed, all) =>
    c.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: all, targetTouches: all, changedTouches: changed }));

  // 1a. Normal pointerdown + synchronous touchstart -> must only add ONE stroke!
  const before1 = pad.strokes.length;
  c.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 10, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + 60, clientY: r.top + 60, buttons: 1, pressure: 0.5 }));
  const t1a = makeTouch(1, 60, 60, 1, 1, 0.5);
  fireTouch("touchstart", [t1a], [t1a]);
  c.dispatchEvent(new PointerEvent("pointermove", { pointerId: 10, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + 120, clientY: r.top + 65, buttons: 1, pressure: 0.5 }));
  const t1b = makeTouch(1, 120, 65, 1, 1, 0.5);
  fireTouch("touchmove", [t1b], [t1b]);
  c.dispatchEvent(new PointerEvent("pointerup", { pointerId: 10, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + 120, clientY: r.top + 65, buttons: 0, pressure: 0 }));
  fireTouch("touchend", [t1b], []);
  const afterNormal = pad.strokes.length - before1;

  // 1b. Wedged Blink: touchstart/move/end ONLY (zero pointer* events!), stylus radius=1, force=0.45
  const before2 = pad.strokes.length;
  const t2a = makeTouch(2, 60, 110, 1, 1, 0.45);
  fireTouch("touchstart", [t2a], [t2a]);
  const t2b = makeTouch(2, 160, 115, 1, 1, 0.55);
  fireTouch("touchmove", [t2b], [t2b]);
  const t2c = makeTouch(2, 220, 120, 1, 1, 0.4);
  fireTouch("touchmove", [t2c], [t2c]);
  fireTouch("touchend", [t2c], []);
  const afterWedged = pad.strokes.length - before2;
  const wedgedPts = pad.strokes.at(-1)?.points?.length || 0;

  // 1c. Palm rejection in fallback mode (radiusX=25, radiusY=25, force=0 -> area=2500 > 1600)
  const beforePalm = pad.strokes.length;
  const tp1 = makeTouch(3, 100, 160, 25, 25, 0);
  fireTouch("touchstart", [tp1], [tp1]);
  const tp2 = makeTouch(3, 180, 165, 25, 25, 0);
  fireTouch("touchmove", [tp2], [tp2]);
  fireTouch("touchend", [tp2], []);
  const afterPalm = pad.strokes.length - beforePalm;

  // 1d. Palm already resting + stylus touches down as 2nd touch in fallback mode
  const beforePalmThenPen = pad.strokes.length;
  const palmHold = makeTouch(4, 300, 220, 25, 25, 0);
  fireTouch("touchstart", [palmHold], [palmHold]);
  const penDown2 = makeTouch(5, 80, 180, 1, 1, 0.35);
  fireTouch("touchstart", [penDown2], [palmHold, penDown2]);
  const penMove2 = makeTouch(5, 180, 185, 1, 1, 0.4);
  fireTouch("touchmove", [penMove2], [palmHold, penMove2]);
  fireTouch("touchend", [penMove2], [palmHold]);
  fireTouch("touchend", [palmHold], []);
  const afterPalmThenPen = pad.strokes.length - beforePalmThenPen;

  // 1e. Finger pan in fallback mode after penSeen=true (radiusX=15, radiusY=15, force=0)
  const beforeFinger = pad.strokes.length;
  const tf1 = makeTouch(6, 200, 220, 15, 15, 0);
  fireTouch("touchstart", [tf1], [tf1]);
  const tf2 = makeTouch(6, 200, 160, 15, 15, 0);
  fireTouch("touchmove", [tf2], [tf2]);
  fireTouch("touchend", [tf2], []);
  const afterFinger = pad.strokes.length - beforeFinger;

  // 1f. Typing tap in fallback mode
  window.PenSheet.tools.tool = "type";
  const tt1 = makeTouch(7, 100, 240, 1, 1, 0.4);
  fireTouch("touchstart", [tt1], [tt1]);
  fireTouch("touchend", [tt1], []);
  const editorOpened = Boolean(pad.typingBox);
  pad.typingBox?.blur();
  window.PenSheet.tools.tool = "pen";

  // 1g. Recovery: normal PointerEvent stroke after fallback
  const beforeRec = pad.strokes.length;
  c.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 11, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + 80, clientY: r.top + 260, buttons: 1, pressure: 0.5 }));
  c.dispatchEvent(new PointerEvent("pointermove", { pointerId: 11, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + 160, clientY: r.top + 260, buttons: 1, pressure: 0.5 }));
  c.dispatchEvent(new PointerEvent("pointerup", { pointerId: 11, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + 160, clientY: r.top + 260, buttons: 0, pressure: 0 }));
  const afterRecovery = pad.strokes.length - beforeRec;

  // 1h. Iframe focus loss (window.blur) commits an active pen stroke and clears pad.active
  const beforeBlur = pad.strokes.length;
  c.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 12, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + 80, clientY: r.top + 280, buttons: 1, pressure: 0.5 }));
  c.dispatchEvent(new PointerEvent("pointermove", { pointerId: 12, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + 160, clientY: r.top + 285, buttons: 1, pressure: 0.5 }));
  window.dispatchEvent(new Event("blur"));
  const blurCommitted = pad.strokes.length - beforeBlur === 1 && pad.active === null;

  // 1i. Symbol drawing square works via touch events alone (zero pointer* events)
  window.PenSheet.tools.tool = "type";
  const tt2 = makeTouch(8, 300, 290, 1, 1, 0.4);
  fireTouch("touchstart", [tt2], [tt2]);
  fireTouch("touchend", [tt2], []);
  pi.querySelector(".pen-symbol-btn")?.click();
  const symCanvas = document.querySelector(".pen-sym-canvas");
  let symTouchPicks = 0;
  if (symCanvas) {
    const sr = symCanvas.getBoundingClientRect();
    const mkS = (id, x, y) => new Touch({ identifier: id, target: symCanvas, clientX: sr.left + x, clientY: sr.top + y, radiusX: 1, radiusY: 1, force: 0.5 });
    const fireS = (type, t, all) => symCanvas.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: all, targetTouches: all, changedTouches: [t] }));
    const drawS = (id, pts) => {
      const first = mkS(id, pts[0][0], pts[0][1]);
      fireS("touchstart", first, [first]);
      let last = first;
      for (const [x, y] of pts.slice(1)) {
        last = mkS(id, x, y);
        fireS("touchmove", last, [last]);
      }
      fireS("touchend", last, []);
    };
    drawS(21, [[20, 100], [60, 100], [100, 100], [140, 100], [180, 100]]);
    drawS(22, [[130, 50], [155, 75], [180, 100], [155, 125], [130, 150]]);
    symTouchPicks = document.querySelectorAll(".pen-sym-picks .pen-symbol-pick").length;
    document.querySelector(".pen-sym-actions button:last-child")?.click();
  }
  pad.typingBox?.blur();
  window.PenSheet.tools.tool = "pen";

  // 1j. Open Settings popover dismisses via touchstart outside pen-toolbar (zero pointer* events)
  document.querySelector("pen-toolbar .pen-cog")?.click();
  const popWasOpen = !document.querySelector("pen-toolbar .pen-popover")?.hidden;
  const td = makeTouch(9, 40, 40, 10, 10, 0);
  fireTouch("touchstart", [td], [td]);
  fireTouch("touchend", [td], []);
  const popDismissedByTouch = popWasOpen && Boolean(document.querySelector("pen-toolbar .pen-popover")?.hidden);

  const iframeCssOk =
    getComputedStyle(document.documentElement).overscrollBehaviorY === "contain" &&
    getComputedStyle(pi.querySelector(".inkpad")).userSelect === "none";

  return { afterNormal, afterWedged, wedgedPts, afterPalm, afterPalmThenPen, afterFinger, editorOpened, afterRecovery, blurCommitted, symTouchPicks, popDismissedByTouch, iframeCssOk };
});

// 1j. Palm rejection on its own: past the pen grace period, with Finger draws on, a finger draws and a palm does not.
await page.waitForTimeout(3200);
const palmAlone = await page.evaluate(() => {
  const pad = document.querySelector("pen-input[name=q1]").pad;
  const c = pad.canvas;
  const r = c.getBoundingClientRect();
  const touch = (id, x, y, rad) => new Touch({ identifier: id, target: c, clientX: r.left + x, clientY: r.top + y, radiusX: rad, radiusY: rad, force: 0 });
  const swipe = (id, rad, y) => {
    const a = touch(id, 60, y, rad), b = touch(id, 200, y + 5, rad);
    c.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, cancelable: true, touches: [a], targetTouches: [a], changedTouches: [a] }));
    c.dispatchEvent(new TouchEvent("touchmove", { bubbles: true, cancelable: true, touches: [b], targetTouches: [b], changedTouches: [b] }));
    c.dispatchEvent(new TouchEvent("touchend", { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [b] }));
  };
  const fingers = window.PenSheet.tools.fingers;
  window.PenSheet.tools.fingers = "draw";
  const b1 = pad.strokes.length; swipe(20, 8, 300); const finger = pad.strokes.length - b1;
  const b2 = pad.strokes.length; swipe(21, 25, 330); const palm = pad.strokes.length - b2;
  window.PenSheet.tools.fingers = fingers;
  return { finger, palm };
});

// 2. Test horizontal top toolbar in Normal View (Boox 902x977)
const normalLayout = await page.evaluate(() => {
  const tb = document.querySelector("pen-toolbar");
  const r = tb.getBoundingClientRect();
  const cs = getComputedStyle(document.body);
  const padRect = document.querySelector("pen-input[name=q1] .inkpad").getBoundingClientRect();
  return {
    horizontal: r.width > r.height,
    tbRect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    bodyPadL: parseFloat(cs.paddingLeft),
    bodyPadR: parseFloat(cs.paddingRight),
    padW: Math.round(padRect.width),
  };
});
if (shotDir) await page.screenshot({ path: `${shotDir}/toolbar-normal-boox.png` });

// 3. Test docked toolbar in Full-Screen Task Pane (Boox 902x977)
await page.evaluate(() => window.PenSheet.enterTaskPane("q1"));
await page.waitForTimeout(150);
const paneLayout = await page.evaluate(() => {
  const topbar = document.getElementById("pen-task-topbar");
  const tb = document.querySelector("pen-toolbar");
  const tr = topbar.getBoundingClientRect();
  const tbr = tb.getBoundingClientRect();
  const cs = getComputedStyle(document.body);
  const padRect = document.querySelector("pen-input[name=q1] .inkpad").getBoundingClientRect();
  return {
    dockedInTopbar: tb.parentElement === topbar,
    topbarH: Math.round(tr.height),
    tbRect: { x: Math.round(tbr.x), y: Math.round(tbr.y), w: Math.round(tbr.width), h: Math.round(tbr.height) },
    bodyPadL: parseFloat(cs.paddingLeft),
    bodyPadR: parseFloat(cs.paddingRight),
    padW: Math.round(padRect.width),
  };
});
if (shotDir) await page.screenshot({ path: `${shotDir}/toolbar-pane-boox.png` });

// Open settings popover in task pane and verify it stays inside viewport
await page.locator("pen-toolbar .pen-cog").click();
await page.waitForTimeout(100);
const popRect = await page.evaluate(() => {
  const p = document.querySelector("pen-toolbar .pen-popover").getBoundingClientRect();
  return { left: Math.round(p.left), right: Math.round(p.right), top: Math.round(p.top), bottom: Math.round(p.bottom), vw: innerWidth, vh: innerHeight };
});
if (shotDir) await page.screenshot({ path: `${shotDir}/toolbar-popover-boox.png` });
await page.locator("pen-toolbar .pen-cog").click();

// Exit task pane and verify toolbar undocks cleanly
await page.evaluate(() => window.PenSheet.exitTaskPane());
await page.waitForTimeout(150);
const undocked = await page.evaluate(() => {
  const tb = document.querySelector("pen-toolbar");
  return { connected: tb.isConnected, parentTag: tb.parentElement?.tagName, horizontal: tb.getBoundingClientRect().width > tb.getBoundingClientRect().height };
});

const ok =
  touchRes.afterNormal === 1 &&
  touchRes.afterWedged === 1 &&
  touchRes.wedgedPts >= 3 &&
  touchRes.afterPalm === 0 &&
  palmAlone.finger === 1 && palmAlone.palm === 0 &&
  touchRes.afterPalmThenPen === 1 &&
  touchRes.afterFinger === 0 &&
  touchRes.editorOpened === true &&
  touchRes.afterRecovery === 1 &&
  touchRes.blurCommitted === true &&
  touchRes.symTouchPicks >= 1 &&
  touchRes.popDismissedByTouch === true &&
  touchRes.iframeCssOk === true &&
  normalLayout.horizontal &&
  normalLayout.bodyPadR < 30 &&
  paneLayout.dockedInTopbar &&
  paneLayout.bodyPadL === paneLayout.bodyPadR &&
  paneLayout.padW >= 855 &&
  paneLayout.topbarH <= 54 &&
  popRect.left >= 0 && popRect.right <= popRect.vw &&
  undocked.connected && undocked.horizontal &&
  errors.length === 0;

console.log(JSON.stringify({ touchRes, palmAlone, normalLayout, paneLayout, popRect, undocked, errors }, null, 2));
console.log("TOUCH_AND_TOOLBAR_OK", ok);
await browser.close();
srv.close();
if (!ok) process.exit(1);
