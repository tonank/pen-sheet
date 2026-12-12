import { CHROME, REPO, OUT, HERE } from "../env.mjs";
import { chromium } from "playwright-core";
import { serve } from "../serve.mjs";
import fs from "node:fs";
import path from "node:path";

const repo = REPO;
const bundle = `${repo}/dist/pen-sheet.js`;
const outDir = OUT;

// Create a single-question page and a multi-question page with <pen-submit>
const singleHtml = path.join(outDir, "single.html");
fs.writeFileSync(singleHtml, `<!doctype html><html><head><meta charset="utf-8"><title>Single</title><script src="/pen-sheet.js"></script></head><body>
<pen-header title="Single Q"></pen-header>
<pen-toolbar></pen-toolbar>
<section><h2>1. Only question</h2><p>Solve 2 + 2.</p><pen-input name="q1" label="Only Q" points="2" paper="ruled" height="300"></pen-input></section>
<pen-submit></pen-submit>
</body></html>`);

const srv = await serve({
  "/fresh.html": `${repo}/examples/fresh-practice.html`,
  "/dist/pen-sheet.js": bundle,
  "/pen-sheet.js": bundle,
  "/single.html": singleHtml,
  "/pane.html": HERE + "/pane.html",
});

const browser = await chromium.launch({ executablePath: CHROME });

async function inspectPane(page) {
  return page.evaluate(() => {
    const topbar = document.getElementById("pen-task-topbar");
    const bar = document.getElementById("pen-focus-bar");
    const sub = document.querySelector("pen-submit");
    const pad = [...document.querySelectorAll("pen-input")].find((x) => x.offsetParent !== null);
    const sec = pad?.closest("section");
    const head = sec?.querySelector("h2");
    const pts = pad?.querySelector(".pen-pad-pts");
    const expandBtn = pad?.querySelector(".pen-expand-in");
    return {
      vw: window.innerWidth,
      vh: window.innerHeight,
      cssTaskTop: getComputedStyle(document.documentElement).getPropertyValue("--pen-task-top").trim(),
      topbarH: topbar ? Math.round(topbar.getBoundingClientRect().height) : null,
      topbarBottom: topbar ? Math.round(topbar.getBoundingClientRect().bottom) : null,
      headTop: head ? Math.round(head.getBoundingClientRect().top) : null,
      headGap: topbar && head ? Math.round(head.getBoundingClientRect().top - topbar.getBoundingClientRect().bottom) : null,
      scrollMax: Math.round(document.scrollingElement.scrollHeight - window.innerHeight),
      barBottom: bar ? Math.round(bar.getBoundingClientRect().bottom) : null,
      submitVisible: Boolean(sub && sub.getClientRects().length),
      submitBottom: sub && sub.getClientRects().length ? Math.round(sub.getBoundingClientRect().bottom) : null,
      padH: pad ? Math.round(pad.pad.el.getBoundingClientRect().height) : null,
      minCssH: pad ? pad.pad.minCssHeight : null,
      expandVisible: Boolean(expandBtn && getComputedStyle(expandBtn).display !== "none"),
      ptsRect: pts ? { top: Math.round(pts.getBoundingClientRect().top - pad.pad.el.getBoundingClientRect().top), bottom: Math.round(pad.pad.el.getBoundingClientRect().bottom - pts.getBoundingClientRect().bottom) } : null,
    };
  });
}

console.log("=== 1. Resize desktop 1000x800 -> phone 390x760 (topbar wraps 1 row -> 2 rows) ===");
{
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  await page.goto(`${srv.base}/fresh.html`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  await page.evaluate(() => window.PenSheet.enterTaskPane("q1"));
  await page.waitForTimeout(150);
  console.log("before resize:", JSON.stringify(await inspectPane(page)));
  await page.setViewportSize({ width: 390, height: 760 });
  await page.waitForTimeout(450);
  console.log("after resize to 390x760:", JSON.stringify(await inspectPane(page)));
  await page.close();
}

console.log("\n=== 2. Resize phone 390x760 -> landscape 760x390 (topbar unwraps 2 rows -> 1 row) ===");
{
  const page = await browser.newPage({ viewport: { width: 390, height: 760 } });
  await page.goto(`${srv.base}/fresh.html`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  await page.evaluate(() => window.PenSheet.enterTaskPane("q1"));
  await page.waitForTimeout(150);
  console.log("before resize:", JSON.stringify(await inspectPane(page)));
  await page.setViewportSize({ width: 760, height: 390 });
  await page.waitForTimeout(450);
  console.log("after resize to 760x390:", JSON.stringify(await inspectPane(page)));
  await page.close();
}

console.log("\n=== 3. Last question with <pen-submit> visible ===");
for (const [label, w, h] of [["desktop", 1000, 800], ["boox", 824, 1100], ["phone", 390, 760]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${srv.base}/fresh.html`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  await page.evaluate(() => window.PenSheet.enterTaskPane([...document.querySelectorAll("pen-input")].at(-1).name));
  await page.waitForTimeout(150);
  console.log(label, "last:", JSON.stringify(await inspectPane(page)));
  await page.close();
}

console.log("\n=== 4. Single question worksheet with <pen-submit> ===");
{
  const page = await browser.newPage({ viewport: { width: 824, height: 1100 } });
  await page.goto(`${srv.base}/single.html`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  await page.evaluate(() => window.PenSheet.enterTaskPane("q1"));
  await page.waitForTimeout(150);
  console.log("single q1:", JSON.stringify(await inspectPane(page)));
  await page.close();
}

console.log("\n=== 5. Flagged pad (2px border) in full screen ===");
{
  const page = await browser.newPage({ viewport: { width: 824, height: 1100 } });
  await page.goto(`${srv.base}/fresh.html`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  await page.evaluate(() => window.PenSheet.enterTaskPane("q2"));
  await page.waitForTimeout(100);
  console.log("unflagged q2:", JSON.stringify(await inspectPane(page)));
  await page.evaluate(() => document.querySelector(".pen-task-topbar .pen-task-chip[title*='Flag'], .pen-task-topbar .pen-task-chip[aria-pressed]")?.nextElementSibling?.click());
  await page.evaluate(() => [...document.querySelectorAll(".pen-task-chip")].find((b) => b.textContent.includes("⚑"))?.click());
  await page.waitForTimeout(150);
  console.log("flagged q2:", JSON.stringify(await inspectPane(page)));
  await page.close();
}

console.log("\n=== 6. Resize while pen stroke active (does it ever refit after stroke finishes?) ===");
{
  const page = await browser.newPage({ viewport: { width: 824, height: 1100 } });
  await page.goto(`${srv.base}/fresh.html`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  await page.evaluate(() => window.PenSheet.enterTaskPane("q2"));
  await page.waitForTimeout(150);
  const before = await inspectPane(page);
  // Start a pen stroke and hold it down across the 250ms resize debounce
  await page.evaluate(() => {
    const c = document.querySelector("[name=q2]").pad.canvas;
    const r = c.getBoundingClientRect();
    c.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + 100, clientY: r.top + 100, buttons: 1, pressure: 0.5 }));
  });
  await page.setViewportSize({ width: 1100, height: 650 });
  await page.waitForTimeout(400); // debounce fires while pen is down
  await page.evaluate(() => {
    const c = document.querySelector("[name=q2]").pad.canvas;
    const r = c.getBoundingClientRect();
    c.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + 150, clientY: r.top + 100, buttons: 0, pressure: 0 }));
  });
  await page.waitForTimeout(400);
  const after = await inspectPane(page);
  console.log("before:", JSON.stringify({ vh: before.vh, minCssH: before.minCssH, scrollMax: before.scrollMax }));
  console.log("after stroke up:", JSON.stringify({ vh: after.vh, minCssH: after.minCssH, scrollMax: after.scrollMax }));
  await page.close();
}

console.log("\n=== 7. Non-last question when graded (pen-submit + pen-feedback visible) ===");
{
  const page = await browser.newPage({ viewport: { width: 824, height: 1100 } });
  await page.goto(`${srv.base}/fresh.html`);
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  await page.evaluate(() => {
    // Save a graded state and reload into q2
    const key = Object.keys(localStorage).find((k) => k.startsWith("pen-sheet")) || `pen-sheet:${location.pathname}`;
    const raw = JSON.parse(localStorage.getItem(key) || "{}");
    raw.graded = { summary: "Good effort.", grades: { q2: { verdict: "partial", points: 1, feedback: "Check your borrow in the tens column." } } };
    localStorage.setItem(key, JSON.stringify(raw));
  });
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  await page.evaluate(() => window.PenSheet.enterTaskPane("q2"));
  await page.waitForTimeout(150);
  console.log("graded q2:", JSON.stringify(await inspectPane(page)));
  await page.close();
}

await browser.close();
srv.close();
