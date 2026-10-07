import { validateSnapshot } from "./ethereum";

export async function rpc<T>(method: string, params: unknown[], url = process.env.ETHEREUM_RPC_URL): Promise<T> {
  if (!url) throw new Error("Live mode requires ETHEREUM_RPC_URL in .env.local. Demo and import work without it.");
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(20000), cache: "no-store" });
  if (!response.ok) throw new Error("RPC provider is unavailable. Try again or import a saved receipt.");
  const body = await response.json();
  if (body.error || body.result === null || body.result === undefined) throw new Error("RPC returned an error or no confirmed transaction was found.");
  return body.result as T;
}
export async function fetchSnapshot(hash: string) {
  const chain = await rpc<string>("eth_chainId", []);
  if (BigInt(chain) !== 1n) throw new Error("The configured evidence RPC must be Ethereum mainnet (chain 1).");
  const [transaction, receipt] = await Promise.all([rpc("eth_getTransactionByHash", [hash]), rpc("eth_getTransactionReceipt", [hash])]);
  const snapshot = validateSnapshot({ transaction, receipt });
  if (snapshot.transaction.hash.toLowerCase() !== hash.toLowerCase()) throw new Error("Provider returned a different transaction.");
  const canonicalBlock = await rpc<{ hash: string }>("eth_getBlockByNumber", [snapshot.receipt.blockNumber, false]);
  if (canonicalBlock.hash.toLowerCase() !== snapshot.receipt.blockHash.toLowerCase()) throw new Error("Receipt is from a noncanonical block. Retry after the reorganization.");
  return snapshot;
}
