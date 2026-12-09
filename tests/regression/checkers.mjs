import { CHROME, HERE } from "./env.mjs";
// Any AI can check a quiz: own-key graders (Grok, ChatGPT, Gemini, OpenAI-compatible) send the right request with the newest
// model, and with no grader the student gets one PDF and a grading prompt that carry the author's instructions.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { serve } from "./serve.mjs";
const bundle = process.argv[2];
const here = HERE + "/";
const srv = await serve({ "/": here + "checkers.html", "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const errors = [];
const results = {};
const reply = JSON.stringify({ choices: [{ message: { content: JSON.stringify({ questions: [{ id: "q1", verdict: "correct", feedback: "Right order." }, { id: "q2", verdict: "partial", feedback: "Check k." }], summary: "Solid." }) } }] });

async function open(grader, routes = {}) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 900 }, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  const calls = [];
  for (const [pattern, handler] of Object.entries(routes)) {
    await page.route(pattern, async (route) => {
      const req = route.request();
      calls.push({ url: req.url(), method: req.method(), auth: req.headers().authorization ?? null, body: req.postData() ? JSON.parse(req.postData()) : null });
      await handler(route);
    });
  }
  await page.route("https://api.anthropic.com/**", (r) => r.abort());
  await page.addInitScript((g) => { localStorage.clear(); if (g) localStorage.setItem("pen:grader", JSON.stringify(g)); }, grader);
  await page.goto(srv.base + "/");
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  for (const name of ["q1", "q2"]) {
    const box = await page.locator(`pen-input[name=${name}] canvas`).first().boundingBox();
    await page.mouse.move(box.x + 50, box.y + 50); await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + 50 + i * 12, box.y + 50 + (i % 3) * 10);
    await page.mouse.up();
  }
  await page.fill("textarea[name=q3]", "So range scans walk the leaves → no climbing back up.");
  await page.waitForTimeout(250);
  return { page, context, calls };
}
async function handIn(page) {
  await page.getByRole("button", { name: /^Hand in$/ }).first().click();
  const anyway = page.getByRole("button", { name: /anyway/i });
  if (await anyway.count()) await anyway.first().click();
  await page.waitForFunction(() => document.querySelector("[data-verdict]") || document.querySelector(".pen-sheet-card"), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
}
const json = (body, status = 200) => (route) => route.fulfill({ status, contentType: "application/json", body: typeof body === "string" ? body : JSON.stringify(body) });

// 1. Grok: the newest grader model by publish date, side models skipped, max_tokens.
{
  const { page, context, calls } = await open({ provider: "xai", apiKey: "xk-test" }, {
    "https://api.x.ai/v1/models": json({ data: [{ id: "grok-4.20-0309-reasoning", created: 1773000000 }, { id: "grok-4.7", created: 1779000000 }, { id: "grok-imagine-image", created: 1790000000 }, { id: "grok-5-mini", created: 1791000000 }] }),
    "https://api.x.ai/v1/chat/completions": json(reply),
  });
  await handIn(page);
  const chat = calls.filter((c) => c.url.endsWith("/chat/completions"));
  results.grok = { models: chat.map((c) => c.body.model), maxTokens: chat.every((c) => c.body.max_tokens > 0 && !("max_completion_tokens" in c.body)), auth: chat[0]?.auth, verdicts: await page.locator("[data-verdict]").count(), says: /Grader: Grok/.test(await page.evaluate(() => document.querySelector(".pen-grader-menu")?.textContent ?? "")) };
  await context.close();
}
// 2. ChatGPT: model listing fails, so the fallback model; max_completion_tokens.
{
  const { page, context, calls } = await open({ provider: "openai", apiKey: "sk-test" }, {
    "https://api.openai.com/v1/models": json({ error: { message: "nope" } }, 500),
    "https://api.openai.com/v1/chat/completions": json(reply),
  });
  await handIn(page);
  const chat = calls.filter((c) => c.url.endsWith("/chat/completions"));
  results.openai = { models: chat.map((c) => c.body.model), param: chat.every((c) => c.body.max_completion_tokens > 0), verdicts: await page.locator("[data-verdict]").count() };
  await context.close();
}
// 3. Gemini: the always-current flash alias.
{
  const gemReply = JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.parse(reply).choices[0].message.content }] } }] });
  const { page, context, calls } = await open({ provider: "gemini", apiKey: "g-test" }, { "https://generativelanguage.googleapis.com/**": json(gemReply) });
  await handIn(page);
  results.gemini = { urls: calls.map((c) => new URL(c.url).pathname), keyed: calls.length > 0 && calls.every((c) => new URL(c.url).searchParams.get("key") === "g-test"), verdicts: await page.locator("[data-verdict]").count() };
  await context.close();
}
// 4. Any OpenAI-compatible service at its own address, no key for a local server.
{
  const { page, context, calls } = await open({ provider: "compatible", baseUrl: "https://openrouter.ai/api/v1/", model: "meta/llama-vision" }, { "https://openrouter.ai/api/v1/chat/completions": json(reply) });
  await handIn(page);
  results.compatible = { urls: calls.map((c) => c.url), models: calls.map((c) => c.body.model), auth: calls[0]?.auth, maxTokens: calls.every((c) => c.body.max_tokens > 0), verdicts: await page.locator("[data-verdict]").count() };
  await context.close();
}
// 5. No grader, exam mode: one PDF and a grading prompt that carry the author's instructions.
{
  const { page, context } = await open(null);
  await page.addInitScript(() => {});
  await page.evaluate(() => window.PenSheet.configure?.({ grader: null }));
  await page.evaluate(() => { window.claude = undefined; });
  await handIn(page);
  const card = page.locator(".pen-sheet-card");
  const save = card.getByRole("button", { name: /Save work \(PDF\)/ });
  const copyPrompt = card.getByRole("button", { name: /Copy grading prompt/ });
  const msg = await card.locator(".pen-sheet-msg").first().innerText().catch(() => "");
  await copyPrompt.click();
  await page.waitForTimeout(200);
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  const [dl] = await Promise.all([page.waitForEvent("download"), save.click()]);
  const pdfPath = here + "checker-work.pdf";
  await dl.saveAs(pdfPath);
  const bytes = readFileSync(pdfPath);
  const text = bytes.toString("latin1");
  const layer = [...text.matchAll(/Tm \(((?:\\.|[^\\)])*)\) Tj ET/g)].map((m) => m[1].replace(/\\(.)/g, "$1")).join("\n");
  // Every xref offset points at its object.
  const xrefAt = Number(/startxref\n(\d+)/.exec(text)[1]);
  const rows = text.slice(xrefAt).split("\n").slice(3).filter((l) => /^\d{10} 00000 n $/.test(l));
  const xrefOk = rows.every((l, i) => text.startsWith(`${i + 1} 0 obj`, Number(l.slice(0, 10))));
  results.noGrader = {
    cardVisible: true,
    msgNamesGrok: /Grok/.test(msg),
    prompt: { author: prompt.includes("MARKER-AUTHOR"), criteria: /Criteria: 1\) Final order; 2\) Evictions listed/.test(prompt), total: /total score out of 10/.test(prompt), typed: prompt.includes("So range scans walk the leaves"), questions: /### q1 · LRU trace · 6 points/.test(prompt) },
    pdf: { font: text.includes("/BaseFont /Helvetica /Encoding /WinAnsiEncoding"), checker: layer.includes('For the checker: "Cache Check"'), author: layer.includes("MARKER-AUTHOR"), question: layer.includes("Trace put(A) put(B) get(A) with capacity 2 -> final order <= 2 items."), typed: layer.includes("So range scans walk the leaves -> no climbing back up."), embedded: text.includes("pen-sheet-work.json"), xrefOk, rows: rows.length },
  };
  // The saved PDF still reopens in the quiz.
  const fresh = await context.newPage();
  await fresh.addInitScript(() => localStorage.clear());
  await fresh.goto(srv.base + "/");
  await fresh.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  await fresh.locator('input[type=file][accept*="pdf"]').first().setInputFiles(pdfPath);
  await fresh.waitForTimeout(500);
  results.noGrader.reopened = (await fresh.locator("textarea[name=q3]").inputValue()).startsWith("So range scans");
  await context.close();
}
// 6. Grader setup lists every provider and keeps a compatible service's address.
{
  const { page, context } = await open(null);
  await page.evaluate(() => window.PenSheet.openGraderSetup?.());
  let opened = await page.locator(".pen-grader-card").count();
  if (!opened) {
    await page.locator("pen-toolbar .pen-menu-btn, pen-toolbar [aria-label*=ettings], pen-toolbar button[title*=ettings]").first().click().catch(() => {});
    await page.getByRole("button", { name: /Grader setup/i }).first().click().catch(() => {});
    opened = await page.locator(".pen-grader-card").count();
  }
  const options = await page.locator(".pen-grader-card select option").allInnerTexts();
  await page.locator(".pen-grader-card select").selectOption("compatible");
  const baseVisible = await page.locator(".pen-grader-card input[type=url]").first().isVisible();
  await page.locator(".pen-grader-card input[type=url]").first().fill("http://localhost:11434/v1");
  await page.locator(".pen-grader-card input[type=text]").fill("llava");
  await page.locator(".pen-grader-card select").selectOption("xai");
  const keyHref = await page.locator(".pen-grader-card a").getAttribute("href");
  const modelHint = await page.locator(".pen-grader-card input[type=text]").getAttribute("placeholder");
  await page.locator(".pen-grader-card select").selectOption("compatible");
  await page.locator(".pen-grader-card button[type=submit]").click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("pen:grader")));
  results.setup = { opened, options, baseVisible, keyHref, modelHint, saved };
  await context.close();
}
console.log(JSON.stringify(results, null, 1));
const r = results;
const ok =
  r.grok.models.length && r.grok.models.every((m) => m === "grok-4.7") && r.grok.maxTokens && r.grok.auth === "Bearer xk-test" && r.grok.verdicts >= 2 && r.grok.says &&
  r.openai.models.every((m) => m === "gpt-5") && r.openai.models.length && r.openai.param && r.openai.verdicts >= 2 &&
  r.gemini.urls.some((u) => u.endsWith("/models/gemini-flash-latest:generateContent")) && r.gemini.verdicts >= 2 && r.gemini.keyed &&
  r.compatible.urls.every((u) => u === "https://openrouter.ai/api/v1/chat/completions") && r.compatible.models.every((m) => m === "meta/llama-vision") && r.compatible.auth === null && r.compatible.maxTokens && r.compatible.verdicts >= 2 &&
  r.noGrader.cardVisible && r.noGrader.msgNamesGrok && Object.values(r.noGrader.prompt).every(Boolean) && Object.entries(r.noGrader.pdf).every(([k, v]) => (k === "rows" ? v > 5 : v)) && r.noGrader.reopened &&
  r.setup.opened && r.setup.options.some((o) => /Grok/.test(o)) && r.setup.options.some((o) => /OpenAI-compatible/.test(o)) && r.setup.baseVisible && r.setup.keyHref === "https://console.x.ai" && /picked automatically/.test(r.setup.modelHint) &&
  r.setup.saved?.provider === "compatible" && r.setup.saved?.baseUrl === "http://localhost:11434/v1" && r.setup.saved?.model === "llava";
console.log("CHECKERS", ok ? "ALL_OK" : "FAIL", "errors", JSON.stringify(errors));
await browser.close(); srv.close();
