import { encodeFunctionData, parseAbi, type Address, type Hex } from "viem";
import { digest } from "./ethereum";
import { verify } from "./verifier";
import type { CaseRecord, Verdict } from "./domain";
export const receiptAbi = parseAbi(["function attest(bytes32 caseKey, bytes32 evidenceHash, bytes32 proofHash)", "function receipts(address attester, bytes32 caseKey) view returns (bytes32 evidenceHash, bytes32 proofHash, uint64 timestamp)", "event Attested(address indexed attester, bytes32 indexed caseKey, bytes32 evidenceHash, bytes32 proofHash)"]);
export const reputationAbi = parseAbi(["function giveFeedback(uint256 agentId, int128 value, uint8 valueDecimals, string tag1, string tag2, string endpoint, string feedbackURI, bytes32 feedbackHash)"]);
export function prepareReceipt(record: CaseRecord, claimId: string, address: Address, stored?: Verdict) {
  if (record.mode !== "live") throw new Error("Demo/import evidence cannot be submitted as a live chain receipt.");
  const checked = verify(record, claimId);
  const verdict = stored || checked;
  if (checked.status !== "verified" || verdict.status !== "verified") throw new Error("Only independently verified claims can prepare an attestation.");
  if (verdict.caseId !== record.id || verdict.claimId !== claimId || verdict.evidenceHash !== checked.evidenceHash || verdict.proof.claimHash !== checked.proof.claimHash || digest(verdict.proof) !== verdict.proofHash) throw new Error("Stored proof does not match this case and claim.");
  // Claim hash prevents conflating different challenged claims in the same case.
  const key = digest({ caseId: record.id, claimId, evidenceHash: record.evidenceHash });
  return { to: address, data: encodeFunctionData({ abi: receiptAbi, functionName: "attest", args: [key, record.evidenceHash as Hex, verdict.proofHash as Hex] }), proofHash: verdict.proofHash, verdict, caseKey: key };
}
export function prepareFeedback(agentId: bigint, registry: Address, proofHash: Hex, endpoint: string, uri: string) {
  if (agentId < 0n) throw new Error("Invalid registered agent ID.");
  return { to: registry, data: encodeFunctionData({ abi: reputationAbi, functionName: "giveFeedback", args: [agentId, 100n, 0, "token-flow", "reproduced", endpoint, uri, proofHash] }) };
}
