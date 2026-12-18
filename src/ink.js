const __mod_ink = (() => {
const { bounds, lineEnd, scratchOutTargets, straightLine } = __mod_gestures;
const { exportScale } = __mod_picture;
const PAPER_WIDTH = 1000;
const MAX_WRITING_SCALE = 0.85; // keep ruled lines & strokes at natural notebook size when expanded to wide/full-screen view
const LINE_GAP = 50; // ruled line / grid spacing in paper units
const ERASER_RADIUS = 14;
const MIN_POINT_DISTANCE = 0.8;
const PALM_AREA = 1600; // css px²; touches larger than this are treated as a palm
const PALM_GRACE_MS = 700; // ignore touches this long after the pen was last seen
const HOLD_MS = 550; // draw and hold this long to straighten a line
const SWIPE_PX = 90; // css px a finger must travel sideways to turn a question
const SWIPE_MS = 700;
const HOLD_RADIUS = 5; // paper units the pen may drift while "holding still"
const SPACE_UNITS = 300; // paper added by "More space", or by writing on the last lines
const GROW_MARGIN = 2 * LINE_GAP; // ink this close to the bottom of the paper adds more below (a quarter of a small one)
const MAX_HEIGHT = 20000; // as the server allows
const HOVER_ERASER = "rgba(71, 85, 105, 0.8)"; // the eraser's circle under a hovering pen
const ROOM_LINE = "rgba(4, 120, 87, 0.9)"; // where room is being made (the brand green)
const ROOM_BAND = "rgba(4, 120, 87, 0.08)";
const SVG_NS = "http://www.w3.org/2000/svg";
const tools = {
tool: "pen", // "pen" | "eraser" | "space" | "type" | "symbol"
color: "#1f2937",
size: 4,
fingers: remembered("pen:fingers") === "draw" || remembered("pen:fingers") === "scroll" ? remembered("pen:fingers") : "auto", // "auto" | "draw" | "scroll"
scratchOut: true,
penSeen: remembered("pen:stylus") === "1", // this device has shown a stylus before, so fingers scroll from the first touch
};
function remembered(key) {
try {
return localStorage.getItem(key);
} catch {
return null;
}
}
const livePads = new WeakMap();
// Page-side hooks for the typing box: shortcuts while typing, and what opens and closes beside it.
const typing = { transform: null, opened: null, closed: null };
const SYMBOL_PAUSE_MS = 700; // a pause this long ends a doodled symbol
function destroyPads(root) {
for (const el of root.querySelectorAll(".inkpad")) livePads.get(el)?.destroy();
}
const interruptInk = () => {
for (const el of document.querySelectorAll(".inkpad")) livePads.get(el)?.interrupt();
};
document.addEventListener("visibilitychange", () => {
if (document.visibilityState === "hidden") interruptInk();
}, { capture: true });
window.addEventListener("pagehide", interruptInk, { capture: true });
let lastPenActivity = -Infinity; // no pen yet: a touch right after the page loads isn't a palm
let penDown = false;
let rectEpoch = 0;
const bumpRectEpoch = () => { rectEpoch++; };
window.addEventListener("scroll", bumpRectEpoch, { passive: true, capture: true });
window.addEventListener("resize", bumpRectEpoch, { passive: true });
window.visualViewport?.addEventListener("resize", bumpRectEpoch, { passive: true });
window.visualViewport?.addEventListener("scroll", bumpRectEpoch, { passive: true });
document.addEventListener("fullscreenchange", bumpRectEpoch, { passive: true });
const isEmbeddedFrame = () => {
try {
return typeof window !== "undefined" && window.top !== undefined && window.self !== window.top;
} catch {
return true;
}
};
window.addEventListener(
"pointermove",
(e) => {
if (e.pointerType === "pen") {
lastPenActivity = performance.now();
if (!tools.penSeen) markPenSeen();
}
},
{ passive: true, capture: true },
);
for (const type of ["pointerup", "pointercancel"]) {
window.addEventListener(type, (e) => {
if (e.pointerType === "pen") {
penDown = false;
lastPenActivity = performance.now();
}
}, { passive: true, capture: true });
}
window.addEventListener("blur", () => {
penDown = false;
interruptInk();
});
function markPenSeen() {
tools.penSeen = true;
window.dispatchEvent(new CustomEvent("scholar:pen-detected", { detail: { fingerWrote } }));
}
let fingerWrote = false; // a finger wrote on this page before the pen turned up
let stylusRemembered = false;
function rememberStylus() {
if (stylusRemembered) return;
stylusRemembered = true;
try { localStorage.setItem("pen:stylus", "1"); } catch {}
}
let dotPad = null; // the pad a mouse last clicked a lone dot on, so typing next turns the dot into words
const resizes = (action) => action.type === "space" || action.type === "room" || Boolean(action.grow);
function erases(e) {
return tools.tool === "eraser" || (e.buttons & 32) !== 0 || (e.type === "pointerdown" && e.button === 5) || (e.pointerType === "pen" && (e.buttons & 2) !== 0);
}
const penContact = (e) => (e.buttons & 1) !== 0 || e.pressure > 0;
document.addEventListener("keydown", (e) => {
const pad = dotPad;
if (!pad?.lastDot || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || [...e.key].length !== 1 || e.key === " ") return;
if (tools.tool !== "pen" || performance.now() - pad.lastDot.at > 20000 || !pad.el.getClientRects().length) return; // gone or hidden, e.g. another task in full screen
if (e.target?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false])")) return;
if ([...document.querySelectorAll("[role=dialog]")].some((d) => d.getClientRects().length && !d.contains(pad.el))) return; // covered by a dialog
if (pad.typeFromDot(e.key)) e.preventDefault();
});
function fingersDraw() {
return tools.fingers === "auto" ? !tools.penSeen : tools.fingers === "draw";
}
class InkPad {
constructor(opts) {
this.height = Math.max(opts.background ? 0 : 100, Number(opts.height) || 0);
this.paper = opts.paper ?? "ruled";
this.strokes = (opts.strokes ?? []).map((s) => ({ ...s, points: s.points.map((p) => p.slice()) }));
this.readOnly = Boolean(opts.readOnly);
this.scroller = opts.scroller ?? document.scrollingElement;
this.onChange = opts.onChange ?? (() => {});
this.onActivate = opts.onActivate ?? (() => {});
this.onInk = opts.onInk ?? (() => {});
this.onSymbol = opts.onSymbol ?? null;
this.editor = null; // the typing box, while one is open
this.editing = null; // the text item it edits, not painted meanwhile
this.symbolGroup = null;
this.typeTap = null;
this.undoStack = [];
this.redoStack = [];
this.hoverPointer = null; // button held above the paper, awaiting tip contact
this.active = null; // { pointerId, kind: "draw"|"erase"|"pan", stroke?, erased?, lastY? }
this.pointerDownPending = false;
this.pointerDownTimer = null;
this.calm = opts.calm;
this.el = document.createElement("div");
this.el.className = `inkpad paper-${this.paper}`;
livePads.set(this.el, this);
this.canvas = document.createElement("canvas");
this.canvas.setAttribute("aria-label", "Handwriting area");
this.predictCanvas = document.createElement("canvas");
this.predictCanvas.className = "predict";
this.predictCanvas.hidden = true;
this.marksLayer = document.createElementNS(SVG_NS, "svg");
this.marksLayer.setAttribute("class", "marks");
this.marksLayer.setAttribute("aria-hidden", "true");
this.el.append(this.canvas, this.predictCanvas, this.marksLayer);
if (opts.background) this.#setFigure(opts.background);
if (opts.problem) this.#setBand(opts.problem);
this.marksLayer.setAttribute("viewBox", `0 0 ${PAPER_WIDTH} ${this.height}`);
this.ctx = this.canvas.getContext("2d");
this.predictCtx = this.predictCanvas.getContext("2d");
this.scale = 1;
this.paperWidth = PAPER_WIDTH;
this.viewHeight = this.height;
this.minCssHeight = 0;
this.marks = [];
this.presenter = undefined;
for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture", "pointerleave"]) {
this.canvas.addEventListener(type, this, { passive: false });
}
for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"]) {
this.canvas.addEventListener(type, this, { passive: false });
}
this.canvas.addEventListener("pointerrawupdate", this, { passive: true });
this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
this.resizeObserver = new ResizeObserver(() => (this.el.clientWidth !== this.laidOutWidth ? this.layout() : this.fitBar()));
this.resizeObserver.observe(this.el);
this.setReadOnly(this.readOnly);
}
get isEmpty() {
return this.strokes.length === 0;
}
get canUndo() {
return this.undoStack.length > 0;
}
get canRedo() {
return this.redoStack.length > 0;
}
setReadOnly(readOnly) {
if (this.destroyed) return;
this.readOnly = readOnly;
this.el.classList.toggle("readonly", readOnly);
if (readOnly) {
this.#closeEditor();
this.hoverPointer = null;
this.interrupt({ keepTouch: true });
this.#clearHover();
}
}
setPaper(paper) {
if (this.destroyed || this.figure) return;
const next = paper === "grid" || paper === "dots" || paper === "blank" ? paper : "ruled";
if (this.paper === next) return;
this.el.classList.remove(`paper-${this.paper}`);
this.paper = next;
this.el.classList.add(`paper-${next}`);
}
interrupt({ keepTouch = false } = {}) {
if (!this.active) return;
const { pointerId, pointerType } = this.active;
if (keepTouch && pointerType === "touch" && this.active.kind === "draw") this.#finishStroke(false);
else this.#cancel({ pointerId, pointerType });
try { this.canvas.releasePointerCapture(pointerId); } catch {} // already released
}
destroy() {
if (this.destroyed) return;
this.#closeEditor(); // keeps what was typed
clearTimeout(this.symbolGroup?.timer);
this.symbolGroup = null;
this.destroyed = true;
this.readOnly = true;
clearTimeout(this.holdTimer);
clearTimeout(this.replayTimer);
clearTimeout(this.pointerDownTimer);
this.pointerDownPending = false;
this.replayTimer = null;
this.replaying = false;
const pointerId = this.active?.pointerId;
if (this.active?.frame != null) cancelAnimationFrame(this.active.frame);
if (this.active?.pointerType === "pen") {
penDown = false;
lastPenActivity = performance.now();
}
this.active = null;
this.hoverPointer = null;
this.presenter = null;
if (pointerId !== undefined) {
try { this.canvas.releasePointerCapture(pointerId); } catch {}
}
livePads.delete(this.el);
this.resizeObserver.disconnect();
this.notesObserver?.disconnect();
this.el.remove();
}
setMinCssHeight(cssPx) {
if (this.destroyed || this.figure) return;
const next = Math.max(0, Math.round(Number(cssPx) || 0));
if (this.minCssHeight === next) return;
this.minCssHeight = next;
this.layout();
}
#contentWidth() {
let maxX = PAPER_WIDTH;
for (const s of this.strokes) {
for (const p of s.points) {
const right = p[0] + s.size + 30;
if (right > maxX) maxX = right;
}
}
return Math.ceil(maxX);
}
layout() {
if (this.destroyed) return;
const cssWidth = this.el.clientWidth;
if (!cssWidth) return; // hidden or unmeasured page
this.laidOutWidth = cssWidth;
this.rect = null;
this.rectEpoch = -1;
if (this.figure) {
this.paperWidth = PAPER_WIDTH;
this.scale = cssWidth / PAPER_WIDTH;
this.viewHeight = this.height;
} else {
const contentW = this.#contentWidth();
this.scale = Math.min(cssWidth / contentW, MAX_WRITING_SCALE);
this.paperWidth = Math.max(contentW, Math.round(cssWidth / this.scale));
const minUnits = this.minCssHeight > 0 ? Math.floor(Math.max(0, this.minCssHeight - (this.barClear ?? 0)) / this.scale / LINE_GAP) * LINE_GAP : 0;
this.viewHeight = Math.min(MAX_HEIGHT, Math.max(this.height, minUnits));
}
const cssHeight = Math.round(this.viewHeight * this.scale);
const maxDpr = this.calm?.() ? 1 : Infinity;
const dpr = Math.min(
window.devicePixelRatio || 1,
maxDpr,
Math.sqrt(16e6 / (cssWidth * cssHeight)),
8192 / cssHeight,
);
this.canvas.style.height = `${cssHeight}px`;
if (this.figure) this.figure.img.style.height = `${this.figure.height * this.scale}px`;
if (this.band) {
this.band.img.style.width = `${PAPER_WIDTH * this.scale}px`;
this.band.img.style.height = `${this.band.height * this.scale}px`;
}
this.el.style.setProperty("--line", `${LINE_GAP * this.scale}px`);
this.el.style.setProperty("--line-share", `${(LINE_GAP / this.viewHeight) * 100}%`);
this.backingW = Math.round(cssWidth * dpr);
this.backingH = Math.round(cssHeight * dpr);
this.backingScale = dpr * this.scale;
this.canvas.width = this.backingW;
this.canvas.height = this.backingH;
this.ctx.setTransform(this.backingScale, 0, 0, this.backingScale, 0, 0);
if (!this.predictCanvas.hidden) {
this.#ensurePredictCanvas();
} else if (this.predictCanvas.width || this.predictCanvas.height) {
this.predictCanvas.width = 0;
this.predictCanvas.height = 0;
}
this.marksLayer.setAttribute("viewBox", `0 0 ${this.paperWidth} ${this.viewHeight}`);
if (this.marks.length && this.marksHeight !== this.viewHeight) this.setMarks(this.marks);
this.redraw();
if (this.editor) this.#placeEditor();
this.fitBar();
}
// The corner buttons are sized in CSS pixels and the printed problem in paper units, so on a narrow pad the buttons would cover it.
// Then the paper starts below them: the problem and the ink keep their places on the paper, so saved work still lines up on every screen.
fitBar() {
if (this.destroyed) return;
const bar = this.el.querySelector(".pen-pad-top-actions");
if (bar && bar !== this.barWatched) {
this.barWatched = bar;
this.resizeObserver.observe(bar);
}
let clear = 0;
if (bar?.offsetWidth && this.band?.boxes && this.laidOutWidth) {
const k = this.scale;
const left = bar.offsetLeft - 6;
const right = bar.offsetLeft + bar.offsetWidth;
const bottom = bar.offsetTop + bar.offsetHeight + 6;
for (const [x0, y0, x1] of this.band.boxes) if (x1 * k > left && x0 * k < right) clear = Math.max(clear, Math.ceil(bottom - y0 * k));
}
if (clear === (this.barClear ?? 0)) return;
this.barClear = clear;
this.el.style.setProperty("--bar-clear", `${clear}px`);
this.el.classList.toggle("bar-clear", clear > 0);
this.rect = null;
if (this.minCssHeight) this.layout();
else if (this.editor) this.#placeEditor();
}
#ensurePredictCanvas() {
if (!this.backingW || !this.backingH) return;
if (this.predictCanvas.width !== this.backingW || this.predictCanvas.height !== this.backingH) {
this.predictCanvas.width = this.backingW;
this.predictCanvas.height = this.backingH;
}
this.predictCtx.setTransform(this.backingScale, 0, 0, this.backingScale, 0, 0);
}
redraw() {
clearTimeout(this.replayTimer);
this.replayTimer = null;
this.replaying = false;
const { ctx } = this;
ctx.save();
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
ctx.restore();
const fast = Boolean(this.calm?.());
for (const s of this.strokes) if (s !== this.editing) paintStroke(ctx, s, fast);
}
// Repaint only the paper under `box` (paper units). Less to draw, and an e-ink panel refreshes just that patch, not the whole pad.
#repaint(box) {
if (!box) return;
if (this.replaying || !this.backingScale) return this.redraw();
const k = this.backingScale;
const x0 = Math.max(0, Math.floor(box[0] * k) - 1);
const y0 = Math.max(0, Math.floor(box[1] * k) - 1);
const x1 = Math.min(this.canvas.width, Math.ceil(box[2] * k) + 1);
const y1 = Math.min(this.canvas.height, Math.ceil(box[3] * k) + 1);
if (x1 <= x0 || y1 <= y0) return;
const w = x1 - x0;
const h = y1 - y0;
if (w * h * 2 > this.canvas.width * this.canvas.height) return this.redraw();
const { ctx } = this;
ctx.save();
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.beginPath();
ctx.rect(x0, y0, w, h);
ctx.clip();
ctx.clearRect(x0, y0, w, h);
ctx.setTransform(k, 0, 0, k, 0, 0);
const fast = Boolean(this.calm?.());
const area = [x0 / k, y0 / k, x1 / k, y1 / k];
for (const s of this.strokes) if (s !== this.editing && overlaps(boundsOf(s), area)) paintStroke(ctx, s, fast);
ctx.restore();
}
stopReplay() {
clearTimeout(this.replayTimer);
this.replayTimer = null;
if (!this.replaying) return;
this.replaying = false;
if (!this.destroyed) this.redraw();
}
replay({ onDone } = {}) {
this.stopReplay();
if (this.destroyed || !this.strokes.length) {
onDone?.();
return;
}
this.replaying = true;
const { ctx } = this;
ctx.save();
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
ctx.restore();
const total = this.strokes.length;
const stepMs = Math.max(45, Math.min(180, Math.round(2800 / total)));
let i = 0;
const tick = () => {
if (this.destroyed || !this.replaying) return;
drawStroke(this.ctx, this.strokes[i++], 0, true);
if (i < total) {
this.replayTimer = setTimeout(tick, stepMs);
} else {
this.replayTimer = null;
this.replaying = false;
onDone?.();
}
};
tick();
}
undo() {
if (this.readOnly || this.destroyed) return;
if (this.active?.kind === "space") return; // what the drag moves was decided when it began
this.interrupt({ keepTouch: true });
const action = this.undoStack.pop();
if (!action) return;
if (action.type === "add") {
const at = this.strokes.indexOf(action.stroke);
if (at >= 0) this.strokes.splice(at, 1);
if (action.grow) this.height = action.grow.from;
} else if (action.type === "erase") {
for (const { index, stroke } of [...action.erased].reverse()) {
this.strokes.splice(index, 0, stroke);
}
} else if (action.type === "clear") this.strokes = action.strokes.slice();
else if (action.type === "swap") {
const added = new Set(action.added);
this.strokes = this.strokes.filter((s) => !added.has(s));
for (const { index, stroke } of action.erased) this.strokes.splice(index, 0, stroke);
if (action.grow) this.height = action.grow.from;
}
else if (action.type === "space") this.height = action.from;
else if (action.type === "room") {
moveDown(action.strokes, -action.dy);
for (const m of action.marks) m.y = round1(m.y - action.dy);
this.height = action.from;
}
this.redoStack.push(action);
this.#changed(action);
}
undoIfLast(action) {
if (this.readOnly || this.destroyed || this.active) return false;
if (this.undoStack.at(-1) !== action) return false;
this.undo();
return true;
}
redo() {
if (this.readOnly || this.destroyed) return;
if (this.active?.kind === "space") return;
this.interrupt({ keepTouch: true });
const action = this.redoStack.pop();
if (!action) return;
this.#apply(action);
this.undoStack.push(action);
this.#changed(action);
}
clear() {
if (this.readOnly || this.destroyed) return;
this.interrupt({ keepTouch: true });
if (this.isEmpty) return;
this.onInk({ type: "erase", count: this.strokes.length });
this.#do({ type: "clear", strokes: this.strokes.slice() });
}
addSpace(units = SPACE_UNITS) {
if (this.readOnly || this.destroyed) return; // a handed-in answer keeps its size
this.interrupt({ keepTouch: true });
this.#do({ type: "space", from: this.height, to: Math.min(this.height + units, MAX_HEIGHT) });
}
#do(action) {
this.#apply(action);
this.undoStack.push(action);
this.redoStack = [];
this.#changed(action);
}
#apply(action) {
if (action.type === "add") {
this.strokes.push(action.stroke);
if (action.grow) this.height = action.grow.to;
}
else if (action.type === "erase") {
const gone = new Set(action.erased.map((e) => e.stroke));
this.strokes = this.strokes.filter((s) => !gone.has(s));
} else if (action.type === "clear") this.strokes = [];
else if (action.type === "swap") {
const gone = new Set(action.erased.map((e) => e.stroke));
this.strokes = this.strokes.filter((s) => !gone.has(s));
this.strokes.push(...action.added);
if (action.grow) this.height = action.grow.to;
}
else if (action.type === "space") this.height = action.to;
else if (action.type === "room") {
moveDown(action.strokes, action.dy);
for (const m of action.marks) m.y = round1(m.y + action.dy); // a tutor's marks stay on the ink they're about
this.height = action.to;
}
}
#changed(action) {
const box = action.type === "add" ? boundsOf(action.stroke) : action.type === "erase" ? unionOf(action.erased.map((e) => e.stroke)) : action.type === "swap" ? unionOf([...action.erased.map((e) => e.stroke), ...action.added]) : null;
if (resizes(action)) this.layout();
else if (box) this.#repaint(box);
else this.redraw();
this.onChange();
}
handleEvent(e) {
if (this.destroyed) return;
switch (e.type) {
case "pointerdown":
if (e.pointerType !== "mouse") {
this.pointerDownPending = true;
clearTimeout(this.pointerDownTimer);
this.pointerDownTimer = setTimeout(() => { this.pointerDownPending = false; }, 0);
}
return this.#down(e);
case "pointerrawupdate":
return this.#rawMove(e);
case "pointermove":
return this.#move(e);
case "pointerup":
return this.#up(e);
case "pointercancel":
return this.#cancel(e);
case "lostpointercapture":
if (this.active?.pointerId === e.pointerId) return this.#cancel(e);
return;
case "pointerleave":
return this.#clearHover(); // a pen out of range leaves too
case "touchstart":
return this.#touchStart(e);
case "touchmove":
return this.#touchMove(e);
case "touchend":
return this.#touchEnd(e, false);
case "touchcancel":
return this.#touchEnd(e, true);
}
}
// Chromium/Edge on Android can wedge Blink's PointerEventManager inside a cross-origin iframe
// after concurrent palm+stylus drops, emitting touchstart/move/end with no pointer* events.
// Fall back to Touch Events only when a touchstart arrives without a preceding pointerdown.
#touchAsPointer(e, t, type) {
const rx = t.radiusX || 0;
const ry = t.radiusY || 0;
const pointerType =
t.touchType === "stylus" ? "pen"
: t.touchType === "direct" ? "touch"
: rx > 4 || ry > 4 ? "touch" // a finger's contact patch; Android reports a finger's pressure as force too
: (t.force > 0 && t.force < 1) || tools.penSeen || tools.fingers === "scroll" ? "pen" : "touch";
const down = type === "pointerdown" || type === "pointermove";
return {
type,
pointerId: -(t.identifier + 1000),
pointerType,
clientX: t.clientX,
clientY: t.clientY,
width: rx * 2,
height: ry * 2,
pressure: t.force > 0 ? t.force : (down ? 0.5 : 0),
button: 0,
buttons: down ? 1 : 0,
timeStamp: e.timeStamp,
preventDefault: () => { if (e.cancelable) e.preventDefault(); },
};
}
#touchStart(e) {
if (this.pointerDownPending) {
this.pointerDownPending = false;
clearTimeout(this.pointerDownTimer);
return;
}
if (this.readOnly) return;
if (this.active && this.active.pointerId >= 0) return;
if (this.typeTap && this.typeTap.pointerId >= 0) return;
for (const t of e.changedTouches) {
this.#down(this.#touchAsPointer(e, t, "pointerdown"));
}
}
#touchMove(e) {
const a = this.active;
if (!a || a.pointerId >= 0) return;
for (const t of e.changedTouches) {
if (-(t.identifier + 1000) === a.pointerId) {
this.#move(this.#touchAsPointer(e, t, "pointermove"));
return;
}
}
}
#touchEnd(e, cancelled) {
const activeId = this.active && this.active.pointerId < 0 ? this.active.pointerId : null;
const tapId = this.typeTap && this.typeTap.pointerId < 0 ? this.typeTap.pointerId : null;
if (activeId === null && tapId === null) return;
const type = cancelled ? "pointercancel" : "pointerup";
let handled = false;
for (const t of e.changedTouches) {
const pid = -(t.identifier + 1000);
if (pid === activeId || pid === tapId) {
handled = true;
const pe = this.#touchAsPointer(e, t, type);
if (cancelled) this.#cancel(pe);
else {
if (pid === tapId) pe.preventDefault();
this.#up(pe);
}
}
}
if (!handled && !e.touches.length && this.active && this.active.pointerId < 0) {
const { pointerId, pointerType } = this.active;
this.#cancel({ pointerId, pointerType, type: "pointercancel" });
}
}
#down(e) {
if (this.readOnly) return;
if (dotPad) {
dotPad.lastDot = null;
dotPad = null;
}
if (e.pointerType === "pen" && e.pointerId >= 0 && penContact(e)) rememberStylus();
// With the typing tool a tap opens the typing box, on its release so a finger can still scroll the page.
if (tools.tool === "type" && !erases(e)) {
if (e.pointerType === "mouse" && e.button !== 0) return;
this.typeTap = { pointerId: e.pointerId, x: e.clientX, y: e.clientY };
if (e.pointerType !== "touch") e.preventDefault();
return;
}
const isPen = e.pointerType === "pen";
const isTouch = e.pointerType === "touch";
if (isPen) {
lastPenActivity = performance.now();
if (e.pointerId >= 0) {
if (!tools.penSeen) markPenSeen();
if (penContact(e)) rememberStylus();
}
if (!penContact(e)) {
this.hoverPointer = e.pointerId;
return this.#hover(e);
}
this.hoverPointer = null;
penDown = true;
}
if (isTouch) {
const palm = e.width * e.height > PALM_AREA;
const now = performance.now();
if (penDown && now - lastPenActivity > 3000) penDown = false;
const penNearby = penDown || now - lastPenActivity < PALM_GRACE_MS;
const young = this.active?.kind === "draw" && this.active.pointerType === "touch" && e.timeStamp - this.active.t0 < 350;
if (young && !palm && !penNearby) {
const first = this.active;
this.#cancel({ pointerId: first.pointerId, pointerType: "touch", type: "pointercancel" });
this.active = { pointerId: e.pointerId, pointerType: e.pointerType, kind: "pan", multi: true, lastY: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp };
this.#capture(e.pointerId);
e.preventDefault();
return;
}
if (palm || penNearby || this.active) {
if (this.active?.kind === "pan") this.active.multi = true;
e.preventDefault();
return;
}
if (!fingersDraw()) {
this.active = { pointerId: e.pointerId, pointerType: e.pointerType, kind: "pan", lastY: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp };
this.#capture(e.pointerId);
return;
}
} else if (this.active) {
if (isPen && this.active.kind === "draw") this.#finishStroke(false);
else if (isPen && this.active.kind === "erase") this.#finishErase();
else if (isPen && this.active.kind === "space") this.#dropSpace();
else if (isPen) this.active = null;
else return;
}
if (e.pointerType === "mouse" && e.button !== 0) return;
e.preventDefault();
this.#capture(e.pointerId);
this.onActivate(this);
if (!this.laidOutWidth && this.el.clientWidth) this.layout();
if (!this.rect || this.rectEpoch !== rectEpoch) {
this.rect = this.canvas.getBoundingClientRect();
this.rectEpoch = rectEpoch;
}
this.#clearHover();
if (tools.tool === "space" && !this.figure && !erases(e)) {
const y0 = this.#point(e)[1];
this.active = { pointerId: e.pointerId, pointerType: e.pointerType, kind: "space", y0, dy: 0, travel: 0, moved: this.strokes.filter((s) => topOf(s) >= y0) };
this.#drawSpace(this.active);
return;
}
this.onInk({ type: "start" });
if (erases(e)) {
this.active = { pointerId: e.pointerId, pointerType: e.pointerType, kind: "erase", erased: [], last: this.#point(e) };
this.#repaint(this.#eraseAt(this.active.last));
} else {
const p = this.#point(e);
const stroke = { color: tools.color, size: tools.size, points: [p] };
this.active = { pointerId: e.pointerId, pointerType: e.pointerType, kind: "draw", stroke, pressure: p[2], hasPressure: isPen, holdAt: p, line: false, lastRawTime: -Infinity, t0: e.timeStamp };
this.lastPointerType = e.pointerType;
if (isTouch) fingerWrote = true;
this.strokes.push(stroke);
drawStroke(this.ctx, stroke, 0, false);
this.#requestPresenter();
this.#delegateTrail(e, stroke);
this.#armHold();
}
}
#move(e) {
const a = this.active;
if (!a) {
if (e.pointerType === "pen" && e.buttons !== 0) {
if (!penContact(e)) this.hoverPointer = e.pointerId;
else if (this.hoverPointer === e.pointerId) return this.#down(e);
}
return this.#hover(e);
}
if (a.pointerId !== e.pointerId) {
if (e.pointerType === "pen" && this.hoverPointer === e.pointerId && e.buttons !== 0 && penContact(e)) return this.#down(e);
return;
}
if (e.pointerType === "pen" && !penContact(e)) {
this.interrupt(); // tip lifted while a barrel button remains held
this.hoverPointer = e.pointerId;
return this.#hover(e);
}
e.preventDefault();
if (e.pointerType === "pen" && e.buttons !== 0 &&
((a.kind === "draw" && erases(e)) || (a.kind === "erase" && !erases(e)) || (a.kind === "space" && erases(e)))) {
if (a.kind === "draw") this.#finishStroke(false);
else if (a.kind === "erase") this.#finishErase();
else this.#dropSpace();
if (tools.tool === "space" && !erases(e)) return;
return this.#down(e);
}
if (a.kind === "pan") {
this.scroller.scrollBy(0, a.lastY - e.clientY);
a.lastY = e.clientY;
a.dyMax = Math.max(a.dyMax ?? 0, Math.abs(e.clientY - a.y0));
return;
}
if (a.kind === "space") {
const y = this.#point(e)[1];
a.travel = Math.max(a.travel, Math.abs(y - a.y0));
const lines = Math.round(Math.max(0, y - a.y0) / LINE_GAP);
const dy = Math.min(lines, Math.floor((MAX_HEIGHT - this.height) / LINE_GAP)) * LINE_GAP;
if (dy !== a.dy) {
a.dy = dy;
this.#drawSpace(a);
}
return;
}
if (a.kind === "draw" && a.line) {
const [start] = a.stroke.points;
a.stroke.points = [start, lineEnd(start, [...this.#point(e).slice(0, 2), start[2]])];
this.#drawLine(a);
return;
}
const events = e.getCoalescedEvents?.() ?? [];
if (a.kind === "erase") {
let dirty = null;
for (const ev of events.length ? events : [e]) {
const p = this.#point(ev);
dirty = unionBoxes(dirty, this.#eraseAlong(a.last, p));
a.last = p;
}
// Hit-test every sample, but paint overlapping eraser patches just once per frame.
if (dirty) {
a.dirty = unionBoxes(a.dirty, dirty);
if (a.frame == null) a.frame = requestAnimationFrame(() => {
a.frame = null;
this.#repaint(a.dirty);
a.dirty = null;
});
}
return;
}
const fast = Boolean(this.calm?.());
this.#appendDrawEvents(a, events.length ? events : [e], fast, false);
this.#drawPrediction(a.stroke, fast ? [] : (e.getPredictedEvents?.() ?? []));
this.#delegateTrail(e, a.stroke);
}
#rawMove(e) {
const a = this.active;
if (!a || a.kind !== "draw" || a.line || a.pointerId !== e.pointerId) return;
if (e.pointerType === "pen" && (!penContact(e) || erases(e))) return;
const events = e.getCoalescedEvents?.() ?? [];
const fast = Boolean(this.calm?.());
this.#appendDrawEvents(a, events.length ? events : [e], fast, true);
}
#appendDrawEvents(a, events, fast, isRaw) {
const pts = a.stroke.points;
const batchStart = pts.length;
let moved = false;
for (const ev of events) {
const ts = typeof ev.timeStamp === "number" ? ev.timeStamp : NaN;
if (!isRaw && Number.isFinite(ts) && ts <= a.lastRawTime) continue;
if (isRaw && Number.isFinite(ts) && ts > a.lastRawTime) a.lastRawTime = ts;
const p = this.#point(ev);
p[2] = round2(a.pressure * 0.6 + p[2] * 0.4);
a.pressure = p[2];
const last = pts[pts.length - 1];
if (Math.hypot(p[0] - last[0], p[1] - last[1]) < MIN_POINT_DISTANCE) continue;
pts.push(p);
if (!fast) drawStroke(this.ctx, a.stroke, pts.length - 1, false);
if (Math.hypot(p[0] - a.holdAt[0], p[1] - a.holdAt[1]) > HOLD_RADIUS) {
a.holdAt = p;
moved = true;
}
}
if (fast && pts.length > batchStart) drawFastBatch(this.ctx, a.stroke, batchStart);
if (moved) this.#armHold();
}
#drawLine(a) {
const { canvas, ctx } = this;
if (a.under?.width !== canvas.width || a.under?.height !== canvas.height) {
a.under = document.createElement("canvas");
a.under.width = canvas.width;
a.under.height = canvas.height;
const under = a.under.getContext("2d");
under.setTransform(ctx.getTransform());
for (const s of this.strokes) if (s !== a.stroke) drawStroke(under, s, 0, true);
}
ctx.save();
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.clearRect(0, 0, canvas.width, canvas.height);
ctx.drawImage(a.under, 0, 0);
ctx.restore();
drawStroke(ctx, a.stroke, 0, true);
}
#armHold() {
clearTimeout(this.holdTimer);
this.holdTimer = setTimeout(() => this.#straighten(), HOLD_MS);
}
#straighten() {
const a = this.active;
if (!a || a.kind !== "draw" || a.line) return;
const line = straightLine(a.stroke);
if (!line) return;
const pressure = round2(a.stroke.points.reduce((n, p) => n + p[2], 0) / a.stroke.points.length);
a.stroke.points = line.map(([x, y]) => [x, y, pressure]);
a.line = true;
this.#clearPrediction();
this.#drawLine(a);
navigator.vibrate?.(8);
window.dispatchEvent(new CustomEvent("scholar:straightened", { detail: { pad: this } }));
}
#requestPresenter() {
if (this.presenter !== undefined) return;
this.presenter = null;
if (this.calm?.() || isEmbeddedFrame()) return;
navigator.ink
?.requestPresenter({ presentationArea: this.canvas })
.then((presenter) => { if (!this.destroyed) this.presenter = presenter; })
.catch(() => {});
}
#delegateTrail(e, stroke) {
if (!this.presenter || this.calm?.() || isEmbeddedFrame()) return;
const last = stroke.points[stroke.points.length - 1];
try {
this.presenter.updateInkTrailStartPoint(e, {
color: stroke.color,
diameter: Math.max(1, widthAt(stroke.size, last[2]) * this.scale),
});
} catch {
this.presenter = null;
}
}
#drawPrediction(stroke, predicted) {
if (!predicted.length) {
if (!this.predictCanvas.hidden) this.#clearPrediction();
return;
}
this.#clearPrediction();
this.predictCanvas.hidden = false;
this.#ensurePredictCanvas();
const last = stroke.points[stroke.points.length - 1];
const ghost = { color: stroke.color, size: stroke.size, points: [last] };
for (const ev of predicted) ghost.points.push([...this.#point(ev).slice(0, 2), last[2]]);
drawStroke(this.predictCtx, ghost, 0, true);
}
#clearPrediction() {
if (!this.predictCanvas.hidden) {
const { predictCtx: ctx, predictCanvas: c } = this;
ctx.save();
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.clearRect(0, 0, c.width, c.height);
ctx.restore();
this.predictCanvas.hidden = true;
c.width = 0;
c.height = 0;
}
this.hoverAt = null;
}
#hover(e) {
if (this.calm?.()) return;
if (e.pointerType !== "pen" || this.readOnly || (e.buttons & 1) !== 0) return;
this.#clearHover();
this.predictCanvas.hidden = false;
this.#ensurePredictCanvas();
this.rect = this.canvas.getBoundingClientRect();
const [x, y] = this.#point(e);
const ctx = this.predictCtx;
ctx.beginPath();
if (tools.tool === "space" && !this.figure && !erases(e)) {
ctx.moveTo(0, y);
ctx.lineTo(this.paperWidth, y);
ctx.lineWidth = 2 / this.scale;
ctx.strokeStyle = ROOM_LINE;
ctx.setLineDash([8 / this.scale, 6 / this.scale]);
ctx.stroke();
ctx.setLineDash([]);
this.hoverAt = [this.paperWidth / 2, y, this.paperWidth / 2 + 4 / this.scale];
} else if (erases(e)) {
ctx.arc(x, y, ERASER_RADIUS, 0, Math.PI * 2);
ctx.lineWidth = 1.5 / this.scale; // 1.5 css px at any zoom
ctx.strokeStyle = HOVER_ERASER;
ctx.stroke();
this.hoverAt = [x, y, ERASER_RADIUS + 2 / this.scale];
} else {
const r = widthAt(tools.size, 0.5) / 2; // a medium press, as Apple suggests for a range
ctx.arc(x, y, r, 0, Math.PI * 2);
ctx.fillStyle = tools.color;
ctx.fill();
this.hoverAt = [x, y, r + 2 / this.scale];
}
}
#clearHover() {
if (!this.hoverAt) return;
const [x, y, r] = this.hoverAt;
this.predictCtx.clearRect(x - r, y - r, 2 * r, 2 * r);
this.hoverAt = null;
this.predictCanvas.hidden = true;
}
#up(e) {
this.pointerDownPending = false;
clearTimeout(this.pointerDownTimer);
if (this.hoverPointer === e.pointerId) this.hoverPointer = null;
if (e.pointerType === "pen") {
penDown = false;
lastPenActivity = performance.now();
}
const tap = this.typeTap;
if (tap && tap.pointerId === e.pointerId) {
this.typeTap = null;
if (e.type === "pointerup" && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12) {
this.rect = this.canvas.getBoundingClientRect();
this.rectEpoch = rectEpoch;
this.onActivate(this);
this.#openEditor(this.#point(e));
}
return;
}
const a = this.active;
if (!a || a.pointerId !== e.pointerId) return;
if (e.pointerId >= 0) try { this.canvas.releasePointerCapture(e.pointerId); } catch {}
if (a.kind === "draw") {
// A fast pen flick can go straight from down to up between display frames.
// Only a real release has a useful endpoint. Leave snapped lines alone.
if (e.type === "pointerup" && a.pointerType === "pen" && !a.line) {
this.#appendDrawEvents(a, [e], Boolean(this.calm?.()), false);
}
this.#finishStroke();
}
else if (a.kind === "erase") this.#finishErase();
else if (a.kind === "space") this.#finishSpace();
else {
this.active = null;
const dx = e.clientX - a.x0;
// A quick sideways finger flick, as on an e-reader: the page decides whether it turns a question.
const dy = Math.max(a.dyMax ?? 0, Math.abs(e.clientY - a.y0));
if (a.kind === "pan" && !a.multi && e.type === "pointerup" && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > 2 * dy && e.timeStamp - a.t0 < SWIPE_MS) {
this.el.dispatchEvent(new CustomEvent("scholar:swipe", { bubbles: true, detail: { forward: dx < 0, startedAt: a.t0 } }));
}
}
}
#cancel(e) {
this.pointerDownPending = false;
clearTimeout(this.pointerDownTimer);
if (e.pointerType === "pen") {
penDown = false;
lastPenActivity = performance.now();
}
const a = this.active;
if (e.pointerId >= 0) try { this.canvas.releasePointerCapture(e.pointerId); } catch {}
if (a?.kind === "space" && a.pointerId === e.pointerId) return this.#dropSpace();
if (!a || a.pointerId !== e.pointerId || a.kind !== "draw") return this.#up(e);
if (e.pointerType !== "touch") return this.#finishStroke(false);
this.active = null;
clearTimeout(this.holdTimer);
this.#clearPrediction();
const at = this.strokes.lastIndexOf(a.stroke);
if (at >= 0) this.strokes.splice(at, 1);
this.#repaint(boundsOf(a.stroke));
}
#drawSpace(a) {
const { ctx } = this;
ctx.save();
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
ctx.restore();
const moved = new Set(a.moved);
for (const s of this.strokes) if (!moved.has(s)) drawStroke(ctx, s, 0, true);
ctx.save();
ctx.translate(0, a.dy);
for (const s of a.moved) drawStroke(ctx, s, 0, true);
ctx.restore();
this.#clearPrediction();
this.predictCanvas.hidden = false;
this.#ensurePredictCanvas();
const p = this.predictCtx;
p.fillStyle = ROOM_BAND;
p.fillRect(0, a.y0, this.paperWidth, a.dy);
p.strokeStyle = ROOM_LINE;
p.lineWidth = 2 / this.scale;
p.setLineDash([8 / this.scale, 6 / this.scale]);
p.beginPath();
p.moveTo(0, a.y0);
p.lineTo(this.paperWidth, a.y0);
p.stroke();
p.setLineDash([]);
}
#finishSpace() {
const a = this.active;
this.active = null;
this.#clearPrediction();
const tap = a.travel < LINE_GAP / 2;
const dy = a.dy || (tap ? Math.min(LINE_GAP, Math.floor((MAX_HEIGHT - this.height) / LINE_GAP) * LINE_GAP) : 0);
if (!dy) return this.redraw();
tools.tool = "pen";
this.onInk({ type: "room" });
const marks = this.marks.filter((m) => m.y >= a.y0);
this.#do({ type: "room", strokes: a.moved, marks, dy, from: this.height, to: this.height + dy });
}
#dropSpace() {
this.active = null;
this.#clearPrediction();
this.redraw();
}
#finishErase() {
const a = this.active;
this.active = null;
if (a.frame != null) {
cancelAnimationFrame(a.frame);
this.#repaint(a.dirty);
}
if (!a.erased.length) return;
this.onInk({ type: "erase", count: a.erased.length });
this.undoStack.push({ type: "erase", erased: a.erased });
this.redoStack = [];
this.onChange();
}
#capture(pointerId) {
try {
this.canvas.setPointerCapture(pointerId);
} catch {
}
}
#finishStroke(allowScratchOut = true) {
const { stroke, line } = this.active;
this.active = null;
clearTimeout(this.holdTimer);
this.#clearPrediction();
this.redoStack = [];
const targets = allowScratchOut && tools.scratchOut && stroke.points.length >= 4 ? scratchOutTargets(stroke, this.strokes.slice(0, -1)) : null;
if (targets) {
this.strokes.pop();
const erased = [];
for (const index of targets.sort((a, b) => b - a)) {
erased.push({ index, stroke: this.strokes[index] });
this.strokes.splice(index, 1);
}
const action = { type: "erase", erased };
this.undoStack.push(action);
this.onInk({ type: "erase", count: erased.length });
window.dispatchEvent(new CustomEvent("scholar:scratch-out", { detail: { pad: this, count: erased.length, action } }));
this.#repaint(unionOf([stroke, ...erased.map((x) => x.stroke)])); // the scribble and the ink it took away
} else {
this.onInk({ type: "add" });
const grow = this.#growFor(stroke);
this.undoStack.push(grow ? { type: "add", stroke, grow } : { type: "add", stroke });
if (grow) {
this.height = grow.to;
this.layout(); // a new size redraws everything anyway
} else if (!line && !(this.calm?.() && stroke.points.length > 1)) {
drawTail(this.ctx, stroke);
}
if (tools.tool === "symbol" && this.onSymbol) this.#queueSymbol(stroke);
if (this.lastPointerType === "mouse" && tools.tool === "pen") {
const { w, h } = bounds(stroke.points);
if (w < 4 && h < 4) {
dotPad = this;
this.lastDot = { stroke, at: performance.now() };
}
}
}
this.onChange();
}
// Typing right after a mouse click: the dot the click left becomes a typing box that starts with the key.
typeFromDot(key) {
const dot = this.lastDot;
this.lastDot = null;
if (!dot || this.readOnly || !this.strokes.includes(dot.stroke)) return false;
this.swapItems([dot.stroke], []);
tools.tool = "type";
window.dispatchEvent(new CustomEvent("pen:tool-changed"));
this.#openEditor(dot.stroke.points[0].slice(0, 2));
const ta = this.editor?.ta;
if (!ta) return false;
if (!document.execCommand?.("insertText", false, key)) {
ta.setRangeText(key, ta.selectionStart, ta.selectionEnd, "end");
ta.dispatchEvent(new Event("input"));
}
return true;
}
// Aa from the keyboard: a typing box on the first free line under what is there.
typeBelow() {
if (this.readOnly || this.destroyed) return;
const bottom = Math.max(this.strokes.length ? unionOf(this.strokes)[3] : 0, this.band?.height ?? 0);
this.#openEditor([24, Math.max(bottom + LINE_GAP * 0.5, LINE_GAP + 1)]);
}
#growFor(stroke) {
if (this.height >= MAX_HEIGHT) return null;
if (this.figure && this.height <= this.figure.height) return null;
const bottom = stroke.points.reduce((y, p) => Math.max(y, p[1]), -Infinity) + stroke.size;
const visibleH = Math.max(this.height, this.viewHeight || 0);
if (bottom >= visibleH - Math.min(GROW_MARGIN, visibleH / 4)) {
return { from: this.height, to: Math.min(Math.max(this.height, visibleH) + SPACE_UNITS, MAX_HEIGHT) };
}
if (bottom > this.height - LINE_GAP) {
const needed = Math.min(MAX_HEIGHT, Math.ceil((bottom + LINE_GAP) / LINE_GAP) * LINE_GAP);
if (needed > this.height) return { from: this.height, to: needed };
}
return null;
}
#point(e) {
const rect = (this.rect ??= this.canvas.getBoundingClientRect());
const x = (e.clientX - rect.left) / this.scale;
const y = (e.clientY - rect.top) / this.scale;
const pressure = e.pointerType === "pen" && e.pressure > 0 ? e.pressure : 0.5;
return [round1(x), round1(y), round2(pressure)];
}
#eraseAlong(from, to) {
const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / (ERASER_RADIUS / 2)));
let dirty = null;
for (let i = 1; i <= steps; i++) {
const t = i / steps;
dirty = unionBoxes(dirty, this.#eraseAt([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]));
}
return dirty;
}
// Takes the strokes under the eraser and returns the box they covered (null when none), for the caller to repaint once.
#eraseAt([x, y]) {
let dirty = null;
for (let i = this.strokes.length - 1; i >= 0; i--) {
const s = this.strokes[i];
const b = boundsOf(s);
if (x < b[0] - ERASER_RADIUS || x > b[2] + ERASER_RADIUS || y < b[1] - ERASER_RADIUS || y > b[3] + ERASER_RADIUS) continue;
if (strokeHits(s, x, y, ERASER_RADIUS + s.size / 2)) {
this.active.erased.push({ index: i, stroke: s });
this.strokes.splice(i, 1);
dirty = unionBoxes(dirty, b);
}
}
return dirty;
}
// Replaces items with others as one undoable step: ink converted to a symbol, one symbol for another, an edited text.
swapItems(removed, added) {
if (this.readOnly || this.destroyed) return null;
const erased = removed.map((stroke) => ({ index: this.strokes.indexOf(stroke), stroke })).filter((e) => e.index >= 0).sort((a, b) => a.index - b.index);
if (!erased.length && !added.length) return null;
const grow = added.map((s) => this.#growFor(s)).filter(Boolean).sort((a, b) => b.to - a.to)[0];
const action = { type: "swap", erased, added, ...(grow ? { grow } : {}) };
this.onInk({ type: "add" });
this.#do(action);
return action;
}
// Strokes drawn with the symbols tool gather into a group until the pen pauses or moves away, then become one symbol.
#queueSymbol(stroke) {
const g = this.symbolGroup;
if (g) {
clearTimeout(g.timer);
const gb = unionOf(g.strokes);
const b = boundsOf(stroke);
const reach = Math.max(LINE_GAP * 0.6, Math.max(gb[2] - gb[0], gb[3] - gb[1]) * 0.6);
if (b[0] > gb[2] + reach || b[2] < gb[0] - reach || b[1] > gb[3] + reach || b[3] < gb[1] - reach) this.flushSymbol();
}
this.symbolGroup ??= { strokes: [], timer: 0 };
this.symbolGroup.strokes.push(stroke);
this.symbolGroup.timer = setTimeout(() => this.flushSymbol(), this.lastPointerType === "mouse" ? SYMBOL_PAUSE_MS * 1.6 : SYMBOL_PAUSE_MS);
}
flushSymbol() {
const g = this.symbolGroup;
this.symbolGroup = null;
if (!g) return;
clearTimeout(g.timer);
const live = g.strokes.filter((s) => this.strokes.includes(s));
const box = live.length ? unionOf(live) : null;
if (box && box[2] - box[0] < 14 && box[3] - box[1] < 14) return; // a click or a dot stays ink
if (live.length && !this.destroyed && !this.readOnly) this.onSymbol?.(this, live);
}
// The typing box: a textarea laid exactly over the item's place on the paper, in the same hand-lettered type,
// so what you type sits on the lines like handwriting. It becomes a text item again when you leave it.
#openEditor(at) {
this.#closeEditor();
if (this.readOnly || this.destroyed) return;
const hit = this.strokes.findLast((s) => isText(s) && strokeHits(s, at[0], at[1], 6));
const item = hit ?? this.#newText(at);
const ta = document.createElement("textarea");
ta.className = "pen-type";
ta.setAttribute("aria-label", "Type here");
ta.spellcheck = true;
ta.value = item.text;
this.editor = { ta, item, hit };
this.editing = hit ?? null;
if (hit) this.#repaint(boundsOf(hit));
ta.addEventListener("input", (e) => {
typing.transform?.(ta, e);
this.#placeEditor();
});
ta.addEventListener("keydown", (e) => {
if (e.key !== "Escape") return;
e.preventDefault();
e.stopPropagation();
this.#closeEditor();
});
ta.addEventListener("blur", () => {
if (this.editor?.ta === ta && !this.editor.held) this.#closeEditor();
});
this.el.append(ta);
this.#placeEditor();
typing.opened?.(this, ta);
ta.focus({ preventScroll: true });
ta.setSelectionRange(ta.value.length, ta.value.length);
}
// Keeps the typing box open while focus visits a helper, such as the symbol drawing square.
holdEditor(held) {
if (this.editor) this.editor.held = held;
}
get typingBox() {
return this.editor?.ta ?? null;
}
#newText([x, y]) {
const lined = !this.figure && this.paper !== "blank";
const right = this.paperWidth || PAPER_WIDTH;
const x0 = Math.max(4, Math.min(x - 2, right - 160));
// On lined paper the words sit on the line below the tap, as handwriting does.
const baseline = lined ? Math.max(2, Math.ceil(y / LINE_GAP)) * LINE_GAP - 5 : y + TYPE_FONT * 0.35;
return makeText({ x: x0, baseline, lh: lined ? LINE_GAP : undefined, w: right - x0 - 12, color: tools.color });
}
#placeEditor() {
const ed = this.editor;
if (!ed) return;
const { ta, item } = ed;
const k = this.scale;
const [x0, y0] = item.points[0];
ta.style.left = `${x0 * k}px`;
ta.style.top = `${y0 * k + (this.barClear ?? 0)}px`;
ta.style.width = `${item.w * k}px`;
ta.style.font = `${item.font * k}px/${item.lh * k}px ${HAND_FONT}`;
ta.style.color = item.color;
ta.style.height = "0px";
const cssH = Math.max(item.lh * k, ta.scrollHeight);
ta.style.height = `${cssH}px`;
// Typing near the bottom adds paper, as writing there does.
const need = y0 + cssH / k + LINE_GAP;
if (need > this.height && this.height < MAX_HEIGHT && !(this.figure && this.height <= this.figure.height)) {
this.height = Math.min(MAX_HEIGHT, Math.ceil((need + LINE_GAP) / LINE_GAP) * LINE_GAP);
this.layout();
}
}
#closeEditor() {
const ed = this.editor;
if (!ed) return;
this.editor = null;
this.editing = null;
typing.closed?.(this, ed.ta);
ed.ta.remove();
const text = ed.ta.value.replace(/\s+$/, "");
const { hit, item } = ed;
if (!hit) {
if (text) this.swapItems([], [fitText({ ...item, text })]);
return;
}
if (text === hit.text) return this.#repaint(boundsOf(hit));
this.swapItems([hit], text ? [fitText({ ...hit, text, latex: undefined, points: hit.points.map((p) => p.slice()) })] : []);
}
setMarks(marks) {
if (this.destroyed) return;
this.marks = marks ?? [];
const hNow = Math.max(this.height, this.viewHeight || 0);
this.marksHeight = hNow;
this.marksLayer.replaceChildren(...this.marks.flatMap((m) => renderMark(m, hNow, this.paperWidth || PAPER_WIDTH)));
placeNotes(this.marksLayer);
this.notesObserver ??= new ResizeObserver(() => placeNotes(this.marksLayer));
this.notesObserver.disconnect();
for (const note of this.marksLayer.querySelectorAll(".mark-note")) this.notesObserver.observe(note);
if (this.marks.length) {
this.marksLayer.removeAttribute("aria-hidden");
this.marksLayer.setAttribute("role", "img");
this.marksLayer.setAttribute("aria-label", describeMarks(this.marks));
} else {
this.marksLayer.removeAttribute("role");
this.marksLayer.removeAttribute("aria-label");
this.marksLayer.setAttribute("aria-hidden", "true");
}
}
#setFigure(svgMarkup) {
const markup = withViewBox(svgMarkup);
const img = document.createElement("img");
img.className = "figure-bg";
img.alt = "";
img.draggable = false;
img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
const height = Math.max(50, Math.round(PAPER_WIDTH * svgAspect(markup)));
this.figure = { img, height };
this.height = Math.max(this.height, height);
this.el.classList.add("has-figure");
this.el.prepend(img);
}
// The problem printed at the top of the paper (<pen-input problem>): it scrolls and exports with the ink, and the paper goes on below it.
#setBand(fig) {
this.band?.img.remove();
this.band = null;
if (fig) {
const img = document.createElement("img");
img.className = "figure-bg problem-bg";
img.alt = "";
img.draggable = false;
img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fig.svg)}`;
this.band = { img, height: fig.height, svg: fig.svg, text: fig.text, boxes: fig.boxes };
this.el.prepend(img);
}
this.el.classList.toggle("has-problem", Boolean(this.band));
}
setProblem(fig) {
if (this.destroyed) return;
const before = this.band?.height ?? 0;
this.#setBand(fig);
this.height = Math.min(MAX_HEIGHT, Math.max(100, this.height + (this.band?.height ?? 0) - before));
this.layout();
}
toJSON() {
return { height: this.height, strokes: this.strokes };
}
whenReady() {
const img = (this.figure ?? this.band)?.img;
return !img || (img.complete && img.naturalWidth) ? Promise.resolve() : img.decode?.().catch(() => {}) ?? Promise.resolve();
}
toPNG() {
if (this.isEmpty) return null;
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
const backdrop = this.figure ?? this.band;
if (backdrop) {
[minX, minY, maxX, maxY] = [0, 0, PAPER_WIDTH, backdrop.height];
}
for (const s of this.strokes) {
for (const [x, y] of s.points) {
minX = Math.min(minX, x - s.size);
minY = Math.min(minY, y - s.size);
maxX = Math.max(maxX, x + s.size);
maxY = Math.max(maxY, y + s.size);
}
}
const pad = 30;
const boundW = Math.max(PAPER_WIDTH, this.paperWidth || PAPER_WIDTH);
const boundH = Math.max(this.height, this.viewHeight || this.height);
minX = Math.max(0, minX - pad);
minY = Math.max(0, minY - pad);
maxX = Math.min(boundW, maxX + pad);
maxY = Math.min(boundH, maxY + pad);
const w = Math.max(80, maxX - minX);
const h = Math.max(80, maxY - minY);
const scale = exportScale(w, h);
const render = (withFigure) => {
const canvas = document.createElement("canvas");
canvas.width = Math.round(w * scale);
canvas.height = Math.round(h * scale);
const ctx = canvas.getContext("2d");
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.fillStyle = "#ffffff";
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.setTransform(scale, 0, 0, scale, -minX * scale, -minY * scale);
drawPaper(ctx, this.paper, minX, minY, minX + w, minY + h);
const { img, height } = backdrop ?? {};
if (withFigure && img?.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, PAPER_WIDTH, height);
for (const s of this.strokes) drawStroke(ctx, s, 0, true);
const png = canvas.toDataURL("image/png");
if (png === "data:,") throw new Error("The handwriting image could not be exported");
return png;
};
let png;
let figureOmitted = Boolean(backdrop && !(backdrop.img.complete && backdrop.img.naturalWidth));
try {
png = render(true);
} catch {
png = render(false); // a browser that treats the SVG as tainting the canvas
figureOmitted = Boolean(backdrop);
}
const r = (n) => Math.round(n * 10) / 10;
return { png, box: [r(minX), r(minY), r(w), r(h)], ...(figureOmitted && { figureOmitted: true }) };
}
}
function svgAspect(markup) {
const vb = /viewBox\s*=\s*["']\s*(-?[\d.]+)[\s,]+(-?[\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(markup);
if (vb && Number(vb[3]) > 0 && Number(vb[4]) > 0) return Number(vb[4]) / Number(vb[3]);
const size = svgSize(markup);
return size ? size.h / size.w : 0.75;
}
function svgSize(markup) {
const tag = /<svg\b[^>]*>/i.exec(markup)?.[0] ?? "";
const w = Number(/\swidth\s*=\s*["']?([\d.]+)/i.exec(tag)?.[1]);
const h = Number(/\sheight\s*=\s*["']?([\d.]+)/i.exec(tag)?.[1]);
return w > 0 && h > 0 ? { w, h } : null;
}
function withViewBox(markup) {
let out = markup;
if (!/\bxmlns\s*=/i.test(out)) out = out.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
if (/viewBox\s*=/i.test(out)) return out;
const size = svgSize(out);
return size ? out.replace(/<svg\b/i, `<svg viewBox="0 0 ${size.w} ${size.h}"`) : out;
}
function svg(tag, attrs, ...children) {
const el = document.createElementNS(SVG_NS, tag);
for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
el.append(...children.filter((c) => c !== undefined && c !== null && c !== ""));
return el;
}
function renderMark({ kind, x, y, w, h, note }, paperHeight, paperWidth = PAPER_WIDTH) {
const els = [];
const cx = x + w / 2;
const cy = y + h / 2;
if (kind === "tick") {
els.push(svg("path", { d: `M${x + w * 0.1} ${y + h * 0.55} L${x + w * 0.4} ${y + h * 0.9} L${x + w * 0.95} ${y + h * 0.05}` }));
} else if (kind === "cross") {
els.push(svg("path", { d: `M${x + w * 0.1} ${y + h * 0.1} L${x + w * 0.9} ${y + h * 0.9} M${x + w * 0.9} ${y + h * 0.12} L${x + w * 0.12} ${y + h * 0.88}` }));
} else if (kind === "circle") {
const pts = [];
for (let i = 0; i <= 48; i++) {
const a = -Math.PI * 0.6 + (i / 48) * Math.PI * 2.25;
const grow = 1 + 0.06 * (i / 48);
pts.push(`${(cx + Math.cos(a) * (w / 2 + 8) * grow).toFixed(1)} ${(cy + Math.sin(a) * (h / 2 + 8) * grow).toFixed(1)}`);
}
els.push(svg("path", { d: `M${pts.join(" L")}` }));
} else if (kind === "underline") {
const yb = y + h;
els.push(svg("path", { d: `M${x} ${yb} Q${x + w * 0.25} ${yb + 6} ${cx} ${yb} T${x + w} ${yb}` }));
} else if (kind === "question") {
els.push(svg("text", { x: cx, y: cy, class: "mark-q", "text-anchor": "middle", "dominant-baseline": "central", "font-size": Math.max(40, Math.min(w, h) * 0.8) }, "?"));
}
if (note) {
const left = Math.max(8, Math.min(x, paperWidth - 8 - NOTE_MIN_WIDTH));
const box = svg("foreignObject", { x: left, y: y + h + 14, width: paperWidth - 8 - left, height: NOTE_LINE });
box.dataset.below = String(y + h + 14);
box.dataset.above = String(y - 8);
box.dataset.paper = String(paperHeight);
const text = document.createElementNS(XHTML_NS, "div");
text.className = "mark-note";
text.textContent = note;
box.append(text);
els.push(box);
}
return els;
}
function placeNotes(layer) {
for (const box of layer.querySelectorAll("foreignObject")) {
const need = box.firstChild.offsetHeight; // in paper units: the HTML is laid out before the viewBox scales it
if (!need) continue;
const below = Number(box.dataset.below);
const above = Number(box.dataset.above);
const roomBelow = Number(box.dataset.paper) - below;
const up = need > roomBelow && above > roomBelow;
box.setAttribute("y", String(up ? Math.max(6, above - need) : below));
box.setAttribute("height", String(need));
}
}
const XHTML_NS = "http://www.w3.org/1999/xhtml";
const NOTE_LINE = 38; // paper units, as .marks .mark-note's line-height
const NOTE_MIN_WIDTH = 360; // a note near the right edge starts further left, to have room
const MARK_WORDS = { tick: "a tick", cross: "a cross", circle: "a circle", underline: "an underline", question: "a question mark" };
function describeMarks(marks) {
const items = [...marks].sort((a, b) => a.y - b.y || a.x - b.x).map((m) => `${MARK_WORDS[m.kind] ?? "a mark"}${m.note ? `: “${m.note}”` : ""}`);
return `Your tutor's marks: ${items.join("; ")}.`;
}
const topOf = (s) => s.points.reduce((y, p) => Math.min(y, p[1]), Infinity);
function moveDown(strokes, dy) {
for (const s of strokes) {
for (const p of s.points) p[1] = round1(p[1] + dy);
boxes.delete(s.points);
}
}
// A stroke's ink box in paper units, padded by its widest nib. Keyed by the points array (a straightened line gets a new one) and its length (a live stroke grows).
const boxes = new WeakMap();
function boundsOf(s) {
const pts = s.points;
const hit = boxes.get(pts);
if (hit && hit.n === pts.length) return hit.box;
let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
for (const [x, y] of pts) {
if (x < x0) x0 = x;
if (x > x1) x1 = x;
if (y < y0) y0 = y;
if (y > y1) y1 = y;
}
const r = widthAt(s.size, 1) / 2 + 2;
const box = [x0 - r, y0 - r, x1 + r, y1 + r];
boxes.set(pts, { n: pts.length, box });
return box;
}
const unionBoxes = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
const unionOf = (strokes) => strokes.reduce((box, s) => unionBoxes(box, boundsOf(s)), null);
const overlaps = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
// Typed words and converted symbols sit in the stroke list as text items: { text, font, lh, w, color, size, points }.
// Their two points are the corners of the box they fill, so bounds, making room, scratch-out, saving and export
// treat them like ink. font is the type size and lh the line height, both in paper units; w is the wrap width.
const HAND_FONT = '"Segoe Print", "Bradley Hand", "Noteworthy", "Comic Sans MS", cursive';
const TYPE_FONT = 30;
const isText = (s) => typeof s?.text === "string";
let measureCtx = null;
function measureFor(font) {
measureCtx ??= document.createElement("canvas").getContext("2d");
measureCtx.font = `${font}px ${HAND_FONT}`;
return measureCtx;
}
// Where a line's baseline falls in its line box, as CSS places it: half the leading, then the ascent.
function baselineOffset(s) {
const m = measureFor(s.font).measureText("Hg");
const ascent = m.fontBoundingBoxAscent ?? s.font * 0.9;
const descent = m.fontBoundingBoxDescent ?? s.font * 0.3;
return (s.lh - ascent - descent) / 2 + ascent;
}
// Wraps as the typing box does (pre-wrap): at spaces, and inside a word only when the word alone is too wide.
function textLines(s) {
const ctx = measureFor(s.font);
const fits = (t) => ctx.measureText(t.trimEnd()).width <= s.w;
const lines = [];
for (const para of s.text.split("\n")) {
let line = "";
for (let word of para.match(/[^ ]+ *| +/g) ?? []) {
if (line && !fits(line + word)) {
lines.push(line);
line = "";
}
while (!line && word.trim().length > 1 && !fits(word)) {
let cut = word.length - 1;
while (cut > 1 && !fits(word.slice(0, cut))) cut--;
lines.push(word.slice(0, cut));
word = word.slice(cut);
}
line += word;
}
lines.push(line);
}
return lines;
}
// Fits an item's box to its text. A new points array, so the bounds cache sees the change.
function fitText(s) {
const lines = textLines(s);
const ctx = measureFor(s.font);
const width = Math.max(8, ...lines.map((l) => ctx.measureText(l.trimEnd()).width));
const [x0, y0] = s.points[0];
s.points = [[x0, y0, 0.5], [round1(x0 + width), round1(y0 + lines.length * s.lh), 0.5]];
return s;
}
function makeText({ text = "", x, baseline, font = TYPE_FONT, lh = Math.round(font * 1.45), w = 400, color, latex }) {
const y0 = round1(Math.max(0, baseline - baselineOffset({ font, lh })));
return fitText({ text, font: round1(font), lh: round1(lh), w: round1(w), color, size: 1, ...(latex ? { latex } : {}), points: [[round1(x), y0, 0.5], [round1(x), y0, 0.5]] });
}
function drawText(ctx, s) {
const [x0, y0] = s.points[0];
const off = baselineOffset(s);
ctx.save();
ctx.fillStyle = s.color;
ctx.font = `${s.font}px ${HAND_FONT}`;
ctx.textBaseline = "alphabetic";
ctx.textAlign = "left";
textLines(s).forEach((line, i) => ctx.fillText(line, x0, y0 + i * s.lh + off));
ctx.restore();
}
// Typed text on a pad (or each item mapped by `as`, e.g. to LaTeX), in reading order: items on one line join with a space where a gap separates them.
function padText(strokes, as = (s) => s.text) {
const items = strokes.filter(isText).map((s) => ({ s, base: s.points[0][1] + baselineOffset(s) }));
items.sort((a, b) => a.base - b.base || a.s.points[0][0] - b.s.points[0][0]);
const rows = [];
for (const it of items) {
const row = rows.at(-1);
if (row && Math.abs(it.base - row[0].base) < Math.min(it.s.lh, row[0].s.lh) * 0.5) row.push(it);
else rows.push([it]);
}
return rows
.map((row) =>
row
.sort((a, b) => a.s.points[0][0] - b.s.points[0][0])
.map((it, i) => (i && it.s.points[0][0] - row[i - 1].s.points[1][0] > it.s.font * 0.25 ? " " : "") + as(it.s))
.join(""),
)
.join("\n")
.trim();
}
function paintStroke(ctx, s, fast) {
if (isText(s)) return drawText(ctx, s);
if (fast && s.points.length > 1) drawFastBatch(ctx, s, 1);
else drawStroke(ctx, s, 0, true);
}
function widthAt(size, pressure) {
return size * (0.35 + pressure * 1.3);
}
function drawStroke(ctx, s, from, complete) {
if (isText(s)) return drawText(ctx, s);
const pts = s.points;
ctx.strokeStyle = s.color;
ctx.fillStyle = s.color;
ctx.lineCap = "round";
ctx.lineJoin = "round";
if (pts.length === 1) {
const [x, y, p] = pts[0];
ctx.beginPath();
ctx.arc(x, y, widthAt(s.size, p) / 2, 0, Math.PI * 2);
ctx.fill();
return;
}
for (let i = Math.max(1, from); i < pts.length; i++) {
const p1 = pts[i - 1];
const p2 = pts[i];
const start = i === 1 ? p1 : mid(pts[i - 2], p1);
const end = mid(p1, p2);
ctx.lineWidth = widthAt(s.size, (p1[2] + p2[2]) / 2);
ctx.beginPath();
ctx.moveTo(start[0], start[1]);
ctx.quadraticCurveTo(p1[0], p1[1], end[0], end[1]);
ctx.stroke();
}
if (complete) drawTail(ctx, s);
}
function drawFastBatch(ctx, s, from) {
if (isText(s)) return;
const pts = s.points;
if (pts.length < 2 || from >= pts.length) return;
ctx.strokeStyle = s.color;
ctx.lineCap = "round";
ctx.lineJoin = "round";
ctx.lineWidth = widthAt(s.size, 0.55);
ctx.beginPath();
const prev = pts[Math.max(0, from - 1)];
ctx.moveTo(prev[0], prev[1]);
for (let i = Math.max(1, from); i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
ctx.stroke();
}
function drawTail(ctx, s) {
if (isText(s)) return;
const pts = s.points;
if (pts.length < 2) return;
const a = pts[pts.length - 2];
const b = pts[pts.length - 1];
const m = mid(a, b);
ctx.strokeStyle = s.color;
ctx.lineCap = "round";
ctx.lineWidth = widthAt(s.size, b[2]);
ctx.beginPath();
ctx.moveTo(m[0], m[1]);
ctx.lineTo(b[0], b[1]);
ctx.stroke();
}
function drawPaper(ctx, paper, x0, y0, x1, y1) {
if (paper === "blank") return;
ctx.save();
if (paper === "dots") {
ctx.fillStyle = "#cbd5e1";
for (let y = Math.ceil(y0 / LINE_GAP) * LINE_GAP; y <= y1; y += LINE_GAP) {
for (let x = Math.ceil(x0 / LINE_GAP) * LINE_GAP; x <= x1; x += LINE_GAP) {
ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
}
}
ctx.restore();
return;
}
ctx.strokeStyle = paper === "grid" ? "#e2e8f0" : "#dbe4ee";
ctx.lineWidth = 1;
ctx.beginPath();
for (let y = Math.ceil(y0 / LINE_GAP) * LINE_GAP; y <= y1; y += LINE_GAP) {
ctx.moveTo(x0, y);
ctx.lineTo(x1, y);
}
if (paper === "grid") {
for (let x = Math.ceil(x0 / LINE_GAP) * LINE_GAP; x <= x1; x += LINE_GAP) {
ctx.moveTo(x, y0);
ctx.lineTo(x, y1);
}
}
ctx.stroke();
ctx.restore();
}
function strokeHits(s, x, y, r) {
if (isText(s)) {
const b = boundsOf(s);
return x >= b[0] - r && x <= b[2] + r && y >= b[1] - r && y <= b[3] + r;
}
const pts = s.points;
if (pts.length === 1) return Math.hypot(pts[0][0] - x, pts[0][1] - y) <= r;
for (let i = 1; i < pts.length; i++) {
if (segmentDistance(x, y, pts[i - 1], pts[i]) <= r) return true;
}
return false;
}
function segmentDistance(px, py, [ax, ay], [bx, by]) {
const dx = bx - ax;
const dy = by - ay;
const len2 = dx * dx + dy * dy;
const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function mid(a, b) {
return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}
const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;
return { PAPER_WIDTH, tools, typing, destroyPads, fingersDraw, InkPad, describeMarks, isText, makeText, padText, drawStroke };
})();
