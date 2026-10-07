import { mkdir, readFile, readdir, writeFile, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { CaseRecord, Verdict } from "./domain";

const root = () => path.resolve(/* turbopackIgnore: true */ process.env.CASE_STORE_DIR || path.join(process.cwd(), ".data"));
function safeId(id: string) { if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid record identifier."); return id; }
async function save(folder: string, id: string, data: unknown) {
  const directory = path.join(/* turbopackIgnore: true */ root(), folder); await mkdir(directory, { recursive: true });
  const target = path.join(directory, `${safeId(id)}.json`), temporary = `${target}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(data, null, 2), { flag: "wx" }); await rename(temporary, target);
}
export const saveCase = (record: CaseRecord) => save("cases", record.id, record);
export const saveVerdict = (verdict: Verdict) => save("verdicts", verdict.id, verdict);
export const saveAnalysis = (caseId: string, analysis: unknown) => save("analyses", randomUUID(), { caseId, analysis });
export const saveEnrichment = (caseId: string, enrichment: unknown) => save("enrichments", randomUUID(), { caseId, enrichment });
export const saveAttestation = (verdictId: string, attestation: unknown) => save("attestations", randomUUID(), { verdictId, attestation });
export async function getVerdict(id: string): Promise<Verdict> { return JSON.parse(await readFile(path.join(root(), "verdicts", `${safeId(id)}.json`), "utf8")); }
export async function getCase(id: string): Promise<CaseRecord> { return JSON.parse(await readFile(path.join(root(), "cases", `${safeId(id)}.json`), "utf8")); }
export async function deleteCase(id: string): Promise<void> { await unlink(path.join(root(), "cases", `${safeId(id)}.json`)); }
export async function listCases() {
  const directory = path.join(root(), "cases"); await mkdir(directory, { recursive: true });
  const files = (await readdir(directory)).filter((name) => /^[0-9a-f-]{36}\.json$/i.test(name));
  const records = await Promise.all(files.map(async (file) => JSON.parse(await readFile(path.join(directory, file), "utf8")) as CaseRecord));
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50).map(({ id, createdAt, mode, query, summary }) => ({ id, createdAt, mode, query, summary }));
}
