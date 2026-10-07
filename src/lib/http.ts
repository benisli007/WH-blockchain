export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  // Next.js normalizes request.url to the bound hostname, so the browser's
  // Origin (e.g. http://127.0.0.1:3001) can differ from new URL(request.url).origin.
  // The standard same-origin signal is Origin vs the Host header.
  const host = request.headers.get("host");
  try {
    if (host && new URL(origin).host.toLowerCase() === host.toLowerCase()) return;
  } catch { /* fall through to rejection */ }
  if (origin === new URL(request.url).origin) return;
  throw new Error("Cross-origin writes are not allowed.");
}
export async function readBody(request: Request) {
  if (Number(request.headers.get("content-length") || 0) > 2000000) throw new Error("Request is too large.");
  const reader = request.body?.getReader(); if (!reader) throw new Error("JSON body required.");
  let size = 0, text = ""; const decoder = new TextDecoder();
  while (true) { const { value, done } = await reader.read(); if (done) break; size += value.length; if (size > 2000000) { await reader.cancel(); throw new Error("Request is too large."); } text += decoder.decode(value, { stream: true }); }
  return JSON.parse(text + decoder.decode());
}
export function failure(error: unknown, status = 400) {
  // Never return RPC URLs or environment values in a failure response.
  const message = error instanceof Error ? error.message : "Request failed.";
  return Response.json({ error: message.includes("ENOENT") ? "Record not found." : message.includes("fetch failed") ? "External service unavailable." : message }, { status: message.includes("ENOENT") ? 404 : status });
}
