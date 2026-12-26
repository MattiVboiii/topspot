import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const tvCssPath = join(process.cwd(), "app/(tv)/tv.css");

const FORBIDDEN_CSS_PATTERNS = [
  /@layer\b/,
  /\boklch\s*\(/,
  /\boklab\s*\(/,
  /\bcolor-mix\s*\(/,
  /\binset\s*:/,
  /\bclamp\s*\(/,
  /backdrop-filter/,
  /:is\s*\(/,
  /:where\s*\(/,
  /\baspect-ratio\s*:/,
  /\bdvh\b/,
  /\bsvh\b/,
  /text-balance/,
  /(^|[;{])\s*gap\s*:/m,
];

function stripCssComments(source: string) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "");
}

describe("tv.css Chromium 69 policy", () => {
  const source = stripCssComments(readFileSync(tvCssPath, "utf8"));

  for (const pattern of FORBIDDEN_CSS_PATTERNS) {
    it(`does not contain ${pattern}`, () => {
      expect(source).not.toMatch(pattern);
    });
  }
});