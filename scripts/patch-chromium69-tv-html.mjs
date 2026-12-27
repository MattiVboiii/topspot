import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function readPolyfillFromSource() {
  const source = readFileSync(
    join(root, "lib/tv/chromium69-global-this-polyfill.ts"),
    "utf8",
  );
  const match = source.match(
    /export const CHROMIUM69_GLOBAL_THIS_POLYFILL =\s*\n\s*"((?:\\.|[^"\\])*)";/,
  );
  if (!match) {
    throw new Error("Could not read CHROMIUM69_GLOBAL_THIS_POLYFILL from source");
  }
  return match[1].replace(/\\'/g, "'");
}

function patchTvHtml(html, polyfill, scriptId) {
  if (!html.includes("<head>") || html.includes(scriptId)) return html;
  const script = `<script id="${scriptId}">${polyfill}</script>`;
  let out = html.replace("<head>", `<head>${script}`);
  out = out.replace(
    '<script id="_R_">(globalThis',
    `<script id="_R_">${polyfill};(globalThis`,
  );
  return out;
}

const polyfill = readPolyfillFromSource();
const scriptId = "chromium69-global-this-polyfill";
const tvHtmlPath = join(root, ".next/server/app/tv.html");

if (!existsSync(tvHtmlPath)) {
  console.log("No prerendered tv.html to patch.");
  process.exit(0);
}

const source = readFileSync(tvHtmlPath, "utf8");
const next = patchTvHtml(source, polyfill, scriptId);
if (next !== source) {
  writeFileSync(tvHtmlPath, next);
  console.log("Patched prerendered tv.html with Chromium 69 globalThis polyfill.");
} else {
  console.log("tv.html already includes the Chromium 69 globalThis polyfill.");
}