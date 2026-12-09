// ES module entry: runs the one bundle (pen-sheet.js) and re-exports what it puts on window.
import "./pen-sheet.js";

export const PenSheet = globalThis.PenSheet;
export const PenInput = PenSheet;
export const { InkPad, tools } = PenSheet;
export default PenSheet;
