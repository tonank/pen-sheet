import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const repo = process.argv[2];
const srv = await serve({
  "/examples/fresh-practice.html": `${repo}/examples/fresh-practice.html`,
  "/dist/pen-sheet.js": `${repo}/dist/pen-sheet.js`,
  "/vary.html": fileURLToPath(new URL("notes-vary.html", import.meta.url)),
  "/pen-sheet.js": `${repo}/dist/pen-sheet.js`,
});
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage(); const errors = []; page.on("pageerror", (e) => errors.push(e.message));
await page.goto(srv.base + "/examples/fresh-practice.html"); await page.evaluate(() => localStorage.clear()); await page.reload();
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.band));
const r = await page.evaluate(() => {
  for (const n of ["q1", "q5"]) document.querySelector(`[name=${n}] .pen-self-btn[data-self=incorrect]`).click();
  const notes = window.PenSheet.studyNotes();
  const prompt = window.PenSheet.followUpPrompt();
  const q1 = document.querySelector("[name=q1]").getAttribute("problem");
  const q5 = document.querySelector("[name=q5]").getAttribute("problem");
  return { q1, q5, notesHasQ1: notes.includes(`**Problem:** ${q1}`), notesHasQ5: notes.includes(`**Problem:** ${q5}`), promptHasQ1: prompt.includes(`[problem: ${q1}`), sample: notes.split("\n").filter((l) => /Problem:/.test(l)).join(" | ") };
});
console.log(JSON.stringify(r));
// A varied question whose numbers sit only in the task text (no printed problem) still names them; a plain question gets no Problem line.
await page.goto(srv.base + "/vary.html"); await page.evaluate(() => localStorage.clear()); await page.reload();
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad));
const t = await page.evaluate(() => {
  for (const n of ["q2", "q7"]) document.querySelector(`[name=${n}] .pen-self-btn[data-self=incorrect]`).click();
  const notes = window.PenSheet.studyNotes();
  const prompt = window.PenSheet.followUpPrompt();
  const p2 = document.getElementById("p2").textContent.trim();
  const q7Block = notes.split("### ").find((b) => b.includes(". q7 ")) ?? "";
  return { heads: notes.split("\n").filter((l) => l.startsWith("###")), p2, notesHasP2: notes.includes(`**Problem:** ${p2}`), promptHasP2: prompt.includes(`[problem: ${p2}]`), plainHasNoProblem: q7Block !== "" && !q7Block.includes("Problem:"), noBraces: !p2.includes("{") };
});
console.log(JSON.stringify(t));
const ok = r.notesHasQ1 && r.notesHasQ5 && r.promptHasQ1 && t.notesHasP2 && t.promptHasP2 && t.plainHasNoProblem && t.noBraces;
console.log("NOTES", ok ? "OK" : "FAIL", "errors", JSON.stringify(errors));
await browser.close(); srv.close();
