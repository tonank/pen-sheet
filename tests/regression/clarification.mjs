import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { CHROME, HERE } from "./env.mjs";
import { serve } from "./serve.mjs";

const server = await serve({ "/": HERE + "/sample.html", "/pen-sheet.js": process.argv[2] });
const browser = await chromium.launch({ executablePath: CHROME });
try {
  for (const mixed of [false, true]) {
    const page = await browser.newPage();
    const history = () => page.evaluate(() => window.PenSheet.attempts());
    await page.goto(server.base);
    await page.waitForFunction(() => document.querySelector("pen-input")?.pad?.laidOutWidth);
    await page.evaluate(mixed => {
      if (!mixed) document.querySelector('[name="q2"]').closest("section").remove();
      document.addEventListener("pen-feedback", e => { window.review = e.detail; });
      window.PenSheet.configure({ mode: "strict", grader: ({ submission }) => JSON.stringify(
        submission.dispute ? { questions: [{ id: "q1", readAs: "42", verdict: "correct" }] } :
        { summary: "Old summary", markdown: "Old report", questions: [
          { id: "q1", readUnsure: true, readAs: "4[?]" },
          ...(mixed ? [{ id: "q2", verdict: "incorrect" }] : []),
        ] }) });
    }, mixed);
    for (const pad of await page.locator("pen-input").all()) {
      await pad.locator("canvas").first().click({ position: { x: 60, y: 80 } });
    }
    await page.evaluate(() => window.PenSheet.handIn());
    const before = await history();
    assert.equal(before.length, Number(mixed));
    assert.equal(await page.evaluate(() => window.review.summary), "Old summary");
    const clarify = async () => {
      const field = page.locator('.pen-feedback[data-for="q1"]');
      await field.locator(".pen-misread").click();
      await field.locator(".pen-misread-form input").fill("42");
      await field.locator("button[type=submit]").click();
      await page.waitForFunction(() => window.review.grades.q1.verdict === "correct");
    };
    await clarify();
    const after = await history();
    assert.equal(after.length, 1);
    if (mixed) assert.equal(after[0].at, before[0].at);
    const { earned, possible, pct, correct } = after[0];
    assert.deepEqual({ earned, possible, pct, correct },
      { earned: 1, possible: mixed ? 2 : 1, pct: mixed ? 50 : 100, correct: 1 });
    assert.equal(await page.evaluate(() => !!(window.review.summary || window.review.markdown)), false);
    assert.doesNotMatch(await page.locator("body").innerText(), /Old summary|Old report/);
    await page.reload();
    await page.waitForSelector('.pen-feedback[data-for="q1"][data-verdict="correct"]');
    assert.deepEqual(await history(), after);
    assert.doesNotMatch(await page.locator("body").innerText(), /Old summary|Old report/);
    if (!mixed) {
      // Older versions saved B's clarified grade but only A's identical score.
      const first = { at: "2025-01-01T00:00:00.000Z", earned: 0, possible: 1, pct: 0, correct: 0, total: 1 };
      await page.evaluate(first => {
        document.querySelector('[name="q2"]').closest("section").remove();
        document.addEventListener("pen-feedback", e => { window.review = e.detail; });
        window.PenSheet.configure({ mode: "strict", grader: () => JSON.stringify({
          questions: [{ id: "q1", readAs: "42", verdict: "correct" }],
        }) });
        const backup = window.PenSheet.exportState();
        backup.attempts = [first];
        backup.graded = { grades: { q1: { verdict: "incorrect", points: 0, readAs: "47" } }, marks: {} };
        window.PenSheet.importState(backup);
      }, first);
      await clarify();
      const corrected = await history();
      assert.deepEqual(corrected[0], first);
      assert.equal(corrected.length, 2);
      assert.equal(corrected[1].earned, 1);
      assert.notEqual(corrected[1].at, first.at);
      // Restore the upgraded backup and verify a second recheck still owns B.
      await page.evaluate(() => window.PenSheet.importState(JSON.stringify(window.PenSheet.exportState())));
      await clarify();
      await page.waitForSelector(".pen-misread-form", { state: "detached" });
      assert.deepEqual(await history(), corrected);
      await page.reload();
      await page.waitForSelector('.pen-feedback[data-for="q1"][data-verdict="correct"]');
      assert.deepEqual(await history(), corrected);
    }
    await page.close();
  }
  console.log("CLARIFICATION_OK");
} finally {
  await browser.close();
  server.close();
}
