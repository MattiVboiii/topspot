import {
  CHROMIUM69_GLOBAL_THIS_POLYFILL,
  CHROMIUM69_GLOBAL_THIS_POLYFILL_SCRIPT_ID,
} from "./chromium69-global-this-polyfill";

const POLYFILL_SCRIPT = `<script id="${CHROMIUM69_GLOBAL_THIS_POLYFILL_SCRIPT_ID}">${CHROMIUM69_GLOBAL_THIS_POLYFILL}</script>`;

export function patchChromium69TvHtml(html: string): string {
  if (
    !html.includes("<head>") ||
    html.includes(CHROMIUM69_GLOBAL_THIS_POLYFILL_SCRIPT_ID)
  ) {
    return html;
  }

  let out = html.replace("<head>", `<head>${POLYFILL_SCRIPT}`);

  out = out.replace(
    '<script id="_R_">(globalThis',
    `<script id="_R_">${CHROMIUM69_GLOBAL_THIS_POLYFILL};(globalThis`,
  );

  return out;
}