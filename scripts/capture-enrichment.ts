import { mkdir, writeFile } from "node:fs/promises";
import { investigate } from "../src/lib/engine";
import { enrichCase, verifyEnrichment } from "../src/lib/enrichment";
import { saveCase, saveEnrichment } from "../src/lib/store";
const query = process.argv[2] || "0xce970e26c2df33ab787531d37d5e9123bf80b6c6b858441f289f670e2458efee";
const record = await investigate({ mode: "live", query }); const evidence = await enrichCase(record); const verification = verifyEnrichment(record, evidence);
await saveCase(record); await saveEnrichment(record.id, { evidence, verification }); await mkdir("outputs", { recursive: true });
await writeFile("outputs/historical-enrichment.json", JSON.stringify({ record, evidence, verification }, null, 2));
console.log(JSON.stringify({ caseId: record.id, price: evidence.price, traceFrames: evidence.trace.length, verification, limitations: evidence.limitations }, null, 2));
