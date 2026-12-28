import { describe, expect, it } from "vitest";
import {
  CHROMIUM69_GLOBAL_THIS_POLYFILL_SCRIPT_ID,
} from "./chromium69-global-this-polyfill";
import { patchChromium69TvHtml } from "./patch-chromium69-html";

describe("patchChromium69TvHtml", () => {
  it("prepends a sync polyfill script and patches the turbopack bootstrap", () => {
    const html =
      '<html><head><meta charSet="utf-8"/></head><body><script id="_R_">(globalThis["TURBOPACK"]||[]).push({});</script></body></html>';
    const out = patchChromium69TvHtml(html);
    const polyfillIdx = out.indexOf(CHROMIUM69_GLOBAL_THIS_POLYFILL_SCRIPT_ID);
    const metaIdx = out.indexOf("<meta");
    const bootstrapIdx = out.indexOf('id="_R_"');
    expect(polyfillIdx).toBeGreaterThan(-1);
    expect(polyfillIdx).toBeLessThan(metaIdx);
    expect(out).toContain(
      `<script id="_R_">(function(){if(typeof globalThis==='object')`,
    );
    expect(bootstrapIdx).toBeGreaterThan(polyfillIdx);
  });
});