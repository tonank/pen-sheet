// The invisible text layer of a saved PDF, line by line in drawing order, as a text-only reader gets it.
// Hex strings are decoded through the PDF's own ToUnicode map, one destination at a time as pdfminer does, so a code
// that maps to half a surrogate pair is lost here too. Latin-1 literals from older bundles still decode, so a check can fail on them.
function toUnicode(text) {
  const map = new Map();
  const cmap = /begincmap([\s\S]*?)endcmap/.exec(text)?.[1] ?? "";
  for (const [, body] of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const [, lo, hi, dst] of body.matchAll(/<([0-9a-f]+)> <([0-9a-f]+)> <([0-9a-f]+)>/gi)) {
      for (let c = parseInt(lo, 16); c <= parseInt(hi, 16); c++) map.set(c, (parseInt(dst, 16) + c - parseInt(lo, 16)).toString(16).padStart(dst.length, "0"));
    }
  }
  for (const [, body] of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const [, src, dst] of body.matchAll(/<([0-9a-f]+)> <([0-9a-f]+)>/gi)) map.set(parseInt(src, 16), dst);
  }
  return map;
}
const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
function decode(hex, map) {
  let out = "";
  for (let i = 0; i < hex.length; i += 4) {
    const dst = map.get(parseInt(hex.slice(i, i + 4), 16)) ?? "";
    out += String.fromCharCode(...(dst.match(/.{4}/g) ?? []).map((u) => parseInt(u, 16))).replace(loneSurrogate, "");
  }
  return out;
}
export function pdfLayer(bytes) {
  const text = Buffer.from(bytes).toString("latin1");
  const map = toUnicode(text);
  return [...text.matchAll(/ (-?[\d.]+) Tm (?:<([0-9a-fA-F]*)>|\(((?:\\.|[^\\)])*)\)) Tj ET/g)].map((m) => ({
    y: Number(m[1]),
    text: m[2] !== undefined ? decode(m[2], map) : m[3].replace(/\\(.)/g, "$1"),
  }));
}
export const pdfLayerText = (bytes) => pdfLayer(bytes).map((l) => l.text).join("\n");
