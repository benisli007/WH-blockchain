import { createPublicClient, http, parseAbi } from "viem";
import { getCase, getVerdict } from "@/lib/store";
import { checkOrigin, failure } from "@/lib/http";
import { prepareFeedback, prepareReceipt } from "@/lib/onchain";
import { addressSchema } from "@/lib/domain";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    checkOrigin(request);
    const verdict = await getVerdict((await context.params).id), record = await getCase(verdict.caseId);
    const registry = addressSchema.parse(process.env.ERC8004_REPUTATION_ADDRESS);
    const agentId = BigInt(process.env.ERC8004_AGENT_ID || "-1");
    const url = process.env.ERC8004_RPC_URL;
    if (!url) throw new Error("Configure and verify an ERC-8004 registry, registered agent ID and RPC first.");
    prepareReceipt(record, verdict.claimId, registry as `0x${string}`, verdict);
    const client = createPublicClient({ transport: http(url) });
    const identity = await client.readContract({ address: registry as `0x${string}`, abi: parseAbi(["function getIdentityRegistry() view returns(address)"]), functionName: "getIdentityRegistry" });
    await client.readContract({ address: identity, abi: parseAbi(["function ownerOf(uint256) view returns(address)"]), functionName: "ownerOf", args: [agentId] });
    const proofURI = `${new URL(request.url).origin}/api/proofs/${verdict.id}`;
    return Response.json({ ...prepareFeedback(agentId, registry as `0x${string}`, verdict.proofHash as `0x${string}`, "/api/cases", proofURI), chainId: await client.getChainId(), feedbackURI: proofURI, disclosure: "Prepared only; signature and public HTTPS proof hosting are required. The agent owner cannot submit self-feedback." });
  } catch (error) { return failure(error); }
}
