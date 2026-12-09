import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const bundle = process.argv[2];
const dir = new URL(".", import.meta.url);
const f = (n) => fileURLToPath(new URL(n, dir));
const srv = await serve({ "/pane.html": f("pane.html"), "/vary.html": f("vary.html"), "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const errors = [];
const sizes = [["desktop", 1000, 800], ["boox", 824, 1100], ["phone", 390, 760]];
const results = [];
for (const [name, w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  for (const [file, q] of [["pane.html", "q2"], ["pane.html", "q3"], ["vary.html", "q3"]]) {
    await page.goto(`${srv.base}/${file}`); await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad));
    await page.evaluate((q) => window.PenSheet.enterTaskPane(q), q); await page.waitForTimeout(150);
    for (const hidden of [false, true]) {
      if (hidden) { await page.evaluate(() => [...document.querySelectorAll(".pen-task-chip")].find((b) => /prompt/i.test(b.textContent))?.click()); await page.waitForTimeout(150); }
      const m = await page.evaluate(() => {
        const bar = document.getElementById("pen-focus-bar"); const sub = document.querySelector("pen-submit"); const low = Math.max(bar?.getBoundingClientRect().bottom ?? 0, sub && sub.getClientRects().length ? sub.getBoundingClientRect().bottom : 0); const vis = [...document.querySelectorAll("pen-input")].find((x) => x.offsetParent !== null); const padH = Math.round(vis.pad.el.getBoundingClientRect().height); const floor = Math.min(320, Math.round(innerHeight * 0.4));
        const line = parseFloat(getComputedStyle(document.querySelector(".pen-task-pane .inkpad:not(.pen-focus-hidden *)") ?? document.body).getPropertyValue("--line")) || 0;
        return { scrollMax: Math.round(document.scrollingElement.scrollHeight - innerHeight), gapBelowBar: Math.round(innerHeight - low), atFloor: padH <= Math.max(floor, Math.ceil(vis.pad.height * vis.pad.scale)) + 3, line: Math.round(line) };
      });
      results.push({ size: name, file, q, prompt: hidden ? "hidden" : "shown", ...m, ok: m.gapBelowBar <= m.line + 40 && (m.atFloor || (m.scrollMax <= 1 && m.gapBelowBar >= 0)) });
    }
  }
  await page.close();
}
const measure = () => page.evaluate(() => {
  const bar = document.getElementById("pen-focus-bar");
  const top = document.getElementById("pen-task-topbar")?.getBoundingClientRect().bottom ?? 0;
  const head = document.querySelector("html.pen-task-pane section:not(.pen-focus-hidden) h2, html.pen-task-pane h2:not(.pen-focus-hidden *)");
  const sub = document.querySelector("pen-submit");
  return { scrollMax: Math.round(document.scrollingElement.scrollHeight - innerHeight), gapBelowBar: Math.round(innerHeight - low), atFloor: padH <= Math.max(floor, Math.ceil(vis.pad.height * vis.pad.scale)) + 3, headBelowTopbar: head ? Math.round(head.getBoundingClientRect().top - top) : null, submitShown: Boolean(sub && sub.getClientRects().length) };
});
for (const [from, to] of [[[1000, 800], [390, 760]], [[824, 1100], [1100, 824]], [[390, 760], [760, 390]]]) {
  const page = await browser.newPage({ viewport: { width: from[0], height: from[1] } });
  page.on("pageerror", (e) => errors.push(`resize: ${e.message}`));
  await page.goto(`${srv.base}/pane.html`); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad));
  await page.evaluate(() => window.PenSheet.enterTaskPane("q2")); await page.waitForTimeout(150);
  await page.setViewportSize({ width: to[0], height: to[1] }); await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const bar = document.getElementById("pen-focus-bar"); const sub = document.querySelector("pen-submit"); const low = Math.max(bar?.getBoundingClientRect().bottom ?? 0, sub && sub.getClientRects().length ? sub.getBoundingClientRect().bottom : 0); const vis = [...document.querySelectorAll("pen-input")].find((x) => x.offsetParent !== null); const padH = Math.round(vis.pad.el.getBoundingClientRect().height); const floor = Math.min(320, Math.round(innerHeight * 0.4));
    const top = document.getElementById("pen-task-topbar")?.getBoundingClientRect().bottom ?? 0;
    const pad = [...document.querySelectorAll("pen-input")].find((x) => x.offsetParent !== null);
    const head = pad?.closest("section")?.querySelector("h2");
    return { scrollMax: Math.round(document.scrollingElement.scrollHeight - innerHeight), gapBelowBar: Math.round(innerHeight - low), atFloor: padH <= Math.max(floor, Math.ceil(vis.pad.height * vis.pad.scale)) + 3, headBelowTopbar: head ? Math.round(head.getBoundingClientRect().top - top) : null, line: Math.round(parseFloat(getComputedStyle(pad.pad.el).getPropertyValue("--line")) || 0) };
  });
  results.push({ size: `resize ${from.join("x")} to ${to.join("x")}`, ...m, ok: m.gapBelowBar <= m.line + 40 && (m.atFloor || (m.scrollMax <= 1 && m.gapBelowBar >= 0)) && (m.headBelowTopbar === null || m.headBelowTopbar >= 0) });
  await page.close();
}
for (const r of results) console.log(JSON.stringify(r));
console.log("ALL_FIT", results.every((r) => r.ok), "errors", JSON.stringify(errors));
await browser.close(); srv.close();
