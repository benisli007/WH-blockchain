import assert from "node:assert/strict";
import fs from "node:fs";
import { keccak256, toHex } from "viem";
const base = process.env.TEST_BASE_URL || "http://localhost:3001";
async function post(path, body) { const response = await fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return { response, body: await response.json() }; }
async function create(body) {
  const response = await fetch(base + "/api/cases", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  assert.equal(response.status, 200); const messages = (await response.text()).trim().split("\n").map(JSON.parse);
  const result = messages.find((message) => message.type === "result"); assert.ok(result, JSON.stringify(messages)); return result.record;
}
const supported = await create({ mode: "demo" });
const first = await post(`/api/cases/${supported.id}/challenge`, { claimId: "net-flow" }); assert.equal(first.body.status, "verified");
const flash = await post(`/api/cases/${supported.id}/challenge`, { claimId: "flash-loan" }); assert.equal(flash.body.status, "insufficient");
const contested = await create({ mode: "demo", scenario: "contested" });
assert.equal((await post(`/api/cases/${contested.id}/challenge`, { claimId: "net-flow" })).body.status, "contested");
const imported = await create({ mode: "import", snapshot: JSON.parse(fs.readFileSync("docs/examples/live-snapshot.json", "utf8")) }); assert.equal(imported.mode, "import");
assert.equal((await post("/api/cases", { mode: "live", query: "not-a-hash" })).response.status, 400);
const proofText = await (await fetch(base + `/api/proofs/${first.body.id}`)).text(); assert.equal(keccak256(toHex(proofText)), first.body.proofHash);
const reopened = await (await fetch(base + `/api/cases/${supported.id}`)).json(); assert.equal(reopened.evidenceHash, supported.evidenceHash);
const cross = await fetch(base + "/api/cases", { method: "POST", headers: { Origin: "https://unrelated.example", "Content-Type": "application/json" }, body: JSON.stringify({ mode: "demo" }) }); assert.equal(cross.status, 400);
const analysis = await post(`/api/cases/${supported.id}/analysis`);
if (analysis.response.status === 200) {
  assert.equal(analysis.body.status, "unverified-model-output");
  assert.ok(Array.isArray(analysis.body.observations) && analysis.body.observations.length > 0, "model analysis should contain observations");
} else {
  assert.equal(analysis.response.status, 400); assert.match(analysis.body.error, /requires (OPENAI|DEEPSEEK)_API_KEY/);
}
const live = await create({ mode: "live", query: "0xce970e26c2df33ab787531d37d5e9123bf80b6c6b858441f289f670e2458efee", actor: "0xbbbbbbbbbb9cc5e90e3b3af64bdaf62c37eeffcb" });
const liveVerdict = await post(`/api/cases/${live.id}/challenge`, { claimId: "gross-outflow" }); assert.equal(liveVerdict.body.status, "verified"); assert.equal(liveVerdict.body.reproducedRaw, "1364105764897");
console.log("API smoke passed: demo/live/import, verified/contested/insufficient, proof byte hash, history, input/origin validation, model analysis branch. Live verification re-fetched evidence.");
