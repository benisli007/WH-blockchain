import { decodeEventLog, encodeEventTopics, encodeAbiParameters, formatUnits, parseAbi, keccak256, toHex } from "viem";
import { snapshotSchema, type Snapshot, type Transfer } from "./domain";

export const USDC = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
export const transferAbi = parseAbi(["event Transfer(address indexed from, address indexed to, uint256 value)"]);
export const TRANSFER_TOPIC = encodeEventTopics({ abi: transferAbi, eventName: "Transfer" })[0];
export const units = (raw: string) => formatUnits(BigInt(raw), 6);
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(",")}}`;
  return JSON.stringify(value);
}
export const digest = (value: unknown) => keccak256(toHex(canonical(value)));
export function validateSnapshot(input: unknown): Snapshot {
  const snapshot = snapshotSchema.parse(input);
  if (snapshot.transaction.hash.toLowerCase() !== snapshot.receipt.transactionHash.toLowerCase() || snapshot.transaction.blockHash.toLowerCase() !== snapshot.receipt.blockHash.toLowerCase()) throw new Error("Transaction and receipt do not refer to the same block and transaction.");
  if (snapshot.receipt.status !== "0x1") throw new Error("This transaction reverted; no successful token flow can be inferred.");
  const seen = new Set<string>();
  for (const log of snapshot.receipt.logs) {
    const index = BigInt(log.logIndex).toString();
    if (seen.has(index) || log.removed) throw new Error("Duplicate or removed logs are not valid evidence.");
    seen.add(index);
  }
  return snapshot;
}
export function parseTransfers(snapshot: Snapshot): Transfer[] {
  return snapshot.receipt.logs.filter((log) => log.address.toLowerCase() === USDC && log.topics[0]?.toLowerCase() === TRANSFER_TOPIC?.toLowerCase()).map((log) => {
    if (log.topics.length !== 3 || !/^0x[0-9a-fA-F]{64}$/.test(log.data)) throw new Error("Malformed USDC Transfer log.");
    const { args } = decodeEventLog({ abi: transferAbi, data: log.data as `0x${string}`, topics: log.topics as [`0x${string}`, ...`0x${string}`[]], strict: true });
    return { id: `log-${BigInt(log.logIndex)}`, from: args.from.toLowerCase(), to: args.to.toLowerCase(), raw: args.value.toString(), amount: formatUnits(args.value, 6), token: USDC, logIndex: log.logIndex };
  });
}
export function aggregate(transfers: Transfer[], actor: string) {
  const normalized = actor.toLowerCase();
  let incoming = 0n, outgoing = 0n;
  for (const transfer of transfers) {
    if (transfer.to === normalized) incoming += BigInt(transfer.raw);
    if (transfer.from === normalized) outgoing += BigInt(transfer.raw);
  }
  return { incoming, outgoing, net: incoming - outgoing };
}
export function makeDemo(): Snapshot {
  const actor = "0x1111111111111111111111111111111111111111";
  const pool = "0x2222222222222222222222222222222222222222";
  const exchange = "0x3333333333333333333333333333333333333333";
  const tx = digest("Evidence Court synthetic fixture v1"), block = digest("synthetic block");
  const flows = [[pool, actor, 24000000n], [actor, exchange, 24000000n], [exchange, actor, 24451991n], [actor, pool, 24025000n]] as const;
  return { transaction: { hash: tx, from: actor, to: exchange, input: "0x", blockHash: block }, receipt: { transactionHash: tx, blockHash: block, blockNumber: "0x1", status: "0x1", gasUsed: "0x5208", logs: flows.map(([from, to, amount], index) => ({ address: USDC, logIndex: `0x${index.toString(16)}`, topics: encodeEventTopics({ abi: transferAbi, eventName: "Transfer", args: { from, to } }) as string[], data: encodeAbiParameters([{ type: "uint256" }], [amount * 1000000n]) })) } };
}
