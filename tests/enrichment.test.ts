import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeAbiParameters, parseAbiParameters } from "viem";
import { investigate } from "../src/lib/engine";
import { digest } from "../src/lib/ethereum";
import { decodeHistoricalPrice, flattenTrace, USDC_USD_FEED, verifyEnrichment, type Enrichment, type PriceEvidence } from "../src/lib/enrichment";
const rawPrice = (): PriceEvidence => ({ feed: USDC_USD_FEED, blockNumber: "0x1", blockHash: `0x${"a".repeat(64)}`, blockTimestamp: "0x3e8", maxAgeSeconds: 86400, decimalsRaw: encodeAbiParameters(parseAbiParameters("uint8"), [8]), descriptionRaw: encodeAbiParameters(parseAbiParameters("string"), ["USDC / USD"]), roundRaw: encodeAbiParameters(parseAbiParameters("uint80,int256,uint256,uint256,uint80"), [1n, 99990000n, 900n, 950n, 1n]) });
test("historical oracle decodes exact price and rejects negative/stale/future rounds", () => {
  assert.equal(decodeHistoricalPrice(rawPrice()).price, "0.9999");
  for (const answer of [-1n, 0n]) assert.throws(() => decodeHistoricalPrice({ ...rawPrice(), roundRaw: encodeAbiParameters(parseAbiParameters("uint80,int256,uint256,uint256,uint80"), [1n, answer, 900n, 950n, 1n]) }));
  assert.throws(() => decodeHistoricalPrice({ ...rawPrice(), blockTimestamp: "0x2" }));
  assert.throws(() => decodeHistoricalPrice({ ...rawPrice(), blockTimestamp: "0xffffff" }));
});
test("trace enforces root identity, bounds depth, and propagates reverted parents", async () => {
  const record = await investigate({ mode: "demo" }); const tx = record.snapshot.transaction;
  const child = { type: "CALL", from: tx.from, to: tx.to!, input: "0x12345678", error: "revert", calls: [{ type: "CALL", from: tx.from, to: tx.to!, input: "0x", value: "0x5" }] };
  const raw = { type: "CALL", from: tx.from, to: tx.to!, input: tx.input, calls: [child] };
  assert.deepEqual(flattenTrace(raw, record).map((row) => row.reverted), [false, true, true]);
  assert.throws(() => flattenTrace({ ...raw, input: "0x12345678" }, record));
  const deep: typeof raw = { ...raw, calls: [] }; let cursor: { calls?: unknown[] } = deep;
  for (let i = 0; i < 70; i++) { const node = { type: "CALL", from: tx.from, input: "0x", calls: [] }; cursor.calls = [node]; cursor = node; }
  assert.throws(() => flattenTrace(deep, record));
});
test("independent enrichment verifier rejects changed summaries and wrong block", async () => {
  const record = await investigate({ mode: "demo" }); const raw = { price: { ...rawPrice(), blockHash: record.snapshot.receipt.blockHash, blockNumber: record.snapshot.receipt.blockNumber }, trace: null };
  const evidence: Enrichment = { version: "1", caseId: record.id, transactionHash: record.query, evidenceHash: record.evidenceHash, createdAt: new Date().toISOString(), raw, commitment: digest({ caseId: record.id, evidenceHash: record.evidenceHash, raw }), price: decodeHistoricalPrice(raw.price), trace: [], limitations: [] };
  assert.equal(verifyEnrichment(record, evidence).status, "reproduced-provider-evidence");
  assert.throws(() => verifyEnrichment({ ...record, snapshot: { ...record.snapshot, transaction: { ...record.snapshot.transaction, input: "0x12345678" } } }, evidence));
  assert.throws(() => verifyEnrichment(record, { ...evidence, price: { ...evidence.price!, price: "1" } }));
  assert.throws(() => verifyEnrichment(record, { ...evidence, raw: { ...raw, price: { ...raw.price, blockHash: `0x${"b".repeat(64)}` } } }));
});
test("independent trace walker accepts empty-input frames and rejects fabricated summaries", async () => {
  const record = await investigate({ mode: "demo" }); const tx = record.snapshot.transaction;
  const trace = { type: "CALL", from: tx.from, to: tx.to!, input: tx.input, calls: [{ type: "SELFDESTRUCT", from: tx.to!, to: tx.from, value: "0x5" }] };
  const raw = { price: null, trace };
  const evidence: Enrichment = { version: "1", caseId: record.id, transactionHash: record.query, evidenceHash: record.evidenceHash, createdAt: new Date().toISOString(), raw, commitment: digest({ caseId: record.id, evidenceHash: record.evidenceHash, raw }), price: null, trace: flattenTrace(trace, record), limitations: [] };
  assert.equal(verifyEnrichment(record, evidence).status, "reproduced-provider-evidence");
  assert.throws(() => verifyEnrichment(record, { ...evidence, trace: evidence.trace.slice(0, 1) }));
});
