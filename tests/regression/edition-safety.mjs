import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { CHROME } from "./env.mjs";
import { serve } from "./serve.mjs";

const root = process.argv[2];
const path = "/examples/fresh-practice.html";
const server = await serve({ [path]: root + path, "/dist/pen-sheet.js": root + "/dist/pen-sheet.js" });
const browser = await chromium.launch({ executablePath: CHROME });
const url = server.base + path;
const write = (page, id) => page.locator('[name=' + id + '] canvas').first().click({ position: { x: 65, y: 120 } });
const flush = page => page.evaluate(() => window.PenSheet.flushSave());
async function open(context) {
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector("pen-input")?.pad?.laidOutWidth);
  return page;
}

async function staleTab(context) {
  const old = await open(context);
  await write(old, "q1");
  assert.equal(await flush(old), true);
  const newer = await open(context);
  await write(newer, "q2");
  assert.equal(await flush(newer), true);
  await write(old, "q3");
  assert.equal(await flush(old), false, "A stale tab must not overwrite newer work");
  assert.match(await old.locator(".pen-save-warn").first().innerText(), /another tab/i);
  assert.equal(await flush(old), false, "Retry must still protect the newer copy");
  await newer.reload();
  await newer.waitForFunction(() => document.querySelector("pen-input")?.pad?.laidOutWidth);
  const pens = await newer.evaluate(() => window.PenSheet.exportState().pens);
  assert.deepEqual([pens.q1, pens.q2, pens.q3].map(p => p.strokes.length), [1, 1, 0]);
}

async function scratchpad(context) {
  const page = await open(context);
  await page.locator("#edition").focus();
  await page.keyboard.press("Alt+s");
  const canvas = page.locator(".pen-scratch-body canvas").first();
  await canvas.waitFor();
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + 55, box.y + 55);
  await page.mouse.down();
  await page.mouse.move(box.x + 85, box.y + 75);
  assert.equal(await page.evaluate(() => document.activeElement.id), "edition");
  await page.keyboard.press("Enter");
  // Hold the pointer across a save scheduler tick before allowing pen-up.
  const leftEarly = await page.waitForURL(url + "?edition=6", { timeout: 350 })
    .then(() => true, error => { if (error.name !== "TimeoutError") throw error; return false; });
  assert.equal(leftEarly, false, "Leave only after the scratchpad gesture finishes");
  await page.mouse.up();
  await page.waitForURL(url + "?edition=6");
  await page.locator("#edition").click();
  await page.waitForSelector("[name=q7] canvas");
  assert.equal(await page.evaluate(() => window.PenSheet.exportState().scratchpad?.strokes.length), 1);
}

async function coaching(context) {
  const page = await open(context);
  await write(page, "q1");
  await page.evaluate(() => {
    window.PenSheet.configure({ grader: () => new Promise(resolve => { window.finish = resolve; }) });
    window.result = window.PenSheet.handIn();
  });
  await page.waitForFunction(() => !!window.finish);
  const prompts = [];
  page.on("dialog", async dialog => { prompts.push(dialog.message()); await dialog.dismiss(); });
  await page.locator("#edition").click();
  assert.match(prompts[0] ?? "", /feedback/i);
  assert.equal(page.url(), url);
  await page.evaluate(async () => {
    window.finish(JSON.stringify({ questions: [{ id: "q1", verdict: "correct" }] }));
    await window.result;
  });
  await page.locator("#edition").click();
  await page.waitForURL(url + "?edition=6");
  await page.locator("#edition").click();
  await page.waitForSelector('.pen-feedback[data-for="q1"][data-verdict="correct"]');
  assert.equal(await page.evaluate(() => window.PenSheet.attempts().length), 1);
}

try {
  const failures = [];
  for (const check of [staleTab, scratchpad, coaching]) {
    const context = await browser.newContext();
    context.setDefaultTimeout(8000);
    try { await check(context); }
    catch (error) { failures.push(check.name + " " + error.message); }
    finally { await context.close(); }
  }
  assert.deepEqual(failures, []);
  console.log("EDITION_SAFETY_OK");
} finally {
  await browser.close();
  server.close();
}
