const __mod_pen_input = (() => {
const { h, rich, richMarkdown, toast } = __mod_dom;
const { FIGURE_OMITTED } = __mod_guidance;
const { browserStore, keptWrites, orderedStorage, saveLater } = __mod_saving;
const { InkPad, fingersDraw, tools, typing, isText, makeText, padText, drawStroke } = __mod_ink;
const { recognizeSymbol, learnSymbol, warmSymbols, toLatex, expandShortcut } = __mod_symbols;
const { parseVary, rollVary, fillTemplate, problemFigure } = __mod_problem;
const { watchDevice } = __mod_device;
const { exportWorksheetPdf, readEmbeddedWork } = __mod_pdf;
const { activeByok, askClaude, configureTutor, documentPageRequest, expectsGrades, followUpRequest, gradingMode, gradingPrompt, isArtifactHost, marksToPaper, normalizeGrades, pageRequest, parseReply, penHintRequest, PROVIDERS, localAgent, reportProgress, savedGraderConfig, saveGraderConfig, tutorAvailable, tutorName, watchForNewQuiz, whenAgentAway } = __mod_tutor;
const STYLES = __STYLES__;
const SVG_NS = "http://www.w3.org/2000/svg";
const ICON_PATHS = {
pen: "M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z",
eraser: "M7 21h10M5.5 14.5 14.2 5.8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 18H8l-2.5-2.5a.7.7 0 0 1 0-1Z",
undo: "M3 7v6h6M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13",
redo: "M21 7v6h-6M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13",
sliders: "M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M11 16v4",
flag: "M5 21V4m0 0h11l-2 4.5 2 4.5H5",
pin: "M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1Z",
plus: "M12 5v14M5 12h14",
keyboard: "M3 6h18a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm3 4h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10",
};
function svgIcon(name, size = 17) {
const s = document.createElementNS(SVG_NS, "svg");
s.setAttribute("viewBox", "0 0 24 24");
s.setAttribute("width", String(size));
s.setAttribute("height", String(size));
s.setAttribute("fill", "none");
s.setAttribute("stroke", "currentColor");
s.setAttribute("stroke-width", "1.75");
s.setAttribute("stroke-linecap", "round");
s.setAttribute("stroke-linejoin", "round");
s.setAttribute("aria-hidden", "true");
s.setAttribute("class", "pen-ico");
const p = document.createElementNS(SVG_NS, "path");
p.setAttribute("d", ICON_PATHS[name] || "");
s.append(p);
return s;
}
const WORDS = {
typeBtn: "Type",
typeTool: "Type with the keyboard",
symbolTool: "Draw symbols: a doodle becomes text (while typing, draw one to insert it)",
exportFailed: "Your handwriting could not be prepared for hand-in. Your work is still here: keep writing or try handing in again.",
correct: "✓ Correct",
partial: "◐ Partly right",
incorrect: "✗ Not yet",
blank: "– Not answered",
read: "I read:",
answer: "Answer:",
again: "← Change my answers",
againOne: "← Change my answer",
editAllAnswers: "← Edit all answers",
retry: "Try again",
checking: "Checking your work…",
empty: "Nothing to hand in yet.",
pen: "Pen",
eraser: "Eraser",
undo: "Undo",
redo: "Redo",
more: "Add more space",
eInk: "E-ink mode",
dark: "Dark mode",
settings: "Tools & settings",
pin: "Pin task",
unpin: "Unpin task",
clear: "Clear pad",
clearAsk: "Erase this whole answer?",
booxPdf: "Blank PDF",
booxUpload: "Upload PDF / PNG",
booxMaking: "Building worksheet PDF…",
fingerDraws: "Finger draws",
fingerScrolls: "Finger scrolls",
fingersNowScroll: "Stylus found: only the pen writes now, fingers scroll. Menu → Finger scrolls switches back.",
saved: "Saved in this browser",
savedWithPage: "Saved with this page",
unsaved: "Your latest changes are not saved. Use Save work (PDF) before leaving this page.",
saveConflict: "Another tab saved different work. Your changes here are not saved. Save a PDF before reloading.",
notWhatIWrote: "That's not what I wrote",
whatDidYouWrite: "What did you write?",
checkAgain: "Check again",
lookingAgain: "Looking again…",
recheckFailed: "Your correction could not be checked. Your text is still here: edit it or try again.",
nudge: "Hint / guiding question",
solution: "Worked solution",
showAnswer: "Show answer",
followUpPlaceholder: "Ask a follow-up question or explain your fix…",
followUpSend: "Ask tutor",
followUpThinking: "Thinking…",
copyForAi: "Copy for AI",
graderSetup: "Grader setup",
flag: "Flag for review",
unflag: "Remove flag",
questionsNav: "Question navigator",
printReview: "Print page",
reviewAll: "All",
reviewNeedsWork: "Needs work",
reviewFlagged: "Flagged",
writeHere: "Write here…",
hintTitle: "Need a hint?",
rubricLabel: "Checklist",
retryMissed: "Retry missed",
retryMissedOnly: "Retry missed only",
notChecked: "Not checked: the AI's reply skipped this answer. Hand in again to have it checked.",
prevFeedback: "Previous feedback — revise above",
copyNotes: "Copy study notes",
saveNotes: "Save report (.md)",
railLeft: "Rail on left",
railRight: "Rail on right",
handInAnyway: "Hand in anyway",
jumpNext: "Jump to",
handInRevisions: "Hand in revisions",
paperRuled: "Ruled",
paperGrid: "Grid",
paperDots: "Dots",
paperBlank: "Blank",
focusOn: "Full screen",
focusOff: "All questions",
practiceWeak: "Practice weak spots",
confidencePrompt: "Confidence:",
guess: "Guess",
unsure: "Unsure",
sure: "Sure",
studentNamePlaceholder: "Your name (optional)",
prevQ: "← Previous",
nextQ: "Next →",
scratchpad: "Scratchpad",
saveBackup: "Save answers (PDF)",
workPdfNote: "Saved work. To check it, open this PDF in the quiz (⚙ → Open saved work), or attach it to a chat with Claude.",
workPdfSaved: "Saved {file}. Send this one file: whoever checks it opens it in the quiz with ⚙ → Open saved work, or attaches it to a chat with Claude.",
loadBackup: "Open saved work",
checkMyAnswer: "Check my answer",
gotIt: "✓ Got it",
almost: "◐ Almost",
reviewAgain: "✗ Review again",
myTakeaway: "My takeaway:",
takeawayPlaceholder: "One sentence in your own words to remember next time…",
easyReading: "Easy read",
hideMarks: "Hide marks",
showMarks: "Show marks",
freshRetake: "Fresh retake",
freshRetakeAsk: "Start a clean retake? This clears your current answers but keeps your attempt score history.",
listen: "Listen",
askNudge: "Ask tutor for a nudge",
nudgeThinking: "Looking at your steps…",
teacherReview: "Teacher review",
timeUp: "Time's up — wrap up your current thought or hand in.",
keepGoing: "Keep going",
handInNow: "Hand in now",
};
function word(key) {
try {
return JSON.parse(document.documentElement.dataset.penLabels ?? "{}")[key] || WORDS[key];
} catch {
return WORDS[key];
}
}
const pageLang = () => document.documentElement.lang || undefined;
const feedbackLang = () => document.documentElement.dataset.feedbackLang || undefined;
const calm = () => document.documentElement.classList.contains("hwq-eink");
const artifactStorage = typeof window.storage?.get === "function" && typeof window.storage?.set === "function";
const storage = artifactStorage ? orderedStorage({ get: async (k) => (await window.storage.get(k))?.value ?? null, set: (k, v) => window.storage.set(k, v) }) : browserStore;
function hash(s) {
let x = 5381;
for (let i = 0; i < s.length; i++) x = ((x * 33) ^ s.charCodeAt(i)) >>> 0;
return x.toString(36);
}
const storeKey = () => `pen:${hash(document.title + (localAgent()?.base ?? location.pathname))}`; // served, every quiz in a folder has one address
let saved = {};
const flagged = new Set();
const confidences = new Map();
const reflections = new Map();
const selfChecks = new Map();
const selfRubrics = new Map();
const fieldTimes = new Map();
const liveHints = new Map();
const variants = new Map(); // pen-input name -> { spec, values }: the numbers this attempt rolled
let activeFieldId = null;
let activeFieldSince = 0;
let scratchpadData = null;
let scratchpad = null;
let studentName = "";
let attempts = [];
function flushFieldTime() {
if (!activeFieldId || !activeFieldSince || inputsLocked || graded) {
activeFieldSince = 0;
return;
}
const now = Date.now();
const deltaSec = Math.min(120, Math.max(0, (now - activeFieldSince) / 1000));
if (deltaSec >= 0.5) {
fieldTimes.set(activeFieldId, Math.round(((fieldTimes.get(activeFieldId) || 0) + deltaSec) * 10) / 10);
}
activeFieldSince = now;
}
function noteFieldActivity(id) {
if (!id || inputsLocked || graded) return;
flushFieldTime();
activeFieldId = id;
activeFieldSince = Date.now();
}
const saver = saveLater({
write: () => {
flushFieldTime();
const pens = Object.fromEntries(penInputs().map((p) => [p.name, p.pad.toJSON()]));
const papers = Object.fromEntries(penInputs().filter((p) => !p.figureSource).map((p) => [p.name, p.pad.paper]));
const confidence = Object.fromEntries([...confidences.entries()].filter(([, v]) => Boolean(v)));
const reflectionObj = Object.fromEntries([...reflections.entries()].filter(([, v]) => Boolean(v?.trim())));
const selfCheckObj = Object.fromEntries([...selfChecks.entries()].filter(([, v]) => Boolean(v)));
const selfRubricObj = Object.fromEntries([...selfRubrics.entries()].map(([k, set]) => [k, [...set].sort((a, b) => a - b)]).filter(([, arr]) => arr.length));
const fieldTimeObj = Object.fromEntries([...fieldTimes.entries()].map(([k, v]) => [k, Math.round(v)]).filter(([, v]) => v > 0));
saved = {
pens,
papers,
typed: Object.fromEntries(controlNames().map((name) => [name, controlValue(name)])),
confidence,
flagged: [...flagged],
reflections: reflectionObj,
selfChecks: selfCheckObj,
selfRubrics: selfRubricObj,
fieldTimes: fieldTimeObj,
scratchpad: scratchpadData,
variants: Object.fromEntries(variants),
studentName,
attempts,
followUps,
graded,
focusQ: focusMode ? penInputs()[focusIndex]?.name ?? null : null,
};
const written = keep(storeKey(), JSON.stringify(saved));
const answers = [...penInputs().map((p) => !p.pad.isEmpty), ...Object.values(saved.typed).map((v) => Boolean(v?.length))];
reportProgress(answers.filter(Boolean).length, answers.length);
return written;
},
writing: () => scratchpad?.active || penInputs().some((p) => p.pad.active),
after: 800,
});
const save = () => saver.save();
let storageWorks = null;
const keep = keptWrites(storage, (kept) => {
storageWorks = kept;
showSaveStatus();
});
function showSaveStatus() {
if (storageWorks === null) return;
const topbar = document.getElementById("pen-task-topbar");
if (topbar && updateTaskWarning(topbar)) scheduleTaskRefit();
const text = storageWorks ? word(artifactStorage ? "savedWithPage" : "saved") : word(storage.conflict ? "saveConflict" : "unsaved");
let lines = [...document.querySelectorAll(".pen-save")];
if (!lines.length && !storageWorks) {
const first = document.querySelector("pen-input");
if (!first) return;
first.before(h("p", { class: "pen-save", role: "status" }));
lines = [...document.querySelectorAll(".pen-save")];
}
for (const line of lines) {
if (line.textContent !== text) line.textContent = text;
line.classList.toggle("pen-save-warn", !storageWorks);
}
}
const penInputs = () => [...document.querySelectorAll("pen-input[name]")].filter((p) => p.pad);
const controls = (name) => [...document.querySelectorAll("input[name], textarea[name], select[name]")].filter((c) => !name || c.name === name);
const controlNames = () => [...new Set(controls().map((c) => c.name))];
function controlValue(name) {
const group = controls(name);
if (group[0].type === "radio" || group[0].type === "checkbox") return group.filter((c) => c.checked).map((c) => c.value).join(", ");
return group[0].value;
}
function restoreControls(typed = {}) {
for (const [name, value] of Object.entries(typed)) {
if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") continue;
const picked = String(value).split(", ");
for (const c of controls(name)) {
if (c.type === "radio" || c.type === "checkbox") c.checked = picked.includes(c.value);
else c.value = value;
}
}
}
const VARIED_ATTRS = ["problem", "label", "hint", "solution", "say", "placeholder", "rubric"];
// <pen-input vary>: numbers rolled once per attempt, kept across reloads and in backups, rolled again by a fresh retake.
function applyVariant(el, { reroll = false } = {}) {
const spec = el.getAttribute("vary");
if (!spec || !el.name) return false;
el.varyTemplate ??= {
attrs: VARIED_ATTRS.filter((a) => el.hasAttribute(a)).map((a) => [a, el.getAttribute(a)]),
texts: taskNodesFor(el).flatMap(textNodesOf).filter((t) => t.nodeValue.includes("{")).map((t) => [t, t.nodeValue]),
};
let entry = variants.get(el.name);
if (reroll || entry?.spec !== spec) {
entry = { spec, values: rollVary(parseVary(spec)) };
variants.set(el.name, entry);
save();
}
for (const [attr, template] of el.varyTemplate.attrs) el.setAttribute(attr, fillTemplate(template, entry.values));
for (const [node, template] of el.varyTemplate.texts) node.nodeValue = fillTemplate(template, entry.values);
el.refreshVaried?.();
return true;
}
function restoreVariants(data) {
if (!data || typeof data !== "object") return;
for (const [name, v] of Object.entries(data)) {
if (typeof v?.spec === "string" && v.values && typeof v.values === "object") variants.set(name, { spec: v.spec, values: v.values });
}
}
function textNodesOf(root) {
const out = [];
const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) out.push(walker.currentNode);
return out;
}
function problemOf(el, room = 0) {
return el.figureSource ? null : problemFigure(el.getAttribute("problem"), el.getAttribute("problem-layout") || "text", room);
}
// What the tutor is told about a handwriting field, including a problem printed in its writing space.
function penLabel(p) {
const printed = p.pad?.band?.text;
return [labelOf(p), printed && `printed in the writing space: ${printed}`].filter(Boolean).join(" — ");
}
function labelOf(el) {
return el.getAttribute("label") || el.closest("label")?.textContent.trim() || (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent.trim()) || "";
}
function pointsOf(el) {
const n = Number(el?.getAttribute?.("points"));
return Number.isFinite(n) && n > 0 ? n : 1;
}
function rubricOf(el) {
const raw = el?.getAttribute?.("rubric");
if (!raw) return null;
const items = raw.split(/\s*(?:\||;|\n)\s*/).map((s) => s.trim()).filter(Boolean);
return items.length ? items : null;
}
// ——— Typing and doodled symbols ———
typing.transform = expandShortcut;
function inkBounds(strokes) {
let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
for (const s of strokes) {
for (const [x, y] of s.points) {
x0 = Math.min(x0, x);
y0 = Math.min(y0, y);
x1 = Math.max(x1, x);
y1 = Math.max(y1, y);
}
}
return [x0, y0, x1, y1];
}
// A symbol takes the place and the height of the doodle it replaces.
function symbolItem(pad, ch, box, color) {
const font = Math.max(24, Math.min(160, (box[3] - box[1]) * 1.15));
return makeText({ text: ch, x: box[0], baseline: box[3] - font * 0.06, font, lh: Math.round(font * 1.25), w: Math.max(font * 2, (pad.paperWidth || 1000) - box[0] - 12), color });
}
function inkImage(strokes, box) {
const pad = 16;
const scale = Math.min(3, 900 / Math.max(1, box[2] - box[0] + pad * 2));
const canvas = document.createElement("canvas");
canvas.width = Math.ceil((box[2] - box[0] + pad * 2) * scale);
canvas.height = Math.ceil((box[3] - box[1] + pad * 2) * scale);
const ctx = canvas.getContext("2d");
ctx.fillStyle = "#ffffff";
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.setTransform(scale, 0, 0, scale, (pad - box[0]) * scale, (pad - box[1]) * scale);
// Only the recognition copy gets high contrast. Keep pressure, spacing and original ink intact.
for (const s of strokes) drawStroke(ctx, { ...s, color: "#000" }, 0, true);
const url = canvas.toDataURL("image/png");
return url.slice(url.indexOf(",") + 1);
}
const READ_INK =
'Read this handwriting exactly as written. Compare repeated shapes, dots, baselines, exponents and signs. Reply with only JSON: {"text": "<plain Unicode such as ∑ ∫ √ π ² ₁ → ≤ ≠>", "latex": "<it in LaTeX>", "readUnsure": false}. Keep mistakes. Do not solve or correct. If multiple readings are plausible, set readUnsure to true and use [?] for the unclear marks.';
function parseInkReading(reply) {
const raw = typeof reply === "string" ? reply : JSON.stringify(reply ?? "");
try {
const j = JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] ?? "");
return { text: String(j.text ?? "").trim(), latex: String(j.latex ?? "").trim(), unsure: j.readUnsure === true };
} catch {
return { text: raw.trim().slice(0, 400), latex: "" };
}
}
let symbolBar = null;
// A doodle drawn with the symbols tool: the best match replaces it at once, and a bar under it offers the next
// choices, the ink back, and (where an AI tutor is connected) reading a whole formula or word as text.
function convertDoodle(pad, strokes) {
symbolBar?.dismiss();
const box = inkBounds(strokes);
const width = box[2] - box[0];
const height = box[3] - box[1];
const several = strokes.length > 1 && width > Math.max(height, 30) * 2.2;
const candidates = several ? [] : recognizeSymbol(strokes.map((s) => s.points), 6);
const ai = !isExamMode() && tutorAvailable("auto");
if (!candidates.length && !ai) return;
const color = strokes[0].color;
let item = candidates.length ? symbolItem(pad, candidates[0].ch, box, color) : null;
let action = item ? pad.swapItems(strokes, [item]) : null;
const bar = h("div", { class: "pen-symbol-bar", role: "toolbar", "aria-label": "Symbol choices" });
const state = { dismiss: () => {} };
let timer = 0;
const dismiss = () => {
clearTimeout(timer);
bar.remove();
if (symbolBar === state) symbolBar = null;
};
state.dismiss = dismiss;
const linger = () => {
clearTimeout(timer);
timer = setTimeout(dismiss, 8000);
};
// The ink comes back only while the conversion is still the last thing done on this pad.
const inkBack = () => {
if (!action) return true;
if (!pad.undoIfLast(action)) return false;
action = null;
item = null;
return true;
};
const pick = (ch) => {
if (!inkBack()) return dismiss();
item = symbolItem(pad, ch, box, color);
action = pad.swapItems(strokes, [item]);
learnSymbol(ch, strokes.map((s) => s.points));
render();
linger();
};
const readAsText = async () => {
bar.replaceChildren(h("span", { class: "pen-symbol-wait" }, "Reading…"));
clearTimeout(timer);
if (!inkBack()) return dismiss();
try {
const reply = await askClaude([{ type: "text", text: READ_INK }, { type: "image", source: { type: "base64", media_type: "image/png", data: inkImage(strokes, box) } }], { maxTokens: 600 });
const read = parseInkReading(reply);
if (read.unsure || read.text.includes("[?]")) throw new Error("unclear handwriting");
if (!read.text) throw new Error("nothing read");
if (!strokes.every((s) => pad.strokes.includes(s))) return dismiss();
const font = Math.max(22, Math.min(90, height * 0.8));
item = makeText({ text: read.text, latex: read.latex, x: box[0], baseline: box[3] - font * 0.1, font, lh: Math.round(font * 1.35), w: Math.max(200, (pad.paperWidth || 1000) - box[0] - 12), color });
action = pad.swapItems(strokes, [item]);
dismiss();
} catch (err) {
bar.replaceChildren(h("span", { class: "pen-symbol-wait" }, `Couldn't read it (${String(err?.message || err).slice(0, 80)}). Your ink is kept.`));
timer = setTimeout(dismiss, 4000);
}
};
const render = () =>
bar.replaceChildren(
...[
...candidates.map(({ ch }) => h("button", { type: "button", class: "pen-symbol-pick", "aria-pressed": String(item?.text === ch), title: `Use ${ch}`, onclick: () => pick(ch) }, ch)),
candidates.length ? h("button", { type: "button", class: "pen-symbol-ink", title: "Keep my handwriting", onclick: () => (inkBack(), dismiss()) }, "✎ Ink") : null,
ai ? h("button", { type: "button", class: "pen-symbol-ai", title: "Read it as text with AI: whole formulas and words", onclick: readAsText }, "✨ Read as text") : null,
].filter(Boolean),
);
render();
bar.style.left = `${Math.max(0, Math.min(box[0] * pad.scale, pad.el.clientWidth - 260))}px`;
bar.style.top = `${(box[3] + 10) * pad.scale + (pad.barClear ?? 0)}px`;
pad.el.append(bar);
symbolBar = state;
linger();
}
// While typing: a ∑ button beside the box opens a square to draw one symbol in, and a tap on a choice types it.
let symbolPalette = null;
function closeSymbolPalette() {
symbolPalette?.el.remove();
symbolPalette?.pad.holdEditor(false);
symbolPalette = null;
}
function insertTyped(ta, text) {
ta.focus({ preventScroll: true });
if (!document.execCommand?.("insertText", false, text)) {
ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end");
ta.dispatchEvent(new Event("input", { bubbles: true }));
}
}
function openSymbolPalette(pad, ta, anchor) {
if (symbolPalette) return closeSymbolPalette();
warmSymbols();
const SIZE = 206;
const dpr = Math.min(2, window.devicePixelRatio || 1);
const canvas = h("canvas", { class: "pen-sym-canvas", width: SIZE * dpr, height: SIZE * dpr, "aria-label": "Draw one symbol here" });
const ctx = canvas.getContext("2d");
ctx.scale(dpr, dpr);
const picks = h("div", { class: "pen-sym-picks", "aria-live": "polite" }, h("span", { class: "pen-sym-hint" }, "Draw one symbol, then tap it"));
let strokes = [];
let live = null;
const clear = () => {
strokes = [];
ctx.clearRect(0, 0, SIZE, SIZE);
picks.replaceChildren(h("span", { class: "pen-sym-hint" }, "Draw one symbol, then tap it"));
};
const choose = (ch) => {
learnSymbol(ch, strokes);
insertTyped(ta, ch);
clear();
};
const at = (e) => {
const r = canvas.getBoundingClientRect();
return [e.clientX - r.left, e.clientY - r.top];
};
let symPointerDownPending = false;
let symPointerDownTimer = null;
let symTouchId = null;
const drawTo = (p) => {
const q = live[live.length - 1];
live.push(p);
ctx.strokeStyle = "#111827";
ctx.lineWidth = 3;
ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(q[0], q[1]);
ctx.lineTo(p[0], p[1]);
ctx.stroke();
};
canvas.addEventListener("pointerdown", (e) => {
if (e.pointerType !== "mouse") {
symPointerDownPending = true;
clearTimeout(symPointerDownTimer);
symPointerDownTimer = setTimeout(() => { symPointerDownPending = false; }, 0);
}
symTouchId = null;
try { canvas.setPointerCapture?.(e.pointerId); } catch {}
live = [at(e)];
strokes.push(live);
});
canvas.addEventListener("pointermove", (e) => {
if (!live || symTouchId !== null) return;
drawTo(at(e));
});
const end = (e) => {
if (e?.pointerId >= 0) try { canvas.releasePointerCapture?.(e.pointerId); } catch {}
if (!live) return;
live = null;
symTouchId = null;
const found = recognizeSymbol(strokes, 6);
picks.replaceChildren(...found.map(({ ch }) => h("button", { type: "button", class: "pen-symbol-pick", title: `Type ${ch}`, onclick: () => choose(ch) }, ch)));
};
canvas.addEventListener("pointerup", end);
canvas.addEventListener("pointercancel", end);
canvas.addEventListener("touchstart", (e) => {
if (symPointerDownPending) {
symPointerDownPending = false;
clearTimeout(symPointerDownTimer);
return;
}
if (live && symTouchId === null) return;
const t = e.changedTouches[0];
if (!t) return;
if (e.cancelable) e.preventDefault();
symTouchId = t.identifier;
live = [at(t)];
strokes.push(live);
}, { passive: false });
canvas.addEventListener("touchmove", (e) => {
if (!live || symTouchId === null) return;
for (const t of e.changedTouches) {
if (t.identifier === symTouchId) {
if (e.cancelable) e.preventDefault();
drawTo(at(t));
return;
}
}
}, { passive: false });
const endTouch = (e) => {
if (symTouchId === null) return;
for (const t of e.changedTouches) {
if (t.identifier === symTouchId) {
if (e.cancelable) e.preventDefault();
end();
return;
}
}
if (!e.touches.length) end();
};
canvas.addEventListener("touchend", endTouch, { passive: false });
canvas.addEventListener("touchcancel", endTouch, { passive: false });
const el = h(
"div",
{ class: "pen-sym-palette", role: "dialog", "aria-label": "Draw a symbol" },
canvas,
picks,
h("div", { class: "pen-sym-actions" }, h("button", { type: "button", onclick: clear }, "Clear"), h("button", { type: "button", onclick: () => (closeSymbolPalette(), ta.focus({ preventScroll: true })) }, "Done")),
);
// Taps inside keep the typing box focused, so the symbol lands where the caret was.
el.addEventListener("pointerdown", (e) => e.target !== canvas && e.preventDefault());
el.addEventListener("mousedown", (e) => e.preventDefault());
const r = anchor.getBoundingClientRect();
el.style.top = `${Math.min(window.innerHeight - 330, r.bottom + 6)}px`;
el.style.left = `${Math.max(8, Math.min(window.innerWidth - 240, r.right - 224))}px`;
document.body.append(el);
pad.holdEditor(true);
symbolPalette = { el, pad };
}
typing.closed = (pad) => {
if (symbolPalette?.pad === pad) closeSymbolPalette();
};
async function copyPadText(input) {
const strokes = input.pad.strokes;
const text = padText(strokes);
const latex = padText(strokes, (s) => s.latex || toLatex(s.text));
const copy = async (t) => {
try {
await navigator.clipboard.writeText(t);
return true;
} catch {
return false;
}
};
const said = h("span", {}, (await copy(text)) ? "Copied as text" : "Copy blocked by the browser");
const toast = h(
"div",
{ class: "pen-copy-toast", role: "status" },
said,
h("button", { type: "button", onclick: async (e) => (e.stopPropagation(), (said.textContent = (await copy(latex)) ? "Copied as LaTeX" : "Copy blocked")) }, "Copy LaTeX"),
);
input.pad.el.querySelector(".pen-copy-toast")?.remove();
input.pad.el.append(toast);
setTimeout(() => toast.remove(), 6000);
}
function fields() {
const pens = penInputs().map((p) => {
const ink = p.pad.toPNG();
const written = padText(p.pad.strokes);
const rubric = rubricOf(p);
const conf = confidences.get(p.name);
const ticked = selfRubrics.get(p.name);
const selfRubric = ticked?.size ? [...ticked].sort((a, b) => a - b) : null;
return {
q: { id: p.name, points: pointsOf(p), showPoints: p.hasAttribute("points"), ...(rubric ? { rubric } : {}) },
label: penLabel(p),
...(conf ? { confidence: conf } : {}),
...(selfRubric ? { selfRubric } : {}),
...(written ? { written } : {}),
inks: ink ? [{ id: p.name, ...ink }] : [],
};
});
const typed = controlNames().map((name) => {
const el = controls(name)[0];
const rubric = rubricOf(el);
const conf = confidences.get(name);
return {
q: { id: name, points: pointsOf(el), showPoints: Boolean(el?.hasAttribute?.("points")), ...(rubric ? { rubric } : {}) },
label: labelOf(el),
typed: controlValue(name),
...(conf ? { confidence: conf } : {}),
inks: [],
};
});
return [...pens, ...typed];
}
function pageText() {
const copy = document.body.cloneNode(true);
copy
.querySelectorAll(
"pen-input, pen-submit, pen-toolbar, script, style, .pen-feedback, .pen-prev-feedback, .pen-confirm-bar, .pen-away, .pen-save, .pen-header-meta, .pen-student-wrap, .pen-focus-bar, .pen-confidence",
)
.forEach((el) => el.remove());
const words = [];
const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) words.push(walker.currentNode.nodeValue);
return words.join(" ").replace(/\s+/g, " ").trim().slice(0, 8000);
}
let graded = null;
let inputsLocked = false;
let handingIn = false;
let run = 0;
function lock(locked) {
inputsLocked = locked;
for (const p of penInputs()) p.pad.setReadOnly(locked);
for (const c of controls()) c.disabled = locked;
document.querySelectorAll(".pen-confidence button, .pen-rubric-btn").forEach((b) => (b.disabled = locked));
document.querySelectorAll(".pen-tools").forEach((t) => (t.hidden = locked));
document.querySelectorAll("pen-submit .pen-send").forEach((b) => (b.disabled = locked));
}
const statusBox = () => document.querySelector("pen-submit .pen-status");
function status(...nodes) {
document.querySelector("pen-submit .pen-status-note")?.remove();
statusBox()?.replaceChildren(...nodes.filter((n) => n != null && n !== false));
}
function note(...nodes) {
const box = statusBox();
if (!box) return;
let slot = box.parentElement.querySelector(".pen-status-note");
if (!slot) box.after((slot = h("div", { class: "pen-status-note", role: "status" })));
slot.replaceChildren(...nodes.filter((n) => n != null && n !== false));
}
const tell = (...nodes) => (graded ? note : status)(...nodes); // keeps the review on screen once there is one
function showFeedback() {
document.querySelectorAll(".pen-feedback, .pen-prev-feedback").forEach((el) => el.remove());
for (const p of penInputs()) {
p.querySelectorAll(".pen-rubric-item").forEach((chip) => chip.removeAttribute("data-met"));
}
if (!graded) return;
for (const [name, g] of Object.entries(graded.grades ?? {})) {
const pen = penInputs().find((p) => p.name === name);
const anchor = pen ?? controls(name).at(-1);
if (!anchor) continue;
pen?.pad.setMarks(graded.marks?.[name] ?? []);
if (pen && Array.isArray(g.met) && g.met.length) {
const metSet = new Set(g.met);
pen.querySelectorAll(".pen-rubric-item").forEach((chip, idx) => {
chip.setAttribute("data-met", metSet.has(idx + 1) ? "true" : "false");
});
}
const after = anchor.closest("label") ?? anchor;
const heading = g.badge
? h("span", { class: "pen-badge", "data-verdict": g.verdict || undefined }, g.badge)
: g.verdict
? h("strong", { class: "pen-verdict", "data-verdict": g.verdict }, word(g.verdict))
: null;
const maxPts = anchor.hasAttribute?.("points") ? pointsOf(anchor) : null;
const earnedChip =
maxPts && (g.verdict || (typeof g.points === "number" && g.points > 0))
? h("span", { class: "pen-pts-earned" }, `${g.points} / ${maxPts} pt${maxPts === 1 ? "" : "s"}`)
: null;
const flagChip = flagged.has(name) ? h("span", { class: "pen-flag-tag" }, "⚑") : null;
const qSecs = Math.round(fieldTimes.get(name) || 0);
const timeChip = qSecs >= 5 && typeof formatTime === "function" ? h("span", { class: "pen-q-time" }, `⏱ ${formatTime(qSecs)}`) : null;
const confVal = confidences.get(name);
const isConfMistake = confVal === "sure" && (g.verdict === "incorrect" || g.verdict === "partial");
const confChip = confVal
? h("span", { class: `pen-conf-tag${isConfMistake ? " pen-conf-warn" : ""}` }, isConfMistake ? `⚠ ${word("sure")}` : word(confVal))
: null;
const headRow = heading || earnedChip || timeChip || confChip || flagChip ? h("div", { class: "pen-feedback-head" }, heading, earnedChip, timeChip, confChip, flagChip) : null;
const bodyText = g.feedback || g.comment;
after.after(
h(
"div",
{ class: "pen-feedback", "data-for": name, "data-verdict": g.verdict || undefined, "data-flagged": flagged.has(name) ? "true" : undefined },
headRow,
g.readAs ? h("p", { class: "pen-read-line" }, `${word("read")} `, rich(g.readAs, "pen-inline"), pen && !graded.fromUpload && tutorAvailable("auto") ? [" ", misreadButton(name)] : null) : null,
bodyText ? richMarkdown(bodyText, "pen-md") : null,
g.nudge ? h("details", { class: "pen-disclosure pen-nudge" }, h("summary", {}, word("nudge")), richMarkdown(g.nudge, "pen-md")) : null,
g.solution
? h("details", { class: "pen-disclosure pen-solution" }, h("summary", {}, word("solution")), richMarkdown(g.solution, "pen-md"))
: g.correctAnswer
? g.nudge
? h("details", { class: "pen-disclosure pen-solution" }, h("summary", {}, word("showAnswer")), richMarkdown(g.correctAnswer, "pen-md"))
: h("p", {}, `${word("answer")} `, rich(g.correctAnswer, "pen-inline"))
: null,
g.nextTime ? h("p", { class: "pen-next-time" }, "👉 ", rich(g.nextTime, "pen-inline")) : null,
g.verdict !== "correct" && typeof reflections !== "undefined"
? (() => {
const curNote = reflections.get(name) || "";
const wrap = h(
"label",
{ class: `pen-reflection${curNote.trim() ? "" : " pen-reflection-empty"}` },
h("span", { class: "pen-reflection-label" }, word("myTakeaway")),
h("input", {
type: "text",
class: "pen-reflection-input",
placeholder: word("takeawayPlaceholder"),
value: curNote,
oninput: (e) => {
const val = e.target.value;
if (val.trim()) reflections.set(name, val);
else reflections.delete(name);
wrap.classList.toggle("pen-reflection-empty", !val.trim());
save();
},
}),
);
return wrap;
})()
: null,
),
);
}
const reportNode = graded.markdown ? h("div", { class: "pen-feedback pen-feedback-report" }, richMarkdown(graded.markdown, "pen-md")) : null;
const reviewBar = typeof buildReviewBar === "function" ? buildReviewBar(graded.grades ?? {}) : null;
const summaryNode = graded.summary ? h("div", { class: "pen-summary-card" }, richMarkdown(graded.summary, "pen-md pen-summary")) : null;
const entries = Object.values(graded.grades ?? {});
const correctCount = entries.filter((g) => g.verdict === "correct").length;
const needsWorkCount = entries.filter((g) => g.verdict === "partial" || g.verdict === "incorrect" || g.verdict === "blank" || g.unchecked).length;
const keptCount = entries.length - needsWorkCount;
const copyNotesBtn =
typeof buildStudyNotesMarkdown === "function"
? h(
"button",
{
type: "button",
class: "pen-sheet-btn",
onclick: async () => {
try {
await navigator.clipboard.writeText(buildStudyNotesMarkdown());
copyNotesBtn.textContent = "✓ Notes copied!";
} catch {
downloadStudyNotes();
}
},
},
word("copyNotes"),
)
: null;
const saveNotesBtn =
typeof downloadStudyNotes === "function"
? h("button", { type: "button", class: "pen-sheet-btn", onclick: downloadStudyNotes }, word("saveNotes"))
: null;
const retryMissedBtn =
needsWorkCount > 0 && entries.length > 1 && !graded?.fromUpload && tutorAvailable("auto") && typeof retryMissed === "function" // an upload is not on the page to resend
? h(
"button",
{
type: "button",
class: "pen-retry-missed",
title: keptCount > 0 ? "Keep finished answers locked and revise only the missed ones" : "Revise all answers with previous feedback shown underneath",
onclick: retryMissed,
},
keptCount > 0 ? `${word("retryMissedOnly")} (${needsWorkCount})` : `${word("retryMissed")} (${needsWorkCount})`,
)
: null;
const practiceWeakBtn =
(needsWorkCount > 0 || flagged.size > 0) && typeof buildFollowUpDrillPrompt === "function"
? h(
"button",
{
type: "button",
class: "pen-sheet-btn pen-practice-weak",
onclick: async () => {
const prompt = buildFollowUpDrillPrompt();
try {
await navigator.clipboard.writeText(prompt);
practiceWeakBtn.textContent = "✓ Weak-spot prompt copied!";
} catch {
downloadTextFile(`${slugOfTitle()}-next-practice-prompt.txt`, prompt);
}
},
},
word("practiceWeak"),
)
: null;
const freshRetakeBtn =
typeof freshRetake === "function"
? h("button", { type: "button", class: "pen-sheet-btn", onclick: freshRetake }, word("freshRetake"))
: null;
const exportGradedBtn =
typeof downloadBackup === "function"
? h("button", { type: "button", class: "pen-sheet-btn pen-export-graded", onclick: downloadBackup, title: "Save the graded work as one PDF to send back; open it in the quiz to see the red-pen marks" }, "📤 Save graded work (PDF)")
: null;
const againBtn =
retryMissedBtn && keptCount === 0
? null
: h(
"button",
{
type: "button",
class: "pen-again",
title: retryMissedBtn ? "Unlock every answer on this worksheet to edit and re-submit" : undefined,
onclick: reopen,
},
retryMissedBtn ? word("editAllAnswers") : entries.length === 1 ? word("againOne") : word("again"),
);
const actionsRow = h(
"div",
{ class: "pen-review-hub" },
h(
"div",
{ class: "pen-feedback-actions" },
retryMissedBtn,
againBtn,
freshRetakeBtn,
practiceWeakBtn,
),
h(
"div",
{ class: "pen-export-actions" },
copyNotesBtn,
saveNotesBtn,
exportGradedBtn,
h("button", { type: "button", class: "pen-sheet-btn", onclick: () => window.print() }, word("printReview")),
),
);
const followUp = tutorAvailable("auto") ? followUpPanel() : null;
status(reviewBar, reportNode, summaryNode, actionsRow, followUp);
lock(true);
document.querySelectorAll("pen-submit .pen-send").forEach((b) => {
b.hidden = true;
if (b.dataset.label) b.textContent = b.dataset.label;
});
refreshTools();
document.dispatchEvent(new CustomEvent("pen-feedback", { detail: { grades: graded.grades, summary: graded.summary, markdown: graded.markdown || "" } }));
}
function misreadButton(name) {
return h("button", { type: "button", class: "pen-misread", onclick: (e) => e.target.closest(".pen-feedback").append(misreadForm(name)) }, word("notWhatIWrote"));
}
function misreadForm(name) {
document.querySelector(`.pen-feedback[data-for="${CSS.escape(name)}"] .pen-misread-form`)?.remove();
const input = h("input", { type: "text", placeholder: word("whatDidYouWrite") });
const submit = h("button", { type: "submit" }, word("checkAgain"));
const status = h("p", { role: "status", hidden: true });
const original = graded, generation = run;
let checking = false;
const wanted = () => form.isConnected && graded === original && run === generation;
const form = h(
"form",
{
class: "pen-misread-form",
onsubmit: async (e) => {
e.preventDefault();
if (checking || !wanted()) return;
const said = input.value.trim();
if (!said) return input.focus();
checking = input.readOnly = submit.disabled = true;
status.hidden = false;
status.setAttribute("role", "status");
status.textContent = word("lookingAgain");
try {
await penInputs().find((p) => p.name === name)?.pad.whenReady?.();
if (!wanted()) return;
const items = fields().filter((it) => it.q.id === name);
const meta = { title: document.title, pageText: pageText(), lang: pageLang(), feedbackLang: feedbackLang(), dispute: said };
const request = pageRequest({ ...meta, items });
const submission = { ...meta, items: items.map(({ q, label, typed, inks }) => ({ id: q.id, label, typed, images: inks })) };
const historyId = graded.grades[name]?.historyId;
const reply = await askClaude(request, { expects: { ...expectsGrades(items), corrects: historyId || "" }, stillWanted: wanted, submission });
if (!wanted()) return;
const { grades } = normalizeGrades(parseReply(reply), items.map((it) => it.q));
if (!grades[name]) throw new Error("No grade in the reply");
if (historyId) grades[name].historyId = historyId;
graded.grades[name] = grades[name];
graded.marks = { ...graded.marks, [name]: items[0].inks.length ? marksToPaper(grades[name].marks, items[0].inks).get(name) ?? [] : [] };
// A field-only reply cannot refresh the whole-sheet narrative.
graded.summary = "";
delete graded.markdown;
// An older review may already be counted, but there is no way to tell
// which row belongs to it. Preserve its history and correct the review.
if (graded.attemptId || !attempts.length) recordAttempt(graded);
showFeedback();
save();
} catch (err) {
if (!wanted()) return;
console.warn("Re-check failed:", err);
status.setAttribute("role", "alert");
status.textContent = word("recheckFailed");
} finally {
if (wanted()) checking = input.readOnly = submit.disabled = false;
}
},
},
input,
submit,
status,
);
setTimeout(() => wanted() && input.focus(), 0);
return form;
}
function reopen() {
run++;
graded = null;
followUps = [];
if (typeof clearRetryState === "function") clearRetryState();
reviewFilter = "all";
document.documentElement.removeAttribute("data-review-filter");
for (const p of penInputs()) p.pad.setMarks([]);
showFeedback();
status();
lock(false);
refreshTools();
document.querySelectorAll("pen-submit .pen-send").forEach((b) => {
b.hidden = false;
if (b.dataset.label) b.textContent = b.dataset.label;
});
save();
}
async function buildCombinedSheet(items) {
const answered = items.filter((it) => it.inks.length || (it.typed && String(it.typed).trim()));
if (!answered.length) return null;
const W = 1200;
const PAD = 36;
const INNER = W - PAD * 2;
const loadImg = (src) =>
new Promise((resolve, reject) => {
const img = new Image();
img.onload = () => resolve(img);
img.onerror = reject;
img.src = src;
});
const loaded = [];
for (const it of answered) {
const imgs = [];
for (const ink of it.inks) imgs.push({ ink, img: await loadImg(ink.png) });
loaded.push({ ...it, imgs });
}
const measure = document.createElement("canvas").getContext("2d");
const wrap = (text, font, maxW) => {
measure.font = font;
const out = [];
for (const para of String(text).split(/\r?\n/)) {
let line = "";
for (const w of para.split(/\s+/)) {
const test = line ? `${line} ${w}` : w;
if (measure.measureText(test).width > maxW && line) {
out.push(line);
line = w;
} else {
line = test;
}
}
if (line) out.push(line);
}
return out;
};
const titleLines = wrap(document.title || "Answer sheet", "bold 30px system-ui, sans-serif", INNER);
const subLine = `${answered.length} of ${items.length} answered · ${new Date().toLocaleDateString()}`;
const blocks = [];
let y = PAD + titleLines.length * 38 + 34;
for (const it of loaded) {
const heading = it.label ? `${it.q.id} — ${it.label}` : it.q.id;
const headLines = wrap(heading, "bold 22px system-ui, sans-serif", INNER);
const typedLines = it.typed?.trim() ? wrap(it.typed.trim(), "20px system-ui, sans-serif", INNER) : [];
const blockY = y;
y += 18 + headLines.length * 28 + (typedLines.length ? typedLines.length * 26 + 10 : 0);
const placedImgs = [];
for (const { ink, img } of it.imgs) {
const scale = Math.min(1, INNER / img.naturalWidth);
const dw = Math.round(img.naturalWidth * scale);
const dh = Math.round(img.naturalHeight * scale);
placedImgs.push({ ink, img, y, dw, dh });
y += dh + (ink.figureOmitted ? 28 : 16);
}
y += 16;
blocks.push({ blockY, headLines, typedLines, placedImgs });
}
const H = Math.min(12000, y + PAD);
const canvas = document.createElement("canvas");
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext("2d");
ctx.fillStyle = "#ffffff";
ctx.fillRect(0, 0, W, H);
ctx.fillStyle = "#000000";
ctx.font = "bold 30px system-ui, sans-serif";
let cy = PAD + 28;
for (const line of titleLines) {
ctx.fillText(line, PAD, cy);
cy += 38;
}
ctx.fillStyle = "#444444";
ctx.font = "18px system-ui, sans-serif";
ctx.fillText(subLine, PAD, cy);
for (const b of blocks) {
ctx.strokeStyle = "#cccccc";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(PAD, b.blockY);
ctx.lineTo(W - PAD, b.blockY);
ctx.stroke();
let by = b.blockY + 32;
ctx.fillStyle = "#000000";
ctx.font = "bold 22px system-ui, sans-serif";
for (const line of b.headLines) {
ctx.fillText(line, PAD, by);
by += 28;
}
if (b.typedLines.length) {
ctx.font = "20px system-ui, sans-serif";
for (const line of b.typedLines) {
ctx.fillText(line, PAD, by);
by += 26;
}
}
for (const p of b.placedImgs) {
ctx.strokeStyle = "#dddddd";
ctx.strokeRect(PAD, p.y, p.dw, p.dh);
ctx.drawImage(p.img, PAD, p.y, p.dw, p.dh);
if (p.ink.figureOmitted) {
ctx.fillStyle = "#555555";
ctx.font = "italic 16px system-ui, sans-serif";
ctx.fillText(FIGURE_OMITTED, PAD, p.y + p.dh + 20);
}
}
}
return canvas.toDataURL("image/png");
}
function showToPass(items, message, aside = false) {
const answered = items.filter((it) => it.inks.length || (it.typed && String(it.typed).trim()));
const skipped = items.filter((it) => !answered.includes(it));
const slug = (document.title || "answers").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "answers";
const copyBtn = h("button", { type: "button", class: "pen-sheet-btn", disabled: true }, "📋 Copy answer sheet");
const copyPromptBtn =
typeof buildAiHandoffPrompt === "function"
? h(
"button",
{
type: "button",
class: "pen-sheet-btn",
onclick: async () => {
try {
await navigator.clipboard.writeText(buildAiHandoffPrompt(items));
copyPromptBtn.textContent = "✓ Prompt copied!";
} catch {}
},
},
"📝 Copy grading prompt",
)
: null;
const dlLink = h(
"a",
{
class: "pen-sheet-btn pen-sheet-link",
download: `${slug}-answers.png`,
hidden: true,
onclick: (e) => {
if (typeof window.claude?.use !== "function" || !dlLink.href.startsWith("data:")) return;
e.preventDefault();
fetch(dlLink.href)
.then((r) => r.blob())
.then((blob) => saveFile(`${slug}-answers.png`, blob))
.catch(() => {});
},
},
"⬇ Download PNG",
);
const saveBtn = h("button", { type: "button", class: "pen-sheet-btn", onclick: () => downloadBackup() }, "💾 Save work (PDF)");
const combinedPreview = h("div", { class: "pen-sheet-combined" });
const fieldsList = answered.map(({ q, label, typed, inks }) =>
h(
"div",
{ class: "pen-sheet-item" },
h("div", { class: "pen-sheet-item-head" }, label ? `${q.id} — ${label}` : q.id),
typed?.trim() ? h("p", { class: "pen-sheet-typed" }, typed.trim()) : null,
...inks.map((ink) =>
h(
"figure",
{ class: "pen-sheet-fig" },
ink.figureOmitted ? h("figcaption", {}, FIGURE_OMITTED) : null,
h("img", { src: ink.png, alt: label || `Handwriting: ${q.id}` }),
),
),
),
);
const card = h(
"div",
{ class: "pen-sheet-card" },
h(
"div",
{ class: "pen-sheet-head" },
h("strong", {}, "Answer sheet"),
h("span", { class: "pen-sheet-count" }, `${answered.length} of ${items.length} answered`),
),
h("p", { class: "pen-sheet-msg" }, message),
h("div", { class: "pen-sheet-actions" }, saveBtn, copyBtn, copyPromptBtn, dlLink),
skipped.length
? h("p", { class: "pen-sheet-skipped" }, `Unanswered: ${skipped.map((it) => it.label || it.q.id).join(", ")}`)
: null,
combinedPreview,
h("details", { class: "pen-sheet-details", open: true }, h("summary", {}, "Individual answers"), ...fieldsList),
);
(aside ? note : status)(card);
if (typeof Image === "function" && typeof document.createElement === "function") {
buildCombinedSheet(items)
.then((dataUrl) => {
if (!dataUrl || !card.isConnected) return;
dlLink.href = dataUrl;
dlLink.hidden = false;
copyBtn.disabled = false;
copyBtn.onclick = async () => {
try {
const blob = await (await fetch(dataUrl)).blob();
await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
copyBtn.textContent = "✓ Copied! Paste in any AI chat";
} catch {
dlLink.click();
}
};
combinedPreview.replaceChildren(
h("figure", { class: "pen-sheet-fig pen-sheet-merged" }, h("img", { src: dataUrl, alt: `${document.title || "Answer sheet"} — combined answers` })),
);
const det = card.querySelector(".pen-sheet-details");
if (det) det.open = false;
})
.catch(() => {
copyBtn.hidden = true;
});
}
}
async function handIn() {
if (inputsLocked || handingIn) return graded; // pending or already graded: do not start another request
const prepRun = run;
handingIn = true;
let items;
try {
await Promise.all(penInputs().map((p) => p.pad.whenReady?.()));
if (run !== prepRun || inputsLocked) return null;
items = fields();
} catch {
if (run !== prepRun || inputsLocked) return null;
status(h("p", { role: "alert" }, word("exportFailed")));
return null;
} finally {
handingIn = false;
}
const retry = typeof activeRetryState === "function" ? activeRetryState() : null;
const targetItems = retry ? items.filter((it) => retry.ids.has(it.q.id)) : items;
if (!targetItems.some((it) => it.inks.length || it.typed)) {
status(h("p", {}, word("empty")));
return null;
}
const mine = ++run;
if (typeof flushFieldTime === "function") flushFieldTime();
if (!tutorAvailable("auto")) {
showToPass(targetItems, "No AI is connected to this page. Get feedback from any AI chat (ChatGPT, Gemini, Grok, Claude): save your work as one PDF and attach it, or copy the answer sheet and the grading prompt and paste both.");
return null;
}
const elapsedSeconds = typeof captureElapsedTime === "function" ? captureElapsedTime() : 0;
lock(true);
status(h("p", { class: "pen-thinking" }, word("checking")));
try {
const meta = { title: document.title, pageText: pageText(), lang: pageLang(), feedbackLang: feedbackLang() };
const request = pageRequest({ ...meta, items: targetItems });
const submission = { ...meta, items: targetItems.map(({ q, label, typed, inks }) => ({ id: q.id, label, typed, images: inks })) };
let historyId;
const reply = await askClaude(request, { maxTokens: Math.min(12000, 2500 + 700 * targetItems.length), reuse: true, stillWanted: () => mine === run, expects: expectsGrades(targetItems), submission,
onHistoryId: id => { historyId = id; } });
if (mine !== run) return null;
let parsed;
try {
parsed = parseReply(reply);
} catch (parseErr) {
const rawText = typeof reply === "string" ? reply.trim() : "";
if (!rawText) throw parseErr;
if (looksStructured(rawText)) throw new Error("Claude's reply was cut off"); // JSON that never closed, not prose
parsed = { markdown: rawText, questions: [], summary: "" };
}
const normalized = normalizeGrades(parsed, targetItems.map((it) => it.q));
const { grades, summary } = normalized;
const markdown = coachingOf(normalized, reply);
if (Object.keys(grades).length || retry) {
for (const it of targetItems) {
if (Object.hasOwn(grades, it.q.id)) continue;
const answered = it.inks.length || (it.typed && String(it.typed).trim());
const stub = answered ? { id: it.q.id, feedback: word("notChecked") } : { id: it.q.id, verdict: "blank" };
Object.assign(grades, normalizeGrades({ questions: [stub] }, [it.q]).grades);
if (answered && grades[it.q.id]) grades[it.q.id].unchecked = true; // Retry missed sends it again
}
}
const marks = {};
for (const it of targetItems) {
if (grades[it.q.id] && it.inks.length) marks[it.q.id] = marksToPaper(grades[it.q.id].marks, it.inks).get(it.q.id) ?? [];
}
// A retry can combine fields from different local grading requests.
if (historyId) for (const grade of Object.values(grades)) grade.historyId = historyId;
const mergedGrades = retry ? { ...retry.keptGrades, ...grades } : grades;
const mergedMarks = retry ? { ...retry.keptMarks, ...marks } : marks;
const keptElapsed = retry?.elapsedSeconds || elapsedSeconds;
if (typeof clearRetryState === "function") clearRetryState();
graded = { grades: mergedGrades, summary, marks: mergedMarks, ...(markdown ? { markdown } : {}), ...(keptElapsed > 0 ? { elapsedSeconds: keptElapsed } : {}) };
if (typeof recordAttempt === "function") recordAttempt(graded);
showFeedback();
save();
return graded;
} catch (err) {
if (mine !== run) return null;
console.warn("Handing in failed:", err);
lock(false);
if (retry && typeof reapplyRetryLocks === "function") reapplyRetryLocks();
const { reason, retry: canRetry } = explainFailure(err);
showToPass(targetItems, `It couldn't be checked: ${reason}. ${canRetry ? "Try again in a moment, or" : "You can"} check it with another AI: save your work as one PDF and attach it to ChatGPT, Gemini, Grok or Claude.`);
if (canRetry) statusBox()?.prepend(h("button", { type: "button", class: "pen-sheet-btn pen-retry-btn", onclick: handIn }, word("retry")));
return null;
}
}
// A reply that starts as JSON rather than prose: a ```json fence opening an object, an object whose first key
// is quoted, or an empty object on its own. "{x | x > 0} …" and "{} is an empty object." are prose.
const looksStructured = (raw) => /^```json\s*\{|^(```\s*)?\{\s*"|^(```(json)?\s*)?\{\s*\}\s*(```)?$/i.test(raw);
// The coaching text of a reply: its Markdown, or the reply itself when it is prose with no grades.
// A structured reply with no grades, Markdown or summary (an empty object too) was cut off.
function coachingOf(normalized, reply) {
const markdown = normalized.markdown;
if (markdown || normalized.summary || Object.keys(normalized.grades).length) return markdown;
const raw = typeof reply === "string" ? reply.trim() : "";
if (raw && !looksStructured(raw)) return raw;
throw new Error("Claude's reply was cut off");
}
// What went wrong, in words for a student, and whether trying again can help. The technical detail stays in the console.
function explainFailure(err) {
const msg = String(err?.message ?? err ?? "");
const busy = { reason: "the AI is busy or has reached its usage limit", retry: true };
const keyRefused = { reason: "the AI key set up on this page was refused, so whoever set it up needs to check it", retry: false };
// The HTTP status decides; the provider's wording only when there is no status or it says nothing.
const status = Number(err?.status) || 0;
if (status === 401 || status === 403) return err.server ? { reason: "the grading server refused access, so whoever set it up needs to check it", retry: false } : keyRefused;
if (status === 429) return busy;
if (status >= 500) return { reason: "the AI service had a problem on its side", retry: true };
if (status) return { reason: `the AI service turned the request down (error ${status})`, retry: status === 408 };
if (/published without|not available for this Claude account/.test(msg)) return { reason: msg, retry: false };
if (/not allowed to use Claude|sign in to Claude|usage limit for this account|can.t read PDF/.test(msg)) return { reason: msg, retry: true };
if (/quota|rate.?limit|too many/i.test(msg)) return busy;
if (/api key|unauthori[sz]ed|permission/i.test(msg)) return keyRefused;
if (/abort|time.?out|timed out/i.test(msg)) return { reason: "the AI took too long to answer", retry: true };
if (/failed to fetch|network|offline|load failed|could not be reached/i.test(msg)) return { reason: "the AI couldn't be reached. Check the internet connection", retry: true };
if (/cut off|json|parse/i.test(msg)) return { reason: "the AI's answer came back incomplete", retry: true };
if (/\b5\d\d\b|overloaded|server/i.test(msg)) return { reason: "the AI service had a problem on its side", retry: true };
return { reason: "something went wrong while checking", retry: true };
}
watchDevice();
watchForNewQuiz();
let followUps = [];
let retryState = null;
function activeRetryState() {
return retryState;
}
function clearRetryState() {
retryState = null;
}
function reapplyRetryLocks() {
if (!retryState) return;
for (const p of penInputs()) p.pad.setReadOnly(!retryState.ids.has(p.name));
for (const name of controlNames()) {
const locked = !retryState.ids.has(name);
for (const c of controls(name)) c.disabled = locked;
}
}
function captureElapsedTime() {
const used = timerCountdown > 0 ? Math.max(0, timerCountdown - timerSeconds) : timerSeconds;
if (timerRunning) pauseTimer();
return used;
}
function retryMissed() {
if (!graded) return;
const keptGrades = {};
const keptMarks = {};
const missedIds = new Set();
const prevFeedbackMap = new Map();
for (const [name, g] of Object.entries(graded.grades ?? {})) {
if (g.verdict === "partial" || g.verdict === "incorrect" || g.verdict === "blank" || g.unchecked) {
missedIds.add(name);
prevFeedbackMap.set(name, g);
} else {
keptGrades[name] = g; // correct, or coaching without a verdict: kept and locked
if (graded.marks?.[name]) keptMarks[name] = graded.marks[name];
}
}
if (!missedIds.size) return reopen();
const elapsedSeconds = graded.elapsedSeconds || 0;
retryState = { ids: missedIds, keptGrades, keptMarks, elapsedSeconds };
run++;
graded = null;
followUps = [];
reviewFilter = "all";
document.documentElement.removeAttribute("data-review-filter");
inputsLocked = false;
document.querySelectorAll(".pen-prev-feedback").forEach((el) => el.remove());
let firstMissedEl = null;
for (const [name, g] of prevFeedbackMap) {
document.querySelector(`.pen-feedback[data-for="${CSS.escape(name)}"]`)?.remove();
const pen = penInputs().find((p) => p.name === name);
const anchor = pen ?? controls(name).at(-1);
if (!firstMissedEl && anchor) firstMissedEl = anchor;
pen?.pad.setMarks([]);
if (anchor) {
const after = anchor.closest("label") ?? anchor;
const prevBody = g.feedback || g.comment || "";
after.after(
h(
"details",
{ class: "pen-prev-feedback", "data-for": name },
h("summary", {}, word("prevFeedback")),
g.readAs ? h("p", { class: "pen-read-line" }, `${word("read")} `, rich(g.readAs, "pen-inline")) : null,
prevBody ? richMarkdown(prevBody, "pen-md") : null,
g.nudge ? h("p", {}, "💡 ", rich(g.nudge, "pen-inline")) : null,
g.nextTime ? h("p", { class: "pen-next-time" }, "👉 ", rich(g.nextTime, "pen-inline")) : null,
),
);
}
}
reapplyRetryLocks();
document.querySelectorAll("pen-submit .pen-send").forEach((b) => {
b.hidden = false;
b.disabled = false;
b.textContent = `${word("handInRevisions")} (${missedIds.size})`;
});
status();
refreshTools();
if (firstMissedEl) scrollToField(firstMissedEl);
}
function requestHandIn() {
if (inputsLocked) return;
if (retryState) return handIn();
const list = fieldSummaries();
const answeredCount = list.filter((f) => f.answered).length;
if (!answeredCount) return handIn(); // let handIn() show the empty notice
const unanswered = list.filter((f) => !f.answered);
const flaggedItems = list.filter((f) => f.flagged);
if (!unanswered.length && !flaggedItems.length) return handIn();
const firstAttention = flaggedItems[0] ?? unanswered[0];
const parts = [];
if (unanswered.length) parts.push(`${unanswered.length} unanswered`);
if (flaggedItems.length) parts.push(`${flaggedItems.length} flagged ⚑`);
status(
h(
"div",
{ class: "pen-confirm-bar", role: "alert" },
h("span", { class: "pen-confirm-text" }, `⚠ ${parts.join(" · ")} before handing in.`),
h(
"div",
{ class: "pen-confirm-actions" },
firstAttention
? h(
"button",
{
type: "button",
class: "pen-sheet-btn",
onclick: () => {
status();
scrollToField(firstAttention.el);
},
},
`${word("jumpNext")} #${firstAttention.index}`,
)
: null,
h("button", { type: "button", class: "pen-confirm-send", onclick: handIn }, word("handInAnyway")),
),
),
);
}
function slugOfTitle() {
return (document.title || "worksheet").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "worksheet";
}
// A claude.ai artifact cannot download a file itself: it hands the file to the viewer through the `downloads` capability.
async function saveFile(filename, blob) {
const downloads = typeof window.claude?.use === "function" ? await Promise.resolve(window.claude.use("downloads")).catch(() => null) : null;
if (downloads) {
try {
await downloads.save({ filename, data: blob });
return true;
} catch (err) {
if (err?.code === "declined") return false;
throw new Error(err?.message || "The file could not be saved here");
}
}
const url = URL.createObjectURL(blob);
const a = document.createElement("a");
a.href = url;
a.download = filename;
document.body.append(a);
a.click();
a.remove();
setTimeout(() => URL.revokeObjectURL(url), 10_000);
return true;
}
function downloadTextFile(filename, text, mime = "text/plain;charset=utf-8") {
return saveFile(filename, new Blob([text], { type: mime })).catch((err) => {
status(h("p", { role: "alert" }, `Could not save ${filename} (${String(err?.message || err).slice(0, 120)}).`));
return false;
});
}
function attemptScore(result) {
const entries = Object.entries(result?.grades ?? {});
if (!entries.length) return;
const list = fieldSummaries();
const byId = new Map(list.map((f) => [f.id, f]));
let earned = 0, possible = 0, correct = 0;
for (const [id, g] of entries) {
const maxPts = byId.get(id)?.points ?? 1;
if (g.verdict === "correct") correct++;
if (g.verdict || (typeof g.points === "number" && g.points > 0)) {
earned += Number(g.points) || 0;
possible += maxPts;
}
}
if (!possible && entries.some(([, g]) => g.readUnsure)) return;
const pct = possible > 0 ? Math.round((earned / possible) * 100) : 0;
return {
earned: Math.round(earned * 10) / 10,
possible,
pct,
correct,
total: entries.length,
...(result?.elapsedSeconds > 0 ? { elapsedSeconds: result.elapsedSeconds } : {}),
};
}
function recordAttempt(result) {
const score = attemptScore(result);
// Identify a new attempt even if every answer is uncertain. Its first
// scorable clarification can then add a row alongside earlier attempts.
if (!result.attemptId) result.attemptId = crypto.getRandomValues(new Uint32Array(4)).join("-");
const index = attempts.findIndex((a) => a?.attemptId === result.attemptId);
if (index >= 0) {
if (score) attempts[index] = { ...attempts[index], ...score };
else {
result.attemptAt = attempts[index].at;
attempts.splice(index, 1);
}
return;
}
if (!score) return;
attempts.push({ attemptId: result.attemptId, at: typeof result.attemptAt === "string" && result.attemptAt ? result.attemptAt : new Date().toISOString(), ...score });
if (attempts.length > 10) attempts = attempts.slice(-10);
}
function buildFollowUpDrillPrompt() {
const title = document.title || "Worksheet";
const list = fieldSummaries();
const targets = [];
for (const f of list) {
const g = f.grade;
const sc = typeof selfChecks !== "undefined" ? selfChecks.get(f.id) : "";
const verdict = g?.verdict || sc || "";
const conf = confidences.get(f.id);
const isWeak = verdict === "partial" || verdict === "incorrect" || verdict === "blank";
const isConfMistake = conf === "sure" && (verdict === "incorrect" || verdict === "partial");
const isLuckyGuess = conf === "guess" && verdict === "correct";
const unassessed = !verdict && Boolean(g?.unchecked);
if (!isWeak && !f.flagged && !isLuckyGuess && !unassessed) continue;
const notes = [];
if (verdict) notes.push(`status: ${verdict}${!g && sc ? " (self-checked)" : ""}`);
else if (unassessed) notes.push("status: not checked yet (unassessed, not marked wrong)");
if (isConfMistake) notes.push("CONFIDENT MISTAKE (prioritize refuting this misconception!)");
else if (isLuckyGuess) notes.push("guessed right (verify understanding with a fresh variant)");
if (f.flagged) notes.push("flagged by student for review");
if (g?.readAs) notes.push(`student wrote: ${g.readAs}`);
if (g?.misconception) notes.push(`misconception: ${g.misconception}`);
if (g?.nextTime) notes.push(`takeaway: ${g.nextTime}`);
const refl = typeof reflections !== "undefined" ? reflections.get(f.id)?.trim() : "";
if (refl) notes.push(`student's own reflection: ${refl}`);
if (f.rubric?.length && Array.isArray(g?.met)) {
const missedCrit = f.rubric.filter((_, idx) => !g.met.includes(idx + 1));
if (missedCrit.length) notes.push(`unmet rubric criteria: ${missedCrit.join("; ")}`);
}
targets.push(`- **${f.label}**${f.problem ? ` [problem: ${f.problem}]` : ""} (${notes.join(" | ")})`);
}
return [
`Create a focused 3–5 question follow-up handwritten practice worksheet (using pen-sheet HTML with <pen-header>, <pen-toolbar>, <pen-input>, and <pen-submit>) targeting ONLY the weak spots from my recent "${title}" attempt.`,
"",
"Focus areas to drill (do NOT repeat the exact same numbers/examples — build fresh variants and 1 'Find the mistake' problem):",
...(targets.length ? targets : ["- Build a slightly harder transfer drill covering the same concepts."]),
"",
"Include concise `rubric=\"...\"` criteria and a progressive `hint=\"...\"` on the trickiest problem, plus `confidence` calibration chips.",
].join("\n");
}
function buildStudyNotesMarkdown() {
const title = document.title || "Worksheet";
const date = new Date().toLocaleDateString();
const list = fieldSummaries();
const sName = typeof studentName === "string" ? studentName.trim() : "";
const hist = typeof attempts !== "undefined" && Array.isArray(attempts) ? attempts : [];
const lines = [`# ${title} — Study Review`, sName ? `Student: **${sName}** · Date: ${date}` : `Date: ${date}`];
let earned = 0, possible = 0, scored = 0;
for (const f of list) {
if (!f.grade) continue;
const pts = f.points ?? 1;
if (f.grade.verdict || (typeof f.grade.points === "number" && f.grade.points > 0)) {
earned += Number(f.grade.points) || 0;
possible += pts;
scored++;
}
}
const metaBits = [];
if (scored > 0 && possible > 0) {
const pct = Math.round((earned / possible) * 100);
metaBits.push(`Score: **${Math.round(earned * 10) / 10} / ${possible} pts (${pct}%)**`);
}
if (graded?.elapsedSeconds > 0) metaBits.push(`Time: **${formatTime(graded.elapsedSeconds)}**`);
if (hist.length >= 2) {
metaBits.push(`Progress: **${hist.map((a, i) => `Try ${i + 1}: ${a.pct}%`).join(" → ")}**`);
}
if (metaBits.length) lines.push(metaBits.join(" · "));
lines.push("");
if (graded?.summary) {
lines.push("## Summary", graded.summary, "");
}
if (graded?.markdown) {
lines.push("## Teacher Notes", graded.markdown, "");
}
const weakTopics = [];
for (const f of list) {
const g = f.grade;
const sc = typeof selfChecks !== "undefined" ? selfChecks.get(f.id) : "";
if (!g && !sc) continue;
const verdict = g?.verdict || sc || "";
const statusLabel = g?.badge || (verdict ? word(verdict) : "Reviewed");
const qSecs = Math.round((typeof fieldTimes !== "undefined" ? fieldTimes.get(f.id) : 0) || f.timeSeconds || 0);
const metaDetails = [];
if (g && f.points && (g.verdict || g.points > 0)) metaDetails.push(`${g.points}/${f.points} pts`);
if (qSecs >= 5) metaDetails.push(`⏱ ${formatTime(qSecs)}`);
const ptsLabel = metaDetails.length ? ` (${metaDetails.join(" · ")})` : "";
const conf = typeof confidences !== "undefined" ? confidences.get(f.id) : "";
const confLabel = conf ? ` [${word(conf)}]` : "";
const flagLabel = f.flagged ? " ⚑" : "";
lines.push(`### ${f.index}. ${f.label} — ${statusLabel}${ptsLabel}${confLabel}${flagLabel}`);
if (f.problem) lines.push(`- **Problem:** ${f.problem}`);
if (g?.readAs) lines.push(`- **I read:** ${g.readAs}`);
if (g?.feedback || g?.comment) lines.push(`- **Feedback:** ${g.feedback || g.comment}`);
if (g?.nudge) lines.push(`- **Hint:** ${g.nudge}`);
if (g?.solution || g?.correctAnswer) lines.push(`- **Solution:** ${g.solution || g.correctAnswer}`);
if (g?.nextTime) lines.push(`- **Next time:** ${g.nextTime}`);
const refl = typeof reflections !== "undefined" ? reflections.get(f.id)?.trim() : "";
if (refl) lines.push(`- **My takeaway:** ${refl}`);
lines.push("");
if (verdict === "partial" || verdict === "incorrect" || verdict === "blank") {
weakTopics.push(`- ${f.label}${g?.nextTime ? `: ${g.nextTime}` : refl ? `: ${refl}` : ""}`);
}
}
if (followUps.length) {
lines.push("## Follow-up Q&A");
for (const m of followUps) lines.push(`- **${m.role === "student" ? "You" : tutorName()}:** ${m.text}`);
lines.push("");
}
if (weakTopics.length) {
lines.push("## Focus Next", ...weakTopics, "");
}
return lines.join("\n").trim() + "\n";
}
function downloadStudyNotes() {
downloadTextFile(`${slugOfTitle()}-review.md`, buildStudyNotesMarkdown(), "text/markdown;charset=utf-8");
}
function exportState() {
flushFieldTime();
const pens = Object.fromEntries(penInputs().map((p) => [p.name, p.pad.toJSON()]));
const papers = Object.fromEntries(penInputs().filter((p) => !p.figureSource).map((p) => [p.name, p.pad.paper]));
const typed = Object.fromEntries(controlNames().map((name) => [name, controlValue(name)]));
return {
version: 1,
title: document.title || "Worksheet",
exportedAt: new Date().toISOString(),
studentName,
pens,
papers,
typed,
confidence: Object.fromEntries(confidences),
flagged: [...flagged],
reflections: Object.fromEntries(reflections),
selfChecks: Object.fromEntries(selfChecks),
selfRubrics: Object.fromEntries([...selfRubrics.entries()].map(([k, set]) => [k, [...set].sort((a, b) => a - b)]).filter(([, arr]) => arr.length)),
fieldTimes: Object.fromEntries([...fieldTimes.entries()].map(([k, v]) => [k, Math.round(v)]).filter(([, v]) => v > 0)),
scratchpad: scratchpadData,
variants: Object.fromEntries(variants),
attempts,
followUps,
graded,
};
}
// Each question as the PDF draws it: prompt, figure, and the handwriting where it sits on the paper.
function pdfFields({ withGrades = false, withInk = true } = {}) {
return penInputs().map((el, i) => {
const nodes = taskNodesFor(el);
const headingEl = nodes.find((n) => /^H[1-6]$/.test(n.tagName));
const promptText = nodes
.filter((n) => n !== headingEl)
.map((n) => n.textContent?.trim())
.filter(Boolean)
.join("\n");
const ink = withInk && !el.pad?.isEmpty ? el.pad.toPNG() : null;
const grade = withGrades ? graded?.grades?.[el.name] : null;
return {
name: el.name || `q${i + 1}`,
heading: headingEl?.textContent?.trim() || el.getAttribute("label") || `${i + 1}. ${el.name || `q${i + 1}`}`,
prompt: promptText,
points: el.hasAttribute("points") ? pointsOf(el) : 0,
rubric: rubricOf(el),
paper: el.pad?.paper || el.getAttribute("paper") || (el.figureSource ? "blank" : "ruled"),
height: withGrades ? el.pad?.height || Number(el.getAttribute("height")) || 400 : Number(el.getAttribute("height")) || el.pad?.height || 400,
figureSvg: el.figureSource || problemOf(el, Number(el.getAttribute("height")) || 400)?.svg || null,
existingPng: ink?.png ?? null,
inkBox: ink?.box ?? null,
paperWidth: el.pad?.paperWidth || 1000,
note: pdfNote(grade),
};
});
}
// The line printed under an answer in the graded PDF: its verdict and comment, or that it was not checked.
function pdfNote(grade) {
if (graded?.fromUpload) return ""; // those grades are about the uploaded file, not the answers on this page
if (grade?.verdict) return `${word(grade.verdict)}${grade.comment ? ` — ${grade.comment}` : ""}`.slice(0, 400);
return grade?.unchecked ? String(grade.feedback || word("notChecked")).slice(0, 400) : "";
}
// One PDF to send: the questions with the student's handwriting and typed answers, plus the saved work inside it,
// so whoever checks it can read it anywhere or reopen it in this quiz (⚙ → Open saved work) to grade it.
async function downloadBackup() {
const filename = `${slugOfTitle()}-work.pdf`;
try {
const blob = await exportWorksheetPdf({
title: document.title || "Worksheet",
subtitle: word("workPdfNote"),
studentName,
fields: pdfFields({ withGrades: true }),
typedAnswers: controlNames()
.map((name) => {
const el = controls(name)[0];
const block = el.closest("section, fieldset, li");
const heading = block?.querySelector("h1, h2, h3, h4, h5, h6, legend")?.textContent?.trim();
const prompt = [...(block?.querySelectorAll("p") ?? [])].map((p) => p.textContent.trim()).filter(Boolean).join(" ");
return { label: labelOf(el) || heading || name, prompt, value: String(controlValue(name) ?? "").trim(), note: pdfNote(graded?.grades?.[name]) };
})
.filter((t) => t.value),
attachment: new TextEncoder().encode(JSON.stringify(exportState())),
checker: checkerBrief(),
});
if (await saveFile(filename, blob)) tell(h("p", { class: "pen-sheet-msg" }, word("workPdfSaved").replace("{file}", filename)));
return blob;
} catch (err) {
console.warn("Saving work failed:", err);
tell(h("p", { role: "alert" }, `Could not save your work (${String(err?.message || err).slice(0, 120)}).`));
return null;
}
}
// Saved work comes back from the PDF that carries it, or from an older .pen.json file.
async function readSavedWork(file) {
if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
const work = readEmbeddedWork(new Uint8Array(await file.arrayBuffer()));
if (!work) throw new Error("this PDF holds no saved work from a quiz");
return work;
}
return file.text();
}
function importState(input) {
const data = typeof input === "string" ? JSON.parse(input) : input;
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const optStr = value => value == null || typeof value === "string";
const optNum = value => value == null || (typeof value === "number" && Number.isFinite(value));
if (!record(data)) throw new Error("Invalid pen-sheet backup file");
if (data.graded != null) {
if (!record(data.graded)) throw new Error("Invalid review in backup");
const { grades, marks = {}, summary = "", markdown = "", elapsedSeconds, attemptId, attemptAt } = data.graded;
const gradeTextKeys = ["verdict", "badge", "readAs", "feedback", "comment", "nudge", "solution", "correctAnswer", "nextTime", "misconception", "historyId"];
const validMet = met => met == null || (Array.isArray(met) && met.every(n => typeof n === "number" && Number.isInteger(n) && n >= 1));
const validIdeas = ideas => ideas == null || (Array.isArray(ideas) && ideas.every(x => record(x) && optStr(x.idea)));
const validGrade = g => record(g) && optNum(g.points) && gradeTextKeys.every(k => optStr(g[k])) && validMet(g.met) && validIdeas(g.ideas);
const validMark = m => record(m) && [m.x, m.y, m.w, m.h].every(v => typeof v === "number" && Number.isFinite(v)) && optStr(m.kind) && optStr(m.note);
if (!record(grades) || !Object.values(grades).every(validGrade) ||
!record(marks) || !Object.values(marks).every(list => Array.isArray(list) && list.every(validMark)) ||
typeof summary !== "string" || typeof markdown !== "string" || !optNum(elapsedSeconds) || !optStr(attemptId) || !optStr(attemptAt)) {
throw new Error("Invalid review in backup");
}
}
// Validate ink before replacing any pad or invalidating an in-flight hand-in.
for (const snap of [...Object.values(data.pens ?? {}), data.scratchpad]) {
if (snap?.strokes === undefined) continue;
if (!Array.isArray(snap.strokes) || snap.strokes.some(s =>
!Number.isFinite(s?.size) || s.size <= 0 ||
(s.color != null && typeof s.color !== "string") ||
(typeof s.text === "string" && (![s.font, s.lh, s.w].every(n => Number.isFinite(n) && n > 0) || s.points?.length !== 2)) ||
!Array.isArray(s?.points) || !s.points.length || s.points.some(pt =>
!Array.isArray(pt) || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1]) ||
(pt.length > 2 && (!Number.isFinite(pt[2]) || pt[2] < 0))))) {
throw new Error("Invalid handwriting in backup");
}
}
if (!data || typeof data !== "object") throw new Error("Invalid pen-sheet backup file");
// Editioned worksheets opt in. PDF and legacy JSON exports include every
// pad, even empty ones, whereas a partial review can omit grades.
if (document.documentElement.hasAttribute("data-pen-match-fields")) {
const pads = penInputs();
const count = Object.keys(data.pens ?? {}).length;
if (count && count !== pads.length) throw new Error(`Open the ${count}-question worksheet first, then open this file again`);
if (!count || pads.some((p) => !Object.hasOwn(data.pens, p.name))) throw new Error("This file belongs to a different worksheet");
}
if (retryState) {
clearRetryState();
document.querySelectorAll("pen-submit .pen-send").forEach((b) => b.dataset.label && (b.textContent = b.dataset.label));
}
run++; // Pending grades belong to the work being replaced, including ordinary hand-ins.
flagged.clear();
if (Array.isArray(data.flagged)) data.flagged.forEach((id) => typeof id === "string" && flagged.add(id));
confidences.clear();
if (data.confidence && typeof data.confidence === "object") {
for (const [k, v] of Object.entries(data.confidence)) {
if (v === "guess" || v === "unsure" || v === "sure") confidences.set(k, v);
}
}
reflections.clear();
if (data.reflections && typeof data.reflections === "object") {
for (const [k, v] of Object.entries(data.reflections)) {
if (typeof v === "string" && v.trim()) reflections.set(k, v);
}
}
selfChecks.clear();
if (data.selfChecks && typeof data.selfChecks === "object") {
for (const [k, v] of Object.entries(data.selfChecks)) {
if (v === "correct" || v === "partial" || v === "incorrect") selfChecks.set(k, v);
}
}
selfRubrics.clear();
if (data.selfRubrics && typeof data.selfRubrics === "object") {
for (const [k, arr] of Object.entries(data.selfRubrics)) {
if (Array.isArray(arr)) {
const nums = arr.filter((n) => typeof n === "number" && Number.isInteger(n) && n >= 1);
if (nums.length) selfRubrics.set(k, new Set(nums));
}
}
}
fieldTimes.clear();
activeFieldId = null;
activeFieldSince = 0;
if (data.fieldTimes && typeof data.fieldTimes === "object") {
for (const [k, v] of Object.entries(data.fieldTimes)) {
if (typeof v === "number" && Number.isFinite(v) && v > 0) fieldTimes.set(k, v);
}
}
scratchpadData = data.scratchpad && typeof data.scratchpad === "object" ? data.scratchpad : null;
studentName = typeof data.studentName === "string" ? data.studentName : "";
attempts = Array.isArray(data.attempts) ? data.attempts.filter((a) => record(a) && typeof a.pct === "number" && Number.isFinite(a.pct)).slice(-10) : [];
followUps = Array.isArray(data.followUps) ? data.followUps.filter((m) => m && typeof m.text === "string") : [];
if (data.typed && typeof data.typed === "object") restoreControls(data.typed);
if (data.variants && typeof data.variants === "object") {
variants.clear();
restoreVariants(data.variants);
for (const p of penInputs()) if (applyVariant(p)) p.pad.setProblem(problemOf(p));
}
document.querySelectorAll(".pen-student-input").forEach((el) => (el.value = studentName));
for (const p of penInputs()) {
const snap = data.pens?.[p.name];
if (snap && Array.isArray(snap.strokes)) {
p.pad.strokes = snap.strokes.map((s) => ({ ...s, points: Array.isArray(s.points) ? s.points.map((pt) => [...pt]) : [] }));
if (Number.isFinite(snap.height) && snap.height >= 100 && !p.figureSource) p.pad.height = snap.height;
p.pad.undoStack = [];
p.pad.redoStack = [];
p.pad.layout();
p.pad.redraw();
}
const paper = data.papers?.[p.name];
if (paper && !p.figureSource && typeof p.pad.setPaper === "function") p.pad.setPaper(paper);
p.querySelectorAll(".pen-conf-btn").forEach((b) => b.setAttribute("aria-pressed", String(confidences.get(p.name) === b.dataset.level)));
p.querySelectorAll(".pen-self-btn").forEach((b) => b.setAttribute("aria-pressed", String(selfChecks.get(p.name) === b.dataset.self)));
const ticked = selfRubrics.get(p.name);
p.querySelectorAll(".pen-rubric-btn").forEach((b, idx) => b.setAttribute("aria-pressed", String(Boolean(ticked?.has(idx + 1)))));
}
graded = data.graded && typeof data.graded === "object" ? data.graded : null;
if (graded) {
showFeedback();
} else {
for (const p of penInputs()) p.pad.setMarks([]);
showFeedback();
status();
lock(false);
document.querySelectorAll("pen-submit .pen-send").forEach((b) => (b.hidden = false));
}
refreshTools();
save();
return true;
}
function openScratchpad() {
if (scratchpad) return;
let pad;
const close = () => {
if (pad) {
scratchpadData = { ...pad.toJSON(), paper: pad.paper };
pad.destroy();
scratchpad = null;
pad = null;
save();
}
backdrop.remove();
};
pad = new InkPad({
calm,
onSymbol: convertDoodle,
height: scratchpadData?.height ?? 560,
paper: scratchpadData?.paper ?? "grid",
strokes: scratchpadData?.strokes,
onChange: () => {
scratchpadData = { ...pad.toJSON(), paper: pad.paper };
save();
},
});
const setPaper = (paper) => () => {
pad.setPaper(paper);
scratchpadData = { ...pad.toJSON(), paper: pad.paper };
paperBtns.forEach((b) => b.setAttribute("aria-pressed", String(pad.paper === b.dataset.paper)));
save();
};
const paperBtns = [
["grid", word("paperGrid")],
["dots", word("paperDots")],
["ruled", word("paperRuled")],
["blank", word("paperBlank")],
].map(([p, label]) => h("button", { type: "button", class: "pen-sheet-btn", "data-paper": p, "aria-pressed": String(pad.paper === p), onclick: setPaper(p) }, label));
const card = h(
"div",
{ class: "pen-scratch-card", role: "dialog", "aria-label": word("scratchpad") },
h(
"div",
{ class: "pen-grader-head" },
h("div", {}, h("strong", {}, word("scratchpad")), h("span", { class: "pen-scratch-sub" }, " · Rough work only (not submitted)")),
h("button", { type: "button", class: "pen-unpin", onclick: close, title: "Close" }, "✕"),
),
h(
"div",
{ class: "pen-scratch-tools" },
...paperBtns,
h("button", { type: "button", class: "pen-sheet-btn", onclick: () => pad.undo() }, "↶"),
h("button", { type: "button", class: "pen-sheet-btn", onclick: () => pad.redo() }, "↷"),
h("button", { type: "button", class: "pen-sheet-btn", onclick: () => confirm(word("clearAsk")) && pad.clear() }, word("clear")),
),
h("div", { class: "pen-scratch-body" }, pad.el),
);
const backdrop = h(
"div",
{
id: "pen-scratch-backdrop",
class: "pen-grader-backdrop",
onclick: (e) => {
if (e.target === backdrop) close();
},
},
card,
);
document.body.append(backdrop);
scratchpad = pad;
pad.layout();
}
function closeManualReview() {
document.querySelectorAll(".pen-inline-review, .pen-inline-review-bar").forEach((el) => el.remove());
document.querySelectorAll(".pen-stamp-armed").forEach((el) => el.classList.remove("pen-stamp-armed"));
document.documentElement.classList.remove("pen-teacher-mode");
if (typeof cleanupManualListeners === "function") cleanupManualListeners();
}
let cleanupManualListeners = null;
function openManualReview() {
closeManualReview();
const list = fieldSummaries();
if (!list.length) return;
document.documentElement.classList.add("pen-teacher-mode");
const rows = [];
const draftMarks = {};
const padCleanups = [];
let armed = null; // { id, kind }
const syncStampButtons = () => {
document.querySelectorAll(".pen-stamp-pick").forEach((b) => {
b.setAttribute("aria-pressed", String(Boolean(armed && armed.id === b.dataset.for && armed.kind === b.dataset.kind)));
});
for (const p of penInputs()) {
p.pad.el.classList.toggle("pen-stamp-armed", Boolean(armed && armed.id === p.name));
}
};
cleanupManualListeners = () => {
armed = null;
padCleanups.forEach((fn) => fn());
padCleanups.length = 0;
cleanupManualListeners = null;
};
for (const f of list) {
const existing = graded?.grades?.[f.id];
const maxPts = f.points ?? 1;
const pen = penInputs().find((p) => p.name === f.id);
const anchor = pen ?? controls(f.id).at(-1);
if (!anchor) continue;
draftMarks[f.id] = [...(graded?.marks?.[f.id] ?? [])];
const verdictSel = h(
"select",
{ class: "pen-grader-field" },
h("option", { value: "", selected: !existing?.verdict }, "Comment only"),
h("option", { value: "correct", selected: existing?.verdict === "correct" }, word("correct")),
h("option", { value: "partial", selected: existing?.verdict === "partial" }, word("partial")),
h("option", { value: "incorrect", selected: existing?.verdict === "incorrect" }, word("incorrect")),
h("option", { value: "blank", selected: existing?.verdict === "blank" }, word("blank")),
);
const ptsInput = h("input", {
type: "number",
class: "pen-grader-field",
min: "0",
max: String(maxPts),
step: "0.5",
value: existing ? String(existing.points ?? 0) : String(maxPts),
});
const commentInput = h("textarea", {
class: "pen-grader-field pen-manual-textarea",
placeholder: "Coaching comment (Markdown + $math$)…",
});
commentInput.value = existing?.feedback || existing?.comment || "";
const nextInput = h("input", {
type: "text",
class: "pen-grader-field",
placeholder: "Optional next-time takeaway…",
value: existing?.nextTime || "",
});
verdictSel.addEventListener("change", () => {
if (verdictSel.value === "correct") ptsInput.value = String(maxPts);
else if (verdictSel.value === "partial") ptsInput.value = String(Math.round((maxPts / 2) * 10) / 10);
else if (verdictSel.value === "incorrect" || verdictSel.value === "blank") ptsInput.value = "0";
});
const stampNoteInput = pen
? h("input", { type: "text", class: "pen-stamp-note", placeholder: "Optional stamp note…", maxlength: "40" })
: null;
if (pen) {
const onPadClick = (e) => {
if (!armed || armed.id !== f.id) return;
const rect = (pen.pad.canvas ?? pen.pad.el).getBoundingClientRect(); // the paper, below any corner-bar strip
if (!rect.width || !rect.height) return;
e.preventDefault();
e.stopPropagation();
const paperW = pen.pad.paperWidth || 1000;
const paperH = Math.max(pen.pad.height || 400, pen.pad.viewHeight || 0);
const cx = Math.max(40, Math.min(paperW - 40, ((e.clientX - rect.left) / rect.width) * paperW));
const cy = Math.max(40, Math.min(paperH - 40, ((e.clientY - rect.top) / rect.height) * paperH));
const w = armed.kind === "circle" ? 110 : 62;
const hUnit = armed.kind === "circle" ? 90 : 62;
const note = stampNoteInput?.value?.trim().slice(0, 40) || "";
draftMarks[f.id].push({ kind: armed.kind, x: Math.round(cx - w / 2), y: Math.round(cy - hUnit / 2), w, h: hUnit, ...(note ? { note } : {}) });
if (stampNoteInput && note) stampNoteInput.value = "";
pen.pad.setMarks(draftMarks[f.id]);
};
pen.pad.el.addEventListener("click", onPadClick, true);
padCleanups.push(() => pen.pad.el.removeEventListener("click", onPadClick, true));
}
const pickStamp = (kind) => () => {
armed = armed && armed.id === f.id && armed.kind === kind ? null : { id: f.id, kind };
syncStampButtons();
};
const stampBar = pen
? h(
"div",
{ class: "pen-stamp-row" },
h("span", { class: "pen-stamp-label" }, "Tap pad to stamp:"),
...[
["tick", "✓"],
["cross", "✗"],
["circle", "○"],
["question", "?"],
].map(([kind, sym]) =>
h("button", { type: "button", class: "pen-sheet-btn pen-stamp-pick", "data-for": f.id, "data-kind": kind, "aria-pressed": "false", onclick: pickStamp(kind) }, sym),
),
stampNoteInput,
h(
"button",
{
type: "button",
class: "pen-sheet-btn",
onclick: () => {
draftMarks[f.id].pop();
pen.pad.setMarks(draftMarks[f.id]);
},
},
"↶",
),
h(
"button",
{
type: "button",
class: "pen-sheet-btn",
onclick: () => {
draftMarks[f.id] = [];
pen.pad.setMarks([]);
},
},
"Clear",
),
)
: null;
const existingMet = new Set((existing?.met ?? []).map(Number));
const rubricChecks = (f.rubric ?? []).map((crit, idx) => {
const cb = h("input", { type: "checkbox", checked: existingMet.has(idx + 1) });
cb.addEventListener("change", () => {
const checkedCount = rubricChecks.filter((c) => c.cb.checked).length;
const suggested = Math.round(((maxPts * checkedCount) / rubricChecks.length) * 2) / 2;
ptsInput.value = String(suggested);
verdictSel.value = checkedCount === rubricChecks.length ? "correct" : checkedCount > 0 ? "partial" : "incorrect";
});
return { idx: idx + 1, cb, el: h("label", { class: "pen-manual-rubric-item" }, cb, h("span", {}, crit)) };
});
const rubricRow = rubricChecks.length
? h("div", { class: "pen-manual-rubric" }, h("span", { class: "pen-stamp-label" }, "Rubric:"), ...rubricChecks.map((c) => c.el))
: null;
const studentMeta = [];
if (f.timeSeconds >= 5) studentMeta.push(h("span", { class: "pen-q-time" }, `⏱ ${formatTime(f.timeSeconds)}`));
const sConf = confidences.get(f.id);
if (sConf) studentMeta.push(h("span", { class: "pen-conf-tag" }, word(sConf)));
if (f.flagged) studentMeta.push(h("span", { class: "pen-flag-tag" }, "⚑"));
const after = anchor.closest("label") ?? anchor;
after.after(
h(
"div",
{ class: "pen-inline-review", "data-for": f.id },
h("div", { class: "pen-inline-review-head" }, h("div", { class: "pen-inline-review-title" }, h("strong", {}, `🖍 Review #${f.index}: ${f.label}`), ...studentMeta), stampBar),
rubricRow,
h("div", { class: "pen-manual-grid" }, h("label", { class: "pen-grader-label" }, "Verdict", verdictSel), h("label", { class: "pen-grader-label" }, `Points (max ${maxPts})`, ptsInput)),
h("label", { class: "pen-grader-label" }, "Feedback", commentInput),
h("label", { class: "pen-grader-label" }, "Next time", nextInput),
),
);
rows.push({ f, maxPts, verdictSel, ptsInput, commentInput, nextInput, rubricChecks });
}
const summaryInput = h("textarea", {
class: "pen-grader-field pen-manual-textarea",
placeholder: "Overall teacher summary (Markdown + $math$ supported)…",
});
summaryInput.value = graded?.summary || "";
const applyReview = () => {
const nextGrades = {};
for (const r of rows) {
const prev = graded?.grades?.[r.f.id];
const verdict = r.verdictSel.value;
const pts = Math.max(0, Math.min(r.maxPts, Number(r.ptsInput.value) || 0));
const typedComment = r.commentInput.value.trim();
const feedback = verdict && prev?.unchecked && typedComment === String(prev.feedback ?? "").trim() ? "" : typedComment; // the Not checked notice goes once there is a verdict
const nextTime = r.nextInput.value.trim();
const met = r.rubricChecks.filter((c) => c.cb.checked).map((c) => c.idx);
const { unchecked, ...prevRest } = prev ?? {};
nextGrades[r.f.id] = {
...prevRest,
...(unchecked && !verdict ? { unchecked } : {}),
verdict,
badge: prev?.badge || (!verdict && feedback ? "Teacher note" : ""),
points: verdict === "correct" ? r.maxPts : verdict === "blank" ? 0 : pts,
readAs: prev?.readAs || "",
comment: feedback,
feedback,
nudge: prev?.nudge || "",
solution: prev?.solution || "",
correctAnswer: prev?.correctAnswer || "",
nextTime,
...(r.rubricChecks.length ? { met } : prev?.met ? { met: prev.met } : {}),
marks: prev?.marks ?? [],
};
}
const elapsedSeconds = graded?.elapsedSeconds || captureElapsedTime();
graded = {
grades: nextGrades,
summary: summaryInput.value.trim(),
marks: draftMarks,
...(graded?.fromUpload ? { fromUpload: true } : {}),
...(elapsedSeconds > 0 ? { elapsedSeconds } : {}),
};
closeManualReview();
recordAttempt(graded);
showFeedback();
save();
};
const studentLoader = h("input", {
type: "file",
accept: "application/pdf,.pdf,application/json,.json,.pen.json",
hidden: true,
onchange: async (e) => {
const file = e.target.files?.[0];
e.target.value = "";
if (!file) return;
try {
importState(await readSavedWork(file));
openManualReview();
} catch (err) {
note(h("p", { role: "alert" }, `Could not load student work (${String(err?.message || "invalid file").slice(0, 100)}).`));
}
},
});
status(
h(
"div",
{ class: "pen-inline-review-bar" },
h("strong", {}, "🖍 Teacher Review Mode — stamp & grade directly below each answer above, then finish here:"),
h("label", { class: "pen-grader-label" }, "Overall Summary", summaryInput),
h(
"div",
{ class: "pen-grader-actions" },
h("button", { type: "button", class: "pen-send", onclick: applyReview }, "✓ Finish & Save Review"),
h("button", { type: "button", class: "pen-sheet-btn", onclick: () => studentLoader.click() }, "📂 Open student's work (PDF)"),
studentLoader,
h(
"button",
{
type: "button",
class: "pen-sheet-btn",
onclick: () => {
closeManualReview();
if (graded) showFeedback();
else status();
},
},
"Cancel",
),
),
),
);
if (rows[0]) scrollToField(rows[0].f.el);
}
function openReference() {
document.getElementById("pen-ref-backdrop")?.remove();
const refs = [...document.querySelectorAll("pen-reference")];
if (!refs.length) return;
const close = () => backdrop.remove();
const body = h("div", { class: "pen-ref-body" });
for (const r of refs) {
const title = r.getAttribute("title")?.trim() || "Reference Sheet";
const section = h("div", { class: "pen-ref-section" }, refs.length > 1 ? h("h3", { class: "pen-md-h" }, title) : null);
const tpl = r.querySelector("template");
if (tpl) section.append(tpl.content.cloneNode(true));
else if (r.refHtml) {
const box = h("div", { class: "pen-md" });
box.innerHTML = r.refHtml;
section.append(box);
} else {
section.append(richMarkdown(r.textContent.trim(), "pen-md"));
}
body.append(section);
}
const heading = refs.length === 1 ? refs[0].getAttribute("title")?.trim() || "Reference Sheet" : "Reference Sheets";
const card = h(
"div",
{ class: "pen-ref-card", role: "dialog", "aria-label": heading },
h("div", { class: "pen-grader-head" }, h("strong", {}, `📐 ${heading}`), h("button", { type: "button", class: "pen-unpin", onclick: close, title: "Close (Esc)" }, "✕")),
body,
);
const backdrop = h(
"div",
{
id: "pen-ref-backdrop",
class: "pen-grader-backdrop",
onclick: (e) => {
if (e.target === backdrop) close();
},
},
card,
);
document.body.append(backdrop);
}
function followUpPanel() {
const thread = h("div", { class: "pen-followup-thread" });
const renderThread = () => {
thread.replaceChildren(
...followUps.map((m) =>
h(
"div",
{ class: `pen-followup-msg pen-followup-${m.role}` },
h("span", { class: "pen-followup-who" }, m.role === "student" ? "You" : tutorName()),
m.role === "student" ? h("p", {}, m.text) : richMarkdown(m.text, "pen-md"),
),
),
);
};
renderThread();
const input = h("input", { type: "text", class: "pen-followup-input", placeholder: word("followUpPlaceholder") });
const sendBtn = h("button", { type: "submit", class: "pen-followup-send" }, word("followUpSend"));
const note = h("p", { class: "pen-followup-status", role: "status", hidden: true });
const original = graded;
const generation = run;
let busy = false;
const form = h(
"form",
{
class: "pen-followup-form",
onsubmit: async (e) => {
e.preventDefault();
if (busy || graded !== original || run !== generation) return;
const q = input.value.trim();
if (!q) return input.focus();
busy = input.readOnly = sendBtn.disabled = true;
const prior = [...followUps];
followUps.push({ role: "student", text: q });
input.value = "";
renderThread();
note.hidden = false;
note.textContent = word("followUpThinking");
try {
const gradedFields = Object.entries(graded?.grades ?? {}).map(([id, g]) => ({
id,
badge: g.badge,
verdict: g.verdict,
readAs: g.readAs,
comment: g.feedback || g.comment,
}));
const req = followUpRequest({
title: document.title,
pageText: pageText(),
gradedSummary: graded?.summary || "",
gradedMarkdown: graded?.markdown || "",
gradedFields,
question: q,
history: prior,
lang: pageLang(),
feedbackLang: feedbackLang(),
});
const answer = await askClaude(req, { maxTokens: 2000, stillWanted: () => graded === original && run === generation });
if (graded !== original || run !== generation) return;
followUps.push({ role: "tutor", text: String(answer).trim() });
note.hidden = true;
renderThread();
} catch (err) {
if (graded !== original || run !== generation) return;
followUps.pop();
input.value = q;
renderThread();
note.hidden = false;
note.textContent = `Could not reach ${tutorName()} (${String(err?.message || "offline").slice(0, 100)}). Try again.`;
} finally {
if (graded === original && run === generation) busy = input.readOnly = sendBtn.disabled = false;
}
},
},
input,
sendBtn,
);
return h("div", { class: "pen-followup" }, thread, form, note);
}
// What any AI or teacher needs to check the work away from this page: the author's grading instructions, each
// question's points and criteria, and a reply format. Copy for AI hands it over as text, and saved PDFs end with it.
function buildAiHandoffPrompt(items) {
const answered = items.filter((it) => it.inks.length || (it.typed && String(it.typed).trim()));
const hasPoints = items.some(({ q }) => q.showPoints || Number(q.points) > 1);
const total = hasPoints ? items.reduce((acc, { q }) => acc + (q.showPoints ? Number(q.points) || 0 : 0), 0) : 0;
const prompt = gradingPrompt();
const lang = feedbackLang();
let langName = "";
try {
langName = lang ? new Intl.DisplayNames(["en"], { type: "language" }).of(lang) : "";
} catch {}
const style = {
strict: "Keep each comment to one or two sentences, and give the correct answer for every mistake.",
free: "Write it as a short, warm letter from a teacher: quote what they wrote, explain the reasoning behind any mistake, and end with one next step.",
coach: "Teach from the student's own work: say what works, explain each mistake and why it happens, and give a hint or guiding question before a full worked solution.",
}[gradingMode()];
const questions = items.map(({ q, label, typed, written, inks, confidence }) => {
const pts = hasPoints && q.showPoints && Number(q.points) > 0 ? `${q.points} point${Number(q.points) === 1 ? "" : "s"}` : "";
const criteria = Array.isArray(q.rubric) && q.rubric.length ? `Criteria: ${q.rubric.map((c, k) => `${k + 1}) ${c}`).join("; ")}` : "";
const text = String(typed ?? "").trim();
const answer = text
? `Typed answer: "${text}"${inks.length ? `, plus handwriting under [${q.id}]` : ""}`
: inks.length || !answered.length
? `Answer: handwritten, under [${q.id}]`
: "Answer: blank";
return [[`### ${q.id}`, label, pts].filter(Boolean).join(" · "), criteria, answer, written ? `Typed on the paper: "${written}"` : "", confidence ? `Student's confidence: ${confidence}` : ""].filter(Boolean).join("\n");
});
return [
`# For the checker: "${document.title || "Worksheet"}"`,
`You are checking a student's answers to this worksheet${answered.length ? ` (${answered.length} of ${items.length} questions answered)` : ""}. The answers are in the attached image or PDF. Each answer box is tagged with its question id in square brackets, such as [${items[0]?.q.id ?? "q1"}].`,
"## How to check",
[
"1. Read each handwritten answer and write down exactly what it says, mistakes included. Mark anything you can't read with [?]. Never fix an error while reading it. Compare repeated shapes and check signs, dots and exponents. If the grade depends on an unclear mark, ask for clarification and exclude that answer from the score.",
`2. Judge each scorable answer as correct, partly correct, incorrect or blank.${hasPoints ? " Award points out of each question's maximum; half points are fine." : ""} Where a question lists criteria, say which ones the work meets.`,
`3. ${style}`,
`4. Finish with ${hasPoints ? `the total score out of ${total} (subtract the maximum points of any unscored answers from this total) and ` : ""}a short summary: what went well and the one thing to practise next.`,
].join("\n"),
langName ? `Write your feedback in ${langName}.` : "",
prompt ? `## The author's instructions (follow them closely)\n${prompt}` : "",
"## Questions",
...questions,
"## Reply format",
`Start with a table: question, what you read (short), verdict${hasPoints ? ", points" : ""}. Then give your feedback question by question, then the ${hasPoints ? "total and " : ""}summary.`,
"## The worksheet as the student saw it",
pageText().slice(0, 8000),
]
.filter(Boolean)
.join("\n\n");
}
function checkerBrief({ blank = false } = {}) {
try {
const items = blank
? fields().map(({ q, label }) => ({ q, label, inks: [] }))
: fields();
return buildAiHandoffPrompt(items);
} catch {
return "";
}
}
async function exportForAI() {
let items;
try {
items = fields();
} catch {
status(h("p", { role: "alert" }, word("exportFailed")));
return null;
}
if (!items.some((it) => it.inks.length || it.typed)) {
status(h("p", {}, word("empty")));
return null;
}
showToPass(
items,
"Ready for ChatGPT, Gemini, Grok, Claude or any AI: save your work as one PDF and attach it, or copy the answer sheet image and the grading prompt and paste both.",
Boolean(graded),
);
return items;
}
function openGraderSetup() {
if (isArtifactHost()) return;
document.getElementById("pen-grader-backdrop")?.remove();
const savedCfg = savedGraderConfig();
const providerSel = h(
"select",
{ class: "pen-grader-field" },
h("option", { value: "auto", selected: !PROVIDERS[savedCfg.provider] && savedCfg.provider !== "endpoint" }, "Auto (page / local agent)"),
...Object.entries(PROVIDERS).map(([id, p]) => h("option", { value: id, selected: savedCfg.provider === id }, p.name)),
h("option", { value: "endpoint", selected: savedCfg.provider === "endpoint" }, "Custom grading server URL"),
);
const keyInput = h("input", {
type: "password",
class: "pen-grader-field",
placeholder: "Paste API key (stored only in this browser)",
value: savedCfg.apiKey || "",
});
const baseInput = h("input", {
type: "url",
class: "pen-grader-field",
placeholder: "https://openrouter.ai/api/v1",
value: savedCfg.baseUrl || "",
});
const endpointInput = h("input", {
type: "url",
class: "pen-grader-field",
placeholder: "https://your-grader.example.com/grade",
value: savedCfg.endpoint || "",
});
const modelInput = h("input", {
type: "text",
class: "pen-grader-field",
value: savedCfg.model || "",
});
const keyLink = h("a", { class: "pen-grader-note", target: "_blank", rel: "noopener" }, "Get an API key ↗");
const keyRow = h("label", { class: "pen-grader-label" }, "API Key", keyInput);
const baseRow = h("label", { class: "pen-grader-label" }, "Base URL", baseInput);
const endpointRow = h("label", { class: "pen-grader-label" }, "Endpoint URL", endpointInput);
const modelRow = h("label", { class: "pen-grader-label" }, "Model", modelInput);
const syncFields = () => {
const id = providerSel.value;
const p = PROVIDERS[id];
keyRow.hidden = !p;
modelRow.hidden = !p;
baseRow.hidden = id !== "compatible";
endpointRow.hidden = id !== "endpoint";
keyLink.hidden = !p?.keys;
if (p?.keys) keyLink.href = p.keys;
if (p) modelInput.placeholder = p.newest ? "Newest model, picked automatically" : p.fallback ? `Default: ${p.fallback}` : "Model name (required)";
keyInput.placeholder = id === "compatible" ? "API key (leave empty for a local server)" : "Paste API key (stored only in this browser)";
};
providerSel.addEventListener("change", syncFields);
syncFields();
const close = () => backdrop.remove();
const form = h(
"form",
{
class: "pen-grader-card",
onsubmit: (e) => {
e.preventDefault();
const p = providerSel.value;
if (p === "auto") {
saveGraderConfig(null);
} else if (p === "endpoint") {
saveGraderConfig({ provider: "endpoint", endpoint: endpointInput.value.trim() });
} else {
saveGraderConfig({ provider: p, apiKey: keyInput.value.trim(), model: modelInput.value.trim(), ...(p === "compatible" ? { baseUrl: baseInput.value.trim() } : {}) });
}
refreshTools();
close();
},
},
h("div", { class: "pen-grader-head" }, h("strong", {}, "AI Grader Setup"), h("button", { type: "button", class: "pen-unpin", onclick: close, title: "Close" }, "✕")),
h("p", { class: "pen-grader-note" }, "Grade with your own ChatGPT, Gemini, Grok or Claude API key, any OpenAI-compatible service, or a custom grading server. The key stays in this browser and goes only to the provider you pick."),
h("label", { class: "pen-grader-label" }, "Provider", providerSel),
keyLink,
baseRow,
keyRow,
endpointRow,
modelRow,
h(
"div",
{ class: "pen-grader-actions" },
h("button", { type: "submit", class: "pen-send" }, "Save"),
h(
"button",
{
type: "button",
class: "pen-sheet-btn",
onclick: () => {
saveGraderConfig(null);
refreshTools();
close();
},
},
"Reset to Auto",
),
),
);
const backdrop = h(
"div",
{
id: "pen-grader-backdrop",
class: "pen-grader-backdrop",
onclick: (e) => {
if (e.target === backdrop) close();
},
},
form,
);
document.body.append(backdrop);
providerSel.focus();
}
whenAgentAway((away) => {
document.querySelector(".pen-away")?.remove();
if (away) {
const who = tutorName();
document.body.append(h("p", { class: "pen-away", role: "status" }, `${who} isn't answering right now. Your work is safe: leave this page open. Ask whoever made this page to tell ${who} “check the page”.`));
}
});
let activePad = null;
let pinnedInput = null;
let menuOpen = false;
let navOpen = false;
let reviewFilter = "all";
let focusMode = false;
let restoreTaskPane = false;
let focusIndex = 0;
let taskPromptHidden = false;
let pushedTaskHistory = false;
let quietRefreshTimer = 0;
function setAttr(el, name, val) {
const s = String(val);
if (el.getAttribute(name) !== s) el.setAttribute(name, s);
}
function setText(el, val) {
const s = String(val);
if (el.textContent !== s) el.textContent = s;
}
function scheduleQuietRefresh() {
clearTimeout(quietRefreshTimer);
quietRefreshTimer = setTimeout(() => {
quietRefreshTimer = 0;
if (penInputs().some((p) => p.pad.active)) return scheduleQuietRefresh();
refreshTools();
}, 420);
}
function focusGroups() {
return penInputs().map((p) => {
const sec = p.closest("section, article, .question");
if (sec && sec !== document.body && sec.querySelectorAll("pen-input[name]").length === 1) {
return { el: p, nodes: [sec] };
}
const nodes = [...taskNodesFor(p), p];
const next = p.nextElementSibling;
if (next && next.matches?.(".pen-feedback, .pen-prev-feedback")) nodes.push(next);
return { el: p, nodes };
});
}
let paneEnteredBrowserFs = false;
function tryEnterBrowserFullscreen() {
try {
if (!document.fullscreenEnabled || document.fullscreenElement) return;
if (navigator.userActivation && !navigator.userActivation.isActive) return;
const p = document.documentElement.requestFullscreen?.({ navigationUI: "hide" });
if (p && typeof p.then === "function") {
p.then(() => { paneEnteredBrowserFs = true; }, () => {});
}
} catch {}
}
function tryExitBrowserFullscreen() {
try {
if (!paneEnteredBrowserFs) return;
paneEnteredBrowserFs = false;
if (document.fullscreenElement) {
document.exitFullscreen?.().catch?.(() => {});
}
} catch {}
}
function enterTaskPane(targetOrIndex) {
const groups = focusGroups();
if (!groups.length) return false;
const idx =
typeof targetOrIndex === "number"
? targetOrIndex
: groups.findIndex((g) => g.el === targetOrIndex || g.el.name === targetOrIndex);
const wasOpen = focusMode;
focusIndex = Math.max(0, Math.min(groups.length - 1, idx >= 0 ? idx : focusIndex));
focusMode = true;
taskPromptHidden = false;
document.documentElement.classList.add("pen-focus", "pen-task-pane");
if (!wasOpen) {
tryEnterBrowserFullscreen();
try {
const state = history.state && typeof history.state === "object" ? history.state : {};
if (!state.penTaskPane) history.pushState({ ...state, penTaskPane: true }, ""); // after a reload, the pane's entry is already the current one
pushedTaskHistory = true;
} catch {}
}
try { localStorage.setItem("pen:focus", "1"); } catch {}
applyFocusMode();
refreshTools();
save();
window.scrollTo({ top: 0, behavior: "auto" });
return true;
}
function goToTask(idx) {
const count = focusGroups().length;
if (!focusMode || !count) return;
const next = Math.max(0, Math.min(count - 1, idx));
if (next === focusIndex) return;
focusIndex = next;
taskPromptHidden = false;
applyFocusMode();
refreshTools();
save();
window.scrollTo({ top: 0, behavior: "auto" });
}
function finishFromTaskPane() {
exitTaskPane();
requestAnimationFrame(() => document.querySelector("pen-submit")?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "center" }));
}
function exitTaskPane({ fromPopState = false } = {}) {
if (!focusMode) return false;
const currentEl = focusGroups()[focusIndex]?.el ?? null;
focusMode = false;
taskPromptHidden = false;
document.documentElement.classList.remove("pen-focus", "pen-task-pane", "pen-task-prompt-hidden");
tryExitBrowserFullscreen();
if (pushedTaskHistory && !fromPopState) {
pushedTaskHistory = false;
try { if (history.state?.penTaskPane) history.back(); } catch {}
} else {
pushedTaskHistory = false;
}
try { localStorage.setItem("pen:focus", "0"); } catch {}
applyFocusMode();
refreshTools();
save();
if (currentEl) {
requestAnimationFrame(() => currentEl.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "center" }));
}
return false;
}
function toggleFocus(on) {
const next = typeof on === "boolean" ? on : !focusMode;
if (next) {
const pad = currentPad();
const activeIdx = pad ? penInputs().findIndex((p) => p.pad === pad) : focusIndex;
return enterTaskPane(activeIdx >= 0 ? activeIdx : 0);
}
return exitTaskPane();
}
let toolbarHome = null;
function undockToolbar() {
const tb = document.querySelector("pen-toolbar");
const topbar = document.getElementById("pen-task-topbar");
if (!tb || !topbar || tb.parentNode !== topbar) return;
const home = toolbarHome;
if (home?.parent?.isConnected) {
if (home.next && home.next.parentNode === home.parent) home.parent.insertBefore(tb, home.next);
else home.parent.append(tb);
} else {
document.body.append(tb);
}
}
function dockToolbar(topbar, beforeEl) {
const tb = document.querySelector("pen-toolbar");
if (!tb || !topbar) return;
if (!toolbarHome && tb.parentNode && tb.parentNode !== topbar) {
toolbarHome = { parent: tb.parentNode, next: tb.nextSibling };
}
if (beforeEl && beforeEl.parentNode === topbar) topbar.insertBefore(tb, beforeEl);
else topbar.append(tb);
}
function updateTaskDot(dot, el, idx) {
const answered = !el.pad.isEmpty;
const marked = Boolean(el.name && flagged.has(el.name));
const name = labelOf(el) || el.name || "";
setAttr(dot, "data-answered", answered);
setAttr(dot, "data-flagged", marked);
setAttr(dot, "title", `${idx + 1}. ${name} · ${answered ? "answered" : "unanswered"}${marked ? " · flagged" : ""}`);
setAttr(dot, "aria-label", `Question ${idx + 1}, ${answered ? "answered" : "unanswered"}${marked ? ", flagged" : ""}`);
}
// The submit section is hidden on earlier questions. Keep failures in the
// fixed header too, including when navigation rebuilds it between saves.
function updateTaskWarning(topbar) {
const warning = topbar.querySelector(".pen-save-warn");
if (storageWorks === false) {
const text = word(storage.conflict ? "saveConflict" : "unsaved");
if (warning?.textContent === text) return false;
if (warning) warning.textContent = text;
else topbar.append(h("span", { class: "pen-save-warn", role: "alert" }, text));
return true;
}
if (storageWorks && warning) {
warning.remove();
return true;
}
return false;
}
function applyFocusMode() {
undockToolbar();
document.querySelectorAll(".pen-focus-hidden").forEach((n) => n.classList.remove("pen-focus-hidden"));
document.getElementById("pen-focus-bar")?.remove();
document.getElementById("pen-task-topbar")?.remove();
const groups = focusGroups();
if (!focusMode || !groups.length) {
document.documentElement.classList.remove("pen-focus", "pen-task-pane", "pen-task-prompt-hidden");
for (const p of penInputs()) p.pad.setMinCssHeight?.(0);
return;
}
focusIndex = Math.max(0, Math.min(groups.length - 1, focusIndex));
document.documentElement.classList.add("pen-focus", "pen-task-pane");
document.documentElement.classList.toggle("pen-task-prompt-hidden", taskPromptHidden);
const shown = new Set(groups[focusIndex].nodes); // parts of one section share its heading
groups.forEach((g, idx) => {
if (idx !== focusIndex) {
g.nodes.forEach((n) => shown.has(n) || n.classList.add("pen-focus-hidden"));
g.el.pad.setMinCssHeight?.(0);
}
});
const submitEl = document.querySelector("pen-submit");
if (submitEl) {
submitEl.classList.toggle("pen-focus-hidden", !graded && focusIndex !== groups.length - 1);
}
const cur = groups[focusIndex].el;
activePad = cur.pad;
noteFieldActivity(cur.name);
const curLabel = labelOf(cur) || cur.name || `Question ${focusIndex + 1}`;
const curPts = cur.hasAttribute("points") ? pointsOf(cur) : 0;
const isFlagged = Boolean(cur.name && flagged.has(cur.name));
const hasRef = Boolean(document.querySelector("pen-reference"));
const showTaskTimer = timerCountdown > 0 || timerRunning || timerSeconds > 0;
const canFinish = !graded && Boolean(document.querySelector("pen-submit"));
const isLast = focusIndex === groups.length - 1;
const chip = (label, title, onclick, extra = {}) => h("button", { type: "button", class: "pen-task-chip", title, onclick, ...extra }, label);
const actions = h(
"div",
{ class: "pen-task-actions" },
h(
"button",
{
type: "button",
class: "pen-task-chip pen-task-timer",
hidden: !showTaskTimer,
title: "Pause / resume timer",
onclick: () => (timerRunning ? pauseTimer() : startTimer()),
},
`⏱ ${formatTime(timerSeconds)}`,
),
chip(taskPromptHidden ? "Show prompt" : "Hide prompt", taskPromptHidden ? "Show the task prompt" : "Hide the task prompt for more writing room", () => {
taskPromptHidden = !taskPromptHidden;
applyFocusMode();
}, { "aria-pressed": String(taskPromptHidden) }),
cur.name
? chip(isFlagged ? "⚑ Flagged" : "⚑", word(isFlagged ? "unflag" : "flag"), () => {
toggleFlag(cur.name);
applyFocusMode();
}, { "aria-pressed": String(isFlagged) })
: null,
hasRef ? chip("📐", "Formula sheet (Alt+R)", openReference) : null,
groups.length > 1 ? chip("‹ Prev", "Previous question (Page Up or ←)", () => goToTask(focusIndex - 1), { disabled: focusIndex === 0 }) : null,
groups.length > 1 && !isLast
? chip("Next ›", "Next question (Page Down or →)", () => goToTask(focusIndex + 1))
: canFinish
? h("button", { type: "button", class: "pen-task-chip pen-task-finish", title: "Leave full screen to review and submit", onclick: finishFromTaskPane }, "Go to hand-in")
: null,
);
const topbar = h(
"div",
{ id: "pen-task-topbar", class: "pen-task-topbar", role: "navigation", "aria-label": "Full-screen task controls" },
h("button", { type: "button", class: "pen-task-back", onclick: () => exitTaskPane(), title: "Leave full screen (Esc or Back)" }, `← ${word("focusOff")}`),
h(
"div",
{ class: "pen-task-title" },
h("strong", {}, `${focusIndex + 1} / ${groups.length}`),
h("span", { class: "pen-task-label" }, curLabel),
curPts ? h("span", { class: "pen-task-pts" }, `${curPts} pt${curPts === 1 ? "" : "s"}`) : null,
),
actions,
);
dockToolbar(topbar, actions);
updateTaskWarning(topbar);
document.body.prepend(topbar);
requestAnimationFrame(() => {
const a = document.activeElement;
if (topbar.isConnected && (!a || a === document.body || !a.getClientRects().length)) topbar.querySelector(".pen-task-back")?.focus({ preventScroll: true });
});
document.documentElement.style.setProperty("--pen-task-top", `${topbar.offsetHeight}px`); // the bar wraps to two rows on a phone
if (groups.length > 1) {
const dots = groups.map((g, idx) => {
const dot = h(
"button",
{
type: "button",
class: "pen-task-dot",
...(idx === focusIndex ? { "aria-current": "step" } : {}),
onclick: () => goToTask(idx),
},
String(idx + 1),
);
updateTaskDot(dot, g.el, idx);
return dot;
});
const bar = h(
"div",
{ id: "pen-focus-bar", class: "pen-focus-bar", role: "navigation", "aria-label": "Question navigation" },
h("button", { type: "button", class: "pen-sheet-btn", disabled: focusIndex === 0, onclick: () => goToTask(focusIndex - 1) }, word("prevQ")),
h("div", { class: "pen-task-dots" }, ...dots),
!isLast
? h("button", { type: "button", class: "pen-sheet-btn", onclick: () => goToTask(focusIndex + 1) }, word("nextQ"))
: canFinish
? h("button", { type: "button", class: "pen-sheet-btn pen-task-finish", onclick: finishFromTaskPane }, "Go to hand-in")
: h("button", { type: "button", class: "pen-sheet-btn", disabled: true }, word("nextQ")),
);
const lastNode = groups[focusIndex].nodes.at(-1);
if (lastNode) lastNode.after(bar);
}
fitTaskPad(cur);
}
// The pad in full screen fills what the screen has left below the prompt and above the bottom bar (and the hand-in box on the last question), so a question needs no scrolling (each scroll is a full e-ink refresh).
function fitTaskPad(cur) {
if (cur.pad.figure) return;
let bottom = 0;
for (const el of document.body.children) {
if (!el.getClientRects().length) continue;
const cs = getComputedStyle(el);
if (cs.position === "fixed" || cs.position === "absolute") continue;
bottom = Math.max(bottom, el.getBoundingClientRect().bottom + (parseFloat(cs.marginBottom) || 0));
}
const others = bottom + window.scrollY + (parseFloat(getComputedStyle(document.body).paddingBottom) || 0) - cur.pad.el.getBoundingClientRect().height;
// A landscape phone has too little height for the usual 320px floor; keep at least 40% of the screen there.
const floor = Math.min(320, Math.round(window.innerHeight * 0.4));
cur.pad.setMinCssHeight(Math.max(floor, Math.floor(window.innerHeight - others) - 2));
}
let refitTimer = 0;
function scheduleTaskRefit() {
if (!focusMode) return;
clearTimeout(refitTimer);
refitTimer = setTimeout(function refit() {
const group = focusGroups()[focusIndex];
if (!focusMode || !group) return;
if (group.el.pad.active) {
refitTimer = setTimeout(refit, 250);
return;
}
const topbar = document.getElementById("pen-task-topbar");
if (topbar) document.documentElement.style.setProperty("--pen-task-top", `${topbar.offsetHeight}px`);
fitTaskPad(group.el);
}, 250);
}
const INK_COLORS = [
["#1f2937", "Black ink"],
["#1d4ed8", "Blue ink"],
["#b91c1c", "Red ink"],
];
const INK_SIZES = [
[2.5, "Fine", "S"],
[4, "Medium", "M"],
[6.5, "Bold", "L"],
];
let timerSeconds = 0;
let timerCountdown = 0;
let timerRunning = false;
let timerTouched = false;
let timerHandle = null;
function formatTime(secs) {
const s = Math.max(0, Math.floor(secs));
const m = Math.floor(s / 60);
const r = s % 60;
return `${m}:${String(r).padStart(2, "0")}`;
}
function showTimeUpBanner() {
document.getElementById("pen-timeup-bar")?.remove();
const bar = h(
"div",
{ id: "pen-timeup-bar", class: "pen-timeup-bar", role: "status" },
h("span", {}, word("timeUp")),
h(
"div",
{ class: "pen-confirm-actions" },
h("button", { type: "button", class: "pen-confirm-send", onclick: () => (bar.remove(), requestHandIn()) }, word("handInNow")),
h("button", { type: "button", class: "pen-sheet-btn", onclick: () => bar.remove() }, word("keepGoing")),
),
);
document.body.append(bar);
}
function tickTimer() {
if (!timerRunning) return;
if (timerCountdown > 0) {
timerSeconds = Math.max(0, timerSeconds - 1);
if (timerSeconds === 0) {
pauseTimer();
showTimeUpBanner();
}
} else {
timerSeconds++;
}
refreshTimerUI();
}
function startTimer() {
if (timerRunning) return;
timerTouched = true;
if (timerCountdown > 0 && timerSeconds === 0) timerSeconds = timerCountdown;
timerRunning = true;
timerHandle = setInterval(tickTimer, 1000);
refreshTimerUI();
}
function maybeAutoStartTimer() {
if (timerCountdown > 0 && !timerRunning && !timerTouched && !graded) startTimer();
}
function pauseTimer() {
timerTouched = true;
timerRunning = false;
if (timerHandle) clearInterval(timerHandle);
timerHandle = null;
refreshTimerUI();
}
function resetTimer() {
pauseTimer();
timerTouched = false;
timerSeconds = timerCountdown;
refreshTimerUI();
}
function refreshTimerUI() {
const showRail = timerCountdown > 0 || timerRunning || timerSeconds > 0;
const label = formatTime(timerSeconds);
const low = timerCountdown > 0 && timerSeconds <= 60;
const idle = timerCountdown > 0 && !timerRunning && timerSeconds === timerCountdown;
document.querySelectorAll("pen-toolbar .pen-timer-pill").forEach((el) => {
if (el.hidden !== !showRail) el.hidden = !showRail;
setText(el, label);
el.classList.toggle("pen-timer-low", low);
el.classList.toggle("pen-timer-idle", idle);
});
document.querySelectorAll(".pen-task-timer").forEach((el) => {
if (el.hidden !== !showRail) el.hidden = !showRail;
setText(el, `⏱ ${label}`);
el.classList.toggle("pen-timer-low", low);
});
document.querySelectorAll("pen-toolbar .pen-timer-toggle").forEach((b) => {
b.textContent = timerRunning ? `⏸ ${label}` : timerSeconds > 0 && timerSeconds !== timerCountdown ? `▶ ${label}` : timerCountdown > 0 ? `⏱ Start ${formatTime(timerCountdown)}` : "⏱ Start timer";
});
document.querySelectorAll("pen-toolbar .pen-timer-reset").forEach((b) => {
b.hidden = !(timerRunning || (timerCountdown > 0 && timerSeconds !== timerCountdown) || (timerCountdown === 0 && timerSeconds > 0));
});
}
function freshRetake() {
if (typeof confirm === "function" && !confirm(word("freshRetakeAsk"))) return false;
run++;
graded = null;
followUps = [];
if (typeof clearRetryState === "function") clearRetryState();
flagged.clear();
confidences.clear();
reflections.clear();
selfChecks.clear();
selfRubrics.clear();
fieldTimes.clear();
activeFieldId = null;
activeFieldSince = 0;
liveHints.clear();
document.getElementById("pen-timeup-bar")?.remove();
document.querySelectorAll(".pen-live-hint-list").forEach((el) => el.replaceChildren());
reviewFilter = "all";
document.documentElement.removeAttribute("data-review-filter");
document.documentElement.classList.remove("pen-hide-marks");
for (const p of penInputs()) {
if (applyVariant(p, { reroll: true })) p.pad.setProblem(problemOf(p));
p.pad.setMarks([]);
p.pad.setReadOnly(false);
p.pad.clear();
p.querySelectorAll(".pen-conf-btn, .pen-self-btn, .pen-rubric-btn").forEach((b) => b.setAttribute("aria-pressed", "false"));
}
for (const c of controls()) {
if (c.type === "radio" || c.type === "checkbox") c.checked = false;
else c.value = "";
c.disabled = false;
}
resetTimer();
showFeedback();
status();
lock(false);
document.querySelectorAll("pen-submit .pen-send").forEach((b) => {
b.hidden = false;
if (b.dataset.label) b.textContent = b.dataset.label;
});
if (focusMode) {
focusIndex = 0;
applyFocusMode();
}
refreshTools();
save();
window.scrollTo?.({ top: 0, behavior: calm() ? "auto" : "smooth" });
return true;
}
function toggleFlag(name) {
if (!name) return;
if (flagged.has(name)) flagged.delete(name);
else flagged.add(name);
refreshTools();
save();
}
function scrollToField(el) {
if (!el) return;
if (focusMode) {
const idx = penInputs().indexOf(el);
if (idx >= 0) {
focusIndex = idx;
applyFocusMode();
refreshTools();
window.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
return;
}
}
const anchor = taskNodesFor(el)[0] ?? el;
const behavior = calm() || matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? "auto" : "smooth";
anchor.scrollIntoView({ behavior, block: "start" });
}
// The task sentences a <pen-input vary> filled in, so notes name the numbers this student actually had.
function variedTaskText(p) {
const texts = p.varyTemplate?.texts ?? [];
const blocks = taskNodesFor(p).filter((n) => texts.some(([t]) => n.contains(t)));
return blocks.map((n) => n.textContent.replace(/\s+/g, " ").trim()).filter(Boolean).join(" ") || null;
}
function fieldSummaries() {
const pens = penInputs().map((p, idx) => ({
id: p.name,
index: idx + 1,
el: p,
label: labelOf(p) || p.name,
problem: p.pad.band?.text ?? variedTaskText(p),
points: p.hasAttribute("points") ? pointsOf(p) : null,
rubric: rubricOf(p),
answered: !p.pad.isEmpty,
flagged: flagged.has(p.name),
timeSeconds: Math.round(fieldTimes.get(p.name) || 0),
grade: graded?.grades?.[p.name] ?? null,
}));
const typed = controlNames().map((name, idx) => {
const el = controls(name)[0];
return {
id: name,
index: pens.length + idx + 1,
el,
label: labelOf(el) || name,
points: el?.hasAttribute?.("points") ? pointsOf(el) : null,
rubric: rubricOf(el),
answered: Boolean(controlValue(name)?.trim()),
flagged: flagged.has(name),
timeSeconds: Math.round(fieldTimes.get(name) || 0),
grade: graded?.grades?.[name] ?? null,
};
});
return [...pens, ...typed];
}
function buildReviewBar(grades) {
const gradeEntries = Object.entries(grades ?? {});
if (!gradeEntries.length) return null;
const counts = { correct: 0, partial: 0, incorrect: 0, blank: 0, other: 0, unchecked: 0 };
const list = fieldSummaries();
const byId = new Map(list.map((f) => [f.id, f]));
let earnedPts = 0, possiblePts = 0, scoredCount = 0, flaggedGraded = 0, confidentMistakes = 0;
for (const [id, g] of gradeEntries) {
if (g.verdict && g.verdict in counts) counts[g.verdict]++;
else counts.other++;
if (g.unchecked && !g.verdict) counts.unchecked++;
if (flagged.has(id)) flaggedGraded++;
if (confidences.get(id) === "sure" && (g.verdict === "incorrect" || g.verdict === "partial")) confidentMistakes++;
const meta = byId.get(id);
const maxPts = meta?.points ?? 1;
if (g.verdict || (typeof g.points === "number" && g.points > 0)) {
earnedPts += Number(g.points) || 0;
possiblePts += maxPts;
scoredCount++;
}
}
const pills = [];
let scoreBar = null;
if (scoredCount > 0 && possiblePts > 0) {
const pct = Math.round((earnedPts / possiblePts) * 100);
const cleanEarned = Math.round(earnedPts * 10) / 10;
const band = pct >= 80 ? "high" : pct >= 50 ? "mid" : "low";
pills.push(h("span", { class: "pen-score-pill", "data-band": band }, `${cleanEarned} / ${possiblePts} pts · ${pct}%`));
scoreBar = h(
"div",
{ class: "pen-score-bar", role: "progressbar", "aria-valuenow": String(pct), "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": `Score ${pct}%` },
h("div", { class: "pen-score-bar-fill", "data-band": band, style: `width:${pct}%` }),
);
}
if (attempts.length >= 2) {
const first = attempts[0];
const last = attempts.at(-1);
const delta = last.pct - first.pct;
const sign = delta > 0 ? `+${delta}%` : `${delta}%`;
pills.push(h("span", { class: "pen-progress-pill" }, `📈 ${first.pct}% → ${last.pct}% (${sign})`));
}
if (graded?.elapsedSeconds > 0) {
pills.push(h("span", { class: "pen-time-pill" }, `⏱ ${formatTime(graded.elapsedSeconds)}`));
}
if (confidentMistakes > 0) {
pills.push(h("span", { class: "pen-conf-warn-pill" }, `⚠ ${confidentMistakes} confident mistake${confidentMistakes === 1 ? "" : "s"}`));
}
if (counts.correct) pills.push(h("span", { class: "pen-review-pill", "data-verdict": "correct" }, `✓ ${counts.correct}`));
if (counts.partial) pills.push(h("span", { class: "pen-review-pill", "data-verdict": "partial" }, `◐ ${counts.partial}`));
if (counts.incorrect) pills.push(h("span", { class: "pen-review-pill", "data-verdict": "incorrect" }, `✗ ${counts.incorrect}`));
if (counts.blank) pills.push(h("span", { class: "pen-review-pill", "data-verdict": "blank" }, `– ${counts.blank}`));
if (counts.other && !pills.length) pills.push(h("span", { class: "pen-review-pill" }, `${gradeEntries.length} reviewed`));
const needsWorkCount = counts.partial + counts.incorrect + counts.blank + counts.unchecked;
const setFilter = (mode) => {
reviewFilter = mode;
if (mode === "all") document.documentElement.removeAttribute("data-review-filter");
else document.documentElement.setAttribute("data-review-filter", mode);
document.querySelectorAll(".pen-filter-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === mode)));
};
const showNeedsWork = counts.correct > 0 && needsWorkCount > 0;
const showFlagged = flaggedGraded > 0 && flaggedGraded < gradeEntries.length;
const hasAnyMarks = Object.values(graded?.marks ?? {}).some((arr) => Array.isArray(arr) && arr.length > 0);
const marksBtn = hasAnyMarks
? (() => {
const hidden = document.documentElement.classList.contains("pen-hide-marks");
const btn = h(
"button",
{
type: "button",
class: "pen-filter-btn pen-marks-toggle",
"aria-pressed": String(hidden),
onclick: () => {
const nowHidden = document.documentElement.classList.toggle("pen-hide-marks");
btn.setAttribute("aria-pressed", String(nowHidden));
btn.textContent = word(nowHidden ? "showMarks" : "hideMarks");
},
},
word(hidden ? "showMarks" : "hideMarks"),
);
return btn;
})()
: null;
const filters =
showNeedsWork || showFlagged || marksBtn
? h(
"div",
{ class: "pen-review-filters", role: "group", "aria-label": "Filter feedback" },
showNeedsWork || showFlagged
? h("button", { type: "button", class: "pen-filter-btn", "data-filter": "all", "aria-pressed": String(reviewFilter === "all"), onclick: () => setFilter("all") }, `${word("reviewAll")} (${gradeEntries.length})`)
: null,
showNeedsWork
? h("button", { type: "button", class: "pen-filter-btn", "data-filter": "needs-work", "aria-pressed": String(reviewFilter === "needs-work"), onclick: () => setFilter("needs-work") }, `${word("reviewNeedsWork")} (${needsWorkCount})`)
: null,
showFlagged
? h("button", { type: "button", class: "pen-filter-btn", "data-filter": "flagged", "aria-pressed": String(reviewFilter === "flagged"), onclick: () => setFilter("flagged") }, `${word("reviewFlagged")} (${flaggedGraded})`)
: null,
marksBtn,
)
: null;
const jumpChips =
list.length > 1
? h(
"div",
{ class: "pen-review-chips", role: "navigation", "aria-label": "Jump to question review" },
...list.map((f) => {
const v = f.grade?.verdict || "";
const sym = v === "correct" ? "✓" : v === "partial" ? "◐" : v === "incorrect" ? "✗" : v === "blank" ? "–" : "•";
const timeHint = f.timeSeconds >= 5 && typeof formatTime === "function" ? ` (⏱ ${formatTime(f.timeSeconds)})` : "";
return h(
"button",
{
type: "button",
class: "pen-review-chip",
"data-verdict": v || "note",
title: `Jump to #${f.index}: ${f.label}${timeHint}`,
onclick: () => {
const penIdx = penInputs().findIndex((p) => p.name === f.id);
if (focusMode && penIdx >= 0) {
focusIndex = penIdx;
applyFocusMode();
}
const target = document.querySelector(`.pen-feedback[data-for="${CSS.escape(f.id)}"]`) || f.el;
target?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "center" });
},
},
`#${f.index} ${sym}${f.flagged ? " ⚑" : ""}`,
);
}),
)
: null;
return h("div", { class: "pen-review-bar" }, h("div", { class: "pen-review-top" }, h("div", { class: "pen-review-pills" }, ...pills), filters), scoreBar, jumpChips);
}
const currentPad = () => (activePad && !activePad.destroyed ? activePad : penInputs()[0]?.pad ?? null);
function taskNodesFor(el) {
const selector = el.getAttribute("task");
if (selector) {
const target = document.querySelector(selector);
if (target) return [target];
}
const parent = el.parentElement;
if (parent && parent !== document.body) {
const before = [];
for (const child of parent.children) {
if (child === el) break;
if (child.matches("pen-input, pen-toolbar, pen-submit, script, style, .pen-feedback")) continue;
before.push(child);
}
if (before.length) return before;
}
let prev = el.previousElementSibling;
while (prev && prev.matches("pen-input, pen-toolbar, pen-submit, script, style, .pen-feedback")) prev = prev.previousElementSibling;
return prev ? [prev] : [];
}
function updatePinnedBar() {
document.getElementById("pen-pinned-task")?.remove();
for (const p of penInputs()) {
const on = p === pinnedInput;
p.pinBtn?.setAttribute("aria-pressed", String(on));
p.pinBtn?.setAttribute("title", word(on ? "unpin" : "pin"));
}
if (!pinnedInput || !pinnedInput.isConnected) {
pinnedInput = null;
document.documentElement.style.scrollPaddingTop = "0px";
return;
}
const nodes = taskNodesFor(pinnedInput);
if (!nodes.length) {
pinnedInput = null;
return;
}
const content = h("div", { class: "pen-pinned-body" });
for (const n of nodes) {
const clone = n.cloneNode(true);
clone.querySelectorAll?.("[id]").forEach((x) => x.removeAttribute("id"));
content.append(clone);
}
const bar = h(
"div",
{ id: "pen-pinned-task", class: "pen-pinned", role: "region", "aria-label": word("pin") },
content,
h("button", { type: "button", class: "pen-unpin", title: word("unpin"), "aria-label": word("unpin"), onclick: () => ((pinnedInput = null), updatePinnedBar()) }, "✕"),
);
document.body.prepend(bar);
document.documentElement.style.scrollPaddingTop = `${bar.offsetHeight}px`;
}
function togglePin(el) {
pinnedInput = pinnedInput === el ? null : el;
updatePinnedBar();
}
const isDark = () => document.documentElement.classList.contains("pen-dark");
const isEasyReading = () => document.documentElement.classList.contains("pen-easy-reading");
const TEXT_SCALES = [0.85, 1, 1.15, 1.3, 1.45, 1.6];
let textScale = 1;
function applyTextScale(next, persist = true) {
const clamped = Math.max(TEXT_SCALES[0], Math.min(TEXT_SCALES[TEXT_SCALES.length - 1], Math.round(Number(next) * 100) / 100 || 1));
textScale = clamped;
document.documentElement.style.setProperty("--pen-text-scale", String(clamped));
if (persist) {
try { localStorage.setItem("pen:text-scale", String(clamped)); } catch {}
}
refreshTools();
if (focusMode) requestAnimationFrame(() => applyFocusMode());
}
function stepTextScale(dir) {
let idx = TEXT_SCALES.findIndex((s) => Math.abs(s - textScale) < 0.01);
if (idx < 0) {
idx = TEXT_SCALES.findIndex((s) => s >= textScale);
if (idx < 0) idx = TEXT_SCALES.length - 1;
}
applyTextScale(TEXT_SCALES[Math.max(0, Math.min(TEXT_SCALES.length - 1, idx + dir))]);
}
const isWide = () => document.documentElement.classList.contains("pen-wide");
const isExamMode = () => Boolean(document.querySelector("pen-submit[exam], pen-toolbar[exam]"));
function toggleWide() {
const next = !isWide();
document.documentElement.classList.toggle("pen-wide", next);
try { localStorage.setItem("pen:wide", next ? "1" : "0"); } catch {}
refreshTools();
}
function speakText(text, lang) {
if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
try {
window.speechSynthesis.cancel();
const u = new SpeechSynthesisUtterance(text);
if (lang) u.lang = lang;
u.rate = 0.94;
window.speechSynthesis.speak(u);
} catch {}
}
function refreshTools() {
const hasShared = Boolean(document.querySelector("pen-toolbar"));
document.documentElement.classList.toggle("pen-has-toolbar", hasShared);
document.documentElement.classList.toggle("pen-exam-mode", isExamMode() && !graded);
document.documentElement.dataset.penTool = tools.tool;
document.querySelectorAll("pen-input .pen-pen, pen-toolbar .pen-pen").forEach((b) => {
b.setAttribute("aria-pressed", String(tools.tool === "pen"));
b.style.setProperty("--active-ink", tools.color);
});
document.querySelectorAll("pen-input .pen-eraser, pen-toolbar .pen-eraser").forEach((b) => b.setAttribute("aria-pressed", String(tools.tool === "eraser")));
document.querySelectorAll("pen-toolbar .pen-space-btn").forEach((b) => b.setAttribute("aria-pressed", String(tools.tool === "space")));
document.querySelectorAll(".pen-type-btn").forEach((b) => b.setAttribute("aria-pressed", String(tools.tool === "type")));
document.querySelectorAll(".pen-symbol-btn").forEach((b) => b.setAttribute("aria-pressed", String(tools.tool === "symbol")));
if (tools.tool === "symbol") warmSymbols();
document.querySelectorAll("pen-toolbar .pen-eink").forEach((b) => b.setAttribute("aria-pressed", String(calm())));
document.querySelectorAll("pen-toolbar .pen-dark-btn").forEach((b) => b.setAttribute("aria-pressed", String(isDark())));
document.querySelectorAll("pen-toolbar .pen-easy-btn").forEach((b) => b.setAttribute("aria-pressed", String(isEasyReading())));
const pctText = `${Math.round(textScale * 100)}%`;
document.querySelectorAll("pen-toolbar .pen-text-val").forEach((b) => {
setText(b, pctText);
b.disabled = Math.abs(textScale - 1) < 0.01;
});
document.querySelectorAll("pen-toolbar .pen-text-dec").forEach((b) => (b.disabled = textScale <= TEXT_SCALES[0] + 0.005));
document.querySelectorAll("pen-toolbar .pen-text-inc").forEach((b) => (b.disabled = textScale >= TEXT_SCALES[TEXT_SCALES.length - 1] - 0.005));
document.querySelectorAll(".pen-wide-btn").forEach((b) => {
const on = isWide();
setAttr(b, "aria-pressed", on);
setText(b, on ? "Compact width" : "Full width");
});
document.querySelectorAll(".pen-focus-btn").forEach((b) => {
b.hidden = penInputs().length < 1;
setAttr(b, "aria-pressed", focusMode);
setText(b, word(focusMode ? "focusOff" : "focusOn"));
});
const firstRef = document.querySelector("pen-reference");
document.querySelectorAll(".pen-ref-btn").forEach((b) => {
b.hidden = !firstRef;
if (firstRef) setText(b, firstRef.getAttribute("title")?.trim() || "Formula Sheet");
});
document.querySelectorAll("pen-header").forEach((hdr) => hdr.refreshMeta?.());
document.querySelectorAll("pen-toolbar .pen-fingers").forEach((b) => {
b.textContent = word(fingersDraw() ? "fingerDraws" : "fingerScrolls");
b.setAttribute("aria-pressed", String(fingersDraw()));
});
document.querySelectorAll("pen-toolbar .pen-swatch").forEach((b) => b.setAttribute("aria-pressed", String(tools.color === b.dataset.color)));
document.querySelectorAll("pen-toolbar .pen-nib").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.size) === tools.size)));
const byok = activeByok();
document.querySelectorAll("pen-toolbar .pen-grader-menu").forEach((b) => {
b.textContent = byok ? `🤖 Grader: ${tutorName()}` : word("graderSetup");
});
document.querySelectorAll("pen-toolbar .pen-cog").forEach((b) => b.setAttribute("aria-expanded", String(menuOpen)));
document.querySelectorAll("pen-toolbar .pen-popover").forEach((p) => (p.hidden = !menuOpen));
document.querySelectorAll("pen-toolbar .pen-nav-btn").forEach((b) => b.setAttribute("aria-expanded", String(navOpen)));
document.querySelectorAll("pen-toolbar .pen-nav-popover").forEach((p) => (p.hidden = !navOpen));
const pad = currentPad();
const dots = focusMode ? document.querySelectorAll("#pen-focus-bar .pen-task-dot") : null;
for (const [idx, p] of penInputs().entries()) {
if (dots?.[idx]) updateTaskDot(dots[idx], p, idx);
p.undoBtn.disabled = !p.pad.canUndo || p.pad.readOnly;
p.redoBtn.disabled = !p.pad.canRedo || p.pad.readOnly;
p.pad.el.classList.toggle("pen-pad-active", p.pad === pad && !p.pad.readOnly);
p.pad.el.classList.toggle("pen-pad-empty", p.pad.isEmpty && !p.pad.readOnly && !p.figureSource && !p.pad.band);
const isFlagged = flagged.has(p.name);
if (p.flagBtn) {
setAttr(p.flagBtn, "aria-pressed", isFlagged);
setAttr(p.flagBtn, "title", word(isFlagged ? "unflag" : "flag"));
}
if (p.expandBtn) {
const inPane = focusMode && idx === focusIndex;
setAttr(p.expandBtn, "aria-pressed", inPane);
setText(p.expandBtn, inPane ? `⤡ ${word("focusOff")}` : `⤢ ${word("focusOn")}`);
setAttr(p.expandBtn, "title", inPane ? "Leave full screen (Esc or Back)" : "Open this task in full screen");
}
p.pad.el.classList.toggle("pen-pad-flagged", isFlagged);
}
const canSwitchPaper = Boolean(pad && !pad.figure && !pad.readOnly);
document.querySelectorAll("pen-toolbar .pen-paper-row").forEach((row) => (row.hidden = !canSwitchPaper));
if (canSwitchPaper) {
document.querySelectorAll("pen-toolbar .pen-paper-btn").forEach((b) => b.setAttribute("aria-pressed", String(pad.paper === b.dataset.paper)));
}
document.querySelectorAll("pen-toolbar .pen-undo").forEach((b) => (b.disabled = !pad || !pad.canUndo || pad.readOnly));
document.querySelectorAll("pen-toolbar .pen-redo").forEach((b) => (b.disabled = !pad || !pad.canRedo || pad.readOnly));
document.querySelectorAll("pen-toolbar .pen-clear").forEach((b) => (b.disabled = !pad || pad.isEmpty || pad.readOnly));
const list = fieldSummaries();
const total = list.length;
const answeredCount = list.filter((f) => f.answered).length;
const flaggedCount = list.filter((f) => f.flagged).length;
const totalExplicitPts = list.reduce((sum, f) => sum + (f.points ?? 0), 0);
const solidCount = graded ? list.filter((f) => f.grade?.verdict === "correct").length : 0;
const navLabel = graded
? solidCount || Object.keys(graded.grades ?? {}).length
? `✓${solidCount}/${total}`
: "★"
: `${answeredCount}/${total}`;
if (total > 0 && document.body) {
let strip = document.getElementById("pen-top-progress");
if (!strip) {
strip = h("div", { id: "pen-top-progress", class: "pen-top-progress", "aria-hidden": "true" }, h("div", { class: "pen-top-progress-fill" }));
document.body.prepend(strip);
}
const fill = strip.firstElementChild;
if (fill) fill.style.width = `${Math.round(((graded ? solidCount : answeredCount) / total) * 100)}%`;
}
document.querySelectorAll("pen-toolbar .pen-nav-btn").forEach((b) => {
b.hidden = total < 1;
b.textContent = flaggedCount && !graded ? `${navLabel}⚑` : navLabel;
b.classList.toggle("pen-nav-has-flag", flaggedCount > 0 && !graded);
b.classList.toggle("pen-nav-done", !graded && total > 0 && answeredCount === total);
});
if (navOpen) {
const pct = total > 0 ? Math.round(((graded ? solidCount : answeredCount) / total) * 100) : 0;
document.querySelectorAll("pen-toolbar .pen-nav-total-pts").forEach((el) => {
el.textContent = totalExplicitPts > 0 ? `${totalExplicitPts} pts` : "";
el.hidden = totalExplicitPts <= 0;
});
document.querySelectorAll("pen-toolbar .pen-nav-progress-fill").forEach((el) => {
el.style.width = `${pct}%`;
});
document.querySelectorAll("pen-toolbar .pen-nav-list").forEach((ul) => {
ul.replaceChildren(
...list.map((f) => {
const sc = selfChecks.get(f.id);
const effectiveVerdict = f.grade?.verdict || sc || "";
const icon = effectiveVerdict
? effectiveVerdict === "correct"
? "✓"
: effectiveVerdict === "partial"
? "◐"
: effectiveVerdict === "incorrect"
? "✗"
: effectiveVerdict === "blank"
? "–"
: "★"
: f.grade
? "★"
: f.flagged
? "⚑"
: f.answered
? "●"
: "○";
const paceMins =
!graded && timerCountdown > 0 && totalExplicitPts > 0 && f.points
? Math.max(1, Math.round(((timerCountdown / 60) * f.points) / totalExplicitPts))
: 0;
const rightText = f.grade && f.points && (f.grade.verdict || f.grade.points > 0)
? `${f.grade.points}/${f.points}p`
: f.points
? `${f.points}p${paceMins ? ` · ~${paceMins}m` : ""}`
: "";
return h(
"button",
{
type: "button",
class: "pen-nav-item",
"data-state": f.grade ? f.grade.verdict || "coached" : f.flagged ? "flagged" : f.answered ? "answered" : "empty",
onclick: () => {
navOpen = false;
refreshTools();
scrollToField(f.el);
},
},
h("span", { class: "pen-nav-icon", "aria-hidden": "true" }, icon),
h("span", { class: "pen-nav-text" }, `${f.index}. ${f.label}`),
rightText ? h("span", { class: "pen-nav-pts" }, rightText) : null,
);
}),
);
});
const nextTarget = graded
? list.find((f) => f.grade && ((f.grade.verdict && f.grade.verdict !== "correct") || (!f.grade.verdict && f.grade.unchecked)))
: list.find((f) => f.flagged) ?? list.find((f) => !f.answered);
const jumpLabel = !nextTarget
? ""
: graded
? `Next to review (#${nextTarget.index}) →`
: nextTarget.flagged
? `Next flagged ⚑ (#${nextTarget.index}) →`
: `Next unanswered (#${nextTarget.index}) →`;
document.querySelectorAll("pen-toolbar .pen-nav-jump").forEach((btn) => {
btn.hidden = !nextTarget;
btn.textContent = jumpLabel;
btn.onclick = () => {
navOpen = false;
refreshTools();
if (nextTarget) scrollToField(nextTarget.el);
};
});
}
document.querySelectorAll("pen-submit .pen-readiness").forEach((el) => {
if (graded || !total) {
el.hidden = true;
return;
}
el.hidden = false;
const ptsSuffix = totalExplicitPts > 0 ? ` · ${totalExplicitPts} pts` : "";
const base = answeredCount === total ? `All ${total} answered ✓` : `${answeredCount} of ${total} answered`;
el.textContent = flaggedCount ? `${base} · ${flaggedCount} flagged ⚑` : `${base}${ptsSuffix}`;
el.classList.toggle("pen-readiness-all", answeredCount === total && !flaggedCount);
});
document.querySelectorAll("pen-submit .pen-self-summary").forEach((bar) => {
if (graded || !selfChecks.size) {
bar.hidden = true;
return;
}
let ok = 0, part = 0, miss = 0;
for (const v of selfChecks.values()) {
if (v === "correct") ok++;
else if (v === "partial") part++;
else if (v === "incorrect") miss++;
}
const countsEl = bar.querySelector(".pen-self-summary-counts");
if (countsEl) countsEl.textContent = `Self-check: ✓ ${ok} · ◐ ${part} · ✗ ${miss}`;
const weakBtn = bar.querySelector(".pen-self-weak-btn");
if (weakBtn) weakBtn.hidden = part + miss + flagged.size === 0;
bar.hidden = false;
});
refreshTimerUI();
}
class PenToolbarElement extends HTMLElement {
connectedCallback() {
if (this.querySelector(".pen-bar")) return;
if (this.hasAttribute("typing") && tools.tool === "pen") tools.tool = "type";
const mins = Number(this.getAttribute("timer"));
if (Number.isFinite(mins) && mins > 0 && timerCountdown === 0) {
timerCountdown = Math.round(mins * 60);
timerSeconds = timerCountdown;
}
const iconBtn = (cls, icon, label, onclick) =>
h("button", { type: "button", class: cls, title: label, "aria-label": label, onclick }, h("span", { "aria-hidden": "true" }, icon), h("span", { class: "pen-sr" }, label));
const menuBtn = (cls, text, onclick) => h("button", { type: "button", class: cls, onclick }, text);
const pick = (tool) => () => {
tools.tool = tool;
refreshTools();
};
const pickColor = (color) => () => {
tools.color = color;
if (tools.tool === "eraser" || tools.tool === "space") tools.tool = "pen";
refreshTools();
};
const pickSize = (size) => () => {
tools.size = size;
if (tools.tool === "eraser" || tools.tool === "space") tools.tool = "pen";
refreshTools();
};
const toggleEink = () => {
const next = !calm();
document.documentElement.classList.toggle("hwq-eink", next);
if (next) document.documentElement.classList.remove("pen-dark");
try {
localStorage.setItem("pen:eink", next ? "1" : "0");
if (next) localStorage.setItem("pen:dark", "0");
} catch {}
refreshTools();
};
const toggleDark = () => {
const next = !isDark();
document.documentElement.classList.toggle("pen-dark", next);
if (next) document.documentElement.classList.remove("hwq-eink");
try {
localStorage.setItem("pen:dark", next ? "1" : "0");
if (next) localStorage.setItem("pen:eink", "0");
} catch {}
refreshTools();
};
const toggleEasy = () => {
const next = !isEasyReading();
document.documentElement.classList.toggle("pen-easy-reading", next);
try { localStorage.setItem("pen:easy", next ? "1" : "0"); } catch {}
refreshTools();
if (focusMode) requestAnimationFrame(() => applyFocusMode());
};
const setPaper = (paper) => () => {
const pad = currentPad();
if (!pad || pad.figure || pad.readOnly) return;
pad.setPaper(paper);
refreshTools();
save();
};
const toggleFingers = () => {
tools.fingers = fingersDraw() ? "scroll" : "draw";
try { localStorage.setItem("pen:fingers", tools.fingers); } catch {}
refreshTools();
};
window.addEventListener("scholar:pen-detected", (e) => {
refreshTools();
if (e.detail?.fingerWrote && tools.fingers === "auto") toast(word("fingersNowScroll"));
});
window.addEventListener("pen:tool-changed", () => refreshTools());
const clearPad = () => {
const pad = currentPad();
if (pad && !pad.readOnly && confirm(word("clearAsk"))) {
pad.clear();
menuOpen = false;
refreshTools();
}
};
this.replaceChildren(
h(
"div",
{ class: "pen-bar", role: "toolbar", "aria-label": "Notebook pen tools" },
h(
"button",
{
type: "button",
class: "pen-nav-btn",
title: word("questionsNav"),
"aria-label": word("questionsNav"),
"aria-expanded": String(navOpen),
onclick: () => {
navOpen = !navOpen;
if (navOpen) menuOpen = false;
refreshTools();
},
},
"0/0",
),
h(
"button",
{
type: "button",
class: "pen-timer-pill",
hidden: true,
title: "Pause / resume timer",
onclick: () => (timerRunning ? pauseTimer() : startTimer()),
},
"0:00",
),
h(
"button",
{ type: "button", class: "pen-pen", title: word("pen"), "aria-label": word("pen"), onclick: pick("pen") },
svgIcon("pen", 17),
h("span", { class: "pen-ink-dot", "aria-hidden": "true" }),
h("span", { class: "pen-sr" }, word("pen")),
),
iconBtn("pen-eraser", svgIcon("eraser", 17), word("eraser"), pick("eraser")),
h("span", { class: "pen-bar-sep", "aria-hidden": "true" }),
iconBtn("pen-undo", svgIcon("undo", 16), word("undo"), () => (currentPad()?.undo(), refreshTools())),
iconBtn("pen-redo", svgIcon("redo", 16), word("redo"), () => (currentPad()?.redo(), refreshTools())),
h("span", { class: "pen-bar-sep", "aria-hidden": "true" }),
iconBtn("pen-cog", svgIcon("sliders", 16), word("settings"), () => {
menuOpen = !menuOpen;
if (menuOpen) navOpen = false;
refreshTools();
}),
h(
"div",
{ class: "pen-nav-popover", hidden: !navOpen },
h("div", { class: "pen-nav-head" }, h("strong", {}, "Questions"), h("span", { class: "pen-nav-total-pts", hidden: true })),
h("div", { class: "pen-nav-progress", "aria-hidden": "true" }, h("div", { class: "pen-nav-progress-fill" })),
h("div", { class: "pen-nav-list" }),
h("button", { type: "button", class: "pen-nav-jump", hidden: true }),
),
h(
"div",
{ class: "pen-popover", hidden: !menuOpen },
h("div", { class: "pen-menu-sec" }, "Writing"),
h(
"div",
{ class: "pen-ink-controls", role: "group", "aria-label": "Pen ink and tip size" },
h(
"div",
{ class: "pen-swatches" },
...INK_COLORS.map(([hex, name]) =>
h("button", {
type: "button",
class: "pen-swatch",
"data-color": hex,
title: name,
"aria-label": name,
"aria-pressed": String(tools.color === hex),
style: `--swatch:${hex}`,
onclick: pickColor(hex),
}),
),
),
h(
"div",
{ class: "pen-nibs" },
...INK_SIZES.map(([size, name, short]) =>
h("button", { type: "button", class: "pen-nib", "data-size": String(size), title: `${name} tip`, "aria-pressed": String(tools.size === size), onclick: pickSize(size) }, short),
),
),
),
h(
"div",
{ class: "pen-paper-row", role: "group", "aria-label": "Paper style" },
h("button", { type: "button", class: "pen-paper-btn", "data-paper": "ruled", onclick: setPaper("ruled") }, word("paperRuled")),
h("button", { type: "button", class: "pen-paper-btn", "data-paper": "grid", onclick: setPaper("grid") }, word("paperGrid")),
h("button", { type: "button", class: "pen-paper-btn", "data-paper": "dots", onclick: setPaper("dots") }, word("paperDots")),
h("button", { type: "button", class: "pen-paper-btn", "data-paper": "blank", onclick: setPaper("blank") }, word("paperBlank")),
),
h(
"div",
{ class: "pen-menu-grid" },
menuBtn("pen-space-btn", "↕ Make room", () => {
tools.tool = tools.tool === "space" ? "pen" : "space";
menuOpen = false;
refreshTools();
}),
menuBtn("pen-scratch-menu", word("scratchpad"), () => ((menuOpen = false), refreshTools(), openScratchpad())),
),
h(
"div",
{ class: "pen-menu-grid" },
menuBtn("pen-ref-btn", "📐 Formula Sheet", () => ((menuOpen = false), refreshTools(), openReference())),
menuBtn("pen-clear", word("clear"), clearPad),
),
h("div", { class: "pen-menu-sec" }, "Display"),
h(
"div",
{ class: "pen-menu-grid" },
menuBtn("pen-eink", word("eInk"), toggleEink),
menuBtn("pen-dark-btn", word("dark"), toggleDark),
menuBtn("pen-focus-btn", word(focusMode ? "focusOff" : "focusOn"), () => ((menuOpen = false), toggleFocus())),
menuBtn("pen-easy-btn", word("easyReading"), toggleEasy),
),
h(
"div",
{ class: "pen-menu-grid" },
menuBtn("pen-wide-btn", isWide() ? "⇥ Compact width" : "↔ Full width", toggleWide),
menuBtn("pen-fingers", word(fingersDraw() ? "fingerDraws" : "fingerScrolls"), toggleFingers),
),
h(
"div",
{ class: "pen-text-row", role: "group", "aria-label": "Text size" },
h("button", { type: "button", class: "pen-text-dec", title: "Smaller text", "aria-label": "Smaller text", onclick: () => stepTextScale(-1) }, "A−"),
h("button", { type: "button", class: "pen-text-val", title: "Reset text size to default", onclick: () => applyTextScale(1) }, `${Math.round(textScale * 100)}%`),
h("button", { type: "button", class: "pen-text-inc", title: "Larger text", "aria-label": "Larger text", onclick: () => stepTextScale(1) }, "A+"),
),
h("div", { class: "pen-menu-sec" }, "Exam & Share"),
h(
"div",
{ class: "pen-timer-row" },
menuBtn("pen-timer-toggle", "⏱ Start timer", () => {
menuOpen = false;
if (timerRunning) pauseTimer();
else startTimer();
refreshTools();
}),
h("button", { type: "button", class: "pen-timer-reset", hidden: true, title: "Reset timer", onclick: resetTimer }, "↺"),
),
h(
"div",
{ class: "pen-menu-grid" },
menuBtn("pen-boox-menu", word("booxPdf"), () => ((menuOpen = false), refreshTools(), downloadBooxPdf())),
menuBtn("pen-ai-menu", word("copyForAi"), () => ((menuOpen = false), refreshTools(), exportForAI())),
),
(() => {
const loadInput = h("input", {
type: "file",
accept: "application/pdf,.pdf,application/json,.json,.pen.json",
hidden: true,
onchange: async (e) => {
const file = e.target.files?.[0];
e.target.value = "";
if (!file) return;
try {
importState(await readSavedWork(file));
menuOpen = false;
refreshTools();
tell(h("p", { class: "pen-sheet-msg" }, `✓ Restored backup from ${file.name}`));
} catch (err) {
note(h("p", { role: "alert" }, `Could not load backup (${String(err?.message || "invalid file").slice(0, 100)}).`));
}
},
});
return h(
"div",
{ class: "pen-backup-row" },
menuBtn("pen-backup-save", word("saveBackup"), () => ((menuOpen = false), refreshTools(), downloadBackup())),
menuBtn("pen-backup-load", word("loadBackup"), () => loadInput.click()),
loadInput,
);
})(),
h(
"div",
{ class: "pen-menu-grid" },
menuBtn("pen-manual-menu", word("teacherReview"), () => ((menuOpen = false), refreshTools(), openManualReview())),
!isArtifactHost() ? menuBtn("pen-grader-menu", word("graderSetup"), () => ((menuOpen = false), refreshTools(), openGraderSetup())) : null,
),
),
),
);
refreshTools();
}
}
class PenReferenceElement extends HTMLElement {
connectedCallback() {
if (this.refCaptured) return;
this.refCaptured = true;
if (!this.querySelector("template")) this.refHtml = this.innerHTML;
this.hidden = true;
refreshTools();
}
}
class PenHeaderElement extends HTMLElement {
connectedCallback() {
if (this.querySelector(".pen-header-card")) return;
const title = this.getAttribute("title") || document.title || "Worksheet";
const subtitle = this.getAttribute("subtitle") || this.textContent.trim();
const askName = this.hasAttribute("student-name");
this.metaRow = h("div", { class: "pen-header-meta" });
const nameInput = askName
? h("input", {
type: "text",
class: "pen-student-input",
placeholder: word("studentNamePlaceholder"),
value: studentName,
oninput: (e) => {
studentName = e.target.value;
save();
},
})
: null;
if (this.hasAttribute("wide")) {
try {
if (localStorage.getItem("pen:wide") === null) document.documentElement.classList.add("pen-wide");
} catch {
document.documentElement.classList.add("pen-wide");
}
}
this.replaceChildren(
h(
"header",
{ class: "pen-header-card" },
h(
"div",
{ class: "pen-header-top" },
h(
"div",
{ class: "pen-header-titles" },
h("h1", { class: "pen-header-title" }, title),
subtitle ? h("p", { class: "pen-header-sub" }, subtitle) : null,
),
h(
"div",
{ class: "pen-header-actions" },
h("button", { type: "button", class: "pen-sheet-btn pen-ref-btn", hidden: true, onclick: openReference }, "Formula Sheet"),
h("button", { type: "button", class: "pen-sheet-btn pen-wide-btn", title: "Toggle full-width canvas (Alt+W)", onclick: toggleWide }, isWide() ? "Compact width" : "Full width"),
h("button", { type: "button", class: "pen-sheet-btn pen-focus-btn", onclick: () => toggleFocus() }, word(focusMode ? "focusOff" : "focusOn")),
),
),
h(
"div",
{ class: "pen-header-bottom" },
this.metaRow,
nameInput ? h("label", { class: "pen-student-wrap" }, h("span", {}, "Name:"), nameInput) : null,
),
),
);
this.refreshMeta();
}
refreshMeta() {
if (!this.metaRow) return;
const list = fieldSummaries();
const totalPts = list.reduce((sum, f) => sum + (f.points ?? 0), 0);
const examOn = isExamMode();
const sig = `${list.length}|${totalPts}|${timerCountdown}|${examOn}`;
if (this.lastMetaSig === sig) return;
this.lastMetaSig = sig;
const chips = [];
if (list.length) chips.push(h("span", { class: "pen-meta-chip" }, `${list.length} question${list.length === 1 ? "" : "s"}`));
if (totalPts > 0) chips.push(h("span", { class: "pen-meta-chip" }, `${totalPts} pts`));
if (timerCountdown > 0) chips.push(h("span", { class: "pen-meta-chip" }, `⏱ ${Math.round(timerCountdown / 60)} min`));
if (examOn) chips.push(h("span", { class: "pen-meta-chip pen-meta-exam" }, "🔒 Exam mode"));
this.metaRow.replaceChildren(...chips);
}
}
class PenInputElement extends HTMLElement {
connectedCallback() {
if (this.pad) return;
if (!this.figureKnown) {
this.figureSource = this.querySelector("svg")?.outerHTML;
this.figureKnown = true;
}
const figure = this.figureSource;
applyVariant(this);
const problem = problemOf(this);
const restored = this.detachedInk;
const before = restored ?? saved.pens?.[this.name];
const savedPaper = !figure ? saved.papers?.[this.name] : null;
this.pad = new InkPad({
calm,
onSymbol: convertDoodle,
readOnly: inputsLocked,
height: before?.height ?? (figure ? 0 : (problem?.height ?? 0) + (Number(this.getAttribute("height")) || 400)),
paper: savedPaper ?? this.getAttribute("paper") ?? (figure ? "blank" : "ruled"),
background: figure,
problem,
strokes: before?.strokes,
onActivate: (pad) => {
noteFieldActivity(this.name);
if (activePad === pad) return;
activePad = pad;
refreshTools();
},
onChange: () => {
noteFieldActivity(this.name);
if (this.copyBtn) this.copyBtn.hidden = !this.pad.strokes.some(isText);
const switched = activePad !== this.pad;
activePad = this.pad;
maybeAutoStartTimer();
// Undo can restore a whole answer in one step. Refresh its progress and redo control now.
if (calm() && !switched && this.pad.strokes.length > 1 && !this.pad.canRedo) {
if (this.undoBtn.disabled) this.undoBtn.disabled = false;
if (!this.redoBtn.disabled && !this.pad.canRedo) this.redoBtn.disabled = true;
scheduleQuietRefresh();
} else {
refreshTools();
}
save();
this.dispatchEvent(new CustomEvent("change", { bubbles: true }));
},
});
this.detachedInk = null;
const button = (cls, text, onclick) => h("button", { type: "button", class: cls, onclick }, text);
const pick = (tool) => () => {
tools.tool = tool;
refreshTools();
};
this.undoBtn = button("pen-undo", word("undo"), () => (this.pad.undo(), refreshTools()));
this.redoBtn = button("pen-redo", word("redo"), () => (this.pad.redo(), refreshTools()));
this.pad.el.dataset.emptyHint = this.getAttribute("placeholder") || word("writeHere");
if (this.hasAttribute("points")) {
const pts = pointsOf(this);
this.pad.el.append(h("span", { class: "pen-pad-pts", "aria-hidden": "true" }, `${pts} pt${pts === 1 ? "" : "s"}`));
}
const cornerTop = h("div", { class: "pen-pad-top-actions" });
if (this.name) {
this.flagBtn = h(
"button",
{
type: "button",
class: "pen-pad-btn pen-flag-in",
title: word(flagged.has(this.name) ? "unflag" : "flag"),
"aria-label": word(flagged.has(this.name) ? "unflag" : "flag"),
"aria-pressed": String(flagged.has(this.name)),
onclick: (e) => {
e.stopPropagation();
toggleFlag(this.name);
},
},
svgIcon("flag", 14),
);
cornerTop.append(this.flagBtn);
}
if (taskNodesFor(this).length) {
this.pinBtn = h(
"button",
{
type: "button",
class: "pen-pad-btn pen-pin-in",
title: word("pin"),
"aria-label": word("pin"),
"aria-pressed": String(pinnedInput === this),
onclick: (e) => {
e.stopPropagation();
togglePin(this);
},
},
svgIcon("pin", 14),
);
cornerTop.append(this.pinBtn);
}
this.expandBtn = h(
"button",
{
type: "button",
class: "pen-pad-btn pen-expand-in",
title: "Open this task in full screen",
"aria-label": "Open this task in full screen",
"aria-pressed": "false",
onclick: (e) => {
e.stopPropagation();
const inPane = focusMode && focusGroups()[focusIndex]?.el === this;
if (inPane) exitTaskPane();
else enterTaskPane(this);
},
},
`⤢ ${word("focusOn")}`,
);
this.copyBtn = h(
"button",
{
type: "button",
class: "pen-pad-btn pen-copy-in",
title: "Copy the typed text and symbols",
"aria-label": "Copy the typed text and symbols",
hidden: !this.pad.strokes.some(isText),
onclick: (e) => {
e.stopPropagation();
copyPadText(this);
},
},
"⧉ Copy",
);
this.typeBtn = h(
"button",
{
type: "button",
class: "pen-pad-btn pen-type-btn",
title: word("typeTool"),
"aria-label": word("typeTool"),
"aria-pressed": String(tools.tool === "type"),
onclick: (e) => {
e.stopPropagation();
const here = activePad === this.pad;
activePad = this.pad;
tools.tool = tools.tool === "type" && here ? "pen" : "type";
refreshTools();
if (tools.tool === "type" && e.detail === 0) this.pad.typeBelow();
},
},
svgIcon("keyboard", 14),
word("typeBtn"),
);
this.symbolBtn = h(
"button",
{
type: "button",
class: "pen-pad-btn pen-symbol-btn",
title: word("symbolTool"),
"aria-label": word("symbolTool"),
"aria-pressed": String(tools.tool === "symbol"),
onclick: (e) => {
e.stopPropagation();
activePad = this.pad;
const box = this.pad.typingBox;
if (box) return openSymbolPalette(this.pad, box, this.symbolBtn);
tools.tool = tools.tool === "symbol" ? "pen" : "symbol";
refreshTools();
},
},
"∑",
);
// Pressing ∑ while typing must not take focus from the typing box: the symbol goes where the caret is.
for (const type of ["pointerdown", "mousedown"]) this.symbolBtn.addEventListener(type, (e) => this.pad.typingBox && e.preventDefault());
cornerTop.append(this.typeBtn, this.symbolBtn, this.copyBtn, this.expandBtn);
if (cornerTop.childElementCount) this.pad.el.append(cornerTop);
if (!figure) {
this.pad.el.append(
h(
"button",
{
type: "button",
class: "pen-pad-btn pen-more-in",
title: word("more"),
"aria-label": word("more"),
onclick: (e) => {
e.stopPropagation();
activePad = this.pad;
this.pad.addSpace();
},
},
svgIcon("plus", 15),
),
);
}
this.replayBtn = h(
"button",
{
type: "button",
class: "pen-replay-btn",
title: "Replay handwriting strokes",
onclick: (e) => {
e.stopPropagation();
if (this.pad.replaying) {
this.pad.stopReplay();
this.replayBtn.textContent = "▶ Replay";
return;
}
if (this.pad.isEmpty) return;
this.replayBtn.textContent = "■ Stop";
this.pad.replay({ onDone: () => (this.replayBtn.textContent = "▶ Replay") });
},
},
"▶ Replay",
);
this.pad.el.append(this.replayBtn);
const sayText = this.getAttribute("say")?.trim();
const sayLang = this.getAttribute("say-lang")?.trim() || pageLang();
const sayBar = sayText
? h(
"div",
{ class: "pen-say-row" },
h("button", { type: "button", class: "pen-sheet-btn pen-say-btn", onclick: () => speakText(this.getAttribute("say")?.trim() || sayText, sayLang) }, word("listen")),
)
: null;
const rubric = rubricOf(this);
const tickedSet = this.name ? selfRubrics.get(this.name) : null;
const rubricBar = rubric
? h(
"div",
{ class: "pen-rubric", role: "group", "aria-label": word("rubricLabel") },
...rubric.map((item, idx) =>
h(
"button",
{
type: "button",
class: "pen-rubric-item pen-rubric-btn",
"aria-pressed": String(Boolean(tickedSet?.has(idx + 1))),
disabled: inputsLocked,
title: "Tap to self-check this criterion before handing in",
onclick: (e) => {
if (inputsLocked || !this.name) return;
let set = selfRubrics.get(this.name);
if (!set) {
set = new Set();
selfRubrics.set(this.name, set);
}
const n = idx + 1;
if (set.has(n)) set.delete(n);
else set.add(n);
if (!set.size) selfRubrics.delete(this.name);
e.currentTarget.setAttribute("aria-pressed", String(set.has(n)));
save();
},
},
rich(item, "pen-inline"),
),
),
)
: null;
this.rubricBtns = rubricBar ? [...rubricBar.querySelectorAll(".pen-rubric-btn")] : null;
const hintText = this.getAttribute("hint")?.trim();
const hintBox = hintText
? h("details", { class: "pen-hint-box" }, h("summary", {}, word("hintTitle")), (this.hintBody = richMarkdown(hintText, "pen-md")))
: null;
const allowLiveHint = this.hasAttribute("ai-hint") || Boolean(document.querySelector("pen-submit[ai-hints]"));
const liveHintBox =
allowLiveHint && this.name && tutorAvailable("auto")
? (() => {
const listEl = h("div", { class: "pen-live-hint-list" });
const renderHints = () => {
const prev = liveHints.get(this.name) ?? [];
listEl.replaceChildren(...prev.map((txt, i) => h("div", { class: "pen-live-hint-item" }, h("span", { class: "pen-live-hint-num" }, `Hint ${i + 1}`), richMarkdown(txt, "pen-md"))));
};
renderHints();
const btn = h(
"button",
{
type: "button",
class: "pen-sheet-btn pen-live-hint-btn",
onclick: async () => {
if (inputsLocked || btn.disabled) return;
const prev = liveHints.get(this.name) ?? [];
btn.disabled = true;
btn.textContent = word("nudgeThinking");
try {
const ink = this.pad.toPNG();
const item = {
q: { id: this.name, points: pointsOf(this), rubric: rubricOf(this) },
label: labelOf(this),
inks: ink ? [{ id: this.name, ...ink }] : [],
};
const req = penHintRequest({ title: document.title, pageText: pageText(), item, previous: prev, lang: pageLang(), feedbackLang: feedbackLang() });
const reply = await askClaude(req, { maxTokens: 900 });
const clean = String(reply ?? "").trim();
if (clean) {
liveHints.set(this.name, [...prev, clean]);
renderHints();
}
} catch (err) {
listEl.append(h("p", { role: "alert", class: "pen-live-hint-err" }, `Could not get a hint right now (${String(err?.message || "offline").slice(0, 90)}).`));
} finally {
btn.disabled = false;
btn.textContent = word("askNudge");
}
},
},
word("askNudge"),
);
return h("div", { class: "pen-live-hint" }, btn, listEl);
})()
: null;
const solutionText = this.getAttribute("solution")?.trim();
const selfCheckBox =
solutionText && this.name
? (() => {
const box = h(
"details",
{ class: "pen-selfcheck-box" },
h("summary", {}, word("checkMyAnswer")),
(this.solutionBody = richMarkdown(solutionText, "pen-md")),
h(
"div",
{ class: "pen-selfcheck-marks", role: "group", "aria-label": "Self-check rating" },
...[
["correct", word("gotIt")],
["partial", word("almost")],
["incorrect", word("reviewAgain")],
].map(([v, label]) =>
h(
"button",
{
type: "button",
class: "pen-self-btn",
"data-self": v,
"aria-pressed": String(selfChecks.get(this.name) === v),
onclick: () => {
if (selfChecks.get(this.name) === v) selfChecks.delete(this.name);
else selfChecks.set(this.name, v);
box.querySelectorAll(".pen-self-btn").forEach((b) => b.setAttribute("aria-pressed", String(selfChecks.get(this.name) === b.dataset.self)));
refreshTools();
save();
},
},
label,
),
),
),
);
return box;
})()
: null;
const askConfidence = this.hasAttribute("confidence") || Boolean(document.querySelector("pen-submit[confidence]"));
const confBox =
askConfidence && this.name
? (() => {
const group = h(
"div",
{ class: "pen-confidence", role: "group", "aria-label": word("confidencePrompt") },
h("span", { class: "pen-confidence-label" }, word("confidencePrompt")),
...["guess", "unsure", "sure"].map((lvl) =>
h(
"button",
{
type: "button",
class: "pen-conf-btn",
"data-level": lvl,
"aria-pressed": String(confidences.get(this.name) === lvl),
disabled: inputsLocked,
onclick: () => {
if (inputsLocked) return;
if (confidences.get(this.name) === lvl) confidences.delete(this.name);
else confidences.set(this.name, lvl);
group.querySelectorAll(".pen-conf-btn").forEach((b) => b.setAttribute("aria-pressed", String(confidences.get(this.name) === b.dataset.level)));
save();
},
},
word(lvl),
),
),
);
return group;
})()
: null;
const metaChildren = [hintBox, selfCheckBox, liveHintBox, confBox].filter(Boolean);
const metaTray = metaChildren.length ? h("div", { class: "pen-pad-meta" }, ...metaChildren) : null;
this.replaceChildren(
h(
"div",
{ class: "pen-tools" },
button("pen-pen", word("pen"), pick("pen")),
button("pen-eraser", word("eraser"), pick("eraser")),
this.undoBtn,
this.redoBtn,
),
...(sayBar ? [sayBar] : []),
...(rubricBar ? [rubricBar] : []),
this.pad.el,
...(metaTray ? [metaTray] : []),
);
refreshTools();
if (graded) showFeedback();
if (restored) save(); // a save while detached may have omitted this field
}
// After a re-roll: the hint, answer, rubric and placeholder were built from the attributes applyVariant just re-filled.
refreshVaried() {
const swap = (key, attr) => {
const text = this.getAttribute(attr)?.trim();
if (!this[key] || !text) return;
const next = richMarkdown(text, "pen-md");
this[key].replaceWith(next);
this[key] = next;
};
swap("hintBody", "hint");
swap("solutionBody", "solution");
const rubric = rubricOf(this);
this.rubricBtns?.forEach((b, i) => rubric?.[i] !== undefined && b.replaceChildren(rich(rubric[i], "pen-inline")));
if (this.pad) this.pad.el.dataset.emptyHint = this.getAttribute("placeholder") || word("writeHere");
}
disconnectedCallback() {
queueMicrotask(() => {
if (this.isConnected || !this.pad) return;
this.detachedInk = this.pad.toJSON();
this.pad.destroy();
this.pad = null;
});
}
get name() {
return this.getAttribute("name");
}
get isEmpty() {
return this.pad ? this.pad.isEmpty : !this.detachedInk?.strokes?.length;
}
toPNG() {
return this.pad?.toPNG() ?? null;
}
}
async function downloadBooxPdf() {
const pens = penInputs();
if (!pens.length) return null;
tell(h("p", { class: "pen-thinking" }, word("booxMaking")));
try {
const blob = await exportWorksheetPdf({ title: document.title || "Stylus Worksheet", studentName, fields: pdfFields({ withInk: false }), checker: checkerBrief({ blank: true }) });
const slug = (document.title || "worksheet").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "worksheet";
if (!(await saveFile(`${slug}-worksheet.pdf`, blob))) return blob;
tell(
h(
"p",
{ class: "pen-sheet-msg" },
`Downloaded ${slug}-worksheet.pdf — write in your preferred PDF or notes app, then tap “${word("booxUpload")}” to grade it.`,
),
);
return blob;
} catch (err) {
console.warn("Worksheet PDF export failed:", err);
tell(h("p", { role: "alert" }, "Could not build the worksheet PDF here. Use Print / Save as PDF instead."));
return null;
}
}
function readFileAsDataUrl(file) {
return new Promise((resolve, reject) => {
const reader = new FileReader();
reader.onload = () => resolve(String(reader.result));
reader.onerror = () => reject(reader.error || new Error("Could not read file"));
reader.readAsDataURL(file);
});
}
async function gradeFiles(fileList) {
const raw = [...(fileList ?? [])].filter(Boolean);
if (!raw.length) return null;
const items = [
...penInputs().map((p) => {
const rubric = rubricOf(p);
return { q: { id: p.name, points: pointsOf(p), showPoints: p.hasAttribute("points"), ...(rubric ? { rubric } : {}) }, label: penLabel(p), inks: [] };
}),
...controlNames().map((name) => {
const el = controls(name)[0];
const rubric = rubricOf(el);
return { q: { id: name, points: pointsOf(el), showPoints: Boolean(el?.hasAttribute?.("points")), ...(rubric ? { rubric } : {}) }, label: labelOf(el), typed: controlValue(name), inks: [] };
}),
];
const files = [];
for (const f of raw) {
const dataUrl = await readFileAsDataUrl(f);
const mediaType = f.type || (/\.pdf$/i.test(f.name) ? "application/pdf" : /\.jpe?g$/i.test(f.name) ? "image/jpeg" : "image/png");
files.push({ name: f.name, size: f.size, mediaType, dataUrl });
}
const meta = { title: document.title, pageText: pageText(), lang: pageLang(), feedbackLang: feedbackLang() };
const request = documentPageRequest({ ...meta, items, files });
if (!tutorAvailable("auto")) {
const promptText = request.filter((b) => b.type === "text").map((b) => b.text).join("\n\n");
const copyPromptBtn = h(
"button",
{
type: "button",
class: "pen-sheet-btn",
onclick: async () => {
try {
await navigator.clipboard.writeText(promptText);
copyPromptBtn.textContent = "✓ Grading prompt copied!";
} catch {}
},
},
"📋 Copy grading prompt",
);
status(
h(
"div",
{ class: "pen-sheet-card" },
h("div", { class: "pen-sheet-head" }, h("strong", {}, "Uploaded work ready for grading"), h("span", { class: "pen-sheet-count" }, `${files.length} file${files.length === 1 ? "" : "s"}`)),
h("p", { class: "pen-sheet-msg" }, "No grading server is connected on this page. Attach your filled file in Claude, Gemini, or ChatGPT and paste the grading prompt below for structured teacher feedback."),
h("div", { class: "pen-sheet-actions" }, copyPromptBtn),
...files.map((f) =>
f.mediaType.startsWith("image/")
? h("figure", { class: "pen-sheet-fig" }, h("figcaption", {}, f.name), h("img", { src: f.dataUrl, alt: f.name }))
: h("p", { class: "pen-sheet-typed" }, `📄 ${f.name} (${Math.max(1, Math.round(f.size / 1024))} KB)`),
),
),
);
return null;
}
const mine = ++run;
const elapsedSeconds = captureElapsedTime();
lock(true);
status(h("p", { class: "pen-thinking" }, word("checking")));
try {
const submission = {
...meta,
items: items.map(({ q, label, typed }) => ({ id: q.id, label, typed })),
files: files.map(({ name, mediaType, dataUrl }) => ({ name, mediaType, dataUrl })),
};
const reply = await askClaude(request, {
maxTokens: Math.min(12000, 2500 + 700 * items.length),
reuse: true,
stillWanted: () => mine === run,
expects: expectsGrades(items),
submission,
});
if (mine !== run) return null;
let parsed;
try {
parsed = parseReply(reply);
} catch (parseErr) {
const rawText = typeof reply === "string" ? reply.trim() : "";
if (!rawText) throw parseErr;
if (looksStructured(rawText)) throw new Error("Claude's reply was cut off"); // JSON that never closed, not prose
parsed = { markdown: rawText, questions: [], summary: "" };
}
const normalized = normalizeGrades(parsed, items.map((it) => it.q));
const { grades, summary } = normalized;
const markdown = coachingOf(normalized, reply);
graded = { grades, summary, marks: {}, fromUpload: true, ...(markdown ? { markdown } : {}), ...(elapsedSeconds > 0 ? { elapsedSeconds } : {}) };
recordAttempt(graded);
showFeedback();
save();
return graded;
} catch (err) {
if (mine !== run) return null;
console.warn("Grading uploaded file failed:", err);
const { reason, retry: canRetry } = explainFailure(err);
const alert = h("p", { role: "alert" }, `Could not grade the uploaded file: ${reason}. ${canRetry ? "Try again, or paste" : "You can paste"} the file into your AI chat.`);
if (graded) {
showFeedback(); // the earlier review comes back on screen, locked, with the error beside it
tell(alert);
return null;
}
lock(false);
reapplyRetryLocks();
status(alert);
return null;
}
}
class PenSubmitElement extends HTMLElement {
connectedCallback() {
if (this.querySelector(".pen-send")) return;
const text = this.textContent.trim() || "Hand in";
const fileInput = h("input", {
type: "file",
class: "pen-boox-file",
accept: "application/pdf,image/png,image/jpeg,image/webp",
multiple: true,
hidden: true,
onchange: (e) => {
const picked = e.target.files;
if (picked?.length) gradeFiles(picked);
e.target.value = "";
},
});
const selfNotesBtn = h(
"button",
{
type: "button",
class: "pen-sheet-btn",
onclick: async () => {
try {
await navigator.clipboard.writeText(buildStudyNotesMarkdown());
selfNotesBtn.textContent = "✓ Notes copied!";
} catch {
downloadStudyNotes();
}
},
},
word("copyNotes"),
);
const selfWeakBtn = h(
"button",
{
type: "button",
class: "pen-sheet-btn pen-self-weak-btn",
onclick: async () => {
const prompt = buildFollowUpDrillPrompt();
try {
await navigator.clipboard.writeText(prompt);
selfWeakBtn.textContent = "✓ Weak-spot prompt copied!";
} catch {
downloadTextFile(`${slugOfTitle()}-next-practice-prompt.txt`, prompt);
}
},
},
word("practiceWeak"),
);
this.replaceChildren(
h(
"div",
{ class: "pen-submit-shell" },
h(
"div",
{ class: "pen-self-summary", hidden: true },
h("span", { class: "pen-self-summary-counts" }),
h("div", { class: "pen-self-summary-actions" }, selfNotesBtn, selfWeakBtn),
),
h(
"div",
{ class: "pen-submit-primary" },
h("button", { type: "button", class: "pen-send", "data-label": text, disabled: inputsLocked, hidden: Boolean(graded), onclick: requestHandIn }, text),
h("span", { class: "pen-readiness", hidden: true }),
),
h(
"div",
{ class: "pen-submit-utils" },
h("button", { type: "button", class: "pen-boox-btn", title: "Save one PDF with your answers, handwriting, grades, and restorable work", onclick: downloadBackup }, word("saveBackup")),
h("button", { type: "button", class: "pen-boox-btn", title: "Download a blank A4 worksheet PDF to print or write in a notes app", onclick: downloadBooxPdf }, word("booxPdf")),
h("button", { type: "button", class: "pen-boox-btn", title: "Upload your filled PDF or PNG pages for grading", onclick: () => fileInput.click() }, word("booxUpload")),
h("button", { type: "button", class: "pen-boox-btn", title: "Export answer sheet PDF/PNG + coaching prompt for ChatGPT, Gemini, or Claude", onclick: exportForAI }, word("copyForAi")),
fileInput,
),
),
h("div", { class: "pen-status" }),
h("p", { class: "pen-save", role: "status" }),
);
showSaveStatus();
refreshTools();
}
}
const PenSheet = {
isChecking: () => inputsLocked && !graded,
async flushSave() {
await saver.flush(storageWorks === false);
return storageWorks !== false;
},
handIn,
reopen,
freshRetake,
retryMissed,
studyNotes: buildStudyNotesMarkdown,
followUpPrompt: buildFollowUpDrillPrompt,
attempts: () => [...attempts],
toggleFocus,
enterTaskPane,
exitTaskPane,
openScratchpad,
openReference,
openManualReview,
exportState,
importState,
downloadBackup,
downloadBooxPdf,
gradeFiles,
exportForAI,
openGraderSetup,
configure: configureTutor,
canGrade: () => tutorAvailable("auto"),
ask: (text) => askClaude([{ type: "text", text }, ...pageRequest.images(fields())]),
fields,
InkPad,
tools,
};
const PenInput = PenSheet;
if (typeof window !== "undefined") {
window.PenInput = PenSheet;
window.PenSheet = PenSheet;
}
async function start() {
const style = document.createElement("style");
style.textContent = STYLES;
document.head.append(style);
try {
const savedEink = localStorage.getItem("pen:eink");
if (savedEink === "1") document.documentElement.classList.add("hwq-eink");
else if (savedEink === "0") document.documentElement.classList.remove("hwq-eink");
else if (typeof navigator !== "undefined" && /Onyx|BOOX/i.test(navigator.userAgent || "")) {
document.documentElement.classList.add("hwq-eink");
}
if (localStorage.getItem("pen:dark") === "1") document.documentElement.classList.add("pen-dark");
if (localStorage.getItem("pen:focus") === "1") restoreTaskPane = true;
if (localStorage.getItem("pen:easy") === "1") document.documentElement.classList.add("pen-easy-reading");
const savedTextScale = Number(localStorage.getItem("pen:text-scale"));
if (Number.isFinite(savedTextScale) && savedTextScale >= TEXT_SCALES[0] && savedTextScale <= TEXT_SCALES[TEXT_SCALES.length - 1]) {
textScale = savedTextScale;
document.documentElement.style.setProperty("--pen-text-scale", String(savedTextScale));
}
const savedWide = localStorage.getItem("pen:wide");
if (savedWide === "1") document.documentElement.classList.add("pen-wide");
else if (savedWide === "0") document.documentElement.classList.remove("pen-wide");
} catch {}
try {
saved = JSON.parse((await Promise.race([storage.get(storeKey()), new Promise((resolve) => setTimeout(() => resolve(null), 1500))])) ?? "{}") ?? {};
} catch {
saved = {};
}
if (Array.isArray(saved.flagged)) {
for (const id of saved.flagged) flagged.add(String(id));
}
if (saved.confidence && typeof saved.confidence === "object") {
for (const [k, v] of Object.entries(saved.confidence)) {
if (v === "guess" || v === "unsure" || v === "sure") confidences.set(k, v);
}
}
if (saved.reflections && typeof saved.reflections === "object") {
for (const [k, v] of Object.entries(saved.reflections)) {
if (typeof v === "string" && v.trim()) reflections.set(k, v);
}
}
if (saved.selfChecks && typeof saved.selfChecks === "object") {
for (const [k, v] of Object.entries(saved.selfChecks)) {
if (v === "correct" || v === "partial" || v === "incorrect") selfChecks.set(k, v);
}
}
if (saved.selfRubrics && typeof saved.selfRubrics === "object") {
for (const [k, arr] of Object.entries(saved.selfRubrics)) {
if (Array.isArray(arr)) {
const nums = arr.map(Number).filter((n) => Number.isInteger(n) && n >= 1);
if (nums.length) selfRubrics.set(k, new Set(nums));
}
}
}
if (saved.fieldTimes && typeof saved.fieldTimes === "object") {
for (const [k, v] of Object.entries(saved.fieldTimes)) {
const n = Number(v);
if (Number.isFinite(n) && n > 0) fieldTimes.set(k, n);
}
}
if (saved.scratchpad && typeof saved.scratchpad === "object") scratchpadData = saved.scratchpad;
restoreVariants(saved.variants);
if (Array.isArray(saved.followUps)) followUps = saved.followUps.filter((m) => m && typeof m.text === "string");
if (typeof saved.studentName === "string") studentName = saved.studentName;
if (Array.isArray(saved.attempts)) attempts = saved.attempts.slice(-10);
if (!customElements.get("pen-header")) customElements.define("pen-header", PenHeaderElement);
if (!customElements.get("pen-reference")) customElements.define("pen-reference", PenReferenceElement);
if (!customElements.get("pen-toolbar")) customElements.define("pen-toolbar", PenToolbarElement);
if (!customElements.get("pen-input")) customElements.define("pen-input", PenInputElement);
if (!customElements.get("pen-submit")) customElements.define("pen-submit", PenSubmitElement);
restoreControls(saved.typed);
document.addEventListener("input", (e) => e.target.name && (maybeAutoStartTimer(), save(), refreshTools()));
document.addEventListener("change", (e) => e.target.name && e.target.localName !== "pen-input" && (maybeAutoStartTimer(), save(), refreshTools()));
let menusClosedAt = -1;
const dismissMenusOutside = (e) => {
if ((menuOpen || navOpen) && !e.target?.closest?.("pen-toolbar")) {
menusClosedAt = e.timeStamp;
menuOpen = false;
navOpen = false;
refreshTools();
}
};
document.addEventListener("pointerdown", dismissMenusOutside);
document.addEventListener("touchstart", dismissMenusOutside, { passive: true });
window.addEventListener("resize", scheduleTaskRefit);
document.addEventListener("scholar:swipe", (e) => {
// Only the question on screen turns; a swipe on the scratchpad or another overlay pad stays there.
if (!focusMode || menuOpen || navOpen || (e.detail?.startedAt ?? -1) <= menusClosedAt || !focusGroups()[focusIndex]?.el.contains(e.target)) return;
if (document.querySelector("#pen-ref-backdrop, #pen-scratch-backdrop, #pen-grader-backdrop")) return;
goToTask(focusIndex + (e.detail?.forward ? 1 : -1));
});
window.addEventListener("popstate", () => {
if (focusMode) exitTaskPane({ fromPopState: true });
});
document.addEventListener("fullscreenchange", () => {
if (!document.fullscreenElement) paneEnteredBrowserFs = false;
if (!focusMode) return;
const group = focusGroups()[focusIndex];
if (group && !group.el.pad.active) {
const topbar = document.getElementById("pen-task-topbar");
if (topbar) document.documentElement.style.setProperty("--pen-task-top", `${topbar.offsetHeight}px`);
fitTaskPad(group.el);
}
});
document.addEventListener("dblclick", (e) => {
const hEl = e.target?.closest?.("section > h2, section > h3, article > h2, article > h3");
if (!hEl) return;
const pen = hEl.parentElement?.querySelector?.("pen-input[name]");
if (!pen) return;
if (focusMode && focusGroups()[focusIndex]?.el === pen) exitTaskPane();
else enterTaskPane(pen);
});
document.addEventListener("keydown", (e) => {
if (e.key === "Escape") {
if (document.getElementById("pen-scratch-backdrop")) {
document.querySelector("#pen-scratch-backdrop .pen-unpin")?.click();
} else if (document.getElementById("pen-ref-backdrop")) {
document.getElementById("pen-ref-backdrop")?.remove();
} else if (document.getElementById("pen-grader-backdrop")) {
document.getElementById("pen-grader-backdrop")?.remove();
} else if (menuOpen || navOpen) {
menuOpen = false;
navOpen = false;
refreshTools();
} else if (focusMode) {
exitTaskPane();
}
return;
}
if (e.altKey && !e.ctrlKey && !e.metaKey) {
const k = String(e.key || "").toLowerCase();
if (k === "s") {
e.preventDefault();
openScratchpad();
} else if (k === "r" && document.querySelector("pen-reference")) {
e.preventDefault();
openReference();
} else if (k === "w") {
e.preventDefault();
toggleWide();
} else if (k === "f" && penInputs().length > 1) {
e.preventDefault();
toggleFocus();
} else if (focusMode && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
e.preventDefault();
goToTask(focusIndex + (e.key === "ArrowRight" ? 1 : -1));
}
return;
}
if (focusMode && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.isComposing) onPageTurnKey(e);
});
document.addEventListener("keydown", onUndoRedoKey);
refreshTools();
if (saved.graded) {
graded = saved.graded;
showFeedback();
}
if (restoreTaskPane) {
const at = penInputs().findIndex((p) => p.name && p.name === saved.focusQ);
enterTaskPane(at >= 0 ? at : 0);
}
}
// E-ink page-turn buttons (and arrow keys) move between questions; Page Down still scrolls first while a tall answer has more below.
function onPageTurnKey(e) {
if (e.defaultPrevented || menuOpen || navOpen || document.querySelector("#pen-ref-backdrop, #pen-scratch-backdrop, #pen-grader-backdrop")) return;
const target = e.target;
if (target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? "")) return;
const forward = e.key === "PageDown" || e.key === "ArrowRight";
const back = e.key === "PageUp" || e.key === "ArrowLeft";
if (!forward && !back) return;
const scroller = document.scrollingElement ?? document.documentElement;
if (e.key === "PageDown" && scroller.scrollTop + window.innerHeight < scroller.scrollHeight - 40) return;
if (e.key === "PageUp" && scroller.scrollTop > 40) return;
e.preventDefault();
goToTask(focusIndex + (forward ? 1 : -1));
}
function onUndoRedoKey(e) {
if (e.defaultPrevented || e.isComposing || e.altKey || !(e.ctrlKey || e.metaKey)) return;
const target = e.target;
if (target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? "")) return;
const key = String(e.key ?? "").toLowerCase();
const isUndo = key === "z" && !e.shiftKey;
const isRedo = (key === "z" && e.shiftKey) || (key === "y" && e.ctrlKey && !e.metaKey && !e.shiftKey);
if (!isUndo && !isRedo) return;
const pad = currentPad();
if (!pad || pad.readOnly) return;
e.preventDefault();
if (isUndo) pad.undo();
else pad.redo();
refreshTools();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
return { PenSheet, PenInput };
})();
