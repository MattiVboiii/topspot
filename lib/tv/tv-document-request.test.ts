import { describe, expect, it } from "vitest";
import { isTvDocumentHtmlRequest } from "./tv-document-request";

function request(
  url: string,
  init?: { method?: string; headers?: Record<string, string> },
): Request {
  return new Request(url, init);
}

describe("isTvDocumentHtmlRequest", () => {
  it("accepts normal TV document navigations", () => {
    expect(
      isTvDocumentHtmlRequest(
        request("https://example.com/display/ABC12D", {
          headers: { Accept: "text/html" },
        }),
      ),
    ).toBe(true);
  });

  it("skips RSC and prefetch subrequests", () => {
    expect(
      isTvDocumentHtmlRequest(
        request("https://example.com/display/ABC12D", { headers: { RSC: "1" } }),
      ),
    ).toBe(false);
    expect(
      isTvDocumentHtmlRequest(
        request("https://example.com/tv", {
          headers: { "Next-Router-Prefetch": "1" },
        }),
      ),
    ).toBe(false);
    expect(
      isTvDocumentHtmlRequest(
        request("https://example.com/display/ABC12D", {
          headers: { Accept: "text/x-component" },
        }),
      ),
    ).toBe(false);
  });
});