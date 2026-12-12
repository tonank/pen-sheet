import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { CHROME } from "./env.mjs";
import { serve } from "./serve.mjs";

const root = process.argv[2];
const path = "/examples/fresh-practice.html";
const server = await serve({ [path]: root + path, "/dist/pen-sheet.js": process.argv[3] || root + "/dist/pen-sheet.js" });
const browser = await chromium.launch({ executablePath: CHROME });
try {
  const page = await browser.newPage();
  const start = new Date("2026-01-01T12:00:00Z");
  await page.clock.install({ time: start });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  // Seed the actual key used by the original six-question worksheet.
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    let hash = 5381;
    for (const c of "Written Methods Practice" + location.pathname) hash = ((hash * 33) ^ c.charCodeAt(0)) >>> 0;
    const grades = Object.fromEntries(Array.from({ length: 6 }, (_, i) =>
      ["q" + (i + 1), { verdict: "correct", points: 2, feedback: "Previous attempt" }]));
    window.oldKey = "pen:" + hash.toString(36);
    window.oldReview = JSON.stringify({ graded: { grades, marks: {} } });
    localStorage.setItem(window.oldKey, window.oldReview);
    // The new save would fit if the old review were deleted. A retry must
    // never succeed by silently taking that option.
    const set = Storage.prototype.setItem;
    window.full = false;
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage && key.startsWith("pen:") && key !== window.oldKey && value.includes('"pens"')) {
        window.newKey = key;
        if (window.full && localStorage.getItem(window.oldKey)) {
          window.hitQuota = true;
          throw new DOMException("Full", "QuotaExceededError");
        }
      }
      return set.call(this, key, value);
    };
  });
  await page.goto(server.base + path);
  await page.waitForFunction(() => document.querySelector("pen-input")?.pad?.laidOutWidth);
  assert.equal(await page.locator("pen-input").count(), 7);
  assert.equal(await page.evaluate(() => document.querySelector("[name=q7]").pad.readOnly), false);
  const paper = page.locator('[name="q7"] canvas').first();
  const prompts = [];
  page.on("dialog", async dialog => {
    prompts.push(dialog.message());
    await dialog.dismiss();
  });
  const switchEdition = page.getByRole("link", { name: /six-question/i });
  await page.clock.pauseAt(new Date(start.getTime() + 60000));
  await page.evaluate(() => { window.full = true; });
  await paper.click({ position: { x: 85, y: 145 } });
  assert.equal(await page.evaluate(() => !!window.hitQuota), false);
  await switchEdition.click();
  await page.clock.resume();
  assert.equal(page.url(), server.base + path);
  assert.match(prompts[0], /PDF/);
  assert.equal(await page.evaluate(() => window.hitQuota), true);
  assert.equal(await page.evaluate(() => window.PenSheet.exportState().pens.q7.strokes.length), 1);
  assert.equal(await page.evaluate(() => localStorage.getItem(window.oldKey) === window.oldReview), true);
  await page.waitForSelector(".pen-save-warn");
  assert.match(await page.locator(".pen-save-warn").first().innerText(), /PDF/);
  await switchEdition.click();
  assert.equal(prompts.length, 2);
  assert.equal(page.url(), server.base + path);
  await page.evaluate(() => { window.full = false; });
  await paper.click({ position: { x: 120, y: 145 } });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem(window.newKey))?.pens.q7.strokes.length === 2);
  await page.waitForSelector(".pen-save-warn", { state: "detached" });
  // A modifier the browser doesn't handle must not replace the live page.
  const modified = await switchEdition.evaluate(link => {
    let result;
    link.addEventListener("click", event => {
      result = { target: link.target, prevented: event.defaultPrevented };
      event.preventDefault();
    }, { once: true });
    link.dispatchEvent(new MouseEvent("click", { altKey: true, cancelable: true, bubbles: true }));
    return result;
  });
  assert.deepEqual(modified, { target: "_blank", prevented: false });
  // Enter can activate the focused link while the pointer is still down.
  await page.evaluate(() => { window.full = true; window.hitQuota = false; });
  await page.clock.pauseAt(new Date(start.getTime() + 120000));
  await switchEdition.focus();
  await paper.scrollIntoViewIfNeeded();
  const box = await paper.boundingBox();
  await page.mouse.move(box.x + 95, box.y + 110);
  await page.mouse.down();
  await page.mouse.move(box.x + 115, box.y + 135);
  assert.equal(await page.evaluate(() => document.querySelector("[name=q7]").pad.active?.kind), "draw");
  await page.keyboard.press("Enter");
  await page.clock.runFor(250);
  assert.equal(page.url(), server.base + path);
  assert.equal(await page.evaluate(() => window.hitQuota), false);
  await page.mouse.up();
  await page.clock.runFor(250);
  await page.clock.resume();
  assert.equal(prompts.length, 3);
  const seven = await page.evaluate(() => window.PenSheet.exportState());
  assert.equal(seven.pens.q7.strokes.length, 3);
  // Retry the failed save on the next switch, even without another edit.
  await page.evaluate(() => { window.full = false; });
  await switchEdition.click();
  await page.waitForSelector('.pen-feedback[data-for="q6"]');
  assert.equal(prompts.length, 3);
  assert.equal(await page.title(), "Written Methods Practice");
  assert.equal(await page.locator("pen-input").count(), 6);
  assert.match(await page.locator('.pen-feedback[data-for="q6"]').innerText(), /Previous attempt/);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Save graded work/ }).first().click(),
  ]);
  const pdf = { name: "six.pdf", mimeType: "application/pdf", buffer: await readFile(await download.path()) };
  const loader = page.locator('input[type=file][accept*="pdf"]').first();
  const json = { name: "seven.pen.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(seven)) };
  await loader.setInputFiles(json);
  await page.getByText(/Could not load backup|Restored backup/).first().waitFor();
  assert.match(await page.locator("body").innerText(), /open the 7-question worksheet/i);
  assert.equal(await page.evaluate(() => window.PenSheet.exportState().graded.grades.q6.feedback), "Previous attempt");
  assert.equal(await page.locator(".pen-review-hub .pen-again").isVisible(), true);
  assert.equal(await page.getByRole("button", { name: /Save graded work/ }).first().isVisible(), true);
  await page.evaluate(() => window.PenSheet.openManualReview());
  const review = page.locator(".pen-inline-review-bar");
  const summary = review.getByRole("textbox");
  await summary.fill("Keep this draft");
  await review.locator("input[type=file]").setInputFiles(json);
  await page.getByText(/Could not load student work.*7-question/).waitFor();
  assert.equal(await summary.isVisible(), true);
  assert.equal(await summary.inputValue(), "Keep this draft");
  assert.equal(await review.getByRole("button", { name: /Finish & Save Review/ }).isVisible(), true);
  await review.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("link", { name: /seven-question/i }).click();
  await page.waitForFunction(() => document.querySelector("[name=q7]")?.pad?.strokes.length === 3);
  await loader.setInputFiles(pdf);
  await page.getByText(/Could not load backup|Restored backup/).first().waitFor();
  assert.match(await page.locator("body").innerText(), /open the 6-question worksheet/i);
  assert.equal(await page.evaluate(() => document.querySelector("[name=q7]").pad.readOnly), false);
  assert.deepEqual(await page.evaluate(() => window.PenSheet.exportState().pens.q7.strokes), seven.pens.q7.strokes);
  await loader.setInputFiles(json);
  await page.getByText(/Restored backup from seven/).first().waitFor();
  await page.getByRole("link", { name: /six-question/i }).click();
  await page.waitForSelector('.pen-feedback[data-for="q6"]');
  await loader.setInputFiles(pdf);
  await page.getByText(/Restored backup from six/).first().waitFor();
  assert.match(await page.locator('.pen-feedback[data-for="q6"]').innerText(), /Previous attempt/);
  assert.deepEqual(errors, []);
  console.log("EDITIONS_OK");
} finally {
  await browser.close();
  server.close();
}
