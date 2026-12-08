import { CHROME } from "./env.mjs";
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [bundle, label] = process.argv.slice(2);
const dir = new URL(".", import.meta.url);
const html = readFileSync(new URL("page.html", dir), "utf8").replace("BUNDLE", pathToFileURL(bundle).href);
const pageFile = new URL(`page-${label}.html`, dir);
writeFileSync(pageFile, html);
const browser = await chromium.launch({ executablePath: CHROME, args: ["--force-device-scale-factor=1", ...(process.env.NOGPU ? ["--disable-gpu", "--disable-accelerated-2d-canvas"] : [])] });
const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
page.on("pageerror", (e) => console.error("PAGEERROR", e.message));
await page.goto(pageFile.href);
await page.waitForFunction(() => document.querySelector("pen-input")?.pad?.laidOutWidth);
const out = await page.evaluate(async () => {
  try { localStorage.clear(); } catch {}
  const pad = document.querySelector("pen-input").pad;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const strokes = [];
  for (let i = 0; i < 600; i++) {
    const x = 20 + rnd() * 900, y = 20 + rnd() * 1500; const pts = [];
    for (let j = 0; j < 40; j++) pts.push([Math.round((x + j * 3 + rnd() * 4) * 10) / 10, Math.round((y + Math.sin(j / 4) * 20) * 10) / 10, 0.5]);
    strokes.push({ color: "#1f2937", size: 4, points: pts });
  }
  pad.strokes = strokes; pad.undoStack = []; pad.redoStack = []; pad.redraw();
  const ctx = pad.canvas.getContext("2d");
  let cleared = 0; const orig = ctx.clearRect.bind(ctx);
  ctx.clearRect = (x, y, w, h) => { const t = ctx.getTransform(); cleared += Math.abs(w * t.a * h * t.d); return orig(x, y, w, h); };
  const rect = pad.canvas.getBoundingClientRect();
  const fire = (type, x, y, extra = {}) => pad.canvas.dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: "pen", isPrimary: true, bubbles: true, cancelable: true, clientX: rect.left + x, clientY: rect.top + y, pressure: type === "pointerup" ? 0 : 0.5, buttons: type === "pointerup" ? 0 : 32, button: type === "pointerdown" ? 5 : -1, ...extra }));
  const s = pad.scale; const before = pad.strokes.length;
  const t0 = performance.now();
  fire("pointerdown", 100 * s, 200 * s);
  let moves = 0;
  for (let y = 200; y < 1400; y += 6) { fire("pointermove", (100 + (y % 600)) * s, y * s); moves++; }
  fire("pointerup", 700 * s, 1400 * s);
  const ms = performance.now() - t0;
  const erased = before - pad.strokes.length;
  const snap = () => ctx.getImageData(0, 0, pad.canvas.width, pad.canvas.height).data;
  const a = snap(); pad.redraw(); const b = snap();
  let diff = 0, maxd = 0, over8 = 0; for (let i = 3; i < a.length; i += 4) { const d = Math.abs(a[i] - b[i]); if (d) diff++; if (d > maxd) maxd = d; if (d > 8) over8++; } window.__max = [maxd, over8];
  const er = pad.undoStack.at(-1); const eb = er.erased.map(e=>e.stroke).reduce((b,s)=>{for(const [x,y] of s.points){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);}return b;},[1e9,1e9,-1e9,-1e9]); window.__eb=eb.map(v=>Math.round(v*pad.backingScale)); window.__lens=[pad.strokes.length, er.erased.length]; const log=[]; const oc=ctx.clearRect; ctx.clearRect=function(x,y,w,h){const t=ctx.getTransform(); log.push([x,y,w,h,t.a].map(v=>Math.round(v*10)/10)); return oc.call(this,x,y,w,h);}; const os=ctx.stroke; let nstroke=0; ctx.stroke=function(...a){nstroke++; return os.apply(this,a);}; pad.undo(); window.__log=[log, nstroke]; const u1 = snap(); pad.redraw(); const u2 = snap(); let dx0=1e9,dy0=1e9,dx1=-1,dy1=-1; const W=pad.canvas.width; for(let i=0;i<u1.length;i+=4){ if(u1[i+3]!==u2[i+3]){const px=(i/4)%W, py=Math.floor(i/4/W); dx0=Math.min(dx0,px);dy0=Math.min(dy0,py);dx1=Math.max(dx1,px);dy1=Math.max(dy1,py);} } window.__d=[dx0,dy0,dx1,dy1]; const R=log[0]; let ins=0,outs=0,ex=[]; for(let i=0;i<u1.length;i+=4){ if(u1[i+3]!==u2[i+3]){const px=(i/4)%W, py=Math.floor(i/4/W); if(px>=R[0]&&px<R[0]+R[2]&&py>=R[1]&&py<R[1]+R[3]) {ins++; if(ex.length<4) ex.push([px,py,u1[i+3],u2[i+3]]);} else outs++; } } window.__io=[ins,outs,ex];
  let udiff = 0; for (let i = 0; i < u1.length; i++) if (u1[i] !== u2[i]) udiff++;
  return { ms: Math.round(ms * 10) / 10, moves, erased, restored: pad.strokes.length, clearedMpx: Math.round(cleared / 1e4) / 100, canvasMpx: Math.round(pad.canvas.width * pad.canvas.height / 1e4) / 100, pixelDiffVsFullRedraw: diff, undoPixelDiff: udiff, diffBox: window.__d, erasedBox: window.__eb, lens: window.__lens, maxAlphaDelta: window.__max, stack: pad.undoStack.length, redo: pad.redoStack.length };
});
console.log(label, JSON.stringify(out));
await browser.close();
