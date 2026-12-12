import { chromium } from "playwright-core";
import { CHROME, HERE } from "./env.mjs";
import { serve } from "./serve.mjs";

const server = await serve({ "/": HERE + "/pane.html", "/pen-sheet.js": process.argv[2] });
const browser = await chromium.launch({ executablePath: CHROME });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(server.base);
  await page.click("pen-input[name=q1] .pen-expand-in");
  await page.waitForSelector(".pen-task-dot[aria-current]");
  const result = await page.evaluate(async () => {
    const pad = document.querySelector("pen-input").pad;
    const dot = document.querySelector(".pen-task-dot[aria-current]");
    const state = answered => dot.isConnected && dot.dataset.answered === String(answered)
      && [dot.title, dot.getAttribute("aria-label")].every(s => /\banswered\b/.test(s) === answered);
    const rect = pad.canvas.getBoundingClientRect();
    const send = (type, x, buttons = type === "pointerdown" ? 1 : 0) => pad.canvas.dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, pointerId: 7, pointerType: "pen",
      clientX: rect.left + x, clientY: rect.top + 80,
      buttons, pressure: buttons ? 0.6 : 0,
    }));
    send("pointerdown", 50);
    send("pointerup", 100);
    const points = pad.strokes[0].points;
    const flick = points.length === 2 && Math.abs((points[1][0] - points[0][0]) * pad.scale - 50) < 1;
    const written = state(true);
    pad.undo();
    const cleared = state(false);
    pad.redo();
    const restored = state(true);
    send("pointerdown", 110);
    send("pointerup", 110);
    const tap = pad.strokes.at(-1).points.length === 1;
    send("pointerdown", 140);
    send("pointercancel", 250);
    const cancel = pad.strokes.at(-1).points.length === 1;
    // Two hits before the next frame share a paint. A final hit must be visible on release.
    const ctx = pad.canvas.getContext("2d");
    const clear = ctx.clearRect.bind(ctx);
    let paints = 0;
    ctx.clearRect = (...args) => { paints++; clear(...args); };
    send("pointerdown", 20, 32);
    send("pointermove", 60, 32);
    send("pointermove", 110, 32);
    await new Promise(requestAnimationFrame);
    const batched = paints === 1 && pad.strokes.length === 1;
    send("pointermove", 140, 32);
    send("pointerup", 140);
    const flushed = paints === 2 && pad.isEmpty && state(false);
    pad.undo();
    const afterUndo = paints;
    await new Promise(requestAnimationFrame);
    const undo = paints === afterUndo && pad.strokes.length === 3 && state(true);
    return { flick, written, cleared, restored, tap, cancel, batched, flushed, undo };
  });
  console.log(result, errors);
  if (!errors.length && Object.values(result).every(Boolean)) console.log("QUICK_INK_OK");
} finally {
  await browser.close();
  server.close();
}
