import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { CHROME, HERE } from "./env.mjs";
import { serve } from "./serve.mjs";

const server = await serve({ "/": HERE + "/sample.html", "/pen-sheet.js": process.argv[2] });
const browser = await chromium.launch({ executablePath: CHROME });
async function fieldRecheck(page, text) {
  const field = page.locator('.pen-feedback[data-for="q1"]');
  await field.locator(".pen-misread").click();
  await field.locator(".pen-misread-form input").fill(text);
  await field.locator("button[type=submit]").click();
  await page.waitForSelector(".pen-misread-form", { state: "detached" });
}
try {
  const first = { at: "2025-01-01T00:00:00.000Z", earned: 0, possible: 1, pct: 0, correct: 0, total: 1 };
  for (const [mixed, prior] of [[false, []], [true, []], [false, [first]]]) {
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
    if (prior.length) await page.evaluate(attempts => {
      window.PenSheet.importState({ ...window.PenSheet.exportState(), attempts });
    }, prior);
    for (const pad of await page.locator("pen-input").all()) {
      await pad.locator("canvas").first().click({ position: { x: 60, y: 80 } });
    }
    await page.evaluate(() => window.PenSheet.handIn());
    const before = await history();
    assert.equal(before.length, prior.length + Number(mixed));
    assert.equal(await page.evaluate(() => window.review.summary), "");
    assert.doesNotMatch(await page.evaluate(() => window.PenSheet.studyNotes()), /Old summary|Old report/);
    const clarify = async () => {
      await fieldRecheck(page, "42");
      await page.waitForFunction(() => window.review.grades.q1.verdict === "correct");
    };
    await clarify();
    const after = await history();
    assert.equal(after.length, prior.length + 1);
    assert.deepEqual(after.slice(0, -1), prior);
    if (mixed) assert.equal(after[0].at, before[0].at);
    const { earned, possible, pct, correct } = after.at(-1);
    assert.deepEqual({ earned, possible, pct, correct },
      { earned: 1, possible: mixed ? 2 : 1, pct: mixed ? 50 : 100, correct: 1 });
    assert.equal(await page.evaluate(() => !!(window.review.summary || window.review.markdown)), false);
    assert.doesNotMatch(await page.locator("body").innerText(), /Old summary|Old report/);
    await page.reload();
    await page.waitForSelector('.pen-feedback[data-for="q1"][data-verdict="correct"]');
    assert.deepEqual(await history(), after);
    assert.doesNotMatch(await page.locator("body").innerText(), /Old summary|Old report/);
    if (!mixed && !prior.length) {
      await page.evaluate(() => {
        window.PenSheet.configure({ grader: () => JSON.stringify({
          questions: [{ id: "q1", readAs: "[?]", readUnsure: true }],
        }) });
        window.PenSheet.importState(window.PenSheet.exportState());
      });
      await fieldRecheck(page, "uncertain");
      assert.deepEqual(await history(), []);
      const withdrawn = await page.evaluate(() => JSON.stringify(window.PenSheet.exportState()));
      await page.reload();
      await page.waitForSelector('.pen-feedback[data-for="q1"]');
      await page.evaluate(saved => {
        window.PenSheet.configure({ grader: () => JSON.stringify({
          questions: [{ id: "q1", readAs: "42", verdict: "correct" }],
        }) });
        window.PenSheet.importState(saved);
      }, withdrawn);
      await fieldRecheck(page, "42");
      assert.deepEqual(await history(), after);
    }
    if (prior.length) {
      // The last legacy row might be this review or an earlier try with
      // identical totals. Neither appending nor replacing is safe.
      const legacy = Array.from({ length: 10 }, (_, i) => ({
        ...first, at: new Date(Date.parse(first.at) + i * 60000).toISOString(),
      }));
      await page.evaluate(legacy => {
        document.querySelector('[name="q2"]').closest("section").remove();
        document.addEventListener("pen-feedback", e => { window.review = e.detail; });
        window.PenSheet.configure({ mode: "strict", grader: () => JSON.stringify({
          questions: [{ id: "q1", readAs: "42", verdict: "correct" }],
        }) });
        const backup = window.PenSheet.exportState();
        backup.attempts = legacy;
        backup.graded = { grades: { q1: { verdict: "incorrect", points: 0, readAs: "47" } }, marks: {} };
        window.PenSheet.importState(backup);
      }, legacy);
      await clarify();
      assert.deepEqual(await history(), legacy);
      // A repeated correction must not claim any legacy row after export.
      await page.evaluate(() => window.PenSheet.importState(JSON.stringify(window.PenSheet.exportState())));
      await clarify();
      await page.waitForSelector(".pen-misread-form", { state: "detached" });
      assert.deepEqual(await history(), legacy);
      await page.reload();
      await page.waitForSelector('.pen-feedback[data-for="q1"][data-verdict="correct"]');
      assert.deepEqual(await history(), legacy);
    }
    await page.close();
  }
  // The local agent identifies the request even when it reused a reply.
  const local = await browser.newPage();
  await local.addInitScript(() => { window.hwqAgent = { name: "Test", base: location.origin + "/agent/" }; });
  const requests = [];
  await local.route("**/agent/**", route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/ask")) {
      requests.push(route.request().postDataJSON().expects);
      return route.fulfill({ json: { id: String(requests.length), historyId: String(requests.length).repeat(32) } });
    }
    if (url.pathname.includes("/reply/")) {
      const questions = [{ id: "q1", readAs: "47", verdict: "incorrect" }, { id: "q2", verdict: "blank" }];
      return route.fulfill({ json: { reply: JSON.stringify({ questions }) } });
    }
    return route.fulfill({ json: {} });
  });
  await local.goto(server.base);
  await local.locator('[name=q1] canvas').first().click({ position: { x: 65, y: 80 } });
  await local.evaluate(async () => {
    await window.PenSheet.handIn();
    const first = JSON.stringify(window.PenSheet.exportState());
    window.PenSheet.reopen();
    await window.PenSheet.handIn();
    window.PenSheet.importState(first);
  });
  await fieldRecheck(local, "42");
  assert.equal(requests.length, 3);
  assert.equal(requests[2].corrects, "1".repeat(32));
  await local.close();
  console.log("CLARIFICATION_OK");
} finally {
  await browser.close();
  server.close();
}
