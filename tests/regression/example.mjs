import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";
const [repo, out] = process.argv.slice(2);
const srv = await serve({ "/examples/fresh-practice.html": `${repo}/examples/fresh-practice.html`, "/dist/pen-sheet.js": `${repo}/dist/pen-sheet.js` });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 840, height: 1200 } });
const errors = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("dialog", (d) => d.accept());
await page.goto(srv.base + "/examples/fresh-practice.html");
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
const check = await page.evaluate(() => {
  const rows = [];
  for (let i = 0; i < 200; i++) {
    window.PenSheet.freshRetake();
    const at = (n, a) => document.querySelector(`[name=${n}]`).getAttribute(a);
    const [a2, b2] = at("q2", "problem").split(" − ").map(Number);
    const [a3, b3] = at("q3", "problem").split(" × ").map(Number);
    const [n4, d4] = at("q4", "problem").split(" ÷ ").map(Number);
    const sol5 = at("q6", "solution");
    const [fa, fb, fc, fd] = at("q5", "problem").match(/[0-9]+/g).map(Number);
    const [sn, sd] = at("q5", "solution").split("/").map(Number);
    const equation = at("q7", "problem").match(/^(\d+) × □ \+ (\d+) = (\d+)$/);
    const x = Number(at("q7", "solution"));
    if (!equation || !Number.isInteger(x) || x < 12 || x > 49 ||
        Number(equation[1]) * x + Number(equation[2]) !== Number(equation[3])) {
      throw new Error("Missing number does not solve " + at("q7", "problem"));
    }
    const g = (x, y) => (y ? g(y, x % y) : x);
    const fracOk = fa < fb && fc < fd && fb !== fd && sn * fb * fd === (fa * fd + fc * fb) * sd && g(sn, sd) === 1 && g(fa, fb) === 1 && g(fc, fd) === 1;
    rows.push({ sub: a2 % 10 < b2 % 10, mul: a3 % 10 !== 0 && b3 % 10 !== 0, div: n4 % d4 === 0, change: /^€\d+ /.test(sol5) && !sol5.startsWith("€-") && !sol5.startsWith("€0 "), braces: !/[{}]/.test(document.body.innerText), frac: fracOk });
  }
  const all = (k) => rows.every((r) => r[k]);
  return { rolls: rows.length, subtractionNeedsExchange: all("sub"), multiplicandsNotRound: all("mul"), divisionExact: all("div"), changePositive: all("change"), noUnfilledBraces: all("braces"), fractionSumExactAndLowest: all("frac") };
});
console.log(JSON.stringify(check));
await page.screenshot({ path: out, fullPage: true });
console.log("errors", errors);
await browser.close(); srv.close();
