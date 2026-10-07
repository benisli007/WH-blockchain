import assert from "node:assert/strict";
import test from "node:test";
import { checkOrigin } from "../src/lib/http";

function requestWith(headers: Record<string, string>, url = "http://localhost:3001/api/cases") {
  return new Request(url, { method: "POST", headers });
}

test("same-origin writes are accepted regardless of hostname normalization", () => {
  // Next.js may normalize request.url to the bound hostname, so the browser's
  // Origin (127.0.0.1) can differ from new URL(request.url).origin (localhost).
  checkOrigin(requestWith({ origin: "http://127.0.0.1:3001", host: "127.0.0.1:3001" }));
  checkOrigin(requestWith({ origin: "http://localhost:3001", host: "localhost:3001" }));
  checkOrigin(requestWith({})); // no Origin header (curl, server-to-server)
  checkOrigin(requestWith({ origin: "http://localhost:3001", host: "localhost:3001" }, "http://localhost:3001/api/cases"));
});

test("cross-origin writes are rejected", () => {
  assert.throws(
    () => checkOrigin(requestWith({ origin: "https://evil.example", host: "127.0.0.1:3001" })),
    /Cross-origin writes are not allowed/,
  );
  assert.throws(
    () => checkOrigin(requestWith({ origin: "http://127.0.0.1:9999", host: "127.0.0.1:3001" })),
    /Cross-origin writes are not allowed/,
  );
  assert.throws(
    () => checkOrigin(requestWith({ origin: "not a url", host: "127.0.0.1:3001" })),
    /Cross-origin writes are not allowed/,
  );
});
