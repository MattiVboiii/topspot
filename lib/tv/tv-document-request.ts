export function isTvDocumentHtmlRequest(request: Request): boolean {
  if (request.method !== "GET") return false;

  const pathname = new URL(request.url).pathname;
  if (pathname.endsWith(".rsc") || pathname.endsWith(".json")) return false;

  if (request.headers.get("RSC") === "1") return false;
  if (request.headers.get("Next-Router-Prefetch") === "1") return false;

  const accept = request.headers.get("Accept") ?? "";
  if (accept.includes("text/x-component")) return false;

  return true;
}