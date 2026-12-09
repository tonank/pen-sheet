import { CHROME, HERE, OUT } from "./env.mjs";
// Typing mode and doodled symbols, driven as a person would: type on the paper, edit, undo, reload, erase,
// doodle a symbol and pick another choice, draw one into the typing box, copy as text and LaTeX, and hand in.
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const bundle = process.argv[2];
const here = HERE + "/";
const srv = await serve({ "/": here + "typing.html", "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const context = await browser.newContext({ viewport: { width: 1100, height: 950 }, permissions: ["clipboard-read", "clipboard-write"] });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const r = {};
await page.goto(srv.base + "/");
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
const texts = (name) => page.evaluate((n) => document.querySelector(`pen-input[name=${n}]`).pad.strokes.filter((s) => typeof s.text === "string").map((s) => s.text), name);
const inkCount = (name) => page.evaluate((n) => document.querySelector(`pen-input[name=${n}]`).pad.strokes.filter((s) => typeof s.text !== "string").length, name);
const canvasBox = (name) => page.locator(`pen-input[name=${name}] canvas`).first().boundingBox();
// Pen, eraser and undo are on the rail; Aa and ∑ are in each writing box's corner bar.
const tool = (cls, pad) => page.locator(pad ? `pen-input[name=${pad}] .${cls}` : `pen-toolbar .${cls}`).first().click();

// 1. Type on the paper, with shortcuts.
r.railHasNoToggles = (await page.locator("pen-toolbar .pen-type-btn, pen-toolbar .pen-symbol-btn").count()) === 0;
await tool("pen-type-btn", "q1");
let box = await canvasBox("q1");
await page.mouse.click(box.x + 80, box.y + 60);
r.editorOpen = await page.locator("pen-input[name=q1] textarea.pen-type").count();
await page.keyboard.type("x -> y and \\alpha + 2 ");
await page.keyboard.press("Escape");
r.typed = await texts("q1");
r.editorClosed = (await page.locator("textarea.pen-type").count()) === 0;
r.layout = await page.evaluate(() => {
  const s = document.querySelector("pen-input[name=q1]").pad.strokes.find((x) => typeof x.text === "string");
  return { y0: s.points[0][1], font: s.font, lh: s.lh, w: s.w };
});
// 2. Tap the words again to edit them.
await page.mouse.click(box.x + 90, box.y + 60);
r.reopened = await page.locator("textarea.pen-type").inputValue().catch(() => null);
await page.keyboard.press("End");
await page.keyboard.type(", ok");
await page.mouse.click(box.x + 600, box.y + 230); // tapping elsewhere commits and opens a new box there
await page.keyboard.type("second line");
await page.keyboard.press("Escape");
r.edited = await texts("q1");
// 3. Undo and redo the edit from the toolbar.
await tool("pen-undo");
r.afterUndo = await texts("q1");
await tool("pen-redo");
r.afterRedo = await texts("q1");
// 4. Reload keeps it.
await page.waitForTimeout(400);
await page.reload();
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
r.afterReload = await texts("q1");
// 5. The eraser takes a whole typed item.
box = await canvasBox("q1");
await tool("pen-eraser");
await page.mouse.move(box.x + 580, box.y + 215);
await page.mouse.down();
await page.mouse.move(box.x + 700, box.y + 222, { steps: 6 });
await page.mouse.up();
r.afterErase = await texts("q1");
await tool("pen-undo");

// 6. Doodle a ∑ with the symbols tool: it converts, and the bar offers other choices and the ink back.
await tool("pen-symbol-btn", "q2");
r.symbolPressed = await page.locator("pen-input[name=q2] .pen-symbol-btn").getAttribute("aria-pressed");
box = await canvasBox("q2");
const sigma = [[60, 0], [0, 0], [33, 30], [0, 60], [60, 60]].map(([x, y]) => [box.x + 120 + x, box.y + 90 + y]);
await page.mouse.move(...sigma[0]);
await page.mouse.down();
for (const p of sigma.slice(1)) await page.mouse.move(...p, { steps: 8 });
await page.mouse.up();
await page.waitForTimeout(1300);
r.symbol = { texts: await texts("q2"), ink: await inkCount("q2"), choices: await page.locator(".pen-symbol-bar .pen-symbol-pick").allInnerTexts(), barText: await page.locator(".pen-symbol-bar").innerText() };
const other = r.symbol.choices.find((c) => c !== r.symbol.texts[0]);
await page.locator(".pen-symbol-bar .pen-symbol-pick", { hasText: other }).first().click();
r.symbol.picked = { want: other, texts: await texts("q2"), learned: await page.evaluate(() => JSON.parse(localStorage.getItem("pen:symbols") || "[]").length) };
await page.locator(".pen-symbol-bar .pen-symbol-ink").click();
r.symbol.inkBack = { texts: await texts("q2"), ink: await inkCount("q2") };
await tool("pen-undo"); // the ink
// Draw it again and keep the symbol, for copying below.
await page.mouse.move(...sigma[0]);
await page.mouse.down();
for (const p of sigma.slice(1)) await page.mouse.move(...p, { steps: 8 });
await page.mouse.up();
await page.waitForTimeout(1300);
r.symbol.again = await texts("q2");

// 7. While typing, draw a symbol in the square and tap it to type it.
await tool("pen-type-btn", "q2");
await page.mouse.click(box.x + 300, box.y + 260);
await page.keyboard.type("so ");
await page.locator("pen-input[name=q2] .pen-symbol-btn").click(); // while typing, ∑ opens the square
const sq = await page.locator(".pen-sym-canvas").boundingBox();
const arrow = [[[20, 100], [180, 100]], [[130, 50], [180, 100], [130, 150]]];
for (const st of arrow) {
  await page.mouse.move(sq.x + st[0][0], sq.y + st[0][1]);
  await page.mouse.down();
  for (const p of st.slice(1)) await page.mouse.move(sq.x + p[0], sq.y + p[1], { steps: 8 });
  await page.mouse.up();
}
const paletteChoices = await page.locator(".pen-sym-picks .pen-symbol-pick").allInnerTexts();
await page.locator(".pen-sym-picks .pen-symbol-pick", { hasText: "→" }).first().click();
r.palette = { choices: paletteChoices, value: await page.locator("textarea.pen-type").inputValue(), stillOpen: await page.locator("textarea.pen-type").count() };
await page.keyboard.type(" done");
await page.locator(".pen-sym-actions button", { hasText: "Done" }).click();
await page.keyboard.press("Escape");
r.palette.texts = await texts("q2");
// LaTeX as it is usually typed becomes its characters when a space follows; a plain word with _ stays.
await page.locator("pen-input[name=q2] canvas").first().scrollIntoViewIfNeeded();
box = await canvasBox("q2");
await page.mouse.click(box.x + 60, box.y + 320);
await page.keyboard.type(String.raw`\sum_{i=1}^{n} i + \frac{1}{2} + \mathbb{R}^n + x_{1} -> e^{-x} head_ptr `);
r.latex = { typed: await page.locator("textarea.pen-type").inputValue() };
await page.keyboard.type(String.raw`\beta `);
r.latex.beta = await page.locator("textarea.pen-type").inputValue();
await page.keyboard.press("ControlOrMeta+z");
r.latex.undone = await page.locator("textarea.pen-type").inputValue();
await page.keyboard.press("Escape");
// A function name keeps its space before a braced argument: n\log{n} reads n log n.
await page.mouse.click(box.x + 60, box.y + 420);
await page.keyboard.type(String.raw`n\log{n} `);
r.latex.logBraced = await page.locator("textarea.pen-type").inputValue().catch(() => null);
await page.keyboard.press("Escape");

// 8. Copy as text and as LaTeX.
await page.locator("pen-input[name=q2] .pen-copy-in").click();
await page.waitForTimeout(200);
const copiedText = await page.evaluate(() => navigator.clipboard.readText());
await page.locator("pen-input[name=q2] .pen-copy-toast button").click();
await page.waitForTimeout(200);
const copiedLatex = await page.evaluate(() => navigator.clipboard.readText());
r.copy = { text: copiedText, latex: copiedLatex };

// 9. A whole formula, written in one go, is read as text by the connected AI.
await page.evaluate(() => localStorage.setItem("pen:grader", JSON.stringify({ provider: "compatible", baseUrl: "https://grader.test/v1", model: "m" })));
let sent = "";
await page.route("https://grader.test/v1/chat/completions", async (route) => {
  const body = route.request().postData() ?? "";
  const reading = body.includes("Read this handwriting");
  if (!reading) sent = body;
  const content = reading ? JSON.stringify({ text: "x² + 1 = 0", latex: "x^{2} + 1 = 0" }) : JSON.stringify({ questions: [{ id: "q1", verdict: "correct", feedback: "ok" }], summary: "ok" });
  await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ choices: [{ message: { content } }] }) });
});
await tool("pen-symbol-btn", "q2");
const scrawl = [[[0, 0], [30, 40]], [[30, 0], [0, 40]], [[50, 20], [80, 20]], [[65, 5], [65, 35]], [[100, 0], [100, 40]], [[130, 15], [160, 15]], [[130, 28], [160, 28]]];
for (const st of scrawl) {
  await page.mouse.move(box.x + 420 + st[0][0], box.y + 120 + st[0][1]);
  await page.mouse.down();
  await page.mouse.move(box.x + 420 + st[1][0], box.y + 120 + st[1][1], { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(120);
}
await page.waitForTimeout(1200);
r.read = { offered: await page.locator(".pen-symbol-bar .pen-symbol-ai").count() };
await page.locator(".pen-symbol-bar .pen-symbol-ai").click();
await page.waitForTimeout(800);
r.read.texts = await texts("q2");
r.read.latex = await page.evaluate(() => document.querySelector("pen-input[name=q2]").pad.strokes.find((s) => s.text === "x² + 1 = 0")?.latex ?? null);
// 10. What the grader reads includes the typed words.
await page.getByRole("button", { name: /^Hand in$/ }).first().click();
const anyway = page.getByRole("button", { name: /anyway/i });
if (await anyway.count()) await anyway.first().click();
await page.waitForTimeout(1500);
r.grader = { typedLine: /Typed on the paper \(also in the image\): .*x → y and α \+ 2, ok/.test(sent) };
await page.locator("pen-input[name=q1]").screenshot({ path: `${OUT}/typing-q1.png` });
await page.locator("pen-input[name=q2]").screenshot({ path: `${OUT}/typing-q2.png` });
console.log(JSON.stringify(r, null, 1));
const ok =
  r.editorOpen === 1 && r.typed[0] === "x → y and α + 2" && r.editorClosed && r.layout.lh === 50 &&
  r.reopened === "x → y and α + 2" && r.edited.includes("x → y and α + 2, ok") && r.edited.includes("second line") &&
  JSON.stringify(r.afterUndo) === JSON.stringify(["x → y and α + 2, ok"]) && r.afterRedo.includes("second line") && r.afterReload.length === 2 && r.afterReload.some((t) => t.includes("x → y and α + 2, ok")) && r.afterReload.includes("second line") &&
  r.afterErase.length === 1 &&
  r.symbol.texts[0] && !/null/.test(r.symbol.barText) && r.symbol.ink === 0 && r.symbol.choices.includes("∑") && r.symbol.picked.texts[0] === r.symbol.picked.want && r.symbol.picked.learned === 1 &&
  r.symbol.inkBack.texts.length === 0 && r.symbol.inkBack.ink === 1 && r.symbol.again.length === 1 &&
  r.palette.choices.includes("→") && r.palette.value === "so →" && r.palette.stillOpen === 1 && r.palette.texts.includes("so → done") &&
  r.copy.text.includes("so → done") && /\\to/.test(r.copy.latex) &&
  r.railHasNoToggles && r.symbolPressed === "true" &&
  r.latex.typed === "∑ᵢ₌₁ⁿ i + ½ + ℝⁿ + x₁ → e⁻ˣ head_ptr " && r.latex.beta === r.latex.typed + "β " && r.latex.logBraced === "n log n " && r.latex.undone === r.latex.typed + String.raw`\beta ` &&
  r.copy.latex.includes(String.raw`\sum_{i=1}^{n} i + \frac{1}{2} + \mathbb{R}^{n} + x_{1} \to e^{-x} head_ptr`) &&
  r.grader.typedLine && r.read.offered === 1 && r.read.texts.includes("x² + 1 = 0") && r.read.latex === "x^{2} + 1 = 0";
console.log("TYPING", ok ? "ALL_OK" : "FAIL", "errors", JSON.stringify(errors));
await browser.close();
srv.close();
