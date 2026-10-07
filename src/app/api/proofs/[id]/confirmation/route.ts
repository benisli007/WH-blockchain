import { decodeEventLog } from "viem";
import { z } from "zod";
import { addressSchema, hashSchema } from "@/lib/domain";
import { getCase, getVerdict, saveAttestation } from "@/lib/store";
import { checkOrigin, failure, readBody } from "@/lib/http";
import { rpc } from "@/lib/rpc";
import { prepareReceipt, receiptAbi } from "@/lib/onchain";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    checkOrigin(request); const { hash, account } = z.object({ hash: hashSchema, account: addressSchema }).parse(await readBody(request));
    const verdict = await getVerdict((await context.params).id), record = await getCase(verdict.caseId);
    const address = addressSchema.parse(process.env.BOT_RECEIPT_ADDRESS), url = process.env.BOT_RPC_URL;
    if (!url || BigInt(await rpc<string>("eth_chainId", [], url)) !== 677n) throw new Error("BOT network is not configured or has a chain mismatch.");
    const prepared = prepareReceipt(record, verdict.claimId, address as `0x${string}`, verdict);
    const receipt = await rpc<{ status: string; from: string; to: string; transactionHash: string; blockHash: string; blockNumber: string; logs: { address: string; data: string; topics: string[] }[] }>("eth_getTransactionReceipt", [hash], url);
    if (receipt.status !== "0x1" || receipt.to?.toLowerCase() !== address.toLowerCase() || receipt.from.toLowerCase() !== account.toLowerCase() || receipt.transactionHash.toLowerCase() !== hash.toLowerCase()) throw new Error("Transaction does not match this successful receipt submission.");
    const block = await rpc<{ hash: string }>("eth_getBlockByNumber", [receipt.blockNumber, false], url);
    if (block.hash.toLowerCase() !== receipt.blockHash.toLowerCase()) throw new Error("Receipt was reorganized out of the canonical chain.");
    const match = receipt.logs.some((log) => {
      if (log.address.toLowerCase() !== address.toLowerCase()) return false;
      try { const event = decodeEventLog({ abi: receiptAbi, data: log.data as `0x${string}`, topics: log.topics as [`0x${string}`, ...`0x${string}`[]] }); return event.eventName === "Attested" && event.args.attester.toLowerCase() === account.toLowerCase() && event.args.caseKey === prepared.caseKey && event.args.evidenceHash === record.evidenceHash && event.args.proofHash === verdict.proofHash; } catch { return false; }
    });
    if (!match) throw new Error("Confirmed transaction lacks the expected evidence and proof commitment event.");
    await saveAttestation(verdict.id, { chainId: 677, hash, account, address, blockHash: receipt.blockHash });
    return Response.json({ confirmed: true, hash });
  } catch (error) { return failure(error); }
}
