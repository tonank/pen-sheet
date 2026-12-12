import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { CHROME, HERE } from "./env.mjs";
import { serve } from "./serve.mjs";

const server = await serve({ "/": HERE + "/sample.html", "/pen-sheet.js": process.argv[2] });
const browser = await chromium.launch({ executablePath: CHROME });
try {
  // An uncertain "Read as text" reply must leave the original pen strokes editable.
  const conversion = await browser.newPage();
  await conversion.goto(server.base);
  await conversion.waitForFunction(() => document.querySelector("pen-input")?.pad?.laidOutWidth);
  await conversion.evaluate(() => {
    window.PenSheet.configure({ grader: () => JSON.stringify({ text: "7", readUnsure: true }) });
  });
  await conversion.locator(".pen-symbol-btn").first().click();
  const original = await conversion.evaluate(() => {
    const pad = document.querySelector("pen-input").pad;
    const r = pad.canvas.getBoundingClientRect();
    for (const [type, x, y] of [["pointerdown", 50, 60], ["pointermove", 100, 60], ["pointermove", 75, 120], ["pointerup", 75, 120]]) {
      pad.canvas.dispatchEvent(new PointerEvent(type, { pointerType: "pen", pointerId: 7,
        clientX: r.left + x, clientY: r.top + y, buttons: type === "pointerup" ? 0 : 1, pressure: 0.5 }));
    }
    const ink = JSON.stringify(pad.strokes);
    pad.flushSymbol();
    return ink;
  });
  await conversion.locator(".pen-symbol-ai").click();
  await conversion.waitForFunction(() => !document.querySelector(".pen-symbol-bar") ||
    document.querySelector(".pen-symbol-wait")?.textContent.includes("ink is kept"));
  assert.equal(await conversion.evaluate(() => JSON.stringify(document.querySelector("pen-input").pad.strokes)), original);
  await conversion.close();
  for (const mode of ["coach", "strict"]) {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(server.base);
    await page.waitForFunction(() => document.querySelector("pen-input")?.pad?.laidOutWidth);
    await page.evaluate(mode => {
      window.PenSheet.configure({ mode, grader: ({ content, submission, expects }) => {
        window.acceptsUnscored = expects.acceptsUnscored;
        window.requestText = content.map(b => b.text).join(" ");
        if (submission.dispute) return JSON.stringify({ questions: [{ id: "q1", readAs: "42", verdict: "correct" }] });
        return JSON.stringify({ summary: "Score was 1/2", [submission.files ? "report" : "markdown"]: "Question one was wrong", questions: [
          { id: "q1", ...(mode === "strict" ? { readUnsure: true, readAs: "47" } : { readAs: "4[?]" }),
            ...(mode === "coach" ? { badge: "0/10" } : { verdict: "incorrect" }),
            feedback: "You got this wrong.", marks: [{ image: "q1", kind: "cross", x: 0.4, y: 0.5 }] },
          { id: "q2", readAs: "[?] crossed out, then 12", readUnsure: false, verdict: "correct" },
        ] });
      } });
    }, mode);
    for (const pad of await page.locator("pen-input").all()) {
      await pad.locator("canvas").first().click({ position: { x: 60, y: 80 } });
    }
    const result = await page.evaluate(() => window.PenSheet.handIn());
    assert.equal(await page.evaluate(() => window.acceptsUnscored), true);
    assert.equal(result.grades.q1.unchecked, true);
    assert.equal(result.grades.q1.verdict, "");
    assert.deepEqual(result.marks.q1, []);
    assert.equal(result.grades.q2.verdict, "correct");
    const checkNarrative = async review => {
      assert.equal(review.summary, "");
      assert.equal(review.markdown || "", "");
      assert.doesNotMatch(await page.locator("body").innerText(), /Score was 1\/2|Question one was wrong/);
      assert.doesNotMatch(await page.evaluate(() => window.PenSheet.studyNotes()), /Score was 1\/2|Question one was wrong/);
    };
    await checkNarrative(result);
    assert.match(await page.evaluate(() => window.requestText), /readUnsure/);
    const feedback = page.locator('.pen-feedback[data-for="q1"]');
    assert.match(await feedback.innerText(), /not checked/i);
    assert.doesNotMatch(await feedback.innerText(), /got this wrong/);
    assert.match(await page.locator(".pen-score-pill").first().innerText(), /1 \/ 1/);
    await feedback.locator(".pen-misread").click();
    await feedback.locator(".pen-misread-form input").fill("42");
    await feedback.locator("button[type=submit]").click();
    await page.waitForSelector('.pen-feedback[data-for="q1"][data-verdict="correct"]');
    assert.match(await page.locator(".pen-score-pill").first().innerText(), /2 \/ 2/);
    const upload = await page.evaluate(async () => {
      const blob = await new Promise(resolve => document.createElement("canvas").toBlob(resolve));
      return window.PenSheet.gradeFiles([new File([blob], "work.png", { type: "image/png" })]);
    });
    assert.equal(upload.fromUpload, true);
    assert.equal(upload.grades.q1.unchecked, true);
    await checkNarrative(upload);
    const certain = await page.evaluate(async () => {
      window.PenSheet.configure({ grader: () => JSON.stringify({
        summary: "Both checked", markdown: "Well done",
        questions: [{ id: "q1", readAs: "42", badge: "10/10" }, { id: "q2", verdict: "correct" }],
      }) });
      window.PenSheet.reopen();
      return window.PenSheet.handIn();
    });
    assert.equal(certain.summary, "Both checked");
    assert.equal(certain.markdown, "Well done");
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log("ROUGH_READING_OK");
} finally {
  await browser.close();
  server.close();
}
