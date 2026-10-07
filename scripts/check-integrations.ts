// Read-only diagnostics. Never prints URLs, keys or secret values; never sends transactions.
import { mkdir, writeFile } from "node:fs/promises";
import { rpc } from "../src/lib/rpc";
const flags = Object.fromEntries(["AI_PROVIDER", "DEEPSEEK_API_KEY", "DEEPSEEK_MODEL", "OPENAI_API_KEY", "OPENAI_MODEL", "BOT_RECEIPT_ADDRESS", "ERC8004_RPC_URL", "ERC8004_IDENTITY_ADDRESS", "ERC8004_CHAIN_ID", "ERC8004_AGENT_ID"].map((key) => [key, Boolean(process.env[key])]));
const network: Record<string, unknown> = {};
for (const [name, url, expected] of [["ethereum", process.env.ETHEREUM_RPC_URL, 1], ["bot", process.env.BOT_RPC_URL || "https://rpc.botchain.ai", 677]] as const) {
  try { const chainId = Number(BigInt(await rpc<string>("eth_chainId", [], url))); network[name] = { chainId, expected, matched: chainId === expected }; }
  catch { network[name] = { available: false, expected }; }
}
const officialIdentity = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432";
try { const code = await rpc<string>("eth_getCode", [officialIdentity, "latest"], process.env.BOT_RPC_URL || "https://rpc.botchain.ai"); network.botCanonicalIdentity = { address: officialIdentity, hasCode: code !== "0x", note: "Code presence alone does not authenticate a registry; verify the official chain deployment." }; }
catch { network.botCanonicalIdentity = { available: false }; }
const result = { checkedAt: new Date().toISOString(), flags, network, limitations: ["Configuration presence is not successful API inference.", "No wallet, deployment, registration or signature was requested."] };
await mkdir("outputs", { recursive: true }); await writeFile("outputs/integration-status.json", JSON.stringify(result, null, 2)); console.log(JSON.stringify(result, null, 2));
