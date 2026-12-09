import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
// The pad's corner buttons never cover a printed problem: on a narrow pad the paper starts below them, and ink and typing still land under the pointer.
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const bundle = process.argv[2];
const srv = await serve({ "/": fileURLToPath(new URL("barclear.html", import.meta.url)), "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const errors = []; const out = {};
const covered = (page, n) => page.evaluate((n) => {
  const pad = document.querySelector(`pen-input[name=${n}]`).pad;
  const bar = pad.el.querySelector(".pen-pad-top-actions").getBoundingClientRect();
  const c = pad.canvas.getBoundingClientRect();
  const holder = document.createElement("div"); holder.style.cssText = "position:absolute;left:0;top:0;visibility:hidden"; holder.innerHTML = pad.band.svg; document.body.append(holder);
  const marks = [...holder.querySelectorAll("text, line, path")].map((t) => t.getBBox()); holder.remove();
  return marks.some((b) => c.left + (b.x + b.width) * pad.scale > bar.left && c.left + b.x * pad.scale < bar.right && c.top + (b.y + b.height) * pad.scale > bar.top && c.top + b.y * pad.scale < bar.bottom);
}, n);
const strip = (page, n) => page.evaluate((n) => document.querySelector(`pen-input[name=${n}]`).pad.barClear ?? 0, n);
for (const [w, touch] of [[600, true], [992, true], [1280, false]]) { const boox = w === 992;
  const ctx = await browser.newContext({ viewport: { width: w, height: boox ? 1323 : 1000 }, hasTouch: touch, isMobile: boox, deviceScaleFactor: boox ? 1.875 : 1 });
  const page = await ctx.newPage(); page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(srv.base + "/"); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  out[w] = { coveredLong: await covered(page, "long"), coveredShort: await covered(page, "short"), coveredCol: await covered(page, "col"), stripLong: await strip(page, "long"), stripShort: await strip(page, "short"), stripCol: await strip(page, "col") };
  if (w === 600) {
    // Ink lands under the pointer below the strip.
    const c = await page.locator("pen-input[name=long] canvas").first().boundingBox();
    const x = c.x + 100, y = c.y + 120;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 80, y + 4, { steps: 6 }); await page.mouse.up();
    out[w].inkOffset = await page.evaluate(([x, y]) => { const pad = document.querySelector("pen-input[name=long]").pad; const r = pad.canvas.getBoundingClientRect(); const [px, py] = pad.strokes[0].points[0]; return Math.round(Math.hypot(r.left + px * pad.scale - x, r.top + py * pad.scale - y)); }, [x, y]);
    // A rect cleared mid-stroke (a scroll or resize) is measured again, and the stroke keeps its points.
    await page.mouse.move(x, y + 40); await page.mouse.down(); await page.mouse.move(x + 30, y + 42, { steps: 2 });
    await page.evaluate(() => { document.querySelector("pen-input[name=long]").pad.rect = null; });
    await page.mouse.move(x + 80, y + 44, { steps: 3 }); await page.mouse.up();
    out[w].rectResetPoints = await page.evaluate(() => document.querySelector("pen-input[name=long]").pad.strokes.at(-1)?.points.length ?? 0);
    // The typing box opens where the tap was.
    await page.evaluate(() => { window.PenSheet.tools.tool = "type"; });
    await page.mouse.click(x, y + 100);
    await page.waitForSelector("pen-input[name=long] textarea, pen-input[name=long] [contenteditable]");
    out[w].typeOffset = await page.evaluate((y) => { const ed = document.querySelector("pen-input[name=long] textarea, pen-input[name=long] [contenteditable]").getBoundingClientRect(); return Math.round(Math.abs(ed.top + ed.height / 2 - y)); }, y + 100);
    await page.keyboard.press("Escape");
  }
  if (w !== 992) {
    // A teacher stamp lands where the paper was tapped, below the strip at 600 and with no strip at 1280 (centre within 3 paper units).
    await page.evaluate(() => { window.PenSheet.tools.tool = "pen"; window.PenSheet.openManualReview(); });
    await page.locator('.pen-stamp-pick[data-for="long"][data-kind="tick"]').click();
    await page.locator("pen-input[name=long] canvas").first().scrollIntoViewIfNeeded();
    const cs = await page.locator("pen-input[name=long] canvas").first().boundingBox();
    await page.mouse.click(cs.x + 200, cs.y + 80);
    out[w].stampOffset = await page.evaluate(() => { const pad = document.querySelector("pen-input[name=long]").pad; const m = pad.marks.at(-1); return m ? Math.round(Math.hypot(m.x + m.w / 2 - 200 / pad.scale, m.y + m.h / 2 - 80 / pad.scale)) : -1; });
  }
  await ctx.close();
}
const ok = Object.values(out).every((o) => !o.coveredLong && !o.coveredShort && !o.coveredCol) && out[600].stripLong > 0 && out[600].stripShort === 0 && out[992].stripLong > 0 && out[1280].stripLong === 0 && Object.values(out).every((o) => o.stripCol === 0) && out[600].inkOffset <= 2 && out[600].rectResetPoints >= 5 && errors.length === 0 && out[600].typeOffset <= 40 && [600, 1280].every((w) => out[w].stampOffset >= 0 && out[w].stampOffset <= 3);
console.log(JSON.stringify(out)); console.log(ok ? "BARCLEAR ALL_OK" : "BARCLEAR FAIL", "errors", JSON.stringify(errors));
await browser.close(); srv.close();
