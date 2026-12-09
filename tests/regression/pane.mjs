import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const bundle = process.argv[2];
const dir = new URL(".", import.meta.url);
const srv = await serve({ "/": fileURLToPath(new URL("pane.html", dir)), "/pen-sheet.js": bundle, "/other.html": fileURLToPath(new URL("pane.html", dir)) });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
const errors = []; page.on("pageerror", (e) => errors.push(e.message));
const ready = () => page.waitForFunction(() => document.querySelectorAll("pen-input").length === 3 && [...document.querySelectorAll("pen-input")].every((p) => p.pad));
const state = () => page.evaluate(() => ({
  url: location.pathname, pane: document.documentElement.classList.contains("pen-task-pane"), len: history.length,
  title: document.querySelector(".pen-task-title strong")?.textContent ?? null,
  back: document.querySelector(".pen-task-back")?.textContent ?? null,
  dots: [...document.querySelectorAll(".pen-task-dot")].map((d) => d.textContent + (d.getAttribute("aria-current") ? "*" : "") + (d.dataset.answered === "true" ? "a" : "")).join(" "),
  barButtons: [...document.querySelectorAll("#pen-focus-bar > button")].map((b) => b.textContent).join(" | "),
  visible: [...document.querySelectorAll("pen-input")].filter((p) => p.offsetParent !== null).map((p) => p.name).join(","),
  expand: document.querySelector("pen-input[name=q1] .pen-expand-in")?.textContent ?? null,
}));
const log = (step, s) => console.log(step.padEnd(34), JSON.stringify(s));
await page.goto(srv.base + "/other.html"); await ready();
await page.evaluate(() => localStorage.clear());
await page.goto(srv.base + "/"); await ready();
log("start", await state());
await page.click("pen-input[name=q2] .pen-expand-in"); await page.waitForTimeout(100);
log("open q2 via pad button", await state());
const scrollInfo = () => page.evaluate(() => ({ y: Math.round(scrollY), max: Math.round(document.scrollingElement.scrollHeight - innerHeight) }));
log("before PageDown scroll", await scrollInfo());
await page.keyboard.press("PageDown"); await page.waitForTimeout(150);
log("PageDown #1", { ...(await state()), ...(await scrollInfo()) });
await page.keyboard.press("PageDown"); await page.waitForTimeout(150);
log("PageDown #2", { ...(await state()), ...(await scrollInfo()) });
await page.keyboard.press("PageUp"); await page.waitForTimeout(150);
log("PageUp at top", { ...(await state()), ...(await scrollInfo()) });
await page.click(".pen-task-dot:nth-child(1)"); await page.waitForTimeout(100);
log("tap dot 1", await state());
await page.keyboard.press("ArrowRight"); await page.waitForTimeout(100);
log("ArrowRight", await state());
await page.goBack(); await page.waitForTimeout(300);
log("Back gesture", await state());
await page.click("pen-input[name=q3] .pen-expand-in"); await page.waitForTimeout(900);
log("open q3", await state());
await page.reload(); await ready(); await page.waitForTimeout(200);
log("after reload", await state());
await page.goBack(); await page.waitForTimeout(500); await ready();
log("Back after reload", await state());
await page.click("pen-input[name=q1] .pen-expand-in"); await page.waitForTimeout(100);
await page.keyboard.press("Escape"); await page.waitForTimeout(100);
log("open q1 + Esc", await state());
console.log("errors", errors);
await browser.close(); srv.close();
