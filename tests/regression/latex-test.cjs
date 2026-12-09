// LaTeX typed into the paper becomes Unicode, and Copy LaTeX gives it back. Runs on a bundle or on latex.js.
const fs = require("fs");
const arg = process.argv[2];
let src = fs.readFileSync(arg, "utf8").split("\r\n").join("\n");
if (src.includes("const __mod_symbols")) src = src.slice(src.indexOf("const __mod_symbols = (() => {"), src.indexOf("const __mod_guidance = (() => {")) + "\nreturn __mod_symbols;";
else src += "\nreturn { latexToText, toLatex, SYMBOL_TABLE };";
const lib = new Function("__mod_tex", "document", src)({ SYMBOLS: {} }, undefined);
const cases = [
  ["\\sum_{i=1}^{n} i", "∑ᵢ₌₁ⁿ i", "\\sum_{i=1}^{n} i"],
  ["x^2", "x²", "x^{2}"],
  ["2^10", "2¹⁰", "2^{10}"],
  ["x^{n+1}", "xⁿ⁺¹", "x^{n+1}"],
  ["e^{-x}", "e⁻ˣ", "e^{-x}"],
  ["a_{ij}", "aᵢⱼ", "a_{ij}"],
  ["x_1", "x₁", "x_{1}"],
  ["head_ptr", "head_ptr", "head_ptr"],
  ["\\frac{1}{2}", "½", "\\frac{1}{2}"],
  ["\\frac{n}{2}", "ⁿ⁄₂", "\\frac{n}{2}"],
  ["\\frac{a+b}{c+d}", "(a+b)/(c+d)", null],
  ["\\sqrt{x}", "√x", "\\sqrt{x}"],
  ["\\sqrt{x+1}", "√(x+1)", "\\sqrt{x+1}"],
  ["\\sqrt[3]{8}", "∛8", "\\sqrt[3]{8}"],
  ["\\mathbb{R}", "ℝ", "\\mathbb{R}"],
  ["\\mathbb{R}^n", "ℝⁿ", "\\mathbb{R}^{n}"],
  ["\\mathcal{O}(n)", "𝒪(n)", "\\mathcal{O}(n)"],
  ["\\vec{v}", "v⃗", "\\vec{v}"],
  ["\\hat{x}", "x̂", "\\hat{x}"],
  ["\\forall\\epsilon", "∀ϵ", null],
  ["\\forall x\\in\\mathbb{N}", "∀ x∈ℕ", null],
  ["\\alpha\\to\\beta", "α→β", "\\alpha\\to\\beta"],
  ["a->b", "a→b", "a\\to b"],
  ["x<=y", "x≤y", "x\\leq y"],
  ["\\lim_{x\\to0}", "lim_{x→0}", null],
  ["\\int_0^1", "∫₀¹", "\\int_{0}^{1}"],
  ["\\partial_t", "∂ₜ", "\\partial_{t}"],
  ["90^\\circ", "90°", "90^{\\circ}"],
  ["\\left(x\\right)", "(x)", null],
  ["\\text{if }x", "if x", null],
  ["\\binom{n}{k}", "C(n, k)", null],
  ["C:\\path", "C:\\path", null],
  ["\\nabla\\cdot\\vec{E}", "∇·E⃗", "\\nabla\\cdot \\vec{E}"],
  ["\\Omega", "Ω", "\\Omega"],
];
let fail = 0;
for (const [input, want, back] of cases) {
  const got = lib.latexToText(input);
  const latex = lib.toLatex(got);
  const ok = got === want && (back === null || latex === back);
  if (!ok) fail++;
  console.log(ok ? "ok  " : "FAIL", JSON.stringify(input), "→", JSON.stringify(got), ok ? "" : `want ${JSON.stringify(want)}`, "| latex", JSON.stringify(latex), back && latex !== back ? `want ${JSON.stringify(back)}` : "");
}
console.log("symbols recognized:", lib.SYMBOL_TABLE.length);
console.log(fail ? `LATEX FAIL ${fail}` : "LATEX ALL_OK");
