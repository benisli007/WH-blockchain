import { z } from "zod";
import { decodeFunctionResult, encodeFunctionData, formatUnits, parseAbi, type Hex } from "viem";
import type { CaseRecord } from "./domain";
import { addressSchema, hashSchema } from "./domain";
import { digest, validateSnapshot } from "./ethereum";
import { fetchSnapshot, rpc } from "./rpc";

// Address from Chainlink's Ethereum feed directory. Read at the receipt block,
// never at latest; this is an oracle observation, not the transaction execution price.
export const USDC_USD_FEED = "0x8fFfFfd4AfB6115b954Bd326cbe7B4BA576818f6";
const feedAbi = parseAbi([
  "function decimals() view returns (uint8)",
  "function description() view returns (string)",
  "function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)",
]);
const hex = z.string().regex(/^0x(?:[0-9a-fA-F]{2})*$/);
const quantity = z.string().regex(/^0x[0-9a-fA-F]+$/);
export type CallFrame = { type: string; from: string; to?: string; input: string; value?: string; gasUsed?: string; error?: string; calls?: CallFrame[] };
const frameSchema: z.ZodType<CallFrame> = z.lazy(() => z.object({
  type: z.enum(["CALL", "STATICCALL", "DELEGATECALL", "CALLCODE", "CREATE", "CREATE2", "SELFDESTRUCT", "SUICIDE"]),
  from: addressSchema, to: addressSchema.optional(), input: hex.default("0x"), value: quantity.optional(), gasUsed: quantity.optional(), error: z.string().max(1000).optional(), calls: z.array(frameSchema).max(2000).optional(),
}));
export type TraceRow = { path: string; type: string; from: string; to: string | null; selector: string | null; valueWei: string; reverted: boolean };
export function flattenTrace(raw: unknown, record: CaseRecord): TraceRow[] {
  // Bound untrusted provider data before recursive validation.
  const stack: { node: unknown; depth: number }[] = [{ node: raw, depth: 0 }]; let count = 0;
  while (stack.length) {
    const { node, depth } = stack.pop()!;
    if (++count > 2000 || depth > 64 || !node || typeof node !== "object") throw new Error("Trace exceeds supported limits.");
    const calls = (node as { calls?: unknown }).calls;
    if (calls !== undefined && !Array.isArray(calls)) throw new Error("Invalid trace children.");
    for (const child of (calls ?? []) as unknown[]) stack.push({ node: child, depth: depth + 1 });
  }
  const root = frameSchema.parse(raw);
  if (root.from.toLowerCase() !== record.snapshot.transaction.from.toLowerCase() || (root.to ?? "").toLowerCase() !== (record.snapshot.transaction.to ?? "").toLowerCase() || root.input.toLowerCase() !== record.snapshot.transaction.input.toLowerCase() || root.error) throw new Error("Trace root does not match the successful transaction.");
  const rows: TraceRow[] = [];
  function walk(frame: CallFrame, path: string, reverted: boolean) {
    const failed = reverted || Boolean(frame.error);
    rows.push({ path, type: frame.type, from: frame.from.toLowerCase(), to: frame.to?.toLowerCase() ?? null, selector: frame.input.length >= 10 ? frame.input.slice(0, 10).toLowerCase() : null, valueWei: BigInt(frame.value ?? "0x0").toString(), reverted: failed });
    frame.calls?.forEach((child, index) => walk(child, `${path}.${index}`, failed));
  }
  walk(root, "0", false); return rows;
}
export type PriceEvidence = { feed: string; blockNumber: string; blockHash: string; blockTimestamp: string; descriptionRaw: string; decimalsRaw: string; roundRaw: string; maxAgeSeconds: number };
export function decodeHistoricalPrice(raw: PriceEvidence) {
  if (raw.feed.toLowerCase() !== USDC_USD_FEED.toLowerCase()) throw new Error("Unsupported price feed.");
  hashSchema.parse(raw.blockHash); quantity.parse(raw.blockNumber); quantity.parse(raw.blockTimestamp);
  const decimals = decodeFunctionResult({ abi: feedAbi, functionName: "decimals", data: hex.parse(raw.decimalsRaw) as Hex });
  const description = decodeFunctionResult({ abi: feedAbi, functionName: "description", data: hex.parse(raw.descriptionRaw) as Hex });
  const [roundId, answer, startedAt, updatedAt, answeredInRound] = decodeFunctionResult({ abi: feedAbi, functionName: "latestRoundData", data: hex.parse(raw.roundRaw) as Hex });
  const timestamp = BigInt(raw.blockTimestamp);
  if (decimals !== 8 || description !== "USDC / USD" || answer <= 0n || startedAt > updatedAt || updatedAt === 0n || updatedAt > timestamp || answeredInRound < roundId || !Number.isInteger(raw.maxAgeSeconds) || raw.maxAgeSeconds < 1 || raw.maxAgeSeconds > 172800) throw new Error("Historical oracle round failed validation.");
  const age = timestamp - updatedAt;
  if (age > BigInt(raw.maxAgeSeconds)) throw new Error("Historical oracle round is stale at the transaction block.");
  return { price: formatUnits(answer, decimals), answerRaw: answer.toString(), decimals, roundId: roundId.toString(), updatedAt: updatedAt.toString(), ageSeconds: age.toString() };
}
export type Enrichment = { version: "1"; caseId: string; transactionHash: string; evidenceHash: string; createdAt: string; raw: { price: PriceEvidence | null; trace: unknown | null }; commitment: string; price: ReturnType<typeof decodeHistoricalPrice> | null; trace: TraceRow[]; limitations: string[] };
export async function enrichCase(record: CaseRecord): Promise<Enrichment> {
  if (record.mode !== "live") throw new Error("Historical enrichment requires authenticated live mode, not demo/import.");
  const fresh = await fetchSnapshot(record.query);
  if (digest({ chainId: 1, mode: record.mode, snapshot: fresh }) !== record.evidenceHash) throw new Error("Original receipt changed; open a new case.");
  const limitations = ["Historical price is the block-end Chainlink USDC/USD oracle observation, not an execution price or proof of manipulation.", "Trace selectors are not protocol identities. Failed frames and their descendants are excluded from successful effects.", "This does not calculate multi-asset profit, acquisition cost, MEV revenue, or cross-transaction positions."];
  let priceRaw: PriceEvidence | null = null, price: Enrichment["price"] = null, traceRaw: unknown | null = null, trace: TraceRow[] = [];
  await Promise.all([
    (async () => {
      try {
        const block = await rpc<{ hash: string; timestamp: string }>("eth_getBlockByNumber", [fresh.receipt.blockNumber, false]);
        if (block.hash.toLowerCase() !== fresh.receipt.blockHash.toLowerCase()) throw new Error("Noncanonical price block.");
        const archiveUrl = process.env.ETHEREUM_ARCHIVE_RPC_URL || process.env.ETHEREUM_RPC_URL;
        if (BigInt(await rpc<string>("eth_chainId", [], archiveUrl)) !== 1n) throw new Error("Wrong archive chain.");
        const archiveBlock = await rpc<{ hash: string; timestamp: string }>("eth_getBlockByNumber", [fresh.receipt.blockNumber, false], archiveUrl);
        if (archiveBlock.hash.toLowerCase() !== block.hash.toLowerCase() || BigInt(archiveBlock.timestamp) !== BigInt(block.timestamp)) throw new Error("Archive provider block mismatch.");
        const call = (functionName: "decimals" | "description" | "latestRoundData") => rpc<string>("eth_call", [{ to: USDC_USD_FEED, data: encodeFunctionData({ abi: feedAbi, functionName }) }, { blockHash: block.hash, requireCanonical: true }], archiveUrl);
        const [decimalsRaw, descriptionRaw, roundRaw] = await Promise.all([call("decimals"), call("description"), call("latestRoundData")]);
        const candidate: PriceEvidence = { feed: USDC_USD_FEED, blockNumber: fresh.receipt.blockNumber, blockHash: block.hash, blockTimestamp: block.timestamp, decimalsRaw, descriptionRaw, roundRaw, maxAgeSeconds: 86400 };
        price = decodeHistoricalPrice(candidate); priceRaw = candidate;
      } catch { limitations.push("Historical oracle unavailable/invalid: configure an Ethereum archive RPC supporting EIP-1898 block-hash eth_call."); }
    })(),
    (async () => {
      try {
        const url = process.env.ETHEREUM_TRACE_RPC_URL || process.env.ETHEREUM_RPC_URL;
        if (BigInt(await rpc<string>("eth_chainId", [], url)) !== 1n) throw new Error("Wrong trace chain.");
        const traceReceipt = await rpc<{ blockHash: string }>("eth_getTransactionReceipt", [record.query], url);
        if (traceReceipt.blockHash.toLowerCase() !== fresh.receipt.blockHash.toLowerCase()) throw new Error("Trace provider block mismatch.");
        const candidate = await rpc<unknown>("debug_traceTransaction", [record.query, { tracer: "callTracer", timeout: "10s", tracerConfig: { onlyTopCall: false } }], url);
        trace = flattenTrace(candidate, record); traceRaw = candidate;
      } catch { limitations.push("Call trace unavailable/invalid: configure ETHEREUM_TRACE_RPC_URL with debug_traceTransaction + callTracer access."); }
    })(),
  ]);
  const raw = { price: priceRaw, trace: traceRaw }, createdAt = new Date().toISOString();
  return { version: "1", caseId: record.id, transactionHash: record.query, evidenceHash: record.evidenceHash, createdAt, raw, commitment: digest({ caseId: record.id, evidenceHash: record.evidenceHash, raw }), price, trace, limitations };
}

// Separate verifier reads raw ABI words and raw call frames; never trusts decoded summaries.
export function verifyEnrichment(record: CaseRecord, evidence: Enrichment) {
  if (digest({ chainId: 1, mode: record.mode, snapshot: validateSnapshot(record.snapshot) }) !== record.evidenceHash) throw new Error("Original case evidence integrity mismatch.");
  if (evidence.caseId !== record.id || evidence.transactionHash !== record.query || evidence.evidenceHash !== record.evidenceHash || digest({ caseId: record.id, evidenceHash: record.evidenceHash, raw: evidence.raw }) !== evidence.commitment) throw new Error("Enrichment integrity mismatch.");
  const checks: string[] = [];
  if (evidence.raw.price) {
    const p = evidence.raw.price;
    if (p.blockHash.toLowerCase() !== record.snapshot.receipt.blockHash.toLowerCase() || BigInt(p.blockNumber) !== BigInt(record.snapshot.receipt.blockNumber)) throw new Error("Price is not bound to the receipt block.");
    if (!/^0x[0-9a-fA-F]{320}$/.test(p.roundRaw) || !/^0x[0-9a-fA-F]{64}$/.test(p.decimalsRaw)) throw new Error("Malformed oracle ABI words.");
    const words = p.roundRaw.slice(2).match(/.{64}/g)!.map((word) => BigInt(`0x${word}`));
    const [round, answer, started, updated, answered] = words;
    if (p.feed.toLowerCase() !== USDC_USD_FEED.toLowerCase() || BigInt(p.decimalsRaw) !== 8n || round >= 2n ** 80n || answered >= 2n ** 80n || answer === 0n || answer >= 2n ** 255n || started > updated || updated === 0n || updated > BigInt(p.blockTimestamp) || answered < round || p.maxAgeSeconds !== 86400 || BigInt(p.blockTimestamp) - updated > 86400n) throw new Error("Oracle validation failed independently.");
    // Verify dynamic ABI string bytes independently, including offset and length.
    if (!/^0x[0-9a-fA-F]{192}$/.test(p.descriptionRaw) || BigInt(`0x${p.descriptionRaw.slice(2, 66)}`) !== 32n || BigInt(`0x${p.descriptionRaw.slice(66, 130)}`) !== 10n || Buffer.from(p.descriptionRaw.slice(130, 150), "hex").toString("utf8") !== "USDC / USD") throw new Error("Wrong oracle description.");
    if (!evidence.price || evidence.price.answerRaw !== answer.toString() || evidence.price.decimals !== 8 || evidence.price.price !== formatUnits(answer, 8) || evidence.price.roundId !== round.toString() || evidence.price.updatedAt !== updated.toString() || evidence.price.ageSeconds !== (BigInt(p.blockTimestamp) - updated).toString()) throw new Error("Derived price differs from raw evidence.");
    checks.push("Historical oracle independently reproduced from ABI words");
  } else if (evidence.price !== null) throw new Error("Price summary lacks raw evidence.");
  if (evidence.raw.trace) {
    // Validate shape/root first, then reproduce every output field using an independent iterative traversal.
    flattenTrace(evidence.raw.trace, record);
    const work = [{ node: evidence.raw.trace as CallFrame, path: "0", reverted: false }]; const reproduced: TraceRow[] = [];
    while (work.length) { const { node, path, reverted } = work.pop()!; const failed = reverted || Boolean(node.error); const input = node.input ?? "0x"; reproduced.push({ path, type: node.type, from: node.from.toLowerCase(), to: node.to?.toLowerCase() ?? null, selector: input.length >= 10 ? input.slice(0, 10).toLowerCase() : null, valueWei: BigInt(node.value ?? "0x0").toString(), reverted: failed }); for (let i = (node.calls?.length ?? 0) - 1; i >= 0; i--) work.push({ node: node.calls![i], path: `${path}.${i}`, reverted: failed }); }
    if (digest(reproduced) !== digest(evidence.trace)) throw new Error("Trace summary differs from raw evidence.");
    checks.push(`${reproduced.length} call frames independently reproduced`);
  } else if (evidence.trace.length) throw new Error("Trace summary lacks raw evidence.");
  return { status: checks.length ? "reproduced-provider-evidence" : "insufficient", checks, commitment: evidence.commitment, limitation: "Reproduction checks internal consistency, not RPC honesty or cryptographic execution proofs. The original claim verdict does not change." };
}
