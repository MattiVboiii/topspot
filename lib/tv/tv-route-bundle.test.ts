import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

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
    expect(chunks.length).toBeGreaterThan(0);

    const forbiddenCss = [
      /@layer\b/,
      /\boklch\s*\(/,
      /\bcolor-mix\s*\(/,
      /\bclamp\s*\(/,
    ];

    for (const file of chunks) {
      if (!file.endsWith(".css")) continue;
      const text = readFileSync(file, "utf8");
      for (const pattern of forbiddenCss) {
        expect(text, file).not.toMatch(pattern);
      }
    }
  });
});