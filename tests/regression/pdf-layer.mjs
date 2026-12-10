// The invisible text layer of a saved PDF, line by line in drawing order, as a text-only reader gets it.
// Reads both the UTF-16 hex strings pen-sheet writes and the Latin-1 literals older bundles wrote, so a check can fail on them.
export function pdfLayer(bytes) {
  const text = Buffer.from(bytes).toString("latin1");
  return [...text.matchAll(/ (-?[\d.]+) Tm (?:<([0-9a-fA-F]*)>|\(((?:\\.|[^\\)])*)\)) Tj ET/g)].map((m) => ({
    y: Number(m[1]),
    text: m[2] !== undefined ? Buffer.from(m[2], "hex").swap16().toString("utf16le") : m[3].replace(/\\(.)/g, "$1"),
  }));
}
export const pdfLayerText = (bytes) => pdfLayer(bytes).map((l) => l.text).join("\n");
