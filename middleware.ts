import { patchChromium69TvHtml } from "@/lib/tv/patch-chromium69-html";
import { isTvDocumentHtmlRequest } from "@/lib/tv/tv-document-request";
import { type NextRequest, NextResponse } from "next/server";

const TV_HTML_PATCH_BYPASS = "x-topspot-tv-html-patch";

export async function middleware(request: NextRequest) {
  if (
    request.headers.get(TV_HTML_PATCH_BYPASS) ||
    !isTvDocumentHtmlRequest(request)
  ) {
    return NextResponse.next();
  }

  const headers = new Headers(request.headers);
  headers.set(TV_HTML_PATCH_BYPASS, "1");

  let response: Response;
  try {
    response = await fetch(request, { headers });
  } catch {
    return NextResponse.next();
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) {
    return response;
  }

  const html = await response.text();
  const outHeaders = new Headers(response.headers);
  outHeaders.delete("content-encoding");
  outHeaders.delete("content-length");

  return new NextResponse(patchChromium69TvHtml(html), {
    status: response.status,
    headers: outHeaders,
  });
}

export const config = {
  matcher: ["/tv", "/display/:path*"],
};