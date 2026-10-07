import { randomUUID } from "node:crypto";
import { type CaseRecord, type Verdict } from "./domain";
import { digest, TRANSFER_TOPIC, USDC, validateSnapshot } from "./ethereum";

// Independent implementation: inspect ABI words directly; do not reuse Flow Agent's
// decoded transfers, aggregate results, confidence or reasoning.
export function verify(record: CaseRecord, claimId: string): Verdict {
  const claim = record.claims.find((item) => item.id === claimId);
  if (!claim) throw new Error("Claim not found.");
  const snapshot = validateSnapshot(record.snapshot);
  const evidenceHash = digest({ chainId: 1, mode: record.mode, snapshot });
  if (evidenceHash !== record.evidenceHash) throw new Error("Evidence integrity check failed.");
  let incoming = 0n, outgoing = 0n;
  const relevantIds: string[] = [];
  for (const log of snapshot.receipt.logs) {
    if (log.address.toLowerCase() !== USDC || log.topics[0]?.toLowerCase() !== TRANSFER_TOPIC?.toLowerCase()) continue;
    if (log.topics.length !== 3 || !/^0x[0-9a-fA-F]{64}$/.test(log.data) || log.topics.slice(1).some((topic) => !/^0x0{24}[0-9a-fA-F]{40}$/.test(topic))) throw new Error("Verifier rejected malformed transfer evidence.");
    const from = `0x${log.topics[1].slice(-40)}`.toLowerCase(), to = `0x${log.topics[2].slice(-40)}`.toLowerCase();
    if (from === claim.actor || to === claim.actor) relevantIds.push(`log-${BigInt(log.logIndex)}`);
    if (to === claim.actor) incoming += BigInt(log.data);
    if (from === claim.actor) outgoing += BigInt(log.data);
  }
  const missing = relevantIds.some((id) => !claim.evidenceIds.includes(id)) || claim.evidenceIds.some((id) => !relevantIds.includes(id));
  const insufficient = claim.method === "flash-loan" || !relevantIds.length || missing || claim.expectedRaw === undefined;
  const reproduced = claim.method === "gross-outflow" ? outgoing : incoming - outgoing;
  const claimed = claim.expectedRaw === undefined ? null : BigInt(claim.expectedRaw);
  const difference = claimed === null ? 0n : reproduced > claimed ? reproduced - claimed : claimed - reproduced;
  // Exact base-unit equality is required; confidence scores cannot relax arithmetic.
  const status = insufficient ? "insufficient" : difference === 0n ? "verified" : "contested";
  const timestamp = new Date().toISOString();
  const proof: Verdict["proof"] = { version: "1", caseId: record.id, claimId, evidenceHash, claimHash: digest(claim), status, verifier: "independent/raw-abi-words-v1", mode: record.mode, timestamp };
  return { id: randomUUID(), caseId: record.id, claimId, status, claimedRaw: claimed?.toString() ?? null, reproducedRaw: insufficient ? null : reproduced.toString(), deviationBps: insufficient || claimed === null ? null : claimed === 0n ? difference === 0n ? "0" : null : (difference * 10000n / (claimed < 0n ? -claimed : claimed)).toString(), toleranceBps: 0, reason: claim.method === "flash-loan" ? "Transfer logs cannot prove a flash loan. Supply protocol events or a trace." : missing ? "Cited evidence does not cover every actor transfer." : !relevantIds.length ? "No relevant USDC transfer evidence was found." : status === "verified" ? "Independent raw-log reconstruction exactly matches the claim in USDC base units." : "Independent reconstruction contradicts the claimed amount.", checks: ["Raw snapshot validated", "Evidence commitment matched", `${relevantIds.length} actor transfers independently decoded`, insufficient ? "Required evidence coverage unavailable" : "Exact 6-decimal USDC arithmetic compared"], createdAt: timestamp, evidenceHash, proofHash: digest(proof), proof };
}
