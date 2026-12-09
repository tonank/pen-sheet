import { CHROME, HERE } from "./env.mjs";
// A graded copy saved as PDF carries each verdict and comment under its answer, and reopens with the grades.
import { chromium } from "playwright-core";
import { writeFileSync, readFileSync } from "node:fs";
import { serve } from "./serve.mjs";
const here = HERE + "/";
const srv = await serve({ "/": here + "sample.html", "/work.html": here + "workpdf.html", "/pen-sheet.js": process.argv[2] });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, acceptDownloads: true });
const errors = []; page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript(() => {
  const sample = async () => ({ text: JSON.stringify({ questions: [{ id: "q1", verdict: "correct", feedback: "Nicely done." }, { id: "q2", verdict: "partial", feedback: "Check the units: area is in square metres." }], summary: "Good work." }), truncated: false });
  sample.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 5, maxInputBytes: 2e7, mediaTypes: ["image/png"] } });
  window.claude = Object.freeze({ use: (n) => Promise.resolve(n === "sample" ? sample : null) });
});
await page.goto(srv.base + "/"); await page.evaluate(() => localStorage.clear()); await page.reload();
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
for (const name of ["q1", "q2"]) {
  const box = await page.locator(`pen-input[name=${name}] canvas`).first().boundingBox();
  await page.mouse.move(box.x + 40, box.y + 40); await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + 40 + i * 12, box.y + 40 + (i % 3) * 10);
  await page.mouse.up();
}
await page.getByRole("button", { name: /^Hand in$/ }).first().click();
await page.waitForSelector("[data-verdict]");
const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Save graded work/ }).first().click()]);
await dl.saveAs(here + "graded.pdf");
const bytes = readFileSync(here + "graded.pdf"); const text = bytes.toString("latin1");
const pagesText = text.slice(0, text.indexOf("/Type /EmbeddedFile")); // the visible pages, not the saved work inside
const commentsShown = pagesText.includes("Nicely done.") && pagesText.includes("Check the units: area is in square metres.");
console.log("comments on the pages:", commentsShown);
const m = /\/Filter \/DCTDecode \/Length (\d+) >>\nstream\n/.exec(text);
writeFileSync(here + "graded-page1.jpg", bytes.subarray(m.index + m[0].length, m.index + m[0].length + Number(m[1])));
const fresh = await browser.newPage(); fresh.on("pageerror", (e) => errors.push(e.message));
await fresh.goto(srv.base + "/"); await fresh.evaluate(() => localStorage.clear()); await fresh.reload();
await fresh.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
await fresh.locator('input[type=file][accept*="pdf"]').first().setInputFiles(here + "graded.pdf");
await fresh.waitForTimeout(600);
const verdicts = await fresh.evaluate(() => [...new Set([...document.querySelectorAll("[data-verdict]")].map((e) => e.dataset.verdict))].sort());
const restored = await fresh.evaluate(() => { const g = window.PenSheet.exportState().graded?.grades ?? {}; return [g.q1?.verdict, g.q1?.feedback, g.q2?.verdict, g.q2?.feedback]; });
const sameGrades = JSON.stringify(restored) === JSON.stringify(["correct", "Nicely done.", "partial", "Check the units: area is in square metres."]);
console.log("restored grades:", JSON.stringify(restored));
console.log("reopened verdicts:", JSON.stringify(verdicts), "name:", dl.suggestedFilename());
const hubKept = await fresh.evaluate(() => Boolean(document.querySelector(".pen-score-pill")) && /Restored backup/.test(document.body.innerText));
console.log("review kept after restore:", hubKept);
// A typed answer the AI skipped says Not checked on the graded PDF's pages.
const typed = await browser.newPage({ viewport: { width: 1000, height: 900 }, acceptDownloads: true }); typed.on("pageerror", (e) => errors.push(e.message));
await typed.addInitScript(() => {
  const sample = async () => ({ text: JSON.stringify({ questions: [{ id: "q1", verdict: "correct", feedback: "Nicely done." }], summary: "" }), truncated: false });
  sample.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 5, maxInputBytes: 2e7, mediaTypes: ["image/png"] } });
  window.claude = Object.freeze({ use: (n) => Promise.resolve(n === "sample" ? sample : null) });
});
await typed.goto(srv.base + "/work.html"); await typed.evaluate(() => localStorage.clear()); await typed.reload();
await typed.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
{ const box = await typed.locator("pen-input[name=q1] canvas").first().boundingBox(); await typed.mouse.move(box.x + 40, box.y + 40); await typed.mouse.down(); for (let i = 1; i <= 12; i++) await typed.mouse.move(box.x + 40 + i * 12, box.y + 40 + (i % 3) * 10); await typed.mouse.up(); }
await typed.locator("textarea[name=q3]").fill("Two right angles already make 180 degrees.");
await typed.getByRole("button", { name: /^Hand in$/ }).first().click();
await typed.waitForTimeout(300);
const anyway = typed.getByRole("button", { name: /anyway/i });
if (await anyway.count()) await anyway.first().click();
await typed.waitForSelector("[data-verdict]");
const [tdl] = await Promise.all([typed.waitForEvent("download"), typed.getByRole("button", { name: /Save graded work/ }).first().click()]);
const tText = readFileSync(await tdl.path()).toString("latin1");
// The note right under the typed answer; the checker page further on quotes the feedback too.
const tPages = tText.slice(0, tText.indexOf("/Type /EmbeddedFile"));
const tAt = tPages.indexOf("180 degrees");
const typedNotChecked = tAt >= 0 && tPages.slice(tAt, tAt + 400).includes("Not checked");
console.log("typed answer says Not checked:", typedNotChecked);
console.log("GRADED", verdicts.join() === "correct,partial" && sameGrades && hubKept && commentsShown && typedNotChecked ? "OK" : "FAIL", "errors", JSON.stringify(errors));
await browser.close(); srv.close();
