import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { CHROME, HERE } from "./env.mjs";
import { serve } from "./serve.mjs";

const server = await serve({ "/": HERE + "/pane.html", "/pen-sheet.js": process.argv[2] });
const browser = await chromium.launch({ executablePath: CHROME });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(server.base);
  await page.evaluate(() => {
    window.submissions = 0;
    window.PenSheet.configure({ grader: () => {
      window.submissions++;
      return { questions: [{ id: "q3", verdict: "correct" }] };
    } });
  });
  await page.locator('[name="q3"] .pen-expand-in').click();
  await page.locator('[name="q3"] canvas').first().click({ position: { x: 65, y: 80 } });
  const links = page.locator(".pen-task-finish");
  assert.deepEqual(await links.allTextContents(), ["Go to hand-in", "Go to hand-in"]);
  await links.first().click();
  await page.locator(".pen-task-topbar").waitFor({ state: "detached" });
  const handIn = page.getByRole("button", { name: "Hand in", exact: true });
  await handIn.waitFor();
  assert.equal(await page.evaluate(() => window.submissions), 0);
  assert.equal(await page.locator(".pen-confirm-bar").count(), 0);
  await handIn.click();
  await page.locator(".pen-confirm-send").click();
  await page.waitForSelector('.pen-feedback[data-for="q3"]');
  assert.equal(await page.evaluate(() => window.submissions), 1);
  assert.deepEqual(errors, []);
  console.log("HAND_IN_STEP_OK");
} finally {
  await browser.close();
  server.close();
}
