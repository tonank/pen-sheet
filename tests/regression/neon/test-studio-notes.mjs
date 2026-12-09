import { CHROME, REPO, OUT } from "../env.mjs";
import { chromium } from "playwright-core";
import { serve } from "../serve.mjs";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";

const repo = REPO;
const bundle = `${repo}/dist/pen-sheet.js`;
const outDir = OUT;

const varyNotesHtml = path.join(outDir, "vary-notes.html");
fs.writeFileSync(varyNotesHtml, `<!doctype html><html><head><meta charset="utf-8"><title>Vary Notes Edge</title><script src="/pen-sheet.js"></script></head><body>
<pen-header title="Vary Notes"></pen-header>
<pen-toolbar></pen-toolbar>
<section>
  <h2>1. Inline markup prompt</h2>
  <p id="p1">Share <strong>{n}</strong> sweets equally among <strong>{k}</strong> friends.</p>
  <pen-input name="q1" label="Inline markup" points="2" vary="n=12..24 by 6; k=2..3" solution="{n/k}" height="200"></pen-input>
</section>
<section>
  <h2>2. Multiline HTML prompt</h2>
  <p id="p2">
    A shop sells {n} notebooks
    at {p} euros each. Find the total.
  </p>
  <pen-input name="q2" label="Multiline prompt" points="2" vary="n=3..6; p=2..5" solution="{n*p}" height="200"></pen-input>
</section>
<section>
  <h2>3. Plain question</h2>
  <p>What is 2 + 2?</p>
  <pen-input name="q3" label="Plain" points="1" solution="4" height="200"></pen-input>
</section>
<pen-submit></pen-submit>
</body></html>`);

const srv = await serve({
  "/vary-notes.html": varyNotesHtml,
  "/pen-sheet.js": bundle,
  "/dist/pen-sheet.js": bundle,
  "/examples/builder.html": `${repo}/examples/builder.html`,
  "/examples/fresh-practice.html": `${repo}/examples/fresh-practice.html`,
});

const browser = await chromium.launch({ executablePath: CHROME });
const errors = [];

console.log("=== 1. Study Notes & Weak-Spot Prompt: variedTaskText edge cases ===");
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(`notes: ${e.message}`));
  await page.goto(`${srv.base}/vary-notes.html`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  const r = await page.evaluate(() => {
    for (const n of ["q1", "q2", "q3"]) {
      document.querySelector(`[name=${n}] .pen-self-btn[data-self=incorrect]`).click();
    }
    const notes = window.PenSheet.studyNotes();
    const prompt = window.PenSheet.followUpPrompt();
    return {
      p1Actual: document.getElementById("p1").textContent.replace(/\s+/g, " ").trim(),
      p2Actual: document.getElementById("p2").textContent.replace(/\s+/g, " ").trim(),
      notes,
      prompt,
    };
  });
  console.log("p1 actual sentence:", JSON.stringify(r.p1Actual));
  console.log("p2 actual sentence:", JSON.stringify(r.p2Actual));
  console.log("--- Study Notes ---\n" + r.notes);
  console.log("--- Weak-spot Prompt ---\n" + r.prompt);
  await page.close();
}

console.log("=== 2. Fresh Retake updates Study Notes problem ===");
{
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(`fresh: ${e.message}`));
  await page.goto(`${srv.base}/examples/fresh-practice.html`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.band));
  await page.evaluate(() => {
    window.confirm = () => true;
    document.querySelector("[name=q5] .pen-self-btn[data-self=incorrect]").click();
  });
  const before = await page.evaluate(() => ({
    q5: document.querySelector("[name=q5]").pad.band.text,
    notesLine: window.PenSheet.studyNotes().split("\n").find((l) => l.includes("Problem:")) || "",
  }));
  // Trigger fresh retake (loop until q5 changes)
  let after = before;
  for (let i = 0; i < 5 && after.q5 === before.q5; i++) {
    await page.evaluate(() => {
      window.PenSheet.freshRetake?.();
      document.querySelector("[name=q5] .pen-self-btn[data-self=incorrect]").click();
    });
    after = await page.evaluate(() => ({
      q5: document.querySelector("[name=q5]").pad.band.text,
      notesLine: window.PenSheet.studyNotes().split("\n").find((l) => l.includes("Problem:")) || "",
    }));
  }
  console.log("before retake:", JSON.stringify(before));
  console.log("after retake:", JSON.stringify(after));
  await page.close();
}

console.log("\n=== 3. Studio builder.html: Answer Key & fraction import/export round-trip ===");
{
  const page = await browser.newPage({ acceptDownloads: true });
  page.on("pageerror", (e) => errors.push(`builder: ${e.message}`));
  await page.goto(`${srv.base}/examples/builder.html`);
  await page.waitForTimeout(400);

  // Add a varied question, set problemLayout=fraction, AND test switching to SVG diagram while problem stays filled!
  await page.click("[data-starter=varied]");
  await page.waitForTimeout(250);
  const cards = page.locator(".q-card");
  const lastCard = cards.last();
  await lastCard.locator('select[data-k="problemLayout"]').selectOption("fraction");
  await lastCard.locator('input[data-k="problem"]').fill("{a}/{b} + 1/6 =");
  await page.waitForTimeout(250);

  // Export answer key
  const [dl1] = await Promise.all([page.waitForEvent("download"), page.click("#btn-key")]);
  const key1 = await fsp.readFile(await dl1.path(), "utf8");
  const block1 = key1.split("## ").find((b) => b.includes("Column addition")) ?? "";
  console.log("Answer key (fraction):\n" + block1.trim());

  // Now attach an SVG diagram to the SAME question (problem input stays populated!)
  await lastCard.locator('select[data-k="svg"]').selectOption("axes");
  await page.waitForTimeout(250);
  const [dlHtml] = await Promise.all([page.waitForEvent("download"), page.click("#btn-download")]);
  const exportedHtml = await fsp.readFile(await dlHtml.path(), "utf8");
  const [dl2] = await Promise.all([page.waitForEvent("download"), page.click("#btn-key")]);
  const key2 = await fsp.readFile(await dl2.path(), "utf8");
  const block2 = key2.split("## ").find((b) => b.includes("Column addition")) ?? "";
  console.log("\nWhen SVG diagram is also selected:");
  console.log("Exported HTML contains problem= attr?", exportedHtml.includes('problem="{a}/{b} + 1/6 ="'));
  console.log("Answer key still claims Printed in writing space?", block2 ? block2.includes("Printed in the writing space") : "missing block");
  console.log("Answer key block:\n" + block2.trim());

  await page.close();
}

console.log("\nerrors:", JSON.stringify(errors));
await browser.close();
srv.close();
