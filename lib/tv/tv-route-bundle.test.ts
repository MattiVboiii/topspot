import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CHROMIUM69_GLOBAL_THIS_POLYFILL_SCRIPT_ID,
} from "./chromium69-global-this-polyfill";

function walkFiles(root: string, out: string[] = []): string[] {
  if (!existsSync(root)) return out;
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) walkFiles(path, out);
    else if (/\.(js|css)$/.test(entry.name)) out.push(path);
  }
  return out;
}

function tvRelatedChunks(root: string): string[] {
  const files = walkFiles(root);
  return files.filter((file) => {
    const base = file.toLowerCase();
  return (
      base.includes("display") ||
      base.includes("/tv/") ||
      base.includes("tv-") ||
      base.includes("(tv)")
    );
  });
}

describe("built TV route assets", () => {
  it("when .next exists, prerendered /tv HTML includes an early globalThis polyfill", () => {
    const tvHtmlPath = join(process.cwd(), ".next/server/app/tv.html");
    if (!existsSync(tvHtmlPath)) return;

    const html = readFileSync(tvHtmlPath, "utf8");
    const polyfillIdx = html.indexOf(CHROMIUM69_GLOBAL_THIS_POLYFILL_SCRIPT_ID);
    const firstChunkScript = html.indexOf('<script src="/_next/static/chunks/');
    const bootstrapIdx = html.indexOf('id="_R_"');
    expect(polyfillIdx).toBeGreaterThan(-1);
    expect(firstChunkScript).toBeGreaterThan(-1);
    expect(bootstrapIdx).toBeGreaterThan(-1);
    expect(polyfillIdx).toBeLessThan(firstChunkScript);
  });

  it("does not ship forbidden CSS into tv.css", () => {
    const tvCss = join(process.cwd(), "app/(tv)/tv.css");
    const source = readFileSync(tvCss, "utf8");
    expect(source.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/@layer\b/);
    expect(source).not.toMatch(/\boklch\s*\(/);
  });

  it("when .next exists, TV-related chunks avoid obvious unsupported CSS tokens", () => {
    const nextRoot = join(process.cwd(), ".next");
    if (!existsSync(nextRoot)) return;

    const chunks = tvRelatedChunks(join(nextRoot, "static"));
    const tvHtmlPath = join(nextRoot, "server/app/tv.html");
    if (existsSync(tvHtmlPath)) {
      const html = readFileSync(tvHtmlPath, "utf8");
      for (const match of html.matchAll(
        /href="\/_next\/static\/(chunks\/[^"]+\.css)"/g,
      )) {
        chunks.push(join(nextRoot, "static", match[1]!));
      }
    }

    const uniqueChunks = [...new Set(chunks)];
    if (uniqueChunks.length === 0) return;

    const forbiddenCss = [
      /@layer\b/,
      /\boklch\s*\(/,
      /\bcolor-mix\s*\(/,
      /\bclamp\s*\(/,
    ];

    for (const file of uniqueChunks) {
      if (!file.endsWith(".css")) continue;
      const text = readFileSync(file, "utf8");
      for (const pattern of forbiddenCss) {
        expect(text, file).not.toMatch(pattern);
      }
    }
  });
});