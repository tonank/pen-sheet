import { CHROME, REPO, OUT } from "../env.mjs";
import { chromium } from "playwright-core";
import { serve } from "../serve.mjs";
import fs from "node:fs";
import path from "node:path";

const repo = REPO;
const bundle = `${repo}/dist/pen-sheet.js`;
const outDir = OUT;

const cases = [
  ["add", "3/4 + 1/6 ="],
  ["mixed_sub", "2 1/3 − 5/6 ="],
  ["mixed_big", "12 3/4 + 5 7/8 ="],
  ["mul_2dig", "12/25 × 5/16"],
  ["div_whole", "7/8 ÷ 2"],
  ["colon_div", "3/4 : 1/2 ="],
  ["unary_neg", "-3/4 + 1/2 ="],
  ["eq_qmark", "3/4 + 1/6 = ?"],
  ["with_var_x", "3/4 + x = 1"],
  ["mul_x", "3/4 x 1/2 ="],
  ["triple_slash", "3/4/5"],
  ["no_frac", "2 + 3 ="],
  ["decimal", "1.5 + 1/2 ="],
  ["parens", "(1/2 + 1/3) × 6 ="],
  ["adjacent_fracs", "1/2 3/4"],
  ["double_op", "1/2 + + 3/4 = ="],
  ["leading_ops", "+ = 1/2"],
  ["zero_den", "1/0 + 2/3 ="],
  ["digits_3", "888/999 + 444/555 ="],
  ["digits_4", "8888/9999 + 4444/5555 ="],
  ["digits_6", "888888/999999 ="],
  ["digits_8", "88888888/99999999 ="],
  ["boundary_19", "1/2 + 1/3 + 1/4 + 1/5 + 1/6 + 1/7 + 1/8 + 1/9 + 1/10"],
  ["overflow_20", "1/2 + 1/3 + 1/4 + 1/5 + 1/6 + 1/7 + 1/8 + 1/9 + 1/10 ="],
  ["overflow_long", "12/25 + 13/25 + 14/25 + 15/25 + 16/25 + 17/25 + 18/25 ="],
  ["no_spaces", "3/4+1/6="],
  ["spaces_in_frac", "3 / 4 + 1 / 6 ="],
];

const escAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const htmlPath = path.join(outDir, "frac-cases.html");
fs.writeFileSync(htmlPath, `<!doctype html><html><head><meta charset="utf-8"><title>Fractions</title><script src="/pen-sheet.js"></script></head><body>
<pen-toolbar></pen-toolbar>
${cases.map(([id, p]) => `<pen-input name="${id}" problem="${escAttr(p)}" problem-layout="fraction" height="180"></pen-input>`).join("\n")}
</body></html>`);

const srv = await serve({
  "/": htmlPath,
  "/pen-sheet.js": bundle,
  "/dist/pen-sheet.js": bundle,
  "/examples/fresh-practice.html": `${repo}/examples/fresh-practice.html`,
  "/examples/play.html": `${repo}/examples/play.html`,
});

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1000, height: 1200 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

await page.goto(srv.base + "/");
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.band));

const res = await page.evaluate((ids) => {
  return ids.map((id) => {
    const p = document.querySelector(`pen-input[name="${id}"]`);
    const { svg, height, text } = p.pad.band;
    const holder = document.createElement("div");
    holder.style.position = "absolute";
    holder.style.left = "-9999px";
    holder.innerHTML = svg;
    document.body.append(holder);
    const svgEl = holder.querySelector("svg");
    const texts = [...svgEl.querySelectorAll("text")];
    const lines = [...svgEl.querySelectorAll("line")];
    let maxRight = 0;
    const boxes = texts.map((t) => {
      const bb = t.getBBox();
      maxRight = Math.max(maxRight, Math.round(bb.x + bb.width));
      return { txt: t.textContent, x1: Math.round(bb.x), x2: Math.round(bb.x + bb.width), y1: Math.round(bb.y), y2: Math.round(bb.y + bb.height) };
    });
    const bars = lines.map((l) => ({ x1: Number(l.getAttribute("x1")), x2: Number(l.getAttribute("x2")), y: Number(l.getAttribute("y1")) }));
    // Check if any numerator/denominator text overflows its fraction bar or overlaps adjacent element!
    let barOverflow = [];
    for (const b of bars) {
      const mid = (b.x1 + b.x2) / 2;
      for (const bx of boxes) {
        const bxMid = (bx.x1 + bx.x2) / 2;
        if (Math.abs(bxMid - mid) < 3 && (bx.x1 < b.x1 - 2 || bx.x2 > b.x2 + 2)) {
          barOverflow.push({ txt: bx.txt, textSpan: [bx.x1, bx.x2], barSpan: [b.x1, b.x2] });
        }
      }
    }
    // Check horizontal overlap between any two text boxes on similar vertical bands
    let overlaps = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        const yOverlap = a.y1 < b.y2 && b.y1 < a.y2;
        const xOverlap = a.x1 < b.x2 && b.x1 < a.x2;
        if (yOverlap && xOverlap) overlaps.push([a.txt, b.txt, a.x1, a.x2, b.x1, b.x2]);
      }
    }
    holder.remove();
    return { id, stacked: text.includes("(stacked fractions)"), height, text, maxRight, barOverflow, overlaps };
  });
}, cases.map(([id]) => id));

for (const r of res) {
  const flags = [
    r.maxRight > 1000 ? `OVERFLOW(${r.maxRight})` : "",
    r.barOverflow.length ? `BAR_OVERFLOW(${JSON.stringify(r.barOverflow)})` : "",
    r.overlaps.length ? `TEXT_OVERLAP(${JSON.stringify(r.overlaps)})` : "",
  ].filter(Boolean).join(" ");
  console.log(`${r.id.padEnd(16)} stacked=${String(r.stacked).padEnd(5)} h=${String(r.height).padEnd(3)} maxR=${String(r.maxRight).padEnd(4)} text=${JSON.stringify(r.text)} ${flags}`);
}

// Also test play.html share link with problemLayout: "fraction"
console.log("\n=== play.html share link with fraction layout ===");
const payload = {
  title: "Frac Share",
  questions: [
    { heading: "1. Add", prompt: "Add them.", label: "Frac", paper: "grid", height: 220, points: 3, problem: "3/4 + 1/6 =", problemLayout: "fraction" }
  ]
};
const b64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
await page.goto(`${srv.base}/examples/play.html#j=${b64}`);
await page.waitForFunction(() => document.querySelector("pen-input")?.pad?.band);
const playRes = await page.evaluate(() => {
  const p = document.querySelector("pen-input");
  return { layout: p.getAttribute("problem-layout"), text: p.pad.band.text, height: p.pad.band.height };
});
console.log("play.html:", JSON.stringify(playRes));
console.log("errors:", JSON.stringify(errors));

await browser.close();
srv.close();
