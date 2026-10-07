import { z } from "zod";
import { getCase, getVerdict } from "@/lib/store";
import { prepareReceipt } from "@/lib/onchain";
import { rpc, fetchSnapshot } from "@/lib/rpc";
import { checkOrigin, failure, readBody } from "@/lib/http";
import { addressSchema } from "@/lib/domain";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    checkOrigin(request);
    const { claimId, verdictId } = z.object({ claimId: z.enum(["net-flow", "gross-outflow", "flash-loan"]), verdictId: z.string().uuid() }).parse(await readBody(request));
    if (!process.env.BOT_RECEIPT_ADDRESS) throw new Error("BOT receipt contract is not deployed/configured yet. Local proof is already available.");
    const address = addressSchema.parse(process.env.BOT_RECEIPT_ADDRESS);
    const url = process.env.BOT_RPC_URL; const chainId = Number(process.env.BOT_CHAIN_ID || "677");
    if (!url || chainId !== 677) throw new Error("Configure the verified BOT mainnet RPC and receipt address before preparing a transaction.");
    if (BigInt(await rpc<string>("eth_chainId", [], url)) !== 677n) throw new Error("BOT RPC network mismatch.");
    const code = await rpc<string>("eth_getCode", [address, "latest"], url); if (code === "0x") throw new Error("No deployed contract at the configured address.");
    const record = await getCase((await context.params).id);
    if (record.mode !== "live") throw new Error("Only live evidence can prepare an attestation.");
    const snapshot = await fetchSnapshot(record.query);
    const prepared = prepareReceipt({ ...record, snapshot }, claimId, address as `0x${string}`, await getVerdict(verdictId));
    const explorer = process.env.BOT_EXPLORER_URL || "";
    if (explorer && !explorer.startsWith("https://")) throw new Error("Explorer must be a verified HTTPS URL.");
    return Response.json({ ...prepared, chainId, explorer });
  } catch (error) { return failure(error); }
}
