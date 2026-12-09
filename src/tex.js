const __mod_tex = (() => {
const SYMBOLS = {
times: "×", div: "÷", cdot: "·", pm: "±", mp: "∓", le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠",
approx: "≈", infty: "∞", pi: "π", theta: "θ", alpha: "α", beta: "β", gamma: "γ", delta: "δ", Delta: "Δ",
lambda: "λ", mu: "μ", sigma: "σ", Sigma: "Σ", omega: "ω", Omega: "Ω", phi: "φ", circ: "°", degree: "°",
angle: "∠", perp: "⊥", parallel: "∥", to: "→", rightarrow: "→", Rightarrow: "⇒", leftarrow: "←", in: "∈",
cup: "∪", cap: "∩", subset: "⊂", emptyset: "∅", sum: "∑", int: "∫", partial: "∂", ldots: "…", dots: "…",
cdots: "⋯", triangle: "△", square: "□", quad: " ", qquad: "  ",
};
function esc(s) {
return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
function texToHtml(src) {
let i = 0;
const group = () => {
while (src[i] === " ") i++;
if (src[i] === "{") {
let depth = 0;
const start = ++i;
for (; i < src.length; i++) {
if (src[i] === "{") depth++;
else if (src[i] === "}" && depth-- === 0) break;
}
return texToHtml(src.slice(start, i++));
}
if (src[i] === "\\") return command();
return esc(src[i++] ?? "");
};
const command = () => {
i++; // backslash
const name = /^[A-Za-z]+/.exec(src.slice(i))?.[0] ?? src[i] ?? "";
i += name.length || 1;
if (name === "frac" || name === "dfrac" || name === "tfrac") {
const num = group();
const den = group();
return `<span class="hwq-frac"><span>${num}</span><span>${den}</span></span>`;
}
if (name === "sqrt") return `√<span class="hwq-sqrt">${group()}</span>`;
if (name === "text" || name === "mathrm" || name === "mathbf") return group();
if (name === "left" || name === "right") return "";
if (name === "," || name === ";" || name === " ") return " ";
return SYMBOLS[name] ?? esc(name);
};
let out = "";
while (i < src.length) {
const c = src[i];
if (c === "\\") out += command();
else if (c === "^") (i++, (out += `<sup>${group()}</sup>`));
else if (c === "_") (i++, (out += `<sub>${group()}</sub>`));
else if (c === "{" || c === "}") i++;
else (out += esc(c), i++);
}
return out;
}
const SPOKEN = {
times: "times", cdot: "times", div: "divided by", pm: "plus or minus", mp: "minus or plus",
le: "is less than or equal to", leq: "is less than or equal to", ge: "is greater than or equal to",
geq: "is greater than or equal to", ne: "is not equal to", neq: "is not equal to", approx: "is about",
infty: "infinity", circ: "degrees", degree: "degrees", angle: "angle", perp: "is perpendicular to",
parallel: "is parallel to", to: "to", rightarrow: "gives", Rightarrow: "so", in: "in", ldots: "and so on",
dots: "and so on", cdots: "and so on", triangle: "triangle", sum: "the sum of", int: "the integral of",
};
const SPOKEN_CHARS = { "=": " equals ", "+": " plus ", "-": " minus ", "<": " is less than ", ">": " is greater than ", "/": " over ", "*": " times " };
function texToWords(src) {
let i = 0;
const group = () => {
while (src[i] === " ") i++;
if (src[i] === "{") {
let depth = 0;
const start = ++i;
for (; i < src.length; i++) {
if (src[i] === "{") depth++;
else if (src[i] === "}" && depth-- === 0) break;
}
return texToWords(src.slice(start, i++));
}
if (src[i] === "\\") return command();
return SPOKEN_CHARS[src[i]] ?? src[i++] ?? "";
};
const command = () => {
i++; // backslash
const name = /^[A-Za-z]+/.exec(src.slice(i))?.[0] ?? src[i] ?? "";
i += name.length || 1;
if (name === "frac" || name === "dfrac" || name === "tfrac") {
const num = group();
return ` ${num} over ${group()} `;
}
if (name === "sqrt") return ` the square root of ${group()} `;
if (name === "text" || name === "mathrm" || name === "mathbf") return group();
if (name === "left" || name === "right") return "";
if (name === "," || name === ";" || name === " " || name === "quad" || name === "qquad") return " ";
return ` ${SPOKEN[name] ?? (/^[A-Za-z]+$/.test(name) ? name : SYMBOLS[name] ?? name)} `;
};
let out = "";
while (i < src.length) {
const c = src[i];
if (c === "\\") out += command();
else if (c === "^") {
i++;
const power = group().trim();
out += power === "2" ? " squared " : power === "3" ? " cubed " : ` to the power of ${power} `;
} else if (c === "_") (i++, (out += ` sub ${group()} `));
else if (c === "{" || c === "}") i++;
else (out += SPOKEN_CHARS[c] ?? c, i++);
}
return out.replace(/\s+/g, " ").trim();
}
function speakable(text) {
return (
String(text)
.replaceAll("\\$", "\uE000")
.replace(/\$\$?([^$]+)\$\$?/g, (_, tex) => ` ${texToWords(tex)} `)
.replace(/\*\*|__|`|(^|\s)\*(?=\S)|\*(?=\s|$)/g, (m, lead, at, s) =>
lead !== undefined ? lead : m !== "*" || /\S/.test(s[at - 1] ?? "") ? "" : m,
)
.replaceAll("\uE000", "$")
.replace(/\s+/g, " ")
.replace(/(^\s*|[.?!:]\s+)Is ([^,.?!]{1,40}?) is (less|greater|not equal|about|perpendicular|parallel)\b/g, "$1Is $2 $3")
.trim()
);
}
return { SYMBOLS, esc, texToHtml, texToWords, speakable };
})();
