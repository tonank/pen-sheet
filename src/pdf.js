const __mod_pdf = (() => {
const A4_PT_W = 595.28;
const A4_PT_H = 841.89;
const PAGE_W = 1240; // ~150 DPI A4 — crisp on Onyx Boox Note Air3 C and compact
const PAGE_H = 1754;
const MARGIN = 64;
const INNER_W = PAGE_W - MARGIN * 2;
const LINE_STEP = 44;
function dataUrlToBytes(dataUrl) {
const b64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
const bin = atob(b64);
const bytes = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
return bytes;
}
function asciiBytes(str) {
const out = new Uint8Array(str.length);
for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
return out;
}
// The saved work rides inside the PDF as an embedded file, so one PDF is both what a person reads and what the page reopens.
const WORK_FILE = "pen-sheet-work.json";
const WORK_MARK = "/Type /EmbeddedFile /Subtype /application#2Fjson /Length ";
function readEmbeddedWork(bytes) {
let text = "";
for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
const at = text.lastIndexOf(WORK_MARK);
if (at < 0) return null;
const head = /^(\d+) >>\r?\nstream\r?\n/.exec(text.slice(at + WORK_MARK.length, at + WORK_MARK.length + 40));
if (!head) return null;
const start = at + WORK_MARK.length + head[0].length;
return JSON.parse(new TextDecoder().decode(bytes.subarray(start, start + Number(head[1]))));
}
// The pages are pictures, so each line drawn on them is also written as invisible text (render mode 3).
// A reader that only extracts a PDF's text, as some AI chats do, still gets the questions, typed answers and checker notes.
// The font draws nothing. A character up to U+FFFF is its own two-byte code, and the ToUnicode map gives it back,
// so α, ∫ and ≤ survive. A character beyond, like 𝑥, gets a code from the surrogate block, which no character
// uses alone, and the map gives back its whole surrogate pair.
const hex4 = (n) => n.toString(16).padStart(4, "0");
function pdfHex(str, astral) {
let out = "";
for (const ch of str) {
const cp = ch.codePointAt(0);
let code = cp < 0x20 || (cp >= 0x7f && cp < 0xa0) ? 0x20 : cp;
if (cp > 0xffff) {
if (!astral.has(ch) && astral.size < 0x800) astral.set(ch, 0xd800 + astral.size);
code = astral.get(ch) ?? 0xfffd;
} else if (cp >= 0xd800 && cp <= 0xdfff) code = 0xfffd;
out += hex4(code);
}
return out;
}
// A CMap section holds at most 100 entries, and a range may only vary in its last byte.
function toUnicodeCMap(astral) {
const block = (kind, entries) => entries.reduce((acc, _, i) => (i % 100 ? acc : acc + `${Math.min(100, entries.length - i)} begin${kind}\n${entries.slice(i, i + 100).join("\n")}\nend${kind}\n`), "");
const ranges = [];
for (let hi = 0; hi < 0x100; hi++) if (hi < 0xd8 || hi > 0xdf) ranges.push(`<${hex4(hi << 8)}> <${hex4((hi << 8) | 0xff)}> <${hex4(hi << 8)}>`);
const chars = [...astral].map(([ch, code]) => `<${hex4(code)}> <${hex4(ch.charCodeAt(0))}${hex4(ch.charCodeAt(1))}>`);
return `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${block("bfrange", ranges)}${block("bfchar", chars)}endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n`;
}
function pdfTextLayer(texts, astral) {
const k = A4_PT_W / PAGE_W;
return texts
.map(({ str, x, y, px }) => {
const s = String(str).trim();
return s ? `BT 3 Tr /F1 ${(px * k).toFixed(1)} Tf 1 0 0 1 ${(x * k).toFixed(1)} ${((PAGE_H - y) * (A4_PT_H / PAGE_H)).toFixed(1)} Tm <${pdfHex(s, astral)}> Tj ET\n` : "";
})
.join("");
}
function buildPdfFromJpegs(pages, attachment = null) {
if (!Array.isArray(pages) || !pages.length) throw new Error("At least one page is required");
const chunks = [];
let offset = 0;
const push = (chunk) => {
const bytes = typeof chunk === "string" ? asciiBytes(chunk) : chunk;
chunks.push(bytes);
offset += bytes.length;
};
push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
const n = pages.length;
const fileSpecId = 3 + n * 3;
const fontId = 3 + n * 3 + (attachment ? 2 : 0);
const totalObjs = fontId + 3;
const offsets = new Array(totalObjs + 1).fill(0);
const astral = new Map(); // characters beyond U+FFFF and their codes, shared by every page's text
const startObj = (id) => {
offsets[id] = offset;
push(`${id} 0 obj\n`);
};
startObj(1);
push(`<< /Type /Catalog /Pages 2 0 R${attachment ? ` /Names << /EmbeddedFiles << /Names [(${WORK_FILE}) ${fileSpecId} 0 R] >> >>` : ""} >>\nendobj\n`);
const kids = pages.map((_, i) => `${5 + i * 3} 0 R`).join(" ");
startObj(2);
push(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>\nendobj\n`);
for (let i = 0; i < n; i++) {
const { bytes, width, height, texts } = pages[i];
const imgId = 3 + i * 3;
const contentId = 4 + i * 3;
const pageId = 5 + i * 3;
startObj(imgId);
push(
`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`,
);
push(bytes);
push("\nendstream\nendobj\n");
const streamStr = `q\n${A4_PT_W.toFixed(2)} 0 0 ${A4_PT_H.toFixed(2)} 0 0 cm\n/Im${i} Do\nQ\n${pdfTextLayer(texts ?? [], astral)}`;
startObj(contentId);
push(`<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream\nendobj\n`);
startObj(pageId);
push(
`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_PT_W.toFixed(2)} ${A4_PT_H.toFixed(2)}] /Resources << /XObject << /Im${i} ${imgId} 0 R >> /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
);
}
if (attachment) {
startObj(fileSpecId);
push(`<< /Type /Filespec /F (${WORK_FILE}) /UF (${WORK_FILE}) /Desc (Saved work: open it in the quiz to review or grade) /EF << /F ${fileSpecId + 1} 0 R >> >>\nendobj\n`);
startObj(fileSpecId + 1);
push(`<< ${WORK_MARK}${attachment.length} >>\nstream\n`);
push(attachment);
push("\nendstream\nendobj\n");
}
startObj(fontId);
push(`<< /Type /Font /Subtype /Type0 /BaseFont /GlyphLessFont /Encoding /Identity-H /DescendantFonts [${fontId + 1} 0 R] /ToUnicode ${fontId + 3} 0 R >>\nendobj\n`);
startObj(fontId + 1);
push(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /GlyphLessFont /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${fontId + 2} 0 R /CIDToGIDMap /Identity /DW 500 >>\nendobj\n`);
startObj(fontId + 2);
push("<< /Type /FontDescriptor /FontName /GlyphLessFont /Flags 5 /FontBBox [0 0 500 1000] /ItalicAngle 0 /Ascent 1000 /Descent 0 /CapHeight 1000 /StemV 80 >>\nendobj\n");
startObj(fontId + 3);
const cmap = toUnicodeCMap(astral);
push(`<< /Length ${cmap.length} >>\nstream\n${cmap}endstream\nendobj\n`);
const xrefOffset = offset;
push(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
for (let id = 1; id <= totalObjs; id++) {
push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
}
push(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);
const out = new Uint8Array(offset);
let pos = 0;
for (const c of chunks) {
out.set(c, pos);
pos += c.length;
}
return out;
}
function loadImage(src) {
return new Promise((resolve, reject) => {
const img = new Image();
img.onload = () => resolve(img);
img.onerror = reject;
img.src = src;
});
}
function wrapLines(ctx, text, font, maxW) {
ctx.font = font;
const out = [];
for (const para of String(text ?? "").split(/\r?\n/)) {
const trimmed = para.trim();
if (!trimmed) {
out.push("");
continue;
}
let line = "";
for (const word of trimmed.split(/\s+/)) {
const next = line ? `${line} ${word}` : word;
if (ctx.measureText(next).width > maxW && line) {
out.push(line);
line = word;
} else {
line = next;
}
}
if (line) out.push(line);
}
return out;
}
function drawPaperBox(ctx, x, y, w, h, paper, step = LINE_STEP) {
ctx.save();
ctx.fillStyle = "#ffffff";
ctx.fillRect(x, y, w, h);
ctx.strokeStyle = "#b8bec8";
ctx.lineWidth = 1;
if (paper === "dots") {
ctx.fillStyle = "#94a3b8";
for (let gy = y + step; gy < y + h - 4; gy += step) {
for (let gx = x + step; gx < x + w - 4; gx += step) {
ctx.fillRect(gx - 1.5, gy - 1.5, 3, 3);
}
}
} else if (paper === "ruled" || paper === "grid") {
ctx.beginPath();
for (let gy = y + step; gy < y + h - 4; gy += step) {
ctx.moveTo(x + 1, gy);
ctx.lineTo(x + w - 1, gy);
}
if (paper === "grid") {
for (let gx = x + step; gx < x + w - 4; gx += step) {
ctx.moveTo(gx, y + 1);
ctx.lineTo(gx, y + h - 1);
}
}
ctx.stroke();
}
ctx.strokeStyle = "#222222";
ctx.lineWidth = 2;
ctx.strokeRect(x, y, w, h);
ctx.restore();
}
async function exportWorksheetPdf({ title = "Stylus Worksheet", subtitle = "", studentName = "", fields = [], typedAnswers = [], attachment = null, checker = "" }) {
const hasExplicitPoints = fields.some((f) => Number(f.points) > 0);
const totalPoints = hasExplicitPoints ? fields.reduce((acc, f) => acc + (Number(f.points) > 0 ? Number(f.points) : 0), 0) : 0;
const pages = [];
const makePage = (pageNum) => {
const canvas = document.createElement("canvas");
canvas.width = PAGE_W;
canvas.height = PAGE_H;
const ctx = canvas.getContext("2d");
ctx.fillStyle = "#ffffff";
ctx.fillRect(0, 0, PAGE_W, PAGE_H);
const texts = [];
const paint = ctx.fillText.bind(ctx);
ctx.fillText = (str, x, y, ...rest) => {
texts.push({ str: String(str), x, y, px: Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1]) || 16 });
return paint(str, x, y, ...rest);
};
let y = MARGIN;
if (pageNum === 1) {
ctx.fillStyle = "#000000";
for (const line of wrapLines(ctx, title, "bold 34px system-ui, sans-serif", INNER_W)) {
ctx.fillText(line, MARGIN, y + 30);
y += 42;
}
ctx.fillStyle = "#444444";
const note =
subtitle || "Write in your preferred PDF or notes app, then upload the filled file back on the page for teacher feedback.";
for (const line of wrapLines(ctx, note, "20px system-ui, sans-serif", INNER_W)) {
ctx.fillText(line, MARGIN, y + 20);
y += 28;
}
y += 10;
ctx.fillStyle = "#222222";
ctx.font = "19px system-ui, sans-serif";
const nameStr = studentName?.trim() ? studentName.trim().slice(0, 36) : "__________________________";
const dateStr = studentName?.trim() ? new Date().toLocaleDateString() : "______________";
const metaLine = totalPoints > 0
? `Name: ${nameStr}    Date: ${dateStr}    Score: _____ / ${totalPoints}`
: `Name: ${nameStr}    Date: ${dateStr}`;
ctx.fillText(metaLine, MARGIN, y + 20);
y += 34;
ctx.strokeStyle = "#000000";
ctx.lineWidth = 2;
ctx.beginPath();
ctx.moveTo(MARGIN, y);
ctx.lineTo(PAGE_W - MARGIN, y);
ctx.stroke();
y += 26;
} else {
ctx.fillStyle = "#555555";
ctx.font = "18px system-ui, sans-serif";
ctx.fillText(`${title} — Page ${pageNum}`, MARGIN, y + 16);
y += 38;
}
pages.push({ canvas, ctx, y, pageNum, texts });
return pages[pages.length - 1];
};
let cur = makePage(1);
const bottomLimit = PAGE_H - MARGIN - 30;
// Draws wrapped lines from cur.y down, continuing on a new page when the next line would cross the bottom margin.
const writeLines = (lines, font, color, { x = MARGIN, step = 28, base = 20 } = {}) => {
for (const line of lines) {
if (cur.y + step > bottomLimit) cur = makePage(pages.length + 1);
cur.ctx.fillStyle = color;
cur.ctx.font = font;
if (line) cur.ctx.fillText(line, x, cur.y + base);
cur.y += step;
}
};
for (let i = 0; i < fields.length; i++) {
const f = fields[i];
const ptsBadge = Number(f.points) > 0 ? `[${f.points} pt${Number(f.points) === 1 ? "" : "s"}]` : "";
const headMaxW = ptsBadge ? INNER_W - 120 : INNER_W;
const headText = f.heading || `${i + 1}. ${f.name}`;
const headLines = wrapLines(cur.ctx, headText, "bold 24px system-ui, sans-serif", headMaxW);
const promptLines = f.prompt ? wrapLines(cur.ctx, f.prompt, "21px system-ui, sans-serif", INNER_W) : [];
const rubricText = Array.isArray(f.rubric) && f.rubric.length ? f.rubric.map((c) => `☐ ${c}`).join("   ") : "";
const rubricLines = rubricText ? wrapLines(cur.ctx, rubricText, "18px system-ui, sans-serif", INNER_W) : [];
let figImg = null;
if (f.figureSvg) {
try {
figImg = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(f.figureSvg)}`);
} catch {}
}
let inkImg = null;
if (f.existingPng) {
try {
inkImg = await loadImage(f.existingPng);
} catch {}
}
const headerH =
headLines.length * 32 +
(promptLines.length ? promptLines.length * 28 + 8 : 0) +
(rubricLines.length ? rubricLines.length * 24 + 8 : 0) +
10;
const rawBoxH = figImg
? Math.max(320, Math.round((INNER_W * figImg.naturalHeight) / Math.max(1, figImg.naturalWidth)) + 80)
: Math.max(300, Math.min(820, Math.round((Number(f.height) || 400) * 1.1)));
const totalH = headerH + rawBoxH + 34;
if (cur.y + totalH > bottomLimit && cur.y > MARGIN + 140) {
cur = makePage(pages.length + 1);
}
const boxH = Math.min(rawBoxH, Math.max(240, bottomLimit - cur.y - headerH - 20));
const { ctx } = cur;
let y = cur.y;
ctx.fillStyle = "#000000";
ctx.font = "bold 24px system-ui, sans-serif";
const headTopY = y;
for (const line of headLines) {
ctx.fillText(line, MARGIN, y + 24);
y += 32;
}
if (ptsBadge) {
ctx.save();
ctx.font = "bold 20px system-ui, sans-serif";
ctx.fillStyle = "#333333";
const pw = ctx.measureText(ptsBadge).width;
ctx.fillText(ptsBadge, MARGIN + INNER_W - pw, headTopY + 23);
ctx.restore();
}
if (promptLines.length) {
ctx.fillStyle = "#111111";
ctx.font = "21px system-ui, sans-serif";
for (const line of promptLines) {
if (line) ctx.fillText(line, MARGIN, y + 20);
y += 28;
}
y += 6;
}
if (rubricLines.length) {
ctx.fillStyle = "#444444";
ctx.font = "18px system-ui, sans-serif";
for (const line of rubricLines) {
if (line) ctx.fillText(line, MARGIN, y + 18);
y += 24;
}
y += 8;
}
// The pad rules a line every 50 paper units from its top; placed handwriting brings that spacing with it.
const inkScale = !figImg && inkImg && f.inkBox ? Math.min(INNER_W / (f.paperWidth || 1000), (boxH - 4) / Math.max(1, f.inkBox[1] + f.inkBox[3])) : 0;
drawPaperBox(ctx, MARGIN, y, INNER_W, boxH, figImg ? "blank" : f.paper || "ruled", inkScale ? 50 * inkScale : undefined);
const placeInk = (x0, y0, s) => {
const [bx, by, bw, bh] = f.inkBox;
ctx.save();
ctx.globalCompositeOperation = "multiply";
ctx.drawImage(inkImg, x0 + bx * s, y0 + by * s, bw * s, bh * s);
ctx.restore();
};
if (figImg) {
const scale = Math.min((INNER_W - 24) / Math.max(1, figImg.naturalWidth), (boxH - 24) / Math.max(1, figImg.naturalHeight));
const dw = Math.round(figImg.naturalWidth * scale);
const dh = Math.round(figImg.naturalHeight * scale);
const fx = MARGIN + Math.round((INNER_W - dw) / 2);
ctx.drawImage(figImg, fx, y + 12, dw, dh);
if (inkImg && f.inkBox) placeInk(fx, y + 12, dw / (f.paperWidth || 1000));
} else if (inkScale) {
placeInk(MARGIN, y, inkScale);
} else if (inkImg) {
const scale = Math.min((INNER_W - 16) / Math.max(1, inkImg.naturalWidth), (boxH - 16) / Math.max(1, inkImg.naturalHeight));
ctx.drawImage(inkImg, MARGIN + 8, y + 8, Math.round(inkImg.naturalWidth * scale), Math.round(inkImg.naturalHeight * scale));
}
ctx.fillStyle = "#666666";
ctx.font = "16px ui-monospace, monospace";
ctx.fillText(`[${f.name}]`, MARGIN + 10, y + boxH - 10);
cur.y = y + boxH + 10;
const noteLines = f.note ? wrapLines(ctx, f.note, "20px system-ui, sans-serif", INNER_W) : [];
writeLines(noteLines, "20px system-ui, sans-serif", "#b91c1c");
cur.y += noteLines.length ? 30 : 24;
}
for (const t of typedAnswers) {
const lines = wrapLines(cur.ctx, t.value, "21px system-ui, sans-serif", INNER_W);
const promptLines = t.prompt ? wrapLines(cur.ctx, t.prompt, "21px system-ui, sans-serif", INNER_W) : [];
const noteLines = t.note ? wrapLines(cur.ctx, t.note, "20px system-ui, sans-serif", INNER_W) : [];
const need = 32 + (promptLines.length + lines.length + noteLines.length) * 28 + 30;
if (cur.y + need > bottomLimit && cur.y > MARGIN + 140) cur = makePage(pages.length + 1);
writeLines([t.label], "bold 22px system-ui, sans-serif", "#000000", { step: 32, base: 22 });
writeLines(promptLines, "21px system-ui, sans-serif", "#111111");
cur.y += promptLines.length ? 6 : 0;
writeLines(lines, "21px system-ui, sans-serif", "#1d4ed8", { x: MARGIN + 12 });
writeLines(noteLines, "20px system-ui, sans-serif", "#b91c1c", { base: 24 });
cur.y += 24;
}
if (checker) {
cur = makePage(pages.length + 1);
for (const para of String(checker).split("\n")) {
const heading = /^#{1,3}\s+/.exec(para);
const font = heading ? "bold 22px system-ui, sans-serif" : "18px system-ui, sans-serif";
const step = heading ? 32 : 25;
if (heading && cur.y > MARGIN + 60) cur.y += 10;
const lines = para.trim() ? wrapLines(cur.ctx, para.slice(heading ? heading[0].length : 0), font, INNER_W) : [""];
writeLines(lines, font, heading ? "#000000" : "#222222", { step, base: step - 8 });
}
}
for (let p = 0; p < pages.length; p++) {
const { ctx } = pages[p];
ctx.fillStyle = "#666666";
ctx.font = "16px system-ui, sans-serif";
ctx.fillText(`Page ${p + 1} of ${pages.length} · pen-sheet`, MARGIN, PAGE_H - 28);
}
const jpegPages = pages.map(({ canvas, texts }) => ({
bytes: dataUrlToBytes(canvas.toDataURL("image/jpeg", 0.92)),
width: canvas.width,
height: canvas.height,
texts,
}));
return new Blob([buildPdfFromJpegs(jpegPages, attachment)], { type: "application/pdf" });
}
return { buildPdfFromJpegs, exportWorksheetPdf, readEmbeddedWork };
})();
