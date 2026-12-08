// Paths shared by every regression script: the repo, this folder, the output folder and the Chrome binary.
import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const slash = (p) => p.replaceAll("\\", "/");
export const HERE = slash(dirname(fileURLToPath(import.meta.url)));
export const REPO = slash(resolve(HERE, "../.."));
export const OUT = `${HERE}/out`;
mkdirSync(OUT, { recursive: true });

const candidates = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];
export const CHROME = candidates.find((p) => p && existsSync(p));
if (!CHROME) throw new Error("No Chrome found: set CHROME_PATH to a Chrome or Chromium binary.");
