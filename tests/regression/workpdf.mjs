import { CHROME, HERE } from "./env.mjs";
// "Save work" gives one PDF that shows the work and reopens it in the quiz; on claude.ai it saves through the downloads capability.
import { chromium } from "playwright-core";
import { writeFileSync, readFileSync } from "node:fs";
import { serve } from "./serve.mjs";
import { pdfLayer } from "./pdf-layer.mjs";
const bundle = process.argv[2];
const here = HERE + "/";
const srv = await serve({ "/": here + "workpdf.html", "/pen-sheet.js": bundle });
const browser = await chromium.launch({ executablePath: CHROME });
const errors = [];
async function open(viewer) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, acceptDownloads: true });
  page.on("pageerror", (e) => errors.push(e.message));
  if (viewer) {
    await page.addInitScript(() => {
      window.__saves = [];
      const downloads = Object.freeze({ save: async ({ filename, data }) => { window.__saves.push({ filename, size: data.size, head: await data.slice(0, 5).text() }); return { status: "saved" }; } });
      window.claude = Object.freeze({ use: (name) => Promise.resolve(name === "downloads" ? downloads : null) });
    });
  }
  await page.goto(srv.base + "/");
  await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
  return page;
}
async function write(page, name, dx = 0) {
  const box = await page.locator(`pen-input[name=${name}] canvas`).first().boundingBox();
  await page.mouse.move(box.x + 60 + dx, box.y + 60); await page.mouse.down();
  for (let i = 1; i <= 14; i++) await page.mouse.move(box.x + 60 + dx + i * 10, box.y + 60 + (i % 4) * 12);
  await page.mouse.up();
}
// 1. A student writes, types, and saves.
const page = await open(false);
await page.evaluate(() => localStorage.clear()); await page.reload();
await page.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
await write(page, "q1"); await write(page, "q2", 200);
await page.fill("textarea[name=q3]", "Because the angles add up to 180°.");
await page.waitForTimeout(200);
const before = await page.evaluate(() => ({ q1: JSON.stringify(document.querySelector("[name=q1]").pad.toJSON().strokes ?? []), q2: JSON.stringify(document.querySelector("[name=q2]").pad.toJSON().strokes ?? []) }));
const [dl] = await Promise.all([page.waitForEvent("download"), page.evaluate(() => window.PenSheet.downloadBackup())]);
const pdfPath = here + "work-saved.pdf";
await dl.saveAs(pdfPath);
const bytes = readFileSync(pdfPath);
const text = bytes.toString("latin1");
const jpegs = [...text.matchAll(/\/Filter \/DCTDecode \/Length (\d+) >>\nstream\n/g)].map((m) => bytes.subarray(m.index + m[0].length, m.index + m[0].length + Number(m[1])));
jpegs.forEach((j, i) => writeFileSync(`${here}work-page${i + 1}.jpg`, j));
const saved = { name: dl.suggestedFilename(), isPdf: text.startsWith("%PDF"), pages: jpegs.length, embedded: text.includes("/EmbeddedFiles") && text.includes("pen-sheet-work.json"), message: await page.locator(".pen-sheet-msg").last().textContent().catch(() => "") };
console.log("saved:", JSON.stringify(saved));
await page.close();
// 2. Whoever checks it opens the PDF in a fresh copy of the quiz.
const fresh = await open(false);
await fresh.evaluate(() => localStorage.clear()); await fresh.reload();
await fresh.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
await fresh.locator('input[type=file][accept*="pdf"]').first().setInputFiles(pdfPath);
await fresh.waitForTimeout(500);
const after = await fresh.evaluate(() => ({ q1: JSON.stringify(document.querySelector("[name=q1]").pad.toJSON().strokes ?? []), q2: JSON.stringify(document.querySelector("[name=q2]").pad.toJSON().strokes ?? []), q3: document.querySelector("textarea[name=q3]").value, msg: document.body.innerText.match(/Restored[^\n]*/)?.[0] ?? "" }));
console.log("reopened:", JSON.stringify(after));
// A PDF without saved work is refused with a reason.
writeFileSync(here + "plain.pdf", "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n");
await fresh.locator('input[type=file][accept*="pdf"]').first().setInputFiles(here + "plain.pdf");
await fresh.waitForTimeout(300);
const refused = await fresh.evaluate(() => document.body.innerText.match(/Could not load backup[^\n]*/)?.[0] ?? "");
console.log("plain PDF:", refused);
await fresh.close();
// 3. Inside a claude.ai artifact the file goes through downloads.save, not a page download.
const art = await open(true);
let pageDownloads = 0; art.on("download", () => pageDownloads++);
await write(art, "q1");
await art.evaluate(() => window.PenSheet.downloadBackup());
await art.evaluate(() => window.PenSheet.downloadBooxPdf());
await art.waitForTimeout(300);
const saves = await art.evaluate(() => window.__saves);
console.log("artifact saves:", JSON.stringify(saves), "page downloads:", pageDownloads);
await art.close();
// 4. A typed answer longer than a page continues on the next page; no line is drawn below the bottom margin.
const long = await open(false);
await long.evaluate(() => localStorage.clear()); await long.reload();
await long.waitForFunction(() => [...document.querySelectorAll("pen-input")].every((p) => p.pad?.laidOutWidth));
await long.fill("textarea[name=q3]", Array.from({ length: 80 }, (_, i) => `Step ${i + 1}: the angles still add up.`).join("\n"));
await long.waitForTimeout(200);
const [ldl] = await Promise.all([long.waitForEvent("download"), long.evaluate(() => window.PenSheet.downloadBackup())]);
const layer = pdfLayer(readFileSync(await ldl.path()));
const checkerAt = layer.findIndex((l) => l.text.startsWith("For the checker")); // that page quotes the answer again
const steps = layer.slice(0, checkerAt < 0 ? layer.length : checkerAt).filter((l) => /^Step \d+:/.test(l.text));
const paged = { inOrder: steps.map((l) => Number(/\d+/.exec(l.text)[0])).join() === Array.from({ length: 80 }, (_, i) => i + 1).join(), lowest: Math.min(...steps.map((l) => l.y)) };
console.log("long answer:", JSON.stringify(paged));
await long.close();
const ok = saved.isPdf && saved.embedded && saved.pages >= 1 && /-work\.pdf$/.test(saved.name) &&
  before.q1 !== "[]" && before.q2 !== "[]" && after.q1 === before.q1 && after.q2 === before.q2 && after.q3.startsWith("Because") &&
  /no saved work/.test(refused) &&
  saves.length === 2 && saves.every((x) => x.head === "%PDF-" && x.size > 1000) && /-work\.pdf$/.test(saves[0].filename) && pageDownloads === 0 &&
  paged.inOrder && paged.lowest > 20;
console.log("WORKPDF", ok ? "ALL_OK" : "FAIL", "errors", JSON.stringify(errors));
await browser.close(); srv.close();
