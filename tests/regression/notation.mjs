import { fileURLToPath } from "node:url";
import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
import { writeFileSync } from "node:fs";
const cases = [
  ["x^2 + y^2 = r^2", "x² + y² = r²"], ["a_1 + a_2 = a_n", "a₁ + a₂ = aₙ"], ["sqrt(16) + sqrt 9", "√(16) + √9"], ["x^(n+1)", "xⁿ⁺¹"],
  ["2^-3 = 1/8", "2⁻³ = 1/8"], ["a <= b, c >= d, e != f", "a ≤ b, c ≥ d, e ≠ f"], ["e^(iπ) stays", "e^(iπ) stays"], ["cost^ and a_b stay", "cost^ and a_b stay"], ["{a}^2 with a=3", "3² with a=3"],
];
const html = `<!doctype html><html><head><meta charset="utf-8"><title>N</title></head><body>${cases.map(([src], i) => `<pen-input name="n${i}" ${i === 8 ? 'vary="a=3..3" ' : ""}problem="${src.replace(/"/g, "&quot;")}"></pen-input>`).join("")}<script src="/pen-sheet.js"></script></body></html>`;
const file = new URL("notation.html", import.meta.url); writeFileSync(file, html);
const srv = await serve({ "/": fileURLToPath(file), "/pen-sheet.js": process.argv[2] });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage(); await page.goto(srv.base + "/");
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.band));
const got = await page.evaluate(() => [...document.querySelectorAll("pen-input")].map((p) => [...new DOMParser().parseFromString(p.pad.band.svg, "image/svg+xml").querySelectorAll("text")].map((t) => t.textContent).join(" ")));
let ok = true;
cases.forEach(([src, want], i) => { const pass = got[i] === want; ok &&= pass; console.log(pass ? "ok  " : "BAD ", JSON.stringify(src), "->", JSON.stringify(got[i]), pass ? "" : `(want ${JSON.stringify(want)})`); });
console.log("NOTATION", ok ? "ALL_OK" : "FAIL");
await browser.close(); srv.close();
