const __mod_problem = (() => {
const { PAPER_WIDTH } = __mod_ink;
const CELL = 50; // the paper's line and grid spacing: printed digits sit in its squares
const MARGIN = 30;
const FONT = "Georgia, 'Times New Roman', serif";
const TEXT_SIZE = 30;
const DIGIT_SIZE = 38;
const INK = "#111111";
const MAX_ROLLS = 200;
// vary="a=2..9; b=10..99 by 5; who=Ana|Ben; c=a*b; a != b": ranges, picks, values worked out from earlier ones, and rules every roll keeps.
const BINARY = {
"||": [1, (a, b) => a || b],
"&&": [2, (a, b) => a && b],
"==": [3, (a, b) => a === b],
"!=": [3, (a, b) => a !== b],
"<": [4, (a, b) => a < b],
"<=": [4, (a, b) => a <= b],
">": [4, (a, b) => a > b],
">=": [4, (a, b) => a >= b],
"+": [5, (a, b) => a + b],
"-": [5, (a, b) => a - b],
"*": [6, (a, b) => a * b],
"/": [6, (a, b) => a / b],
"%": [6, (a, b) => a % b],
"^": [7, (a, b) => a ** b],
};
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const FUNCS = {
abs: Math.abs,
floor: Math.floor,
ceil: Math.ceil,
sqrt: Math.sqrt,
min: Math.min,
max: Math.max,
round: (x, digits = 0) => Math.round(x * 10 ** digits) / 10 ** digits,
gcd,
lcm: (a, b) => Math.abs(a * b) / gcd(a, b),
};
const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_]\w*)|(\|\||&&|==|!=|<=|>=|[-+*/%^(),<>]))/y;
function tokenize(src) {
const text = src.replace(/−/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/");
const out = [];
TOKEN.lastIndex = 0;
while (TOKEN.lastIndex < text.length) {
const at = TOKEN.lastIndex;
const m = TOKEN.exec(text);
if (!m) {
if (/^\s*$/.test(text.slice(at))) break;
return null;
}
out.push(m[1] !== undefined ? { num: Number(m[1]) } : m[2] !== undefined ? { name: m[2] } : { op: m[3] });
}
return out;
}
// Parses an expression into a function of the values, or null when it isn't one. `names` collects the variables it reads.
function compile(src, names = new Set()) {
const tokens = tokenize(src);
if (!tokens?.length) return null;
let i = 0;
const peek = () => tokens[i];
const primary = () => {
const t = tokens[i++];
if (!t) throw new Error("end");
if (t.num !== undefined) return () => t.num;
if (t.op === "-") {
const inner = binary(BINARY["^"][0]); // -a^2 is -(a^2)
return (v) => -inner(v);
}
if (t.op === "(") {
const inner = binary(0);
if (tokens[i++]?.op !== ")") throw new Error(")");
return inner;
}
if (t.name !== undefined) {
if (peek()?.op === "(") {
const fn = FUNCS[t.name];
if (!Object.hasOwn(FUNCS, t.name)) throw new Error(t.name);
i++;
const args = [];
if (peek()?.op !== ")") {
do args.push(binary(0));
while (peek()?.op === "," && ++i);
}
if (tokens[i++]?.op !== ")") throw new Error(")");
return (v) => fn(...args.map((a) => a(v)));
}
names.add(t.name);
return (v) => {
if (!Object.hasOwn(v, t.name)) throw new Error(t.name);
return v[t.name];
};
}
throw new Error(String(t.op));
};
const binary = (minPrec) => {
let left = primary();
for (;;) {
const op = peek()?.op;
const entry = op && BINARY[op];
if (!entry || entry[0] < minPrec) return left;
i++;
const right = binary(op === "^" ? entry[0] : entry[0] + 1);
const l = left;
left = (v) => entry[1](l(v), right(v));
}
};
try {
const fn = binary(0);
return i === tokens.length ? fn : null;
} catch {
return null;
}
}
const RANGE = /^(-?\d+(?:\.\d+)?)\s*\.\.\s*(-?\d+(?:\.\d+)?)(?:\s+by\s+(\d+(?:\.\d+)?))?$/;
function parseVary(spec) {
const vars = [];
const rules = [];
for (const raw of String(spec ?? "").split(/\s*(?:;|\n|,(?=\s*[A-Za-z_]\w*\s*=(?!=)))\s*/)) {
const entry = raw.trim();
if (!entry) continue;
const def = /^([A-Za-z_]\w*)\s*=(?!=)\s*(.+)$/.exec(entry);
if (!def) {
const rule = compile(entry);
if (rule) rules.push(rule);
continue;
}
const [, name, body] = def;
const range = RANGE.exec(body);
if (range) {
const lo = Number(range[1]);
const hi = Number(range[2]);
const step = Number(range[3] ?? 1) || 1;
vars.push({ name, range: [Math.min(lo, hi), Math.max(lo, hi), step] });
} else if (body.includes("|") && !body.includes("||")) {
vars.push({ name, pick: body.split("|").map((s) => s.trim()).filter(Boolean).map((s) => (/^-?\d+(?:\.\d+)?$/.test(s) ? Number(s) : s)) });
} else {
const calc = compile(body);
if (calc) vars.push({ name, calc });
}
}
return { vars, rules };
}
function rollOnce({ vars }, random) {
const values = {};
for (const v of vars) {
if (v.range) {
const [lo, hi, step] = v.range;
const count = Math.floor((hi - lo) / step + 1e-9) + 1;
values[v.name] = tidy(lo + Math.floor(random() * count) * step);
} else if (v.pick) {
values[v.name] = v.pick.length ? v.pick[Math.floor(random() * v.pick.length)] : "";
} else {
try {
values[v.name] = tidy(v.calc(values));
} catch {
values[v.name] = NaN;
}
}
}
return values;
}
const finite = (values) => Object.values(values).every((x) => typeof x === "string" || Number.isFinite(x));
function rollVary(parsed, random = Math.random) {
let values = {};
for (let n = 0; n < MAX_ROLLS; n++) {
values = rollOnce(parsed, random);
let ok = finite(values);
for (const rule of parsed.rules) {
if (!ok) break;
try {
ok = Boolean(rule(values));
} catch {
ok = false;
}
}
if (ok) return values;
}
return values;
}
const tidy = (x) => (typeof x === "number" && Number.isFinite(x) ? Number(x.toFixed(6)) : x);
const show = (x) => (typeof x === "number" ? String(tidy(x)) : String(x));
// Fills each {expression} that reads at least one of `values`; any other braces (TeX, set notation) stay as written.
function fillTemplate(text, values) {
if (!text || !text.includes("{")) return text;
return text.replace(/\{([^{}]+)\}/g, (whole, expr) => {
const names = new Set();
const fn = compile(expr, names);
if (!fn || !names.size || ![...names].every((n) => Object.hasOwn(values, n))) return whole;
try {
return show(fn(values));
} catch {
return whole;
}
});
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Widths from a fixed table, not the device's fonts: a Boox without Georgia must wrap a problem onto the same lines as the teacher's computer, or saved ink lands a line off.
const NARROW = /[ilj.,;:!|'()[\]ft\s]/;
const WIDE = /[MWmw@%—]/;
function textWidth(s) {
let em = 0;
for (const ch of s) {
const code = ch.codePointAt(0);
em += NARROW.test(ch) ? 0.3 : WIDE.test(ch) ? 0.86 : /[A-ZΑ-Ω]/.test(ch) ? 0.68 : code >= 0x2e80 ? 1 : code >= 0x2190 ? 0.86 : 0.52;
}
return em * TEXT_SIZE * 1.07;
}
// A word wider than the line (CJK has no spaces, nor does "12345678+87654321=") breaks between characters.
function splitLong(word, width) {
if (textWidth(word) <= width) return [word];
const parts = [];
let cur = "";
for (const ch of word) {
if (cur && textWidth(cur + ch) > width) {
parts.push(cur);
cur = ch;
} else cur += ch;
}
parts.push(cur);
return parts;
}
function wrap(line, width) {
const out = [];
let cur = "";
for (const word of line.split(/\s+/).filter(Boolean).flatMap((w) => splitLong(w, width))) {
const next = cur ? `${cur} ${word}` : word;
if (cur && textWidth(next) > width) {
out.push(cur);
cur = word;
} else cur = next;
}
out.push(cur);
return out;
}
const svgDoc = (height, room, body) => {
const h = height + room;
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAPER_WIDTH} ${h}" width="${PAPER_WIDTH}" height="${h}">${body}</svg>`;
};
const cellText = (ch, col, row) =>
`<text x="${(col + 0.5) * CELL}" y="${(row + 1) * CELL - 12}" text-anchor="middle" font-family="${FONT}" font-size="${DIGIT_SIZE}" fill="${INK}">${esc(ch)}</text>`;
const rule = (x0, x1, y) => `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
const SUPER = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "+": "⁺", "-": "⁻", "−": "⁻", "(": "⁽", ")": "⁾", n: "ⁿ", x: "ˣ", i: "ⁱ" };
const SUB = { 0: "₀", 1: "₁", 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇", 8: "₈", 9: "₉", n: "ₙ", x: "ₓ", i: "ᵢ" };
const lift = (s, map) => ([...s].every((c) => Object.hasOwn(map, c)) ? [...s].map((c) => map[c]).join("") : null);
// Plain-text maths as it would be printed: x^2 → x², a_1 → a₁, sqrt → √, <= → ≤. Anything the small superscript set can't show stays as typed.
function printable(text) {
return text
.replace(/\^\(([^()]{1,8})\)|\^([-+−]?(?:[0-9]{1,4}(?![0-9])|[nxi](?![A-Za-z0-9])))/g, (m, group, bare) => lift(group ?? bare, SUPER) ?? m)
.replace(/_([0-9]{1,3}(?![0-9])|[nxi](?![A-Za-z0-9]))/g, (m, s) => lift(s, SUB) ?? m)
.replace(/\bsqrt\b\s*/g, "√")
.replace(/<=/g, "≤")
.replace(/>=/g, "≥")
.replace(/!=/g, "≠");
}
function textLayout(src, room) {
src = printable(src);
const lines = src.split(/\r?\n|\\n/).flatMap((l) => wrap(l.trim(), PAPER_WIDTH - 2 * MARGIN));
const body = lines
.map((l, i) => `<text x="${MARGIN}" y="${(i + 2) * CELL - 13}" font-family="${FONT}" font-size="${TEXT_SIZE}" fill="${INK}">${esc(l)}</text>`)
.join("");
const height = (lines.length + 1) * CELL + 6; // the top line stays clear of the pad's corner buttons
const boxes = lines.map((l, i) => [MARGIN, (i + 2) * CELL - 13 - TEXT_SIZE * 0.8, MARGIN + textWidth(l), (i + 2) * CELL - 5]);
return { svg: svgDoc(height, room, body), height, text: lines.join(" "), boxes };
}
const NUMBER = "\\d+(?:\\.\\d+)?";
const OPS = { "+": "+", "-": "−", "−": "−", "*": "×", "x": "×", "×": "×", "·": "×" };
// "347 + 285", "502 − 178", "27 × 34", "12.5 + 3.75 + 8": numbers stacked with their digits in columns, a rule, room for the answer below.
function columnLayout(src, room) {
const m = new RegExp(`^\\s*(${NUMBER})((?:\\s*[-+−*x×·]\\s*${NUMBER})+)\\s*(?:=\\s*\\??\\s*)?$`).exec(src);
if (!m) return null;
const nums = [m[1]];
const ops = [""];
for (const [, op, n] of m[2].matchAll(new RegExp(`\\s*([-+−*x×·])\\s*(${NUMBER})`, "g"))) {
ops.push(OPS[op]);
nums.push(n);
}
const frac = Math.max(...nums.map((n) => (n.split(".")[1] ?? "").length));
const cells = nums.map((n) => {
const [int, f = ""] = n.split(".");
return [...int, ...(frac ? [f ? "." : " ", ...f.padEnd(frac, " ")] : [])];
});
const width = Math.max(...cells.map((c) => c.length)) + 1; // a spare column for a carried digit
const first = 2;
if (first + width + 1 > PAPER_WIDTH / CELL) return null;
const last = first + width - 1;
const body = [];
cells.forEach((chars, k) => {
const row = k + 1; // row 0 is left for carries
chars.forEach((ch, j) => ch !== " " && body.push(cellText(ch, last - (chars.length - 1 - j), row)));
if (ops[k]) body.push(cellText(ops[k], first - 1, row));
});
const ruleY = (nums.length + 1) * CELL;
body.push(rule((first - 1) * CELL + 6, (last + 1) * CELL - 6, ruleY));
const height = ruleY + 4;
return { svg: svgDoc(height, room, body.join("")), height, text: `${nums.map((n, k) => `${ops[k]} ${n}`.trim()).join(" ")} (written in columns)` };
}
// "852 ÷ 4", "852 / 4", "852 : 4": the long-division bracket with the dividend under it and a row above for the quotient.
function divisionLayout(src, room) {
const m = new RegExp(`^\\s*(${NUMBER})\\s*[÷/:]\\s*(${NUMBER})\\s*(?:=\\s*\\??\\s*)?$`).exec(src);
if (!m) return null;
const [, dividend, divisor] = m;
const start = 1 + divisor.length;
if (start + dividend.length + 1 > PAPER_WIDTH / CELL) return null;
const body = [];
[...divisor].forEach((ch, j) => body.push(cellText(ch, 1 + j, 1)));
[...dividend].forEach((ch, j) => body.push(cellText(ch, start + j, 1)));
const bx = start * CELL + 2;
body.push(`<path d="M${bx} ${CELL} Q${bx + 12} ${1.5 * CELL} ${bx} ${2 * CELL - 4}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`);
body.push(rule(bx, (start + dividend.length) * CELL + 4, CELL));
const height = 2 * CELL + 4;
return { svg: svgDoc(height, room, body.join("")), height, text: `${dividend} ÷ ${divisor} (long division)` };
}
const FRACTION_TOKEN = /\s*(?:(\d+)\s*\/\s*(\d+)|(\d+)|([-+−×*·÷:=]))/y;
const FRACTION_OPS = { "-": "−", "−": "−", "+": "+", "×": "×", "*": "×", "·": "×", "÷": "÷", ":": "÷", "=": "=" };
// operand (sign operand)* with an optional closing "="; a whole number right before a fraction is one mixed number.
function wellFormed(parts) {
let wantOperand = true;
for (let i = 0; i < parts.length; i++) {
const p = parts[i];
if (wantOperand) {
if (p.op) return false;
if (p.whole !== undefined && parts[i + 1]?.num !== undefined) i++;
wantOperand = false;
} else if (!p.op) return false;
else if (p.op === "=") return i === parts.length - 1;
else wantOperand = true;
}
return !wantOperand;
}
// "3/4 + 1/6", "2 1/3 − 5/6 =", "7/8 ÷ 2": fractions stacked over a bar on the ruled line, whole numbers and signs level with the bar.
function fractionLayout(src, room) {
src = src.replace(/=\s*\?\s*$/, "=");
const parts = [];
FRACTION_TOKEN.lastIndex = 0;
while (FRACTION_TOKEN.lastIndex < src.length) {
const at = FRACTION_TOKEN.lastIndex;
const m = FRACTION_TOKEN.exec(src);
if (!m) {
if (/^\s*$/.test(src.slice(at))) break;
return null;
}
if (m[1] !== undefined) parts.push({ num: m[1], den: m[2] });
else if (m[3] !== undefined) parts.push({ whole: m[3] });
else parts.push({ op: FRACTION_OPS[m[4]] });
}
if (!parts.some((p) => p.num !== undefined) || !wellFormed(parts)) return null;
const body = [];
const barY = 2 * CELL;
const level = (ch, col) =>
`<text x="${(col + 0.5) * CELL}" y="${barY + 13}" text-anchor="middle" font-family="${FONT}" font-size="${DIGIT_SIZE}" fill="${INK}">${esc(ch)}</text>`;
let col = 1;
for (const p of parts) {
if (p.op) {
body.push(level(p.op, col));
col += 1;
} else if (p.whole !== undefined) {
[...p.whole].forEach((ch, j) => body.push(level(ch, col + j)));
col += p.whole.length;
} else {
const w = Math.max(1, Math.ceil(Math.max(p.num.length, p.den.length) * 0.62));
const cx = (col + w / 2) * CELL;
const word = (s, row) => `<text x="${cx}" y="${(row + 1) * CELL - 12}" text-anchor="middle" font-family="${FONT}" font-size="${DIGIT_SIZE}" fill="${INK}">${esc(s)}</text>`;
body.push(word(p.num, 1), word(p.den, 2));
body.push(rule(col * CELL + 6, (col + w) * CELL - 6, barY));
col += w;
}
}
if (col + 1 > PAPER_WIDTH / CELL) return null;
const height = 3 * CELL + 4;
const text = parts.map((p) => p.op ?? p.whole ?? `${p.num}/${p.den}`).join(" ");
return { svg: svgDoc(height, room, body.join("")), height, text: `${text} (stacked fractions)` };
}
const LAYOUTS = { column: columnLayout, division: divisionLayout, fraction: fractionLayout };
// The problem printed at the top of the writing space: { svg, height (paper units), text (what it says, for the tutor) }. `room` adds blank paper below (for the PDF).
function problemFigure(src, layout = "text", room = 0) {
const text = String(src ?? "").trim();
if (!text) return null;
const fig = (Object.hasOwn(LAYOUTS, layout) && LAYOUTS[layout](text, room)) || textLayout(text, room);
fig.boxes ??= [extentOf(fig.svg)];
return fig;
}
// A stacked or bracketed problem's extent, from the coordinates it draws at.
function extentOf(svg) {
const nums = (re) => [...svg.matchAll(re)].map((m) => Number(m[1]));
const xs = nums(/\s(?:x|x1|x2)="([\d.]+)"/g).concat(nums(/[MQ]([\d.]+) /g));
const ys = nums(/\s(?:y|y1|y2)="([\d.]+)"/g);
if (!xs.length || !ys.length) return [0, 0, PAPER_WIDTH, CELL * 3];
return [0, Math.max(0, Math.min(...ys) - DIGIT_SIZE), Math.max(...xs) + DIGIT_SIZE, Math.max(...ys)];
}
return { parseVary, rollVary, fillTemplate, problemFigure };
})();
