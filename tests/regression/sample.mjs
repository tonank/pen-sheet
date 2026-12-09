import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
// Hand-in inside a claude.ai artifact viewer: the page's network to the API is blocked and Claude is reachable only via claude.use("sample").
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const bundle = process.argv[2];
const html = fileURLToPath(new URL("sample.html", import.meta.url));
const srv = await serve({ "/": html, "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const errors = [];
async function run(viewer) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  page.on("pageerror", (e) => errors.push(e.message));
  let apiCalls = 0;
  await page.route("https://api.anthropic.com/**", (r) => { apiCalls++; r.abort(); });
  await page.addInitScript((viewer) => {
    window.__calls = [];
    if (!viewer) return;
    const sample = async (input, opts = {}) => {
      const images = [].concat(opts.images ?? []);
      window.__calls.push({ input: String(input), images: images.length, types: images.map((b) => b.type), sizes: images.map((b) => b.size) });
      if (viewer === "declined") throw { code: "not_granted", message: "declined" };
      if (viewer === "noimages" && images.length) throw { code: "images_unavailable", message: "no images" };
      return { text: JSON.stringify({ questions: [{ id: "q1", verdict: "correct", feedback: "Nicely done." }, { id: "q2", verdict: "partial", feedback: "Check the units." }], summary: "Good work." }), truncated: false };
    };
    sample.limits = async () => (viewer === "noimages" ? { maxPromptBytes: 262144 } : { maxPromptBytes: 262144, images: { maxCount: 5, maxInputBytes: 2e7, mediaTypes: ["image/png"] } });
    window.claude = Object.freeze({ use: (name) => new Promise((r) => setTimeout(() => r(name === "sample" ? sample : null), 30)) });
  }, viewer);
  await page.goto(srv.base + "/");
  await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  for (const name of ["q1", "q2"]) {
    const box = await page.locator(`pen-input[name=${name}] canvas`).first().boundingBox();
    await page.mouse.move(box.x + 40, box.y + 40); await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + 40 + i * 12, box.y + 40 + (i % 3) * 10);
    await page.mouse.up();
  }
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: /^Hand in$/ }).first().click();
  const anyway = page.getByRole("button", { name: /anyway/i });
  if (await anyway.count()) await anyway.first().click();
  await page.waitForFunction(() => document.querySelector("[data-verdict]") || /couldn't be checked|No grading server/i.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  const out = await page.evaluate(() => ({
    verdicts: [...new Set([...document.querySelectorAll("[data-verdict]")].map((e) => e.dataset.verdict))].sort(),
    calls: window.__calls.map((c) => ({ images: c.images, types: c.types, nonEmpty: c.sizes.every((n) => n > 500), markers: (c.input.match(/\[attached image \d+\]/g) ?? []).length })),
    message: (document.body.innerText.match(/It couldn't be checked[^\n]*/) ?? [""])[0],
  }));
  await page.close();
  return { ...out, apiCalls };
}
const ok = await run("ok");
console.log("viewer allows:", JSON.stringify(ok));
const declined = await run("declined");
console.log("viewer declines:", JSON.stringify(declined));
const noimg = await run("noimages");
console.log("published without images:", JSON.stringify(noimg));
const pass =
  ok.verdicts.join() === "correct,partial" && ok.calls.length === 1 && ok.calls[0].images === 2 && ok.calls[0].markers === 2 && ok.calls[0].nonEmpty && ok.apiCalls === 0 &&
  /allowed to use Claude/.test(declined.message) && declined.apiCalls === 0 &&
  /permission to read handwriting/.test(noimg.message);
console.log("SAMPLE", pass ? "ALL_OK" : "FAIL", "errors", JSON.stringify(errors));
await browser.close(); srv.close();
