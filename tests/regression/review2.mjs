import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const bundle = process.argv[2];
const dir = new URL(".", import.meta.url);
const html = fileURLToPath(new URL("review.html", dir));
const srv = await serve({ "/": html, "/other.html": html, "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
const errors = []; page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) => d.accept());
const ready = () => page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad && (p.pad.laidOutWidth || p.offsetParent === null)));
await page.goto(srv.base + "/"); await page.evaluate(() => localStorage.clear()); await page.reload(); await ready();
// R1 stale solution/hint after fresh retake
const read1 = () => page.evaluate(() => {
  const p = document.querySelector("[name=q1]");
  return { problem: p.getAttribute("problem"), solAttr: p.getAttribute("solution"), solShown: p.querySelector(".pen-selfcheck-box .pen-md")?.textContent, hintShown: p.querySelector(".pen-hint-box .pen-md")?.textContent, p1: document.getElementById("p1").textContent };
});
console.log("R1 before", JSON.stringify(await read1()));
for (let i = 0; i < 3; i++) { await page.evaluate(() => window.PenSheet.freshRetake()); await page.waitForTimeout(50); }
console.log("R1 after retakes", JSON.stringify(await read1()));
// R6 height math across retakes for q2 (band line count changes)
const h2 = [];
for (let i = 0; i < 12; i++) { await page.evaluate(() => window.PenSheet.freshRetake()); await page.waitForTimeout(20); h2.push(await page.evaluate(() => { const p = document.querySelector("[name=q2]").pad; return `${p.band.height}/${p.height}/${p.height - p.band.height}`; })); }
console.log("R6 q2 band/height/below:", [...new Set(h2)].join(" "));
// R2 page-turn while reference overlay open
const cur = () => page.evaluate(() => ({ cur: document.querySelector(".pen-task-dot[aria-current]")?.textContent ?? null, ref: Boolean(document.getElementById("pen-ref-backdrop")), scratch: Boolean(document.getElementById("pen-scratch-backdrop")) }));
await page.click("pen-input[name=q1] .pen-expand-in"); await page.waitForTimeout(150);
console.log("R2 in pane", JSON.stringify(await cur()));
await page.keyboard.press("Alt+r"); await page.waitForTimeout(150);
console.log("R2 ref open", JSON.stringify(await cur()));
await page.keyboard.press("ArrowRight"); await page.waitForTimeout(150);
console.log("R2 ArrowRight w/ ref open", JSON.stringify(await cur()));
await page.keyboard.press("PageDown"); await page.waitForTimeout(150);
console.log("R2 PageDown w/ ref open", JSON.stringify(await cur()));
await page.keyboard.press("Escape"); await page.waitForTimeout(100);
await page.keyboard.press("Alt+s"); await page.waitForTimeout(150);
console.log("R2 scratch open", JSON.stringify(await cur()));
await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(150);
console.log("R2 ArrowLeft w/ scratch open", JSON.stringify(await cur()));
await page.keyboard.press("Escape"); await page.waitForTimeout(100);
await page.keyboard.press("Escape"); await page.waitForTimeout(100);
console.log("pane after 2x Esc", await page.evaluate(() => document.documentElement.classList.contains("pen-task-pane")));
// R4
await page.goto(srv.base + "/other.html"); await ready();
await page.goto(srv.base + "/"); await ready();
await page.click("pen-input[name=q2] .pen-expand-in"); await page.waitForTimeout(900);
for (let i = 0; i < 2; i++) { await page.reload(); await ready(); await page.waitForTimeout(900); }
const st = () => page.evaluate(() => ({ path: location.pathname, pane: document.documentElement.classList.contains("pen-task-pane"), len: history.length, state: history.state }));
console.log("R4 after 2 reloads", JSON.stringify(await st()));
for (let i = 1; i <= 5; i++) { await page.goBack(); await page.waitForTimeout(700); try { await ready(); } catch {} const s = await st(); console.log(`R4 back #${i}`, JSON.stringify(s)); if (s.path === "/other.html") break; }
console.log("errors", errors);
await browser.close(); srv.close();
