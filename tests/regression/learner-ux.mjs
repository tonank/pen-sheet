import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import { CHROME } from "./env.mjs";
import { pdfLayerText } from "./pdf-layer.mjs";

const SINGLE_HTML = `<!doctype html><html lang="en" class="hwq-eink"><head><meta charset="utf-8"><title>Quick Check</title></head><body>
<pen-toolbar></pen-toolbar>
<section><h2>1. Count the balls</h2>
<pen-input name="q1" label="1" problem="b) −2^4" points="1" paper="grid" height="220"></pen-input>
</section>
<pen-submit>Hand in</pen-submit>
<script src="/pen-sheet.js"></script>
</body></html>`;

const MULTI_HTML = `<!doctype html><html lang="en" class="hwq-eink"><head><meta charset="utf-8"><title>Two Step Sheet</title></head><body>
<pen-toolbar></pen-toolbar>
<section><h2>1. First</h2><pen-input name="q1" label="1" points="1" paper="grid" height="200"></pen-input></section>
<section><h2>2. Second</h2><pen-input name="q2" label="2" points="1" paper="grid" height="200"></pen-input></section>
<section><h2>3. Explain</h2><textarea name="q3"></textarea></section>
<pen-submit>Hand in</pen-submit>
<script src="/pen-sheet.js"></script>
</body></html>`;

function firstJpeg(bytes) {
  const text = bytes.toString("latin1");
  const match = /\/Filter \/DCTDecode \/Length (\d+) >>\nstream\n/.exec(text);
  assert(match, "Expected JPEG stream in PDF");
  return bytes.subarray(match.index + match[0].length, match.index + match[0].length + Number(match[1]));
}

async function drawInk(page, name) {
  const box = await page.locator(`pen-input[name=${name}] canvas`).first().boundingBox();
  await page.mouse.move(box.x + 40, box.y + 70);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + 40 + i * 12, box.y + 70 + (i % 3) * 14);
  await page.mouse.up();
}

const bundleBytes = readFileSync(process.argv[2]);
const server = await new Promise((resolve) => {
  const srv = createServer((req, res) => {
    const path = new URL(req.url, "http://x").pathname;
    if (path === "/single") return res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(SINGLE_HTML);
    if (path === "/multi") return res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(MULTI_HTML);
    if (path === "/pen-sheet.js") return res.writeHead(200, { "content-type": "text/javascript; charset=utf-8" }).end(bundleBytes);
    res.writeHead(404).end();
  });
  srv.listen(0, "127.0.0.1", () => resolve({ base: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() }));
});
const browser = await chromium.launch({ executablePath: CHROME });
try {
  // 1. ps-31j: Young learner typing cue on 824x1100, retains pen space, enters numeric answer "9".
  const p1 = await browser.newPage({ viewport: { width: 824, height: 1100 } });
  await p1.goto(server.base + "/single");
  await p1.waitForFunction(() => document.querySelector("pen-input")?.pad?.laidOutWidth);
  const typeInfo = await p1.evaluate(() => {
    const pad = document.querySelector("pen-input").pad;
    const btn = pad.el.querySelector(".pen-type-btn");
    const bar = pad.el.querySelector(".pen-pad-top-actions").getBoundingClientRect();
    const box = pad.el.getBoundingClientRect();
    return {
      text: btn?.innerText.trim() ?? "",
      hasIcon: Boolean(btn?.querySelector("svg.pen-ico")),
      aria: btn?.getAttribute("aria-label") ?? "",
      barClear: pad.barClear ?? 0,
      barWidthRatio: bar.width / box.width,
      barHeight: bar.height,
    };
  });
  assert.equal(typeInfo.text, "Type", `Expected visible "Type" label, got ${JSON.stringify(typeInfo.text)}`);
  assert.equal(typeInfo.hasIcon, true, "Expected keyboard SVG icon on .pen-type-btn");
  assert.match(typeInfo.aria, /type|keyboard/i);
  assert.equal(typeInfo.barClear, 0, "Expected compact bar not to push down short problem text");
  assert(typeInfo.barWidthRatio < 0.45 && typeInfo.barHeight <= 48, `Corner bar too large: ${JSON.stringify(typeInfo)}`);

  await p1.locator("pen-input .pen-type-btn").click();
  const cbox = await p1.locator("pen-input canvas").first().boundingBox();
  await p1.mouse.click(cbox.x + 60, cbox.y + 110);
  await p1.locator("textarea.pen-type").fill("9");
  await p1.keyboard.press("Escape");
  assert.equal(await p1.evaluate(() => document.querySelector("pen-input").pad.strokes.find(s => s.text)?.text), "9");

  // 2a. ps-p3w: Single-question missed review must not show redundant Retry missed alongside Change my answer.
  await p1.evaluate(() => {
    window.PenSheet.configure({
      mode: "strict",
      grader: () => JSON.stringify({ questions: [{ id: "q1", readAs: "9", verdict: "incorrect", comment: "Count again." }] }),
    });
  });
  await p1.getByRole("button", { name: /^Hand in$/ }).click();
  await p1.waitForSelector('.pen-feedback[data-for="q1"]');
  assert.equal(await p1.locator(".pen-retry-missed").count(), 0, "Single-question review should not show Retry missed");
  assert.equal((await p1.locator(".pen-again").innerText()).trim(), "← Change my answer");
  await p1.close();

  // 2b. ps-p3w: Multi-question all-missed hides Retry missed; mixed results show distinct scopes.
  const ctx = await browser.newContext({ viewport: { width: 600, height: 1000 }, hasTouch: true, acceptDownloads: true });
  const p2 = await ctx.newPage();
  await p2.goto(server.base + "/multi");
  await p2.waitForFunction(() => [...document.querySelectorAll("pen-input")].every(p => p.pad?.laidOutWidth));

  // Capture truly blank PDF baseline before any ink or answers exist.
  const [blankBaseDl] = await Promise.all([p2.waitForEvent("download"), p2.evaluate(() => window.PenSheet.downloadBooxPdf())]);
  const blankBaseJpeg = firstJpeg(readFileSync(await blankBaseDl.path()));

  await drawInk(p2, "q1");
  await drawInk(p2, "q2");
  await p2.locator("textarea[name=q3]").fill("My typed reasoning.");

  // All missed on multi-question sheet: only Retry missed (all 3) is shown, not a redundant Edit all button.
  await p2.evaluate(() => {
    window.PenSheet.configure({
      mode: "strict",
      grader: () => JSON.stringify({
        questions: [
          { id: "q1", readAs: "1", verdict: "incorrect", comment: "Try again." },
          { id: "q2", readAs: "2", verdict: "incorrect", comment: "Try again." },
          { id: "q3", verdict: "incorrect", comment: "Explain more." },
        ],
      }),
    });
  });
  await p2.getByRole("button", { name: /^Hand in$/ }).click();
  await p2.waitForSelector(".pen-retry-missed");
  assert.equal((await p2.locator(".pen-retry-missed").innerText()).trim(), "Retry missed (3)");
  assert.equal(await p2.locator(".pen-again").count(), 0, "All-missed multi-question review should not show redundant Edit all button");

  // Reopen and get a mixed result: 2 kept, 1 missed -> both buttons shown with distinct scopes.
  await p2.evaluate(() => window.PenSheet.reopen());
  await p2.evaluate(() => {
    window.PenSheet.configure({
      mode: "strict",
      grader: () => JSON.stringify({
        questions: [
          { id: "q1", readAs: "1", verdict: "correct", comment: "Nice work." },
          { id: "q2", readAs: "2", verdict: "incorrect", comment: "Recheck q2." },
          { id: "q3", verdict: "correct", comment: "Clear explanation." },
        ],
      }),
    });
  });
  await p2.getByRole("button", { name: /^Hand in$/ }).click();
  await p2.waitForSelector(".pen-retry-missed");
  assert.equal((await p2.locator(".pen-retry-missed").innerText()).trim(), "Retry missed only (1)");
  assert.equal((await p2.locator(".pen-again").innerText()).trim(), "← Edit all answers");

  // 3. ps-r30: Distinct PDF labels fit on narrow 600px tablet, and exports match their promises.
  const utilLabels = await p2.locator(".pen-submit-utils button").allInnerTexts();
  assert(utilLabels.includes("Save answers (PDF)"), `Missing "Save answers (PDF)" in ${JSON.stringify(utilLabels)}`);
  assert(utilLabels.includes("Blank PDF"), `Missing "Blank PDF" in ${JSON.stringify(utilLabels)}`);
  assert(!utilLabels.includes("Download PDF"), `Ambiguous "Download PDF" still present: ${JSON.stringify(utilLabels)}`);

  const exportLabels = await p2.locator(".pen-export-actions button").allInnerTexts();
  assert(exportLabels.some(t => /Save graded work \(PDF\)/.test(t)), `Missing graded PDF export in ${JSON.stringify(exportLabels)}`);
  assert(exportLabels.includes("Print page"), `Expected "Print page" instead of ambiguous Print / Save PDF: ${JSON.stringify(exportLabels)}`);

  // Open Tools & settings menu on narrow 600px tablet and verify neither PDF button clips.
  await p2.locator("pen-toolbar .pen-cog").first().click();
  await p2.waitForSelector(".pen-popover:not([hidden])");
  const menuCheck = await p2.evaluate(() => {
    const save = document.querySelector(".pen-backup-save");
    const blank = document.querySelector(".pen-boox-menu");
    const fits = el => Boolean(el) && el.scrollWidth <= el.clientWidth + 2 && el.getBoundingClientRect().right <= window.innerWidth;
    return {
      saveText: save?.innerText.trim(),
      blankText: blank?.innerText.trim(),
      saveFits: fits(save),
      blankFits: fits(blank),
    };
  });
  assert.equal(menuCheck.saveText, "Save answers (PDF)");
  assert.equal(menuCheck.blankText, "Blank PDF");
  assert(menuCheck.saveFits && menuCheck.blankFits, `Menu PDF buttons clipped on 600px tablet: ${JSON.stringify(menuCheck)}`);

  // Verify actual PDF contents: Blank PDF has no ink, no typed answers, no grades, no embedded state;
  // Save answers (PDF) has ink, typed answers, grades, and embedded recoverable work.
  const [blankDl] = await Promise.all([p2.waitForEvent("download"), p2.evaluate(() => window.PenSheet.downloadBooxPdf())]);
  const blankBytes = readFileSync(await blankDl.path());
  const blankText = pdfLayerText(blankBytes);
  assert.equal(Buffer.compare(firstJpeg(blankBytes), blankBaseJpeg), 0, "Blank PDF should not include student ink");
  assert(!blankBytes.toString("latin1").includes("pen-sheet-work.json"), "Blank PDF should not embed saved work");
  assert(!blankText.includes("Nice work."), "Blank PDF should not include grades");
  assert(!blankText.includes("My typed reasoning."), "Blank PDF should not include typed answers");

  const [workDl] = await Promise.all([p2.waitForEvent("download"), p2.evaluate(() => window.PenSheet.downloadBackup())]);
  const workBytes = readFileSync(await workDl.path());
  const workText = pdfLayerText(workBytes);
  assert.notEqual(Buffer.compare(firstJpeg(workBytes), blankBaseJpeg), 0, "Save answers PDF should include student ink");
  assert(workBytes.toString("latin1").includes("pen-sheet-work.json"), "Save answers PDF should embed recoverable work");
  assert(workText.includes("Nice work."), "Save answers PDF should include grades");
  assert(workText.includes("My typed reasoning."), "Save answers PDF should include typed answers");

  // Confirm Retry missed locks correct answers and unlocks only missed q2; Edit all unlocks both.
  await p2.locator(".pen-retry-missed").click();
  const retryLocks = await p2.evaluate(() => ({
    q1: document.querySelector("pen-input[name=q1]").pad.readOnly,
    q2: document.querySelector("pen-input[name=q2]").pad.readOnly,
  }));
  assert.deepEqual(retryLocks, { q1: true, q2: false });

  await ctx.close();
  console.log("LEARNER_UX_OK");
} finally {
  await browser.close();
  server.close();
}
