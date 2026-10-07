import assert from "node:assert/strict";
import test from "node:test";
import { investigate } from "../src/lib/engine";
import { aggregate, canonical, digest, makeDemo, parseTransfers, validateSnapshot } from "../src/lib/ethereum";
import { verify } from "../src/lib/verifier";
import { prepareReceipt } from "../src/lib/onchain";
test("supported case reproduces exact raw amount, independently of decoded flow", async () => {
  const record = await investigate({ mode: "demo" });
  record.transfers = []; // Investigator's derived cache is not a verifier input.
  const verdict = verify(record, "net-flow");
  assert.equal(verdict.status, "verified"); assert.equal(verdict.reproducedRaw, "426991000000");
  assert.equal(digest(verdict.proof), verdict.proofHash);
});
test("inflated claim is contested and flash hypothesis is insufficient", async () => {
  const record = await investigate({ mode: "demo", scenario: "contested" });
  assert.equal(verify(record, "net-flow").status, "contested");
  assert.equal(verify(record, "gross-outflow").status, "verified");
  assert.equal(verify(record, "flash-loan").status, "insufficient");
});
test("tampered evidence and omitted citations fail", async () => {
  const record = await investigate({ mode: "demo" }); record.claims[0].evidenceIds.pop();
  assert.equal(verify(record, "net-flow").status, "insufficient");
  record.snapshot.receipt.logs[0].data = `0x${"0".repeat(64)}`;
  assert.throws(() => verify(record, "net-flow"), /integrity/);
});
test("receipt identity, removed logs, duplicate indexes and malformed data rejected", () => {
  const snapshot = makeDemo(); snapshot.receipt.transactionHash = digest("different");
  assert.throws(() => validateSnapshot(snapshot), /same block/);
  const duplicate = makeDemo(); duplicate.receipt.logs[1].logIndex = duplicate.receipt.logs[0].logIndex;
  assert.throws(() => validateSnapshot(duplicate), /Duplicate/);
  const removed = makeDemo(); removed.receipt.logs[0].removed = true;
  assert.throws(() => validateSnapshot(removed), /removed/);
  const malformed = makeDemo(); malformed.receipt.logs[0].data = "0x01";
  assert.throws(() => parseTransfers(malformed), /Malformed/);
});
test("import stays untrusted and cannot prepare a mainnet receipt", async () => {
  const record = await investigate({ mode: "import", snapshot: makeDemo() });
  assert.equal(record.mode, "import");
  assert.throws(() => prepareReceipt(record, "net-flow", "0x1111111111111111111111111111111111111111"), /cannot be submitted/);
});
test("no USDC, reversed/net-negative flow and self-transfers handled", async () => {
  const empty = makeDemo(); empty.receipt.logs = [];
  assert.equal(verify(await investigate({ mode: "import", snapshot: empty }), "net-flow").status, "insufficient");
  const transfers = parseTransfers(makeDemo());
  assert.equal(aggregate(transfers, "0x2222222222222222222222222222222222222222").net, 25000000000n);
  const self = { ...transfers[0], from: transfers[0].to };
  assert.equal(aggregate([self], self.from).net, 0n);
});
test("canonical commitments ignore object key ordering", () => {
  assert.equal(canonical({ b: [1, 2], a: 3 }), canonical({ a: 3, b: [1, 2] }));
  assert.notEqual(digest({ a: [1, 2] }), digest({ a: [2, 1] }));
});
test("1000 seeded flow conservation checks retain precision", () => {
  let seed = 45n;
  for (let index = 0; index < 1000; index++) {
    seed = (seed * 1103515245n + 12345n) % (2n ** 63n);
    const transfer = { id: "x", from: "alice", to: "bob", raw: (seed * 100000000000n).toString(), amount: "", token: "", logIndex: "0x0" };
    assert.equal(aggregate([transfer], "alice").net + aggregate([transfer], "bob").net, 0n);
  }
});
