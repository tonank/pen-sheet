import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { CHROME, HERE } from "./env.mjs";
import { serve } from "./serve.mjs";

const server = await serve({ "/": HERE + "/pane.html", "/pen-sheet.js": process.argv[2] });
const browser = await chromium.launch({ executablePath: CHROME });
try {
  const page = await browser.newPage({ viewport: { width: 820, height: 1100 } });
  await page.goto(server.base);
  await page.click('[name=q1] .pen-expand-in');
  await page.waitForSelector(".pen-task-topbar");
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    window.full = true;
    Storage.prototype.setItem = function (key, value) {
      if (window.full && key.startsWith("pen:") && value.includes('"pens"')) {
        throw new DOMException("Full", "QuotaExceededError");
      }
      return set.call(this, key, value);
    };
  });
  const write = name => page.locator('pen-input[name=' + name + '] canvas').first()
    .click({ position: { x: 80, y: 120 } });
  const warning = page.locator(".pen-save-warn:visible").first();
  await write("q1");
  await page.waitForSelector("pen-submit .pen-save-warn", { state: "attached" });
  assert.equal(await warning.isVisible(), true, "Save failure must be visible while Hand in is hidden");
  assert.match(await warning.innerText(), /not saved.*PDF/);
  const fitted = () => page.waitForFunction(() =>
    parseFloat(document.documentElement.style.getPropertyValue("--pen-task-top")) ===
    document.querySelector(".pen-task-topbar").offsetHeight);
  await fitted();
  await page.locator(".pen-task-dot").nth(1).click();
  await page.waitForSelector('[name=q2] canvas');
  assert.equal(await warning.isVisible(), true);
  await page.evaluate(() => { window.full = false; });
  await write("q2");
  await page.waitForSelector(".pen-save-warn", { state: "detached" });
  await fitted();
  assert.equal(await page.evaluate(() => Object.keys(localStorage).some(key => {
    if (!key.startsWith("pen:")) return false;
    const pens = JSON.parse(localStorage.getItem(key)).pens;
    return pens?.q1.strokes.length && pens.q2.strokes.length;
  })), true);
  console.log("PANE_SAVE_OK");
} finally {
  await browser.close();
  server.close();
}
