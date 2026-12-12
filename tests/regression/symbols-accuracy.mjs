import { CHROME } from "./env.mjs";
// How often the offline recognizer names a hand-drawn symbol first, or within the 6 candidates shown.
// Drawings are synthetic: how a person tends to draw each symbol, then wobbled, rotated, stretched and resampled.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
// The recognizer as shipped: the symbols module cut from the bundle named on the command line.
const bundle = readFileSync(process.argv[2], "utf8").split("\r\n").join("\n");
const start = bundle.indexOf("const __mod_symbols = (() => {");
const end = bundle.indexOf("const __mod_guidance = (() => {");
if (start < 0 || end < start) throw new Error("symbols module not found in the bundle");
// Experiment knobs: SOFT evens out proportions before matching (0 = keep them, 1 = fill a square); SKEW weighs aspect.
const SOFT = Number(process.argv[3] ?? 0);
const SKEW = Number(process.argv[4] ?? 0.25);
let module = bundle.slice(start, end);
const norm = "  const size = Math.max(x1 - x0, y1 - y0) || 1;\n  const scaled = points.map(([x, y]) => [(x - x0) / size, (y - y0) / size]);";
if (module.includes(norm)) {
  module = module.replace(norm, () => `  const size = Math.max(x1 - x0, y1 - y0) || 1;\n  const sx = Math.pow(Math.max(x1 - x0, size / 50), ${SOFT}) * Math.pow(size, ${1 - SOFT});\n  const sy = Math.pow(Math.max(y1 - y0, size / 50), ${SOFT}) * Math.pow(size, ${1 - SOFT});\n  const scaled = points.map(([x, y]) => [(x - x0) / sx, (y - y0) / sy]);`);
  module = module.replace("(1 + 0.25 * Math.min(skew, 2))", () => `(1 + ${SKEW} * Math.min(skew, 2))`);
} else console.log("(normalization already changed in this bundle; knobs ignored)");
const code = "const __mod_tex = { SYMBOLS: {} };\n" + module + "\nwindow.recognizeSymbol = __mod_symbols.recognizeSymbol;";
const P = (fn, n = 40, t0 = 0, t1 = Math.PI * 2) => Array.from({ length: n }, (_, i) => fn(t0 + ((t1 - t0) * i) / (n - 1)));
const circle = (cx, cy, rx, ry, t0 = 0, t1 = Math.PI * 2) => P((t) => [cx + rx * Math.cos(t), cy + ry * Math.sin(t)], 36, t0, t1);
const DRAWINGS = {
  "∑": [[[9, 0.5], [0.5, 0], [5, 5.2], [0, 10], [9.5, 9.6]]],
  "√": [[[0, 6.5], [1.2, 6], [3.2, 10], [6.5, 0.3], [10, 0]]],
  "∫": [P((t) => [5 + 2.2 * Math.sin(t * 2) * 0 + (t < Math.PI ? 1.5 * Math.cos(t) + 3.5 : 1.5 * Math.cos(t) + 3.5), 10 * (t / (2 * Math.PI))], 30)].map((s) => s.map(([x, y]) => [5 + 3 * Math.sin((y / 10) * Math.PI) * (y < 5 ? 1 : -1) * 0.3 + (y < 1.5 ? (1.5 - y) * 1.5 : 0) - (y > 8.5 ? (y - 8.5) * 1.5 : 0), y])),
  "∞": [P((t) => [5 + 5 * Math.cos(t) / (1 + Math.sin(t) ** 2), 5 + 5 * Math.sin(t) * Math.cos(t) / (1 + Math.sin(t) ** 2)], 50)],
  "→": [[[0, 5], [10, 5.2]], [[6.5, 1.8], [10, 5.2], [6.8, 8.4]]],
  "⇒": [[[0, 3.6], [8.5, 3.6]], [[0, 6.6], [8.5, 6.6]], [[6, 0.8], [10, 5.1], [6, 9.2]]],
  "≠": [[[0, 3.5], [10, 3.5]], [[0, 6.5], [10, 6.5]], [[7, 0], [3, 10]]],
  "≤": [[[9, 0], [1, 3.5], [9, 7]], [[1, 9.5], [9, 9.5]]],
  "≥": [[[1, 0], [9, 3.5], [1, 7]], [[1, 9.5], [9, 9.5]]],
  "±": [[[5, 0], [5, 7]], [[1, 3.5], [9, 3.5]], [[1, 9.5], [9, 9.5]]],
  "×": [[[1, 1], [9, 9]], [[9, 1], [1, 9]]],
  "÷": [[[0, 5], [10, 5]], circle(5, 1.6, 0.6, 0.6), circle(5, 8.4, 0.6, 0.6)],
  "π": [[[0, 1.5], [10, 1]], [[3, 1.2], [2.5, 10]], [[7, 1.1], [7.3, 9], [8.5, 10]]],
  "α": [P((t) => [4.5 + 4 * Math.cos(t), 5 + 3.6 * Math.sin(t)], 30, 0.2, 2 * Math.PI - 0.2).concat([[9.2, 1.2]]).reverse().concat([[9, 8.8], [10, 9.6]])],
  "θ": [circle(5, 5, 3.5, 5), [[1.5, 5], [8.5, 5]]],
  "Δ": [[[5, 0], [0, 10], [10, 10], [5, 0]]],
  "∈": [circle(6, 5, 5, 4.6, Math.PI * 0.45, Math.PI * 1.55).reverse(), [[1, 5], [8, 5]]],
  "∪": [[[1, 0]].concat(circle(5, 4, 4, 6, Math.PI, 0).filter(([, y]) => y >= 4)).concat([[9, 0]])],
  "∩": [circle(5, 6, 4, 6, Math.PI, 2 * Math.PI).concat([[9, 10]]).reverse().concat([[1, 10]]).reverse()],
  "∀": [[[0, 0], [5, 10], [10, 0]], [[2.2, 4.5], [7.8, 4.5]]],
  "∃": [[[0, 0], [9, 0], [9, 10], [0, 10]], [[2, 5], [9, 5]]],
  "∅": [circle(5, 5, 4, 4), [[9.5, 0], [0.5, 10]]],
  "✓": [[[0, 5.5], [3.5, 9.5], [10, 0.5]]],
  "★": [[[1.8, 10], [5, 0], [8.2, 10], [0, 3.8], [10, 3.8], [1.8, 10]]],
  "♥": [[[5, 2.5], [3.5, 0.5], [1, 0.8], [0, 3], [1, 5.8], [5, 10], [9, 5.8], [10, 3], [9, 0.8], [6.5, 0.5], [5, 2.5]]],
  "○": [circle(5, 5, 5, 5)],
  "□": [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]],
  "λ": [[[1, 0], [3, 0.5], [9, 10]], [[5, 4.5], [0, 10]]],
  "μ": [[[1, 0], [1, 10]], [[1, 6], [3, 7.5], [6, 7], [7, 5], [7, 0]], [[7, 5], [8, 7.5], [9.5, 7.2]]],
  "σ": [circle(4, 6, 3.5, 3.5, 0, Math.PI * 2).concat([[4, 2.5], [10, 2.5]])],
  "ω": [[[1, 1], [0, 6], [2, 10], [4.5, 8], [5, 4]], [[5, 4], [5.5, 8], [8, 10], [10, 6], [9, 1]]],
  "∂": [circle(4.5, 7, 4, 3).concat(P((t) => [8.5 - 1 * Math.sin(t), 7 - 7 * (t / Math.PI) ], 12, 0, Math.PI)).concat([[5, 0], [2, 1]])],
  "∇": [[[0, 0], [10, 0], [5, 10], [0, 0]]],
  "↑": [[[5, 10], [5, 0]], [[1.8, 3.4], [5, 0], [8.2, 3.4]]],
  "↔": [[[0, 5], [10, 5]], [[3, 2], [0, 5], [3, 8]], [[7, 2], [10, 5], [7, 8]]],
  "☺": [circle(5, 5, 5, 5), [[3.4, 3.6], [3.4, 4.3]], [[6.6, 3.6], [6.6, 4.3]], circle(5, 5.5, 2.6, 2.4, 0.3, Math.PI - 0.3)],
  "⚡": [[[6.5, 0], [2.5, 5.5], [5.8, 5.2], [3.2, 10], [8.2, 4.2], [5, 4.4], [7.2, 0]]],
};
function rng(seed) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function variant(strokes, seed, wide = false) {
  const r = rng(seed);
  const rot = (r() - 0.5) * 0.28;
  // Hands squash and stretch symbols a lot: up to 1.6× either way on each axis.
  const sx = wide ? Math.exp((r() - 0.5) * 2 * Math.log(1.6)) : 1 + (r() - 0.5) * 0.3;
  const sy = wide ? Math.exp((r() - 0.5) * 2 * Math.log(1.6)) : 1 + (r() - 0.5) * 0.3;
  const wob = 0.12 + r() * 0.25;
  return strokes.map((s) => {
    const dense = [];
    for (let i = 0; i < s.length; i++) {
      dense.push(s[i]);
      if (i < s.length - 1) for (let k = 1; k < 4; k++) dense.push([s[i][0] + ((s[i + 1][0] - s[i][0]) * k) / 4, s[i][1] + ((s[i + 1][1] - s[i][1]) * k) / 4]);
    }
    return dense.map(([x, y]) => {
      const X = (x - 5) * sx, Y = (y - 5) * sy;
      return [5 + X * Math.cos(rot) - Y * Math.sin(rot) + (r() - 0.5) * wob, 5 + X * Math.sin(rot) + Y * Math.cos(rot) + (r() - 0.5) * wob];
    });
  });
}
const REPORTED = [[[291, 152], [230, 163], [175, 175], [158, 181], [200, 192], [240, 203], [272, 210], [240, 230], [203, 253], [260, 252], [323, 250]]];
// A hurried hand can lean, wobble and reverse stroke order.
const rough = Object.entries(DRAWINGS).flatMap(([ch, strokes]) =>
  Array.from({ length: 4 }, (_, i) => {
    const r = rng(9157 + 37 * i + ch.codePointAt(0));
    const lean = (i % 2 ? 1 : -1) * (0.25 + 0.25 * r());
    const lines = variant(strokes, 233 + i * 31 + ch.codePointAt(0), true);
    if (i >= 2) lines.reverse();
    return { ch, set: "rough", strokes: lines.map(line => line.map(([x, y]) =>
      [x + lean * (y - 5) + (r() - 0.5) * 0.65, y + (r() - 0.5) * 0.65])) };
  }));
const cases = Object.entries(DRAWINGS).flatMap(([ch, strokes]) => [
  ...Array.from({ length: 8 }, (_, k) => ({ ch, set: "usual", strokes: variant(strokes, 7 + k * 31 + ch.codePointAt(0)) })),
  ...Array.from({ length: 8 }, (_, k) => ({ ch, set: "stretched", strokes: variant(strokes, 1009 + k * 37 + ch.codePointAt(0), true) })),
]).concat(rough, [
  { ch: "∑", set: "reported", strokes: REPORTED },
  { ch: "÷", set: "taps", strokes: [[[5, 1]], [[0, 5], [10, 5]], [[5, 9]]] },
  { ch: "÷", set: "taps", strokes: [[[6, 8]], [[10, 4], [1, 5]], [[4, 1]]] },
]);
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage();
await page.setContent("<!doctype html><meta charset=utf-8><body></body>");
await page.addScriptTag({ content: code });
const t0 = Date.now();
const res = await page.evaluate((cases) => cases.map(({ ch, set, strokes }) => {
  const s = performance.now();
  const out = recognizeSymbol(strokes, 6);
  return { ch, set, got: out.map((o) => o.ch), ms: performance.now() - s };
}), cases);
// Pairs a person would accept either way.
const SAME = [["×", "✗"], ["Δ", "△"], ["∑", "Σ"], ["∏", "Π"], ["∇", "▽"], ["○", "◯"]];
const ok = (want, got) => got === want || SAME.some((g) => g.includes(want) && g.includes(got));
for (const r of res) r.got = r.got.map((g) => (ok(r.ch, g) ? r.ch : g));
const per = {};
for (const r of res) {
  per[r.ch] ??= { top1: 0, top3: 0, top6: 0, n: 0, wrong: {} };
  const p = per[r.ch];
  p.n++;
  if (r.got[0] === r.ch) p.top1++;
  else p.wrong[r.got[0]] = (p.wrong[r.got[0]] ?? 0) + 1;
  if (r.got.slice(0, 3).includes(r.ch)) p.top3++;
  if (r.got.includes(r.ch)) p.top6++;
}
const tot = (k, set) => {
  const rs = res.filter((r) => r.set === set);
  return rs.filter((r) => (k === 1 ? r.got[0] === r.ch : r.got.slice(0, k).includes(r.ch))).length / rs.length;
};
if (process.argv[5]) for (const [ch, p] of Object.entries(per)) console.log(ch, `${p.top1}/${p.n}`, `top3 ${p.top3}`, `top6 ${p.top6}`, JSON.stringify(p.wrong));
const pct = (n) => `${(n * 100).toFixed(1)}%`;
const reported = res.find((r) => r.set === "reported");
console.log("Rough", rough.length, "top1", pct(tot(1, "rough")), "top3", pct(tot(3, "rough")));
console.log("Rough misses", res.filter(r => r.set === "rough" && !r.got.slice(0, 3).includes(r.ch)).map(r => r.ch).join(""));
const ms = res.map((r) => r.ms).sort((a, b) => a - b);
const symbolCount = await page.evaluate(() => __mod_symbols.SYMBOL_TABLE.length);
console.log("Division with tapped dots", pct(tot(1, "taps")));
const pass = tot(3, "usual") >= 0.96 && tot(3, "stretched") >= 0.93 && tot(3, "rough") >= 0.75 && tot(1, "taps") === 1 && reported.got[0] === "∑" && symbolCount >= 250;
console.log(pass ? "SYMBOLS_OK" : "SYMBOLS_LOW");
console.log(`SOFT ${SOFT} SKEW ${SKEW} | ${symbolCount} symbols | usual top1 ${pct(tot(1, "usual"))} top3 ${pct(tot(3, "usual"))} | stretched top1 ${pct(tot(1, "stretched"))} top3 ${pct(tot(3, "stretched"))} | reported ∑ rank ${reported.got.indexOf("∑") + 1 || "none"} (${reported.got.join(" ")}) | median ${ms[ms.length >> 1].toFixed(1)}ms p95 ${ms[Math.floor(ms.length * 0.95)].toFixed(1)}ms, first doodle incl. templates ${res[0].ms.toFixed(0)}ms`);
await browser.close();
