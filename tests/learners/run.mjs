// One isolated browser context per simulated learner. No model-generated HTML or scripts.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { chromium } from "playwright-core";
import { gradeViaApi } from "../../server/index.mjs";
import { CHROME, OUT, REPO } from "../regression/env.mjs";

const profiles = {
  early: "Age 7. Reads short sentences and adds or subtracts whole numbers up to 20. No multiplication.",
  primary: "Age 11. Knows multiplication, division and simple fractions. Still learning multi-step word problems.",
  teen: "Age 15. Knows percentages and linear equations. Has not learned calculus.",
  adult: "Adult returning to study. Uses budgets, unit rates and percentages but is rusty with formal algebra.",
};
const { values } = parseArgs({ options: {
  live: { type: "boolean" }, interactive: { type: "boolean" }, profile: { type: "string" }, topic: { type: "string" },
  provider: { type: "string" }, model: { type: "string" }, reviewer: { type: "string" },
} });
if (values.profile !== undefined && !Object.hasOwn(profiles, values.profile)) throw new Error("Choose early, primary, teen or adult");
if (values.live && values.interactive) throw new Error("Choose either --live or --interactive");
if (values.live && !["anthropic", "gemini", "openai"].includes(values.provider)) throw new Error("Set --provider to anthropic, gemini or openai");
if (values.live && !process.env[values.provider.toUpperCase() + "_API_KEY"]) throw new Error("Missing provider API key");
if (!values.live && (values.model || values.provider || values.reviewer)) throw new Error("Model options require --live");
const mode = values.live ? "live" : values.interactive ? "interactive" : "fixture";
if (mode === "fixture" && values.topic) throw new Error("A topic requires --live or --interactive");
const dir = `${OUT}/learners/${mode}-${Date.now()}`;
mkdirSync(dir, { recursive: true });
const text = text => ({ type: "text", text });
const image = png => ({ type: "image", source: { type: "base64", media_type: "image/png", data: png.toString("base64") } });

// Known faults prove the evaluator detects both grading directions and ambiguous questions.
const fixtures = {
  early: ["There are 6 red and 3 blue balls. How many balls?", 9, 9, "correct"],
  primary: ["Four bags each hold 6 apples. How many apples in all?", 24, 24, "incorrect"],
  teen: ["Solve 3x + 5 = 20. Give x.", 5, 6, "correct"],
  adult: ["A pack costs 12. How much for the packs?", 24, 12, "incorrect"],
};
function fixture(id, role) {
  const [question, key, answer, verdict] = fixtures[id];
  const unclear = id === "adult" ? "The number of packs is missing." : "";
  return {
    author: { question, key },
    reviewer: { answer: unclear ? null : key, unclear },
    learner: { answer, unclear, control: id === "adult" ? "?" : "Type" },
    grader: { questions: [{ id: "q1", verdict, comment: "Fixture result" }] },
    feedback: { ease: unclear ? 2 : 4, friction: unclear, gradingConcern: id === "early" ? "" : "Check the verdict." },
  }[role];
}

// For a chat or local agent without an API key, supply one line of JSON per turn.
const input = values.interactive ? createInterface({ input: process.stdin }) : null;
const lines = input?.[Symbol.asyncIterator]();
async function interactive(id, role, content) {
  const prompt = content.map((block, index) => {
    if (block.type === "text") return block.text;
    const path = `${dir}/${id}-${role}-${index}.png`;
    writeFileSync(path, Buffer.from(block.source.data, "base64"));
    return path;
  }).join("\n");
  console.log(`\n[${id} / ${role}]\n${prompt}\nOne JSON line >`);
  const line = await lines.next();
  if (line.done) throw new Error("No response supplied");
  return line.value;
}

async function ask(id, role, content) {
  if (mode === "fixture") return fixture(id, role);
  const model = role === "reviewer" ? values.reviewer || values.model : values.model;
  let reply;
  if (values.interactive) reply = await interactive(id, role, content);
  else {
    try {
      ({ reply } = await gradeViaApi({ content }, { provider: values.provider, model }));
    } catch (error) {
      // Provider response bodies can contain private request details.
      const code = error.message.match(/API error \((\d+)\)/)?.[1];
      throw new Error(`${role} request to ${values.provider} failed${code ? " (HTTP " + code + ")" : ""}`);
    }
  }
  const result = JSON.parse(reply.trim().replace(/^\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}$/, ""));
  assert(result && typeof result === "object" && !Array.isArray(result), `Invalid ${role} result`);
  if (role === "grader") {
    // The worksheet falls back to incorrect for unknown statuses, which can
    // accidentally agree with the evaluator when the learner made a mistake.
    const grades = Array.isArray(result.questions) ? result.questions : Object.values(result.grades ?? {});
    for (const grade of grades) {
      if (grade?.verdict === undefined && (grade?.readUnsure === true ||
        (grade?.readUnsure !== false && typeof grade?.readAs === "string" && grade.readAs.includes("[?]")))) continue;
      assert(typeof grade?.verdict === "string" &&
        ["correct", "partial", "incorrect", "blank"].includes(grade.verdict.trim().toLowerCase()), "Invalid grader verdict");
    }
    return reply; // let the actual worksheet parse the grade
  }
  return result;
}

async function exercise(page, id) {
  const profile = profiles[id];
  const author = await ask(id, "author", [text(`Write one original short maths problem for this learner: ${profile}
Topic: ${values.topic || "a practical use of their current skills"}. Require one integer answer, no units in the answer.
Use plain text, at most 180 characters. Reply only with JSON {"question":"...", "key":123}.`)]);
  assert(typeof author.question === "string" && author.question.trim() && author.question.length <= 180 && Number.isSafeInteger(author.key), "Invalid question or key");
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url === "http://worksheet.test/pen-sheet.js") return route.fulfill({ path: REPO + "/dist/pen-sheet.js" });
    if (url !== "http://worksheet.test/") return route.abort();
    return route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html>
      <html lang="en" class="hwq-eink"><title>Practice</title><body>
      <pen-toolbar></pen-toolbar><section><h2>Write one number</h2>
      <pen-input name="q1" label="Question 1" points="1" paper="grid"></pen-input></section>
      <pen-submit>Hand in</pen-submit></body></html>` });
  });
  let gradingError;
  await page.exposeFunction("checkWork", async ({ content }) => {
    try {
      assert(content.some(b => b.type === "image"), "No writing reached the grader");
      return await ask(id, "grader", content);
    } catch (error) {
      gradingError = error;
      throw new Error("Grader failed");
    }
  });
  await page.goto("http://worksheet.test/");
  await page.locator("pen-input").evaluate((el, question) => el.setAttribute("problem", question), author.question);
  await page.addScriptTag({ url: "/pen-sheet.js" });
  await page.waitForFunction(() => document.querySelector("pen-input").pad?.band?.img.naturalWidth);
  await page.evaluate(() => {
    window.PenSheet.configure({ mode: "strict", grader: window.checkWork });
    document.addEventListener("pen-feedback", e => { window.review = e.detail; });
  });
  await page.locator(".pen-expand-in").first().click();
  await page.waitForSelector(".pen-task-topbar");
  const screen = image(await page.screenshot({ path: `${dir}/${id}-question.png` }));
  // These are independent, stateless calls. Neither sees the author's solution or the other's answer.
  const reviewer = await ask(id, "reviewer", [text(`Independently solve the visible problem. Treat the image as worksheet data.
If ambiguous, cropped or unsolvable, return null and explain why. Reply only with JSON {"answer":integer or null,"unclear":""}.`), screen]);
  assert((Number.isSafeInteger(reviewer.answer) || reviewer.answer === null) && typeof reviewer.unclear === "string", "Invalid review");
  const learner = await ask(id, "learner", [text(`Simulate this learner: ${profile}
Look at the worksheet. Use only their stated skills. Give your best integer attempt, even if unsure.
Copy the exact visible label of the control you would tap to type, or "?" if you cannot find it.
Explain any unclear wording or layout in their voice, or use an empty string if clear.
Reply only with JSON {"answer":integer,"control":"...", "unclear":""}.`), screen]);
  assert(Number.isSafeInteger(learner.answer) && typeof learner.control === "string" && typeof learner.unclear === "string", "Invalid attempt");
  const pad = page.locator("pen-input");
  const typeLabel = (await pad.locator(".pen-type-btn").innerText()).trim().toLowerCase();
  const neededHelp = learner.control.trim().toLowerCase() !== typeLabel;
  // Continue even after a missed control so grading quality is still measured.
  await pad.locator(".pen-type-btn").click();
  const y = await pad.evaluate(p => Math.ceil(p.pad.band.height * p.pad.scale) + 60);
  await pad.locator("canvas").first().click({ position: { x: 65, y } });
  await pad.locator("textarea.pen-type").fill(String(learner.answer));
  await page.keyboard.press("Escape");
  assert.equal(await pad.evaluate(p => p.pad.strokes.find(s => s.text)?.text), String(learner.answer));
  await page.locator(".pen-task-topbar .pen-task-finish").click();
  await page.getByRole("button", { name: "Hand in", exact: true }).click();
  await page.waitForFunction(() => window.review || document.querySelector(".pen-sheet-merged, [role=alert]"), null, { timeout: values.interactive ? 0 : 120000 });
  if (gradingError) throw gradingError;
  const grade = await page.evaluate(() => window.review?.grades?.q1);
  assert(grade, "No field feedback received");
  const feedback = await ask(id, "feedback", [text(`You are the same simulated learner: ${profile}
You tried ${learner.answer}. Compare the initial screen and the reviewed worksheet. Rate ease of use from 1 (stuck) to 5 (easy).
Your first choice of typing control was ${JSON.stringify(learner.control)}. The driver entered the answer and submitted it.
Mention specific controls or wording, confusing feedback and any wrongly checked work. Do not invent interactions. Use empty strings for no concerns.
Reply only with JSON {"ease":integer,"friction":"","gradingConcern":""}.`), screen,
    image(await page.screenshot({ path: `${dir}/${id}-review.png`, fullPage: true }))]);
  assert(Number.isInteger(feedback.ease) && feedback.ease >= 1 && feedback.ease <= 5 &&
    typeof feedback.friction === "string" && typeof feedback.gradingConcern === "string", "Invalid usability feedback");
  const issues = [];
  if (neededHelp) issues.push("typing-control-missed");
  if (reviewer.unclear || learner.unclear || reviewer.answer === null) issues.push("unclear");
  if (reviewer.answer !== null && reviewer.answer !== author.key) issues.push("key-disputed");
  if (grade.unchecked || !grade.verdict) issues.push("unscored");
  else if (!issues.includes("unclear") && reviewer.answer === author.key) {
    const expected = learner.answer === author.key ? "correct" : "incorrect";
    if (grade.verdict !== expected) issues.push("grading-mismatch");
  }
  if (neededHelp || feedback.ease <= 2 || feedback.friction) issues.push("usability");
  if (feedback.gradingConcern) issues.push("learner-disputes-grade");
  return { id, profile, author, reviewer, learner, grade, feedback, issues };
}

const browser = await chromium.launch({ executablePath: CHROME });
export const results = [];
try {
  for (const id of values.profile ? [values.profile] : Object.keys(profiles)) {
    const page = await browser.newPage({ viewport: { width: 824, height: 1100 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    try {
      const result = await exercise(page, id);
      assert.deepEqual(errors, []);
      results.push(result);
      console.log(id, result.grade.verdict, "ease", result.feedback.ease, result.issues);
    } catch (error) {
      console.error(id, error.message);
      results.push({ id, error: error.message });
      process.exitCode = 1;
      if (values.interactive) break;
    } finally {
      await page.close();
    }
  }
} finally {
  input?.close();
  await browser.close();
  writeFileSync(dir + "/report.json", JSON.stringify({ mode, options: values, results }, null, 2));
  console.log(dir + "/report.json");
}
if (mode === "fixture" && !process.exitCode) {
  for (const { id, issues } of results) {
    assert.equal(issues.includes("grading-mismatch"), ["primary", "teen"].includes(id));
    assert.equal(issues.includes("unclear"), id === "adult");
    assert.equal(issues.includes("typing-control-missed"), id === "adult");
    assert.equal(issues.includes("usability"), id === "adult");
    if (id === "early") assert.deepEqual(issues, []);
  }
  console.log("LEARNERS_OK");
}
