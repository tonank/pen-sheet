import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { CHROME } from "./env.mjs";
import { serve } from "./serve.mjs";

const root = process.argv[2];
const path = "/examples/fresh-practice.html";
const server = await serve({ [path]: root + path, "/dist/pen-sheet.js": root + "/dist/pen-sheet.js" });
const browser = await chromium.launch({ executablePath: CHROME });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  // Seed the actual key used by the original six-question worksheet.
  await page.addInitScript(() => {
    let hash = 5381;
    for (const c of "Written Methods Practice" + location.pathname) hash = ((hash * 33) ^ c.charCodeAt(0)) >>> 0;
    const grades = Object.fromEntries(Array.from({ length: 6 }, (_, i) =>
      ["q" + (i + 1), { verdict: "correct", points: 2, feedback: "Previous attempt" }]));
    localStorage.setItem("pen:" + hash.toString(36), JSON.stringify({ graded: { grades, marks: {} } }));
  });
  await page.goto(server.base + path);
  await page.waitForFunction(() => document.querySelector("pen-input")?.pad?.laidOutWidth);
  assert.equal(await page.locator("pen-input").count(), 7);
  assert.equal(await page.evaluate(() => document.querySelector("[name=q7]").pad.readOnly), false);
  await page.getByRole("link", { name: /six-question/i }).click();
  await page.waitForSelector('.pen-feedback[data-for="q6"]');
  assert.equal(await page.title(), "Written Methods Practice");
  assert.equal(await page.locator("pen-input").count(), 6);
  assert.match(await page.locator('.pen-feedback[data-for="q6"]').innerText(), /Previous attempt/);
  assert.deepEqual(errors, []);
  console.log("EDITIONS_OK");
} finally {
  await browser.close();
  server.close();
}
