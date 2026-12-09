const __mod_text = (() => {
const { esc, SYMBOLS } = __mod_tex;
const DOLLAR = "\uE000";
function inline(s) {
return esc(s)
.replace(/`([^`]+)`/g, "<code>$1</code>")
.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
.replace(/\n/g, "<br>");
}
function inlineWithMath(s, renderTex) {
let out = "";
let last = 0;
for (const m of s.matchAll(/\$([^$\n]+?)\$/g)) {
out += inline(s.slice(last, m.index));
out += `<span class="hwq-math">${renderTex(m[1])}</span>`;
last = m.index + m[0].length;
}
out += inline(s.slice(last));
return out;
}
function markdownToHtml(text, renderTex = esc) {
let src = String(text ?? "").replace(/\r\n?/g, "\n").replaceAll("\\$", DOLLAR);
const blocks = [];
const stash = (html) => {
const idx = blocks.length;
blocks.push(html);
return `\n\uE001${idx}\uE001\n`;
};
src = src.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) =>
stash(`<pre class="pen-code"${lang ? ` data-lang="${esc(lang)}"` : ""}><code>${esc(code.replace(/\n$/, ""))}</code></pre>`),
);
src = src.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => stash(`<div class="hwq-math-block">${renderTex(tex)}</div>`));
const lines = src.split("\n");
const out = [];
let i = 0;
const isTableSep = (line) => /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(line) && line.includes("-");
const splitCells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
while (i < lines.length) {
const line = lines[i];
const trimmed = line.trim();
if (!trimmed) {
i++;
continue;
}
const ph = /^\uE001(\d+)\uE001$/.exec(trimmed);
if (ph) {
out.push(blocks[Number(ph[1])]);
i++;
continue;
}
if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
out.push("<hr>");
i++;
continue;
}
const hMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
if (hMatch) {
const level = Math.min(6, hMatch[1].length + 2);
out.push(`<h${level} class="pen-md-h">${inlineWithMath(hMatch[2], renderTex)}</h${level}>`);
i++;
continue;
}
if (/^>\s?/.test(trimmed)) {
const qLines = [];
while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
qLines.push(lines[i].trim().replace(/^>\s?/, ""));
i++;
}
out.push(`<blockquote>${inlineWithMath(qLines.join("\n"), renderTex)}</blockquote>`);
continue;
}
if (trimmed.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
const headers = splitCells(lines[i]);
i += 2;
const rows = [];
while (i < lines.length && lines[i].trim().includes("|") && !/^\s*$/.test(lines[i])) {
rows.push(splitCells(lines[i]));
i++;
}
const thead = `<thead><tr>${headers.map((c) => `<th>${inlineWithMath(c, renderTex)}</th>`).join("")}</tr></thead>`;
const tbody = rows.length
? `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inlineWithMath(c, renderTex)}</td>`).join("")}</tr>`).join("")}</tbody>`
: "";
out.push(`<div class="pen-table-wrap"><table>${thead}${tbody}</table></div>`);
continue;
}
if (/^\s*[-*•]\s+/.test(line)) {
const items = [];
while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
items.push(lines[i].replace(/^\s*[-*•]\s+/, ""));
i++;
}
out.push(`<ul>${items.map((it) => `<li>${inlineWithMath(it, renderTex)}</li>`).join("")}</ul>`);
continue;
}
if (/^\s*\d+[.)]\s+/.test(line)) {
const items = [];
while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ""));
i++;
}
out.push(`<ol>${items.map((it) => `<li>${inlineWithMath(it, renderTex)}</li>`).join("")}</ol>`);
continue;
}
const para = [];
while (
i < lines.length &&
lines[i].trim() &&
!/^\uE001(\d+)\uE001$/.test(lines[i].trim()) &&
!/^(#{1,4})\s+/.test(lines[i].trim()) &&
!/^>\s?/.test(lines[i].trim()) &&
!/^\s*[-*•]\s+/.test(lines[i]) &&
!/^\s*\d+[.)]\s+/.test(lines[i]) &&
!/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
!(lines[i].includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1]))
) {
para.push(lines[i]);
i++;
}
out.push(`<p>${inlineWithMath(para.join("\n"), renderTex)}</p>`);
}
return out.join("").replaceAll(DOLLAR, "$");
}
const SUPERSCRIPT = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", n: "ⁿ", "-": "⁻", "+": "⁺" };
function plain(text) {
const brace = String.raw`\{((?:[^{}]|\{[^{}]*\})*)\}`;
return String(text)
.replaceAll("\\$", DOLLAR)
.replace(/\*\*|`/g, "")
.replace(/\$\$?([^$]+)\$\$?/g, (_, tex) => {
let s = tex;
for (let n = 0; n < 3; n++) {
s = s
.replace(new RegExp(String.raw`\\[dt]?frac\s*${brace}\s*${brace}`, "g"), (_, a, b) =>
`${/^\w+$/.test(a) ? a : `(${a})`}/${/^\w+$/.test(b) ? b : `(${b})`}`,
)
.replace(new RegExp(String.raw`\\sqrt\s*${brace}`, "g"), (_, a) => `√${/^\w+$/.test(a) ? a : `(${a})`}`)
.replace(new RegExp(String.raw`\\(?:text|mathrm|mathbf)\s*${brace}`, "g"), "$1");
}
return s
.replace(/\^\{?([0-9n+-]+)\}?/g, (m, p) => ([...p].every((c) => SUPERSCRIPT[c]) ? [...p].map((c) => SUPERSCRIPT[c]).join("") : m))
.replace(/\\left|\\right/g, "")
.replace(/\\([A-Za-z]+)/g, (m, name) => SYMBOLS[name] ?? m)
.replace(/[{}]/g, "");
})
.replaceAll(DOLLAR, "$");
}
return { DOLLAR, inline, markdownToHtml, SUPERSCRIPT, plain };
})();
