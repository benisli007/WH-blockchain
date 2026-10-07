import test from "node:test";
import assert from "node:assert/strict";
import { investigate } from "../src/lib/engine";
import { analyzeWithModel } from "../src/lib/model";
test("DeepSeek dispatch uses JSON chat API and enforces completion, schema and citations", async () => {
  const oldFetch = globalThis.fetch; const names = ["AI_PROVIDER", "DEEPSEEK_API_KEY", "DEEPSEEK_MODEL"];
  const saved = names.map((key) => process.env[key]);
  process.env.AI_PROVIDER = "deepseek"; process.env.DEEPSEEK_API_KEY = "synthetic-test-key"; process.env.DEEPSEEK_MODEL = "test-model";
  try {
    const record = await investigate({ mode: "demo" });
    const value = { summary: "Observed transfer", observations: [{ statement: "Transfer observed", evidenceIds: [record.evidence[0].id] }], hypotheses: [], uncertainty: "Causality unknown" };
    globalThis.fetch = async (url, init) => { assert.equal(url, "https://api.deepseek.com/chat/completions"); const body = JSON.parse(init?.body as string); assert.equal(body.response_format.type, "json_object"); assert.equal(body.thinking.type, "disabled"); return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(value), reasoning_content: "ignored" } }] }); };
    assert.equal((await analyzeWithModel(record)).model, "deepseek/test-model");
    globalThis.fetch = async () => Response.json({ choices: [{ finish_reason: "length", message: { content: JSON.stringify(value) } }] });
    await assert.rejects(analyzeWithModel(record), /incomplete/);
    globalThis.fetch = async () => Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ ...value, observations: [{ statement: "Invented", evidenceIds: ["fake"] }] }) } }] });
    await assert.rejects(analyzeWithModel(record), /nonexistent/);
    globalThis.fetch = async () => Response.json({ choices: [{ finish_reason: "stop", message: { content: "" } }] });
    await assert.rejects(analyzeWithModel(record), /empty/);
    delete process.env.DEEPSEEK_API_KEY; await assert.rejects(analyzeWithModel(record), /requires DEEPSEEK_API_KEY/);
  } finally { globalThis.fetch = oldFetch; names.forEach((key, index) => { if (saved[index] === undefined) delete process.env[key]; else process.env[key] = saved[index]; }); }
});
