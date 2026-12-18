const __mod_symbols = (() => {
// Doodled symbols to text, offline. Templates are point clouds taken from the outlines of the device's own glyphs
// (plus a few drawn shapes people doodle differently from the glyph, like a pentagram star), matched with $P
// (Vatavu, Anthony & Wobbrock 2012), which ignores stroke order and direction.
const CLOUD_N = 32;
// How far a drawing's proportions are evened out before matching: 0 keeps them, 1 fills a square. Hands squash
// and stretch symbols a lot, so mostly; the aspect still counts in the score.
const EVEN_OUT = 0.85;
// Two type styles per symbol: a math face and a plain sans, since hands draw somewhere between them.
const GLYPH_FONTS = ['"Cambria Math", "STIX Two Math", "Noto Sans Math", "Apple Symbols", serif', '"Segoe UI Symbol", "Segoe UI", "Helvetica Neue", Roboto, "DejaVu Sans", sans-serif'];
// Shapes people draw differently from the printed glyph: polylines in a 0..10 box, one array per stroke.
const DRAWN = {
  "÷": [[[0, 5], [10, 5]], [[4.5, 1], [5, 0.5], [5.5, 1], [5, 1.5], [4.5, 1]], [[4.5, 9], [5, 8.5], [5.5, 9], [5, 9.5], [4.5, 9]]],
  "π": [[[0, 1], [10, 1]], [[3, 1], [2, 9]], [[7, 1], [7, 8], [9, 9]]],
  "≤": [[[9, 0], [1, 4], [9, 7]], [[0, 10], [10, 10]]],
  "≥": [[[1, 0], [9, 4], [1, 7]], [[0, 10], [10, 10]]],
  "±": [[[5, 0], [5, 7]], [[0, 3], [10, 3]], [[0, 10], [10, 10]]],
  "≠": [[[0, 3], [10, 3]], [[0, 7], [10, 7]], [[8, 0], [2, 10]]],
  "∃": [[[0, 0], [9, 0], [9, 10], [0, 10]], [[1, 5], [9, 5]]],
  "∀": [[[0, 0], [5, 10], [10, 0]], [[2, 4], [8, 4]]],
  "∈": [[[9, 0], [4, 0], [1, 2], [0, 5], [1, 8], [4, 10], [9, 10]], [[0, 5], [9, 5]]],
  "★": [[[2, 10], [5, 0], [8, 10], [0, 3.6], [10, 3.6], [2, 10]]],
  "♥": [[[5, 10], [1, 5.5], [0, 3], [1, 1], [3, 0.3], [5, 2.5], [7, 0.3], [9, 1], [10, 3], [9, 5.5], [5, 10]]],
  "✓": [[[0, 6], [3, 10], [10, 0]]],
  "○": [Array.from({ length: 25 }, (_, i) => [5 + 5 * Math.cos((i / 24) * 2 * Math.PI), 5 + 5 * Math.sin((i / 24) * 2 * Math.PI)])],
  "∅": [Array.from({ length: 25 }, (_, i) => [5 + 4 * Math.cos((i / 24) * 2 * Math.PI), 5 + 4 * Math.sin((i / 24) * 2 * Math.PI)]), [[9.5, 0], [0.5, 10]]],
  "∪": [[[0.5, 0], [0.5, 6], [2, 9], [5, 10], [8, 9], [9.5, 6], [9.5, 0]]],
  "∇": [[[0, 0], [10, 0], [5, 10], [0, 0]]],
  "✗": [[[0, 0], [10, 10]], [[10, 0], [0, 10]]],
  "☺": [
    [[5, 0], [8.5, 1.5], [10, 5], [8.5, 8.5], [5, 10], [1.5, 8.5], [0, 5], [1.5, 1.5], [5, 0]],
    [[3.3, 3.5], [3.3, 4.2]], [[6.7, 3.5], [6.7, 4.2]],
    [[2.8, 6.5], [4, 7.8], [6, 7.8], [7.2, 6.5]],
  ],
  "⚡": [[[6, 0], [2, 5.5], [5.5, 5.5], [3, 10], [8.5, 4], [5, 4], [7, 0]]],
  "√": [[[0, 6], [1.5, 5.4], [3, 10], [6, 0], [10, 0]]],
  "∑": [[[10, 0], [0, 0], [5.5, 5], [0, 10], [10, 10]]],
  "→": [[[0, 5], [10, 5]], [[7, 2], [10, 5], [7, 8]]],
  "←": [[[10, 5], [0, 5]], [[3, 2], [0, 5], [3, 8]]],
  "⇒": [[[0, 3.5], [8, 3.5]], [[0, 6.5], [8, 6.5]], [[6.5, 1], [10, 5], [6.5, 9]]],
};
// Other common ways of drawing a symbol.
const DRAWN_MORE = {
  "∑": [[[[9, 0], [0, 0.6], [7.5, 5.5], [2.5, 10], [10, 9.8]]]],
  // Arrows as a shaft and a separate head, the way hands draw them (the printed ↑ looks like †).
  "↑": [[[[5, 10], [5, 0]], [[1.8, 3.4], [5, 0], [8.2, 3.4]]]],
  "↓": [[[[5, 0], [5, 10]], [[1.8, 6.6], [5, 10], [8.2, 6.6]]]],
  // θ as an upright oval with a bar; α as a loop with a tail.
  "θ": [[Array.from({ length: 25 }, (_, i) => [5 + 3.2 * Math.cos((i / 24) * 2 * Math.PI), 5 + 5 * Math.sin((i / 24) * 2 * Math.PI)]), [[1.8, 5], [8.2, 5]]]],
  "α": [[Array.from({ length: 21 }, (_, i) => [4.5 + 4 * Math.cos(0.25 + (i / 20) * (2 * Math.PI - 0.5)), 5 - 3.5 * Math.sin(0.25 + (i / 20) * (2 * Math.PI - 0.5))]).concat([[10, 9]])]],
};
let symbolTemplates = null;
function resample(strokes, n) {
  const pts = strokes.flatMap((s, id) => s.map(([x, y]) => [x, y, id]));
  let length = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i][2] === pts[i - 1][2]) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const step = length / (n - 1);
  if (!(step > 0)) return Array.from({ length: n }, () => [pts[0][0], pts[0][1]]);
  const out = [[pts[0][0], pts[0][1]]];
  let acc = 0;
  const q = pts.map((p) => p.slice());
  for (let i = 1; i < q.length; i++) {
    if (q[i][2] !== q[i - 1][2]) continue;
    const d = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
    if (acc + d >= step && d > 0) {
      const t = (step - acc) / d;
      const p = [q[i - 1][0] + t * (q[i][0] - q[i - 1][0]), q[i - 1][1] + t * (q[i][1] - q[i - 1][1]), q[i][2]];
      out.push([p[0], p[1]]);
      q.splice(i, 0, p);
      acc = 0;
    } else acc += d;
  }
  while (out.length < n) out.push(out[out.length - 1].slice());
  return out.slice(0, n);
}
function normalizeCloud(points) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of points) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const size = Math.max(x1 - x0, y1 - y0) || 1;
  const sx = Math.pow(Math.max(x1 - x0, size / 50), EVEN_OUT) * Math.pow(size, 1 - EVEN_OUT);
  const sy = Math.pow(Math.max(y1 - y0, size / 50), EVEN_OUT) * Math.pow(size, 1 - EVEN_OUT);
  const scaled = points.map(([x, y]) => [(x - x0) / sx, (y - y0) / sy]);
  const cx = scaled.reduce((a, p) => a + p[0], 0) / scaled.length;
  const cy = scaled.reduce((a, p) => a + p[1], 0) / scaled.length;
  return { cloud: scaled.map(([x, y]) => [x - cx, y - cy]), aspect: (x1 - x0) / ((y1 - y0) || 1e-6) };
}
// Farthest-point sampling spreads n points evenly over a glyph's outline pixels.
const missingPrints = new Map();
function inkPrint(data) {
  let h = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 110) h = (h * 31 + i) % 2147483647;
  return h;
}
// What this font draws for a character it does not have.
function missingPrint(font) {
  if (!missingPrints.has(font)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 120;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.font = `84px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String.fromCodePoint(0x10fffd), 60, 60);
    missingPrints.set(font, inkPrint(ctx.getImageData(0, 0, 120, 120).data));
  }
  return missingPrints.get(font);
}
function glyphCloud(ch, font) {
  const S = 120;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#000";
  ctx.font = `${Math.round(S * 0.7)}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(ch, S / 2, S / 2);
  const { data } = ctx.getImageData(0, 0, S, S);
  if (inkPrint(data) === missingPrint(font)) return null;
  const on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && data[(y * S + x) * 4 + 3] > 110;
  const edge = [];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (on(x, y) && !(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1))) edge.push([x, y]);
  if (edge.length < 8) return null;
  const picked = [edge[0]];
  const dist = edge.map(([x, y]) => Math.hypot(x - edge[0][0], y - edge[0][1]));
  while (picked.length < CLOUD_N) {
    let best = 0;
    for (let i = 1; i < edge.length; i++) if (dist[i] > dist[best]) best = i;
    const p = edge[best];
    picked.push(p);
    for (let i = 0; i < edge.length; i++) dist[i] = Math.min(dist[i], Math.hypot(edge[i][0] - p[0], edge[i][1] - p[1]));
  }
  return normalizeCloud(picked);
}
function buildTemplates() {
  const out = [];
  for (const [ch] of SYMBOL_TABLE) {
    for (const font of GLYPH_FONTS) {
      const g = glyphCloud(ch, font);
      if (g) out.push({ ch, ...g });
    }
    for (const strokes of [DRAWN[ch], ...(DRAWN_MORE[ch] ?? [])]) {
      if (strokes) out.push({ ch, count: strokes.length, ...normalizeCloud(resample(strokes, CLOUD_N)) });
    }
  }
  return out;
}
// Each pair is visited from several starting points, in both directions.
// Reuse the squared distances for all passes over this template.
const distances = new Float64Array(CLOUD_N * CLOUD_N);
function cloudDistance(start, cutoff, reverse) {
  const n = CLOUD_N;
  let matched = 0; // one bit per sample (32 samples)
  let sum = 0;
  let i = start;
  do {
    let min = Infinity, index = -1;
    for (let j = 0; j < n; j++) {
      if (matched & (1 << j)) continue;
      const d = distances[reverse ? j * n + i : i * n + j];
      if (d < min) { min = d; index = j; }
    }
    matched |= 1 << index;
    const weight = 1 - ((i - start + n) % n) / n;
    sum += weight * Math.sqrt(min);
    if (sum >= cutoff) return cutoff; // remaining distances are non-negative
    i = (i + 1) % n;
  } while (i !== start);
  return sum;
}
function greedyMatch(a, b) {
  for (let i = 0; i < CLOUD_N; i++) {
    for (let j = 0; j < CLOUD_N; j++) {
      distances[i * CLOUD_N + j] = (a[i][0] - b[j][0]) ** 2 + (a[i][1] - b[j][1]) ** 2;
    }
  }
  const step = Math.floor(Math.pow(a.length, 0.5));
  let min = Infinity;
  for (let i = 0; i < a.length; i += step) {
    min = cloudDistance(i, min, false);
    min = cloudDistance(i, min, true);
  }
  return min;
}
// A tap has zero path length, so resampling can turn a division sign into
// a plain bar. Look for two small marks straddling a roughly horizontal bar.
function divisionDots(lines) {
  if (lines.length !== 3) return false;
  const [bar, first, second] = lines.map(line => {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const [x, y] of line) {
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    return { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left, h: bottom - top };
  }).sort((a, b) => b.w - a.w);
  if (!bar.w || bar.h > bar.w * 0.3 || (first.y - bar.y) * (second.y - bar.y) >= 0) return false;
  return [first, second].every(dot => {
    const gap = Math.abs(dot.y - bar.y);
    return gap >= 0.12 * bar.w && gap <= bar.w && Math.abs(dot.x - bar.x) < 0.38 * bar.w &&
      dot.w < 0.35 * bar.w && dot.h < gap;
  });
}
// strokes: arrays of [x, y] in any units. Returns the best distinct symbols, best first.
function recognizeSymbol(strokes, limit = 6) {
  symbolTemplates ??= buildTemplates();
  userTemplates ??= loadUserTemplates();
  const lines = strokes.filter(s => s.length);
  const points = resample(lines, CLOUD_N);
  const templates = [...symbolTemplates, ...userTemplates];
  const best = new Map();
  function match({ cloud, aspect }, candidates, penalty) {
    for (const t of candidates) {
      // Shape alone can't tell — from |. Pen lifts help distinguish ∑ from ≤.
      const skew = Math.abs(Math.log(Math.max(0.05, aspect) / Math.max(0.05, t.aspect)));
      const weight = t.mine ? 0.85 : t.count && t.count !== lines.length ? 1.25 : 1;
      const score = greedyMatch(cloud, t.cloud) * (1 + 0.25 * Math.min(skew, 2)) * weight * penalty;
      if (!best.has(t.ch) || score < best.get(t.ch)) best.set(t.ch, score);
    }
  }
  match(normalizeCloud(points), templates, 1);
  // Undo either direction of writing slant for likely matches. Prefer the
  // original shape when close, especially for deliberately diagonal signs.
  const shortlist = new Set([...best].sort((a, b) => a[1] - b[1]).slice(0, 18).map(([ch]) => ch));
  const candidates = templates.filter(t => shortlist.has(t.ch) || t.count);
  for (const lean of [-0.38, 0.38]) {
    match(normalizeCloud(points.map(([x, y]) => [x + lean * (y - points[0][1]), y])), candidates, 1.12);
  }
  if (divisionDots(lines)) best.set("÷", 0);
  // Rarer symbols need a clearer match to outrank everyday ones (↑ before †).
  const ranked = [...best].map(([ch, score]) => [ch, score * (COMMON.has(ch) ? 1 : RARE_COST)]).sort((a, b) => a[1] - b[1]);
  // Look-alikes (∩ ⋂, ○ ●, Δ △ ▲) share the same doodle: the usual one leads, and the family takes two places at most.
  const out = [];
  for (const [ch, score] of ranked) {
    const family = FAMILY_OF.get(ch);
    if (!family) out.push({ ch, score });
    else {
      const shown = out.filter((o) => family.includes(o.ch)).map((o) => o.ch);
      const next = !shown.length && best.has(family[0]) ? family[0] : shown.length === 1 && !shown.includes(ch) ? ch : null;
      if (next) out.push({ ch: next, score });
    }
    if (out.length >= limit) break;
  }
  return out;
}
// A symbol the person picks from the choices teaches the recognizer their hand (kept in this browser only).
const USER_KEY = "pen:symbols";
let userTemplates = null;
function loadUserTemplates() {
  try {
    const raw = JSON.parse(localStorage.getItem(USER_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((t) => typeof t?.ch === "string" && Array.isArray(t.cloud) && t.cloud.length === CLOUD_N).map((t) => ({ ...t, mine: true })) : [];
  } catch {
    return [];
  }
}
function learnSymbol(ch, strokes) {
  const { cloud, aspect } = normalizeCloud(resample(strokes.filter((s) => s.length), CLOUD_N));
  const r3 = (n) => Math.round(n * 1000) / 1000;
  userTemplates ??= loadUserTemplates();
  userTemplates.push({ ch, cloud: cloud.map(([x, y]) => [r3(x), r3(y)]), aspect: r3(aspect), mine: true });
  const perChar = new Map();
  userTemplates = userTemplates
    .reverse()
    .filter((t) => {
      const n = (perChar.get(t.ch) ?? 0) + 1;
      perChar.set(t.ch, n);
      return n <= 8;
    })
    .reverse()
    .slice(-300);
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(userTemplates.map(({ mine, ...t }) => t)));
  } catch {}
}
// Builds the templates in an idle moment, so the first doodle converts without a wait.
function warmSymbols() {
  if (symbolTemplates) return;
  const run = () => {
    symbolTemplates ??= buildTemplates();
  };
  if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 1500 });
  else setTimeout(run, 50);
}
// ——— LaTeX ⇄ Unicode ———
// One table drives typing (\sum_{i=1}^{n} becomes ∑ᵢ₌₁ⁿ), copying back to LaTeX, and the symbols the doodle
// recognizer offers. Names listed first win when a character is turned back into LaTeX.
const cp = (n) => String.fromCodePoint(n);
const COMMANDS = {
  // Greek
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", varepsilon: "ε", epsilon: "ϵ", zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ",
  iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", omicron: "ο", pi: "π", varpi: "ϖ", rho: "ρ", varrho: "ϱ",
  sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", varphi: "φ", phi: "ϕ", chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
  aleph: "ℵ", beth: "ℶ", gimel: "ℷ",
  // Big operators
  sum: "∑", prod: "∏", coprod: "∐", int: "∫", iint: "∬", iiint: "∭", oint: "∮", bigcup: "⋃", bigcap: "⋂", bigvee: "⋁", bigwedge: "⋀",
  bigoplus: "⨁", bigotimes: "⨂",
  // Binary operations
  pm: "±", mp: "∓", times: "×", div: "÷", cdot: "·", ast: "∗", star: "⋆", circ: "∘", bullet: "∙", oplus: "⊕", ominus: "⊖",
  otimes: "⊗", oslash: "⊘", odot: "⊙", dagger: "†", ddagger: "‡", cap: "∩", cup: "∪", uplus: "⊎", sqcap: "⊓", sqcup: "⊔",
  vee: "∨", lor: "∨", wedge: "∧", land: "∧", setminus: "∖", wr: "≀", diamond: "⋄", triangleleft: "◁", triangleright: "▷",
  // Relations
  leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", ne: "≠", equiv: "≡", approx: "≈", cong: "≅", sim: "∼", simeq: "≃",
  propto: "∝", ll: "≪", gg: "≫", prec: "≺", succ: "≻", preceq: "⪯", succeq: "⪰", subset: "⊂", supset: "⊃", subseteq: "⊆",
  supseteq: "⊇", nsubseteq: "⊈", subsetneq: "⊊", sqsubseteq: "⊑", sqsupseteq: "⊒", in: "∈", ni: "∋", notin: "∉",
  vdash: "⊢", dashv: "⊣", models: "⊨", perp: "⊥", mid: "∣", parallel: "∥", nparallel: "∦", asymp: "≍", doteq: "≐",
  bowtie: "⋈", nless: "≮", ngtr: "≯", nleq: "≰", ngeq: "≱", nsim: "≁", ncong: "≇", lesssim: "≲", gtrsim: "≳",
  // Arrows
  to: "→", rightarrow: "→", leftarrow: "←", gets: "←", uparrow: "↑", downarrow: "↓", leftrightarrow: "↔", updownarrow: "↕",
  Rightarrow: "⇒", Leftarrow: "⇐", Uparrow: "⇑", Downarrow: "⇓", Leftrightarrow: "⇔", implies: "⟹", impliedby: "⟸", iff: "⟺",
  mapsto: "↦", longrightarrow: "⟶", longleftarrow: "⟵", longleftrightarrow: "⟷", longmapsto: "⟼", hookrightarrow: "↪",
  hookleftarrow: "↩", nearrow: "↗", searrow: "↘", swarrow: "↙", nwarrow: "↖", rightleftharpoons: "⇌", leftrightarrows: "⇆",
  rightleftarrows: "⇄", circlearrowleft: "↺", circlearrowright: "↻", leadsto: "⇝", nrightarrow: "↛", nleftarrow: "↚",
  // Logic, sets and other symbols
  forall: "∀", exists: "∃", nexists: "∄", neg: "¬", lnot: "¬", top: "⊤", bot: "⊥", therefore: "∴", because: "∵",
  emptyset: "∅", varnothing: "∅", infty: "∞", partial: "∂", nabla: "∇", hbar: "ℏ", ell: "ℓ", Re: "ℜ", Im: "ℑ", wp: "℘",
  angle: "∠", measuredangle: "∡", triangle: "△", square: "□", blacksquare: "■", Box: "□", Diamond: "◇", lozenge: "◊",
  prime: "′", degree: "°", surd: "√", checkmark: "✓", qed: "∎", diamondsuit: "♢", heartsuit: "♡", clubsuit: "♣",
  spadesuit: "♠", flat: "♭", sharp: "♯", natural: "♮", S: "§", P: "¶", dag: "†", ddag: "‡", copyright: "©", pounds: "£",
  euro: "€", ldots: "…", dots: "…", cdots: "⋯", vdots: "⋮", ddots: "⋱", langle: "⟨", rangle: "⟩", lceil: "⌈", rceil: "⌉",
  lfloor: "⌊", rfloor: "⌋", Vert: "‖", lightning: "↯", complement: "∁", mho: "℧", eth: "ð", smile: "⌣", frown: "⌢",
  // Spacing and escaped characters
  quad: " ", qquad: "  ", ",": " ", ";": " ", ":": " ", "!": "", " ": " ", "%": "%", "&": "&", "#": "#", $: "$", _: "_",
  "{": "{", "}": "}", "|": "‖", backslash: "\\",
};
// Words LaTeX sets upright, such as \sin and \lim: typed as the word.
const FUNCTIONS = "sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh log ln lg exp lim liminf limsup max min sup inf det gcd lcm deg arg dim ker hom Pr mod bmod".split(" ");
// Commands that only steer layout and print nothing.
const SILENT = new Set("left right big Big bigg Bigg bigl bigr Bigl Bigr displaystyle textstyle limits nolimits mathstrut".split(" "));
// Math alphabets: [first capital, first small letter, first digit, the letters Unicode keeps elsewhere].
const ALPHABETS = {
  mathbb: [0x1d538, 0x1d552, 0x1d7d8, { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" }],
  mathcal: [0x1d49c, 0x1d4b6, 0, { B: "ℬ", E: "ℰ", F: "ℱ", H: "ℋ", I: "ℐ", L: "ℒ", M: "ℳ", R: "ℛ", e: "ℯ", g: "ℊ", o: "ℴ" }],
  mathfrak: [0x1d504, 0x1d51e, 0, { C: "ℭ", H: "ℌ", I: "ℑ", R: "ℜ", Z: "ℨ" }],
  mathbf: [0x1d400, 0x1d41a, 0x1d7ce, {}],
  mathit: [0x1d434, 0x1d44e, 0, { h: "ℎ" }],
  mathsf: [0x1d5a0, 0x1d5ba, 0x1d7e2, {}],
  mathtt: [0x1d670, 0x1d68a, 0x1d7f6, {}],
};
function inAlphabet(name, ch) {
  const [upper, lower, digit, kept] = ALPHABETS[name];
  if (kept[ch]) return kept[ch];
  if (/[A-Z]/.test(ch)) return cp(upper + ch.charCodeAt(0) - 65);
  if (/[a-z]/.test(ch)) return cp(lower + ch.charCodeAt(0) - 97);
  if (/[0-9]/.test(ch) && digit) return cp(digit + ch.charCodeAt(0) - 48);
  return ch;
}
// Accents become combining marks after each character they sit on.
const ACCENTS = { vec: 0x20d7, hat: 0x302, widehat: 0x302, bar: 0x304, overline: 0x305, dot: 0x307, ddot: 0x308, tilde: 0x303, widetilde: 0x303, check: 0x30c, breve: 0x306, acute: 0x301, grave: 0x300, mathring: 0x30a, underline: 0x332 };
const PLAIN = new Set("text textrm textit textbf mathrm operatorname mbox textnormal".split(" "));
const RAISED = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "+": "⁺", "-": "⁻", "−": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", a: "ᵃ", b: "ᵇ", c: "ᶜ", d: "ᵈ", e: "ᵉ", f: "ᶠ", g: "ᵍ", h: "ʰ", i: "ⁱ", j: "ʲ", k: "ᵏ", l: "ˡ", m: "ᵐ", n: "ⁿ", o: "ᵒ", p: "ᵖ", r: "ʳ", s: "ˢ", t: "ᵗ", u: "ᵘ", v: "ᵛ", w: "ʷ", x: "ˣ", y: "ʸ", z: "ᶻ", A: "ᴬ", B: "ᴮ", D: "ᴰ", E: "ᴱ", G: "ᴳ", H: "ᴴ", I: "ᴵ", J: "ᴶ", K: "ᴷ", L: "ᴸ", M: "ᴹ", N: "ᴺ", O: "ᴼ", P: "ᴾ", R: "ᴿ", T: "ᵀ", U: "ᵁ", V: "ⱽ", W: "ᵂ", "α": "ᵅ", "β": "ᵝ", "γ": "ᵞ", "δ": "ᵟ", "ε": "ᵋ", "θ": "ᶿ", "ι": "ᶥ", "φ": "ᵠ", "χ": "ᵡ", "∘": "°" };
const LOWERED = { 0: "₀", 1: "₁", 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇", 8: "₈", 9: "₉", "+": "₊", "-": "₋", "−": "₋", "=": "₌", "(": "₍", ")": "₎", a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ", p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ", "β": "ᵦ", "γ": "ᵧ", "ρ": "ᵨ", "φ": "ᵩ", "χ": "ᵪ" };
const VULGAR = { "1/2": "½", "1/3": "⅓", "2/3": "⅔", "1/4": "¼", "3/4": "¾", "1/5": "⅕", "2/5": "⅖", "3/5": "⅗", "4/5": "⅘", "1/6": "⅙", "5/6": "⅚", "1/7": "⅐", "1/8": "⅛", "3/8": "⅜", "5/8": "⅝", "7/8": "⅞", "1/9": "⅑", "1/10": "⅒" };
const ROOTS = { 3: "∛", 4: "∜" };
// ASCII spellings people type without LaTeX.
const ASCII = [["<-->", "⟷"], ["-->", "⟶"], ["<--", "⟵"], ["==>", "⟹"], ["<=>", "⇔"], ["<->", "↔"], ["->", "→"], ["<-", "←"], ["=>", "⇒"], ["<=", "≤"], [">=", "≥"], ["!=", "≠"], ["+-", "±"], ["~=", "≈"]];
// One argument: a {group}, a \command, or a single character (a run of digits, so 2^10 reads as 2¹⁰).
function readArg(src, i) {
  while (src[i] === " ") i++;
  if (src[i] === "{") {
    let depth = 0;
    for (let j = i; j < src.length; j++) {
      if (src[j] === "{") depth++;
      else if (src[j] === "}" && --depth === 0) return { raw: src.slice(i + 1, j), end: j + 1, braced: true };
    }
    return null;
  }
  if (src[i] === "\\") {
    const m = /^\\([A-Za-z]+|.)/.exec(src.slice(i));
    return m ? { raw: m[0], end: i + m[0].length } : null;
  }
  const digits = /^-?[0-9]+/.exec(src.slice(i));
  if (digits) return { raw: digits[0], end: i + digits[0].length };
  const ch = src.codePointAt(i);
  return ch === undefined ? null : { raw: cp(ch), end: i + cp(ch).length };
}
function script(set, text, mark) {
  const chars = [...text];
  if (chars.length && chars.every((c) => set[c])) return chars.map((c) => set[c]).join("");
  // Unicode has no raised or lowered form for some characters: that part stays readable as LaTeX.
  return `${mark}{${text}}`;
}
function simple(text) {
  return [...text].length === 1 || /^[0-9]+$/.test(text) || /^[A-Za-z]$/.test(text);
}
// LaTeX source to Unicode text. Unknown commands stay as typed.
function latexToText(src) {
  let out = "";
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === "\\") {
      const m = /^\\([A-Za-z]+|.)/.exec(src.slice(i));
      if (!m) {
        out += c;
        i++;
        continue;
      }
      const name = m[1];
      let at = i + m[0].length;
      const arg = () => {
        const a = readArg(src, at);
        if (a) at = a.end;
        return a;
      };
      if (SILENT.has(name)) {
        i = at;
        continue;
      }
      if (name === "frac" || name === "dfrac" || name === "tfrac" || name === "binom") {
        const a = arg();
        const b = arg();
        if (!a || !b) {
          out += m[0];
          i += m[0].length;
          continue;
        }
        const top = latexToText(a.raw);
        const bottom = latexToText(b.raw);
        if (name === "binom") out += `C(${top}, ${bottom})`;
        else if (VULGAR[`${top}/${bottom}`]) out += VULGAR[`${top}/${bottom}`];
        else if ([...top].every((ch) => RAISED[ch]) && [...bottom].every((ch) => LOWERED[ch]) && [...top].length + [...bottom].length <= 5) {
          out += [...top].map((ch) => RAISED[ch]).join("") + "⁄" + [...bottom].map((ch) => LOWERED[ch]).join("");
        } else out += `${simple(top) ? top : `(${top})`}/${simple(bottom) ? bottom : `(${bottom})`}`;
        i = at;
        continue;
      }
      if (name === "sqrt") {
        let index = "";
        if (src[at] === "[") {
          const close = src.indexOf("]", at);
          if (close > at) {
            index = latexToText(src.slice(at + 1, close));
            at = close + 1;
          }
        }
        const a = arg();
        if (!a) {
          out += m[0];
          i += m[0].length;
          continue;
        }
        const body = latexToText(a.raw);
        const sign = !index ? "√" : ROOTS[index] ?? (([...index].every((ch) => RAISED[ch]) ? [...index].map((ch) => RAISED[ch]).join("") : `[${index}]`) + "√");
        out += sign + (simple(body) ? body : `(${body})`);
        i = at;
        continue;
      }
      if (ALPHABETS[name] || PLAIN.has(name) || ACCENTS[name] !== undefined) {
        const a = arg();
        if (!a) {
          out += m[0];
          i += m[0].length;
          continue;
        }
        const body = PLAIN.has(name) ? a.raw : latexToText(a.raw);
        if (ALPHABETS[name]) out += [...body].map((ch) => inAlphabet(name, ch)).join("");
        else if (PLAIN.has(name)) out += body;
        else out += [...body].map((ch) => (/\s/.test(ch) ? ch : ch + cp(ACCENTS[name]))).join("");
        i = at;
        continue;
      }
      if (COMMANDS[name] !== undefined) out += COMMANDS[name];
      else if (FUNCTIONS.includes(name)) out += (/[\p{L}\p{N}]$/u.test(out) ? " " : "") + name; // n\log n reads n log n
      else out += m[0];
      i += m[0].length;
      continue;
    }
    if ((c === "^" || c === "_") && i > 0) {
      const a = readArg(src, i + 1);
      // A script after a command (\int_0) or a lone character (x_1), or with braces; never inside a word such as head_ptr.
      const lone = !/[A-Za-z]/.test(src[i - 2] ?? "") || /[^A-Za-z]/.test(src[i - 1]) || /\\[A-Za-z]+$/.test(src.slice(0, i));
      if (a && (a.braced || src[i + 1] === "\\" || lone)) {
        const body = latexToText(a.raw);
        out += script(c === "^" ? RAISED : LOWERED, body, c);
        i = a.end;
        continue;
      }
    }
    if (c === "{" || c === "}") {
      const a = c === "{" ? readArg(src, i) : null;
      if (a) {
        const body = latexToText(a.raw);
        const fn = /\\([A-Za-z]+)$/.exec(src.slice(Math.max(0, i - 12), i))?.[1];
        out += (fn && FUNCTIONS.includes(fn) && /^[\p{L}\p{N}]/u.test(body) ? " " : "") + body; // \log{n} reads log n
        i = a.end;
        continue;
      }
    }
    const ascii = ASCII.find(([from]) => src.startsWith(from, i));
    if (ascii) {
      out += ascii[1];
      i += ascii[0].length;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}
// Unicode text back to LaTeX: the inverse of the above, so copying gives what one would have typed.
const TO_COMMAND = new Map();
for (const [name, ch] of Object.entries(COMMANDS)) if (/^[A-Za-z]+$/.test(name) && ch.trim() && !/^[A-Za-z0-9%&#$_{}\\]$/.test(ch) && !TO_COMMAND.has(ch)) TO_COMMAND.set(ch, `\\${name}`);
TO_COMMAND.set("ε", "\\varepsilon");
TO_COMMAND.set("φ", "\\varphi");
TO_COMMAND.set("⋅", "\\cdot");
TO_COMMAND.set("•", "\\bullet");
TO_COMMAND.set("∆", "\\Delta");
TO_COMMAND.set("✗", "\\times");
TO_COMMAND.set("°", "^{\\circ}");
const FROM_RAISED = new Map(Object.entries(RAISED).filter(([k]) => k !== "−" && k !== "∘").map(([k, v]) => [v, k]));
const FROM_LOWERED = new Map(Object.entries(LOWERED).filter(([k]) => k !== "−").map(([k, v]) => [v, k]));
const FROM_VULGAR = new Map(Object.entries(VULGAR).map(([k, v]) => [v, k]));
const FROM_ACCENT = new Map(Object.entries(ACCENTS).filter(([n]) => !n.startsWith("wide") && n !== "overline").map(([n, code]) => [cp(code), n]));
FROM_ACCENT.set(cp(0x305), "overline");
const FROM_ALPHABET = new Map();
for (const name of Object.keys(ALPHABETS)) {
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789") {
    const styled = inAlphabet(name, ch);
    if (styled !== ch && !FROM_ALPHABET.has(styled)) FROM_ALPHABET.set(styled, [name, ch]);
  }
}
function toLatex(text) {
  const chars = [...String(text)];
  let out = "";
  const word = (cmd, next) => cmd + (/^\\[A-Za-z]+$/.test(cmd) && /[A-Za-z]/.test(next ?? "") ? " " : "");
  const innerLatex = (s) => [...s].map((ch, k, all) => word(TO_COMMAND.get(ch) ?? ch, all[k + 1])).join("");
  let i = 0;
  const take = (set) => {
    let run = "";
    while (i < chars.length && set.has(chars[i])) run += set.get(chars[i++]);
    return run;
  };
  for (; i < chars.length; i++) {
    const c = chars[i];
    if (FROM_RAISED.has(c)) {
      const up = take(FROM_RAISED);
      if (chars[i] === "⁄" && FROM_LOWERED.has(chars[i + 1] ?? "")) {
        i++;
        out += `\\frac{${up}}{${take(FROM_LOWERED)}}`;
      } else out += `^{${innerLatex(up)}}`;
      i--;
      continue;
    }
    if (FROM_LOWERED.has(c)) {
      out += `_{${innerLatex(take(FROM_LOWERED))}}`;
      i--;
      continue;
    }
    if (FROM_VULGAR.has(c)) {
      const [a, b] = FROM_VULGAR.get(c).split("/");
      out += `\\frac{${a}}{${b}}`;
      continue;
    }
    if (FROM_ALPHABET.has(c)) {
      const [name] = FROM_ALPHABET.get(c);
      let run = "";
      while (i < chars.length && FROM_ALPHABET.get(chars[i])?.[0] === name) run += FROM_ALPHABET.get(chars[i++])[1];
      i--;
      out += `\\${name}{${run}}`;
      continue;
    }
    if (FROM_ACCENT.has(chars[i + 1] ?? "")) {
      out += `\\${FROM_ACCENT.get(chars[i + 1])}{${innerLatex(c)}}`;
      i++;
      continue;
    }
    if (c === "√" || c === "∛" || c === "∜") {
      const head = c === "√" ? "\\sqrt" : `\\sqrt[${c === "∛" ? 3 : 4}]`;
      if (chars[i + 1] === "(") {
        let depth = 0;
        let j = i + 1;
        for (; j < chars.length; j++) {
          if (chars[j] === "(") depth++;
          else if (chars[j] === ")" && --depth === 0) break;
        }
        if (j < chars.length) {
          out += `${head}{${toLatex(chars.slice(i + 2, j).join(""))}}`;
          i = j;
          continue;
        }
      }
      if (chars[i + 1] && !/\s/.test(chars[i + 1])) {
        out += `${head}{${toLatex(chars[i + 1])}}`;
        i++;
        continue;
      }
    }
    const cmd = TO_COMMAND.get(c);
    out += cmd ? word(cmd, chars[i + 1]) : c;
  }
  return out;
}
// Typing: once a space, a new line or punctuation follows, the LaTeX just typed (\sum_{i=1}^{n}, \alpha, x^2, ->)
// becomes its characters. The run is the text back to the last space outside braces; inside open braces nothing
// changes yet. One Ctrl+Z puts the LaTeX back.
function expandShortcut(ta, e) {
  if (e.inputType === "historyUndo" && ta.selectionStart !== ta.selectionEnd) {
    ta.setSelectionRange(ta.selectionEnd, ta.selectionEnd);
    return;
  }
  const typed = e.inputType === "insertLineBreak" ? "\n" : e.inputType === "insertText" ? e.data ?? "" : "";
  if (!/^[\s.,;:!?)\]]$/.test(typed) || ta.selectionStart !== ta.selectionEnd) return;
  const end = ta.selectionStart - typed.length;
  const before = ta.value.slice(0, end);
  let depth = 0;
  let start = end;
  for (let i = end - 1; i >= 0; i--) {
    const ch = before[i];
    if (ch === "}") depth++;
    else if (ch === "{" && depth-- === 0) return;
    else if (/\s/.test(ch) && depth === 0) break;
    start = i;
  }
  if (depth !== 0 || start === end) return;
  const run = before.slice(start, end);
  const text = latexToText(run);
  if (text === run) return;
  ta.setSelectionRange(start, end);
  if (!document.execCommand?.("insertText", false, text)) ta.setRangeText(text, start, end, "end");
  const caret = start + text.length + typed.length;
  ta.setSelectionRange(caret, caret);
}
// What the doodle recognizer offers: every symbol above that is a single character, plus doodles for notes.
const DOODLES = "✓✗★☆♥♡☺☹⚡☀☁☂❄♪♫☎✉⌛⚠✿⚑☐☑☒●○■□▲△▼▽◆◇♠♣♦♀♂☉☽⚓✂✎☯☮♻⌘§¶%‰№ℕℤℚℝℂℙ∆∊∓≅⊄⊅⇌⇄↕⟂⊻⊼⊽⇸⇏⇎⊲⊳⋉⋊∣∤∥∦≺≻⋘⋙≲≳≺⊏⊐⌐∡∢⟦⟧⟨⟩";
const RECOGNIZED = [
  ...new Set(
    [...Object.values(COMMANDS), ...DOODLES]
      .flatMap((s) => [...s])
      // Letter variants no one doodles differently (ϵ ϑ ϖ ϱ ς ο) would only crowd the choices.
      .filter((ch) => ch.trim() && !/[A-Za-z0-9%&#$_{}\\|]/.test(ch) && !"ϵϑϖϱςο∙≀∣⨿".includes(ch)),
  ),
];
const SYMBOL_TABLE = RECOGNIZED.map((ch) => [ch, TO_COMMAND.get(ch) ?? ""]);
// Everyday symbols of maths, logic and note-taking; the rest must match a little more clearly to be offered first.
const COMMON = new Set([..."αβγδεζηθικλμνξπρστυφχψωΓΔΘΛΞΠΣΦΨΩ∑∏∫∮∂∇√∛∞≈≠≤≥≡≅∼∝±×÷·°∠⊥∥∴∵∈∉∋⊂⊆⊃⊇∪∩∖∅∀∃∄¬∧∨⊕⊗∘→←↑↓↔⇒⇐⇔↦✓✗★♥☺⚡☀♪△□○◇ℕℤℚℝℂℓℏ′…⟨⟩⌈⌉⌊⌋‖"]);
const RARE_COST = 1.08;
// Symbols drawn the same way, the usual one first.
const FAMILIES = ["∩⋂", "∪⋃", "∨⋁", "∧⋀", "∑Σ", "∏Π", "○◯●⊙", "□■∎☐", "Δ△▲∆", "∇▽▼", "★⋆☆", "♥♡", "◇◆♢⋄◊", "→⟶", "←⟵", "↔⟷", "⇒⟹", "⇐⟸", "⇔⟺", "↦⟼", "×✗", "·∙", "⊕⨁", "⊗⨂"];
const FAMILY_OF = new Map(FAMILIES.flatMap((f) => [...f].map((ch) => [ch, [...f]])));

return { SYMBOL_TABLE, recognizeSymbol, learnSymbol, warmSymbols, toLatex, latexToText, expandShortcut };
})();
