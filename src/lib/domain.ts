import { z } from "zod";

export const hashSchema = z.string().regex(/^0x[0-9a-fA-F]{64}$/);
export const addressSchema = z.string().regex(/^0x[0-9a-fA-F]{40}$/);
const quantity = z.string().regex(/^0x[0-9a-fA-F]+$/);
export const logSchema = z.object({ address: addressSchema, topics: z.array(hashSchema).max(4), data: z.string().regex(/^0x(?:[0-9a-fA-F]{2})*$/), logIndex: quantity, removed: z.boolean().optional() });
export const snapshotSchema = z.object({
  transaction: z.object({ hash: hashSchema, from: addressSchema, to: addressSchema.nullable(), input: z.string().regex(/^0x(?:[0-9a-fA-F]{2})*$/), blockHash: hashSchema }),
  receipt: z.object({ transactionHash: hashSchema, blockHash: hashSchema, blockNumber: quantity, status: z.enum(["0x0", "0x1"]), gasUsed: quantity, logs: z.array(logSchema).max(2000) }),
});
export type Snapshot = z.infer<typeof snapshotSchema>;
export type Mode = "demo" | "live" | "import";
export type Evidence = { id: string; label: string; value: string; source: string; logIndex?: string; url?: string };
export type Claim = { id: string; title: string; statement: string; kind: "observation" | "calculation" | "hypothesis"; method: "net-flow" | "gross-outflow" | "flash-loan"; actor: string; expectedRaw?: string; confidence: number | null; evidenceIds: string[]; status: "unverified" | "insufficient" };
export type Transfer = { id: string; from: string; to: string; raw: string; amount: string; token: string; logIndex: string };
export type AgentEvent = { agent: string; action: string; status: "running" | "complete" | "limited"; detail: string; timestamp: string };
export type CaseRecord = { version: "1"; id: string; createdAt: string; mode: Mode; chainId: 1; query: string; actor: string; snapshot: Snapshot; evidenceHash: string; transfers: Transfer[]; claims: Claim[]; evidence: Evidence[]; events: AgentEvent[]; limitations: string[]; probe: { passed: boolean; detail: string }; summary: string };
export type Verdict = { id: string; caseId: string; claimId: string; status: "verified" | "contested" | "insufficient"; claimedRaw: string | null; reproducedRaw: string | null; deviationBps: string | null; toleranceBps: number; reason: string; checks: string[]; createdAt: string; evidenceHash: string; proofHash: string; proof: { version: "1"; caseId: string; claimId: string; evidenceHash: string; claimHash: string; status: string; verifier: string; mode: Mode; timestamp: string } };
export const createInputSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("demo"), scenario: z.enum(["supported", "contested"]).default("supported") }),
  z.object({ mode: z.literal("live"), query: hashSchema, actor: addressSchema.optional() }),
  z.object({ mode: z.literal("import"), snapshot: snapshotSchema, actor: addressSchema.optional() }),
]);
