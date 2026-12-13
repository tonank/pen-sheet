import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { CHROME, HERE } from "./env.mjs";
import { serve } from "./serve.mjs";

const server = await serve({ "/": HERE + "/sample.html", "/pen-sheet.js": process.argv[2] });
const browser = await chromium.launch({ executablePath: CHROME });
try {
  const page = await browser.newPage();
  await page.goto(server.base);
  await page.waitForFunction(() => document.querySelector("pen-input")?.pad?.laidOutWidth);
  await page.locator('[name=q2] canvas').first().click({ position: { x: 65, y: 80 } });
  const backup = await page.evaluate(() => window.PenSheet.exportState());
  await page.locator('[name=q1] canvas').first().click({ position: { x: 65, y: 80 } });
  await page.evaluate(() => {
    window.PenSheet.configure({ grader: () => new Promise(resolve => { window.finish = resolve; }) });
    window.pending = window.PenSheet.handIn();
  });
  await page.waitForFunction(() => !!window.finish);
  const damaged = structuredClone(backup);
  damaged.pens.q2.strokes[0].points = [null];
  await assert.rejects(page.evaluate(state => window.PenSheet.importState(state), damaged));
  for (const stroke of [
    { size: -1, points: [[30, 40, 0.5]] },
    { size: 2, points: [[30, 40, -1]] },
    { size: 1, text: "42", font: { toString: null }, lh: 20, w: 60, points: [[30, 40, 0.5], [60, 60, 0.5]] },
  ]) {
    damaged.pens.q2.strokes = [stroke];
    await assert.rejects(page.evaluate(state => window.PenSheet.importState(state), damaged), /Invalid handwriting/);
  }
  await assert.rejects(page.evaluate(() => window.PenSheet.importState([])), /Invalid pen-sheet backup/);
  for (const graded of [
    { grades: { q1: null }, marks: {} },
    { grades: { q1: { readAs: { toString: null } } }, marks: {} },
    { grades: { q1: { verdict: "correct", points: { valueOf: null } } }, marks: {} },
    { grades: { q1: { readAs: "42", verdict: "correct", met: { 1: true } } }, marks: {} },
    { grades: { q1: { readAs: "42", verdict: "correct" } }, marks: { q1: [{ kind: "tick", x: { valueOf: null }, y: 0, w: 10, h: 10 }] } },
  ]) {
    await assert.rejects(page.evaluate(state => window.PenSheet.importState(state), { ...backup, graded }), /Invalid review/);
  }
  const current = await page.evaluate(async () => {
    window.finish(JSON.stringify({ questions: [{ id: "q1", verdict: "correct" }] }));
    await window.pending;
    return window.PenSheet.exportState();
  });
  assert.equal(current.graded?.grades.q1.verdict, "correct");
  assert.equal(current.pens.q1.strokes.length, 1);
  await page.evaluate(() => {
    window.PenSheet.reopen();
    window.finish = null;
    window.pending = window.PenSheet.handIn();
  });
  await page.waitForFunction(() => !!window.finish);
  await page.evaluate(async backup => {
    window.PenSheet.importState(backup);
    window.finish(JSON.stringify({ questions: [
      { id: "q1", verdict: "incorrect" }, { id: "q2", readAs: "4[?]", readUnsure: true },
    ] }));
    await window.pending;
  }, backup);
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await page.waitForFunction(() => document.querySelector("[name=q2]")?.pad?.strokes.length);
    const restored = await page.evaluate(() => window.PenSheet.exportState());
    assert.equal(restored.graded, null);
    assert.deepEqual(restored.attempts, backup.attempts);
    assert.deepEqual(restored.pens.q1.strokes, []);
    assert.deepEqual(restored.pens.q2.strokes, backup.pens.q2.strokes);
  }
  const prepCancelled = await page.evaluate(async saved => {
    let calls = 0;
    window.PenSheet.configure({ grader: () => { calls++; return JSON.stringify({ questions: [{ id: "q2", verdict: "correct" }] }); } });
    const pad = document.querySelector("[name=q2]").pad;
    const origReady = pad.whenReady.bind(pad);
    let release;
    pad.whenReady = () => new Promise(resolve => { release = resolve; });
    const pending = window.PenSheet.handIn();
    window.PenSheet.importState(saved);
    pad.whenReady = origReady;
    release();
    const res = await pending;
    return { res, calls, graded: window.PenSheet.exportState().graded };
  }, backup);
  assert.equal(prepCancelled.res, null);
  assert.equal(prepCancelled.calls, 0);
  assert.equal(prepCancelled.graded, null);
  console.log("RESTORE_PENDING_OK");
} finally {
  await browser.close();
  server.close();
}
