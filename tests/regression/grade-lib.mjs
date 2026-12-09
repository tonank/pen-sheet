import { CHROME, REPO, OUT } from "./env.mjs";
// Shared helpers for grade-*.mjs UX exploration scripts.
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
export const VIEWPORTS = { desktop: { width: 1366, height: 768 }, tablet: { width: 992, height: 1323 } };

// `bundle` picks the pen-sheet.js under test; the repo's dist is the default.
export async function setup(bundle = `${REPO}/dist/pen-sheet.js`) {
  const srv = await serve({
    "/examples/algorithms-midterm.html": `${REPO}/examples/algorithms-midterm.html`,
    "/examples/calculus-physics.html": `${REPO}/examples/calculus-physics.html`,
    "/dist/pen-sheet.js": bundle,
  });
  const browser = await chromium.launch({ executablePath: CHROME });
  return { srv, browser };
}

export function gradeReply(overrides = {}) {
  return {
    questions: [
      { id: "q1", readAs: "split [7,2,9] [4,1] ... merge → [1,2,4,7,9]; log2 n levels, O(n) each → O(n log n)", badge: "Solid trace", verdict: "correct", points: 4, met: [1, 2, 3], feedback: "Your recursion tree is **complete** and each level does $O(n)$ work, so $T(n)=O(n\\log n)$.", nextTime: "Keep labelling the level count." },
      { id: "q2", readAs: "dp = 0 1 2 1 1 2 3 2", verdict: "incorrect", points: 0, met: [1], feedback: "Your base case is right, but $dp[6]$ should be **2** (3+3), not 3. You followed the greedy choice.", nudge: "Which two coins add to 6?", solution: "dp = [0,1,2,1,1,2,2,2]; greedy picks 4+1+1 for s=6.", nextTime: "Check every coin for each cell, not just the largest.", marks: [{ kind: "cross", x: 0.7, y: 0.4, w: 0.1, h: 0.3, note: "dp[6]=2" }] },
      { id: "q3", readAs: "", verdict: "blank", points: 0, feedback: "Nothing written yet. Start by tracing the loop on A=[1,2] with target 2." },
    ],
    summary: "Strong on recursion; the DP table slipped where greedy and optimal differ. Practise filling DP tables cell by cell.",
    ...overrides,
  };
}
export const openAiBody = (content) => JSON.stringify({ choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) } }] });

// Open a quiz with an OpenAI own-key grader whose chat endpoint is served by `chat(route, n)`.
export async function openQuiz(browser, srv, { vp = "desktop", path = "/examples/algorithms-midterm.html", grader = { provider: "openai", apiKey: "sk-test" }, chat, init, keepStorage = false, context: ctx0 } = {}) {
  const context = ctx0 ?? await browser.newContext({ viewport: VIEWPORTS[vp], acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"], hasTouch: vp === "tablet" });
  const page = await context.newPage();
  const log = { errors: [], console: [], chat: 0, models: 0 };
  page.on("pageerror", (e) => log.errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") log.console.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
  await page.route("https://api.openai.com/v1/models", (r) => { log.models++; r.fulfill({ status: 500, body: "{}" }); });
  await page.route("https://api.openai.com/v1/chat/completions", async (r) => { log.chat++; if (chat) await chat(r, log.chat); else r.abort(); });
  await page.route("https://api.anthropic.com/**", (r) => r.abort());
  if (!keepStorage) await page.addInitScript((g) => { if (!sessionStorage.getItem("__init")) { localStorage.clear(); if (g) localStorage.setItem("pen:grader", JSON.stringify(g)); sessionStorage.setItem("__init", "1"); } }, grader);
  if (init) await page.addInitScript(init);
  await page.goto(srv.base + path);
  await ready(page);
  return { page, context, log };
}
export const ready = (page) => page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad && (p.pad.laidOutWidth || p.offsetParent === null)), null, { timeout: 15000 });

// Write with a real pen pointer through CDP.
export async function penWrite(page, name, { lines = 2, dx = 0 } = {}) {
  const loc = page.locator(`pen-input[name=${name}] canvas`).first();
  await loc.scrollIntoViewIfNeeded();
  const box = await loc.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const ev = (type, x, y, extra = {}) => cdp.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "pen", force: 0.5, ...extra });
  for (let l = 0; l < lines; l++) {
    const x0 = box.x + 40 + dx, y0 = box.y + 50 + l * 50;
    await ev("mousePressed", x0, y0);
    for (let i = 1; i <= 18; i++) await ev("mouseMoved", x0 + i * 14, y0 + Math.sin(i) * 12);
    await ev("mouseReleased", x0 + 18 * 14, y0);
  }
  await cdp.detach();
  await page.waitForTimeout(150);
}
export async function clickHandIn(page) {
  await page.locator("pen-submit .pen-send").first().click();
  const anyway = page.locator(".pen-confirm-send");
  if (await anyway.count()) await anyway.first().click();
}
export async function statusInfo(page) {
  return page.evaluate(() => {
    const st = document.querySelector("pen-submit .pen-status");
    const send = document.querySelector("pen-submit .pen-send");
    return { status: st?.innerText.replace(/\s+/g, " ").trim().slice(0, 600) ?? "", send: send ? { text: send.textContent, disabled: send.disabled, hidden: send.hidden } : null, verdicts: [...document.querySelectorAll(".pen-feedback")].map((e) => `${e.dataset.for}:${e.dataset.verdict}`) };
  });
}
export { REPO, OUT };
