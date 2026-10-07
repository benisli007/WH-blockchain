import test from "node:test";
import assert from "node:assert/strict";
import { investigate } from "../src/lib/engine";
import { validateAnalysis, analyzeWithModel } from "../src/lib/model";
test("model output rejects fabricated references and malformed hypotheses", async () => {
  const record = await investigate({ mode: "demo" });
  const valid = { summary: "USDC flow", observations: [{ statement: "Transfer observed", evidenceIds: [record.evidence[0].id] }], hypotheses: [], uncertainty: "Causality unknown" };
  assert.equal(validateAnalysis(valid, record).summary, "USDC flow");
  assert.throws(() => validateAnalysis({ ...valid, observations: [{ statement: "Invented", evidenceIds: ["fake"] }] }, record), /nonexistent/);
  assert.throws(() => validateAnalysis({ ...valid, hypotheses: [{ statement: "Flash loan", evidenceIds: ["log-0"] }] }, record));
});
test("missing AI configuration reports the dependency without affecting case arithmetic", async () => {
  const previousKey = process.env.OPENAI_API_KEY, previousModel = process.env.OPENAI_MODEL;
  delete process.env.OPENAI_API_KEY; delete process.env.OPENAI_MODEL;
  try { await assert.rejects(analyzeWithModel(await investigate({ mode: "demo" })), /requires OPENAI_API_KEY/); }
  finally { if (previousKey) process.env.OPENAI_API_KEY = previousKey; if (previousModel) process.env.OPENAI_MODEL = previousModel; }
});
test("Responses adapter validates structured content and rejects incomplete output", async () => {
  const savedFetch = globalThis.fetch, oldKey = process.env.OPENAI_API_KEY, oldModel = process.env.OPENAI_MODEL;
  process.env.OPENAI_API_KEY = "synthetic-test-key"; process.env.OPENAI_MODEL = "test-model";
  try {
    const record = await investigate({ mode: "demo" });
    globalThis.fetch = async (_url, request) => {
      const input = JSON.parse(request?.body as string);
      assert.equal(input.store, false); assert.equal(input.text.format.strict, true);
      return Response.json({ status: "completed", output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text: JSON.stringify({ summary: "Observed flow", observations: [{ statement: "Transfer", evidenceIds: [record.evidence[0].id] }], hypotheses: [], uncertainty: "Causality unknown" }) }] }] });
    };
    assert.equal((await analyzeWithModel(record)).status, "unverified-model-output");
    globalThis.fetch = async () => Response.json({ status: "incomplete", output: [] });
    await assert.rejects(analyzeWithModel(record), /incomplete/);
  } finally {
    globalThis.fetch = savedFetch;
    if (oldKey) process.env.OPENAI_API_KEY = oldKey; else delete process.env.OPENAI_API_KEY;
    if (oldModel) process.env.OPENAI_MODEL = oldModel; else delete process.env.OPENAI_MODEL;
  }
});
