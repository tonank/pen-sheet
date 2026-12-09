import { CHROME, REPO, OUT } from "../env.mjs";
import { chromium } from "playwright-core";
import { serve } from "../serve.mjs";
import fs from "node:fs";
import path from "node:path";

const repo = REPO;
const bundle = `${repo}/dist/pen-sheet.js`;
const outDir = OUT;

const cases = [
  ["basic_pow", "Solve x^2 + 3x - 4 = 0 and find x^(n+1)."],
  ["neg_exp", "Compute e^-1, 2^-3, e^-x, 10^−2."],
  ["sub_basic", "Find a_1, a_10, a_n, x_i, v_x."],
  ["sub_4digit", "Find a_1000 and x_12345."],
  ["pow_5digit", "Compute 2^10000 and 10^-10000."],
  ["snake_case", "Let v_init = 0, v_next = 5, x_in = 3, a_index = 2, f_min = 1."],
  ["pow_word", "Check x^in and x^int and 2^nd and x^2a."],
  ["pow_spaces", "Compute x^(n + 1) and e^(iπ)."],
  ["sqrt_cases", "Evaluate sqrt(16) + sqrt 9 + sqrtx + SQRT(4) + mysqrt(2)."],
  ["cmp_ops", "Solve x <= 5, y >= -2, z != 0, a < b & c > d."],
  ["already_unicode", "Given x² + a₁₀ ≤ √(16) and y ≠ 0, find x^²."],
  ["html_escape", `Show a < b & c > d with "quotes" and </text><script>window.__xss=1</script>.`],
  ["latex_bs_n", "Prove a \\neq b and n \\natural."],
];

const wrapCases = [
  ["ascii_caps", "THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG EVERY MORNING AT TEN OCLOCK"],
  ["ascii_wide_W", "WWWWWWWWWW WWWWWWWWWW WWWWWWWWWW WWWWWWWWWW WWWWWWWWWW"],
  ["german_caps", "ÜBERMÄSSIGE ÖFFENTLICHE ÄNDERUNGEN ÜBERTRAGEN ÖKOLOGISCHE ÄSTHETIK"],
  ["greek_caps", "ΩΩΩΩΩΩΩΩΩΩ ΣΣΣΣΣΣΣΣΣΣ ΔΔΔΔΔΔΔΔΔΔ ΘΘΘΘΘΘΘΘΘΘ ΩΩΩΩΩΩΩΩΩΩ"],
  ["math_syms", "∞∞∞∞∞∞∞∞ ∞∞∞∞∞∞∞∞ ∞∞∞∞∞∞∞∞ ∞∞∞∞∞∞∞∞ ∞∞∞∞∞∞∞∞ ∞∞∞∞∞∞∞∞"],
  ["arrows", "⇒⇒⇒⇒⇒⇒⇒⇒ ⇒⇒⇒⇒⇒⇒⇒⇒ ⇒⇒⇒⇒⇒⇒⇒⇒ ⇒⇒⇒⇒⇒⇒⇒⇒ ⇒⇒⇒⇒⇒⇒⇒⇒ ⇒⇒⇒⇒⇒⇒⇒⇒"],
  ["cjk", "問題文が長すぎると右端からはみ出して切れてしまう可能性があります確認してくださいテスト文字列"],
  ["long_expr_nospace", "1/2+1/3+1/4+1/5+1/6+1/7+1/8+1/9+1/10+1/11+1/12+1/13+1/14+1/15+1/16+1/17+1/18+1/19+1/20"],
  ["normal_math", "Solve x^2 + 3x <= 10 and compute sqrt(x^2 + 1) >= 2 for all integers x != 0 in the interval."],
];

const escAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const html = `<!doctype html><html><head><meta charset="utf-8"><title>Problem Text</title><script src="/pen-sheet.js"></script></head><body>
<pen-toolbar></pen-toolbar>
${cases.map(([id, p]) => `<pen-input name="${id}" problem="${escAttr(p)}" height="120"></pen-input>`).join("\n")}
${wrapCases.map(([id, p]) => `<pen-input name="w_${id}" problem="${escAttr(p)}" height="120"></pen-input>`).join("\n")}
</body></html>`;

const htmlPath = path.join(outDir, "problem-text.html");
fs.writeFileSync(htmlPath, html);

const srv = await serve({ "/": htmlPath, "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1000, height: 1200 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

await page.goto(srv.base + "/");
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.band));

console.log("=== PRINTABLE() CASES ===");
const printRes = await page.evaluate((ids) => {
  return ids.map((id) => {
    const p = document.querySelector(`pen-input[name="${id}"]`);
    const img = p.pad.band.img;
    return {
      id,
      raw: p.getAttribute("problem"),
      renderedText: p.pad.band.text,
      imgLoaded: img.complete && img.naturalWidth > 0,
      xss: Boolean(window.__xss),
    };
  });
}, cases.map(([id]) => id));

for (const r of printRes) {
  console.log(`${r.id}:`);
  console.log(`  raw: ${r.raw}`);
  console.log(`  out: ${r.renderedText}`);
  console.log(`  imgLoaded=${r.imgLoaded} xss=${r.xss}`);
}

console.log("\n=== WRAP & RIGHT-EDGE MEASUREMENT (1000-unit SVG) ===");
const wrapRes = await page.evaluate((ids) => {
  const fonts = [
    "Georgia, 'Times New Roman', serif",
    "'Times New Roman', serif",
    "Arial, sans-serif",
    "'Segoe UI', sans-serif",
  ];
  const out = [];
  for (const id of ids) {
    const p = document.querySelector(`pen-input[name="w_${id}"]`);
    const svgText = p.pad.band.svg;
    const holder = document.createElement("div");
    holder.style.position = "absolute";
    holder.style.left = "-9999px";
    holder.innerHTML = svgText;
    document.body.append(holder);
    const svg = holder.querySelector("svg");
    const texts = [...svg.querySelectorAll("text")];
    const perFont = {};
    for (const f of fonts) {
      let maxRight = 0;
      let worstLine = "";
      for (const t of texts) {
        t.setAttribute("font-family", f);
        const bb = t.getBBox();
        const right = Math.round(bb.x + bb.width);
        if (right > maxRight) { maxRight = right; worstLine = t.textContent; }
      }
      perFont[f.split(",")[0].replace(/'/g, "")] = maxRight;
    }
    const lineCount = texts.length;
    holder.remove();
    out.push({ id, lineCount, perFont, lines: texts.map((t) => t.textContent) });
  }
  return out;
}, wrapCases.map(([id]) => id));

for (const r of wrapRes) {
  const overflow = Object.values(r.perFont).some((v) => v > 1000);
  console.log(`${r.id} (lines=${r.lineCount})${overflow ? " *** OVERFLOW > 1000 ***" : ""}:`, JSON.stringify(r.perFont));
}
console.log("errors:", JSON.stringify(errors));

await browser.close();
srv.close();
