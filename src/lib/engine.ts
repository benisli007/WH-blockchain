import { randomUUID } from "node:crypto";
import { createInputSchema, type AgentEvent, type CaseRecord, type Evidence } from "./domain";
import { aggregate, digest, makeDemo, parseTransfers, units, validateSnapshot } from "./ethereum";
import { fetchSnapshot } from "./rpc";

export async function investigate(input: unknown, emit: (event: AgentEvent) => void = () => {}) {
  const request = createInputSchema.parse(input);
  const events: AgentEvent[] = [];
  const report = (agent: string, action: string, detail: string, status: AgentEvent["status"] = "complete") => {
    const event = { agent, action, detail, status, timestamp: new Date().toISOString() };
    events.push(event); emit(event);
  };
  report("Chain Agent", "Load evidence", "Fetching and validating transaction and receipt", "running");
  const snapshot = validateSnapshot(request.mode === "demo" ? makeDemo() : request.mode === "import" ? request.snapshot : await fetchSnapshot(request.query));
  report("Chain Agent", "Load evidence", `Block ${BigInt(snapshot.receipt.blockNumber)}; ${snapshot.receipt.logs.length} raw logs`);
  const actor = ("actor" in request && request.actor ? request.actor : snapshot.transaction.from).toLowerCase();
  const transfers = parseTransfers(snapshot);
  const probeTransfers = parseTransfers(makeDemo());
  const passed = aggregate(probeTransfers, makeDemo().transaction.from).net === 426991000000n;
  if (!passed) throw new Error("Flow service failed its known-answer live probe.");
  report("Trust Router", "Known-answer probe", "Flow service passed a 6-decimal USDC reconciliation probe");
  const totals = aggregate(transfers, actor);
  report("Flow Agent", "Reconstruct transfers", `${transfers.length} USDC edges; actor net ${units(totals.net.toString())} USDC`);
  const counterparties = [...new Set(transfers.flatMap((t) => [t.from, t.to]))];
  report("Contract Agent", "Identify addresses", `${counterparties.length} addresses observed. Protocol identities are not inferred from address shape.`, "limited");
  report("Price Agent", "Check valuation coverage", "Base claims use token units. Fetch block-bound Chainlink pricing and call traces from Historical price & call trace in the inspector; profit remains unavailable.", "limited");
  const evidence: Evidence[] = transfers.map((transfer) => ({ id: transfer.id, label: "USDC Transfer", value: `${transfer.from} → ${transfer.to}: ${transfer.amount} USDC`, source: request.mode === "live" ? "Ethereum RPC receipt" : request.mode === "demo" ? "Synthetic raw receipt" : "User supplied receipt (untrusted)", logIndex: transfer.logIndex, ...(request.mode === "live" ? { url: `https://etherscan.io/tx/${snapshot.transaction.hash}#eventlog` } : {}) }));
  const evidenceIds = transfers.filter((transfer) => transfer.from === actor || transfer.to === actor).map((transfer) => transfer.id);
  const expectedRaw = request.mode === "demo" && request.scenario === "contested" ? "900000000000" : totals.net.toString();
  const claims: CaseRecord["claims"] = [
    { id: "net-flow", title: "Actor net USDC flow", statement: `The selected actor's observed USDC net flow is ${units(expectedRaw)} USDC within this transaction.`, kind: "calculation", method: "net-flow", actor, expectedRaw, confidence: null, evidenceIds, status: transfers.length ? "unverified" : "insufficient" },
    { id: "gross-outflow", title: "Actor gross USDC outflow", statement: `Observed outgoing USDC transfers total ${units(totals.outgoing.toString())} USDC.`, kind: "observation", method: "gross-outflow", actor, expectedRaw: totals.outgoing.toString(), confidence: null, evidenceIds, status: transfers.length ? "unverified" : "insufficient" },
    { id: "flash-loan", title: "Flash-loan hypothesis", statement: "Borrow-and-repay shaped transfers may suggest a flash loan, but transfer logs alone cannot establish it.", kind: "hypothesis", method: "flash-loan", actor, confidence: null, evidenceIds, status: "insufficient" },
  ];
  report("Claim Engine", "Bind evidence", `${claims.length} structured claims created; flash-loan hypothesis requires call trace or protocol events`);
  const result: CaseRecord = { version: "1", id: randomUUID(), createdAt: new Date().toISOString(), mode: request.mode, chainId: 1, query: snapshot.transaction.hash, actor, snapshot, evidenceHash: digest({ chainId: 1, mode: request.mode, snapshot }), transfers, claims, evidence, events, probe: { passed, detail: "Known-answer USDC parsing and reconciliation, not a guarantee of future provider accuracy" }, limitations: ["Only Ethereum mainnet USDC Transfer events are analyzed.", "Net token flow is not profit: native gas, other assets, historical cost and external transactions are excluded.", "Flash loans and causal price manipulation need traces, verified ABIs and historical price evidence.", request.mode === "live" ? "Evidence is from one RPC provider, with block consistency checked; provider honesty and finality are not independently proven." : "Demo/import evidence is not authenticated Ethereum data."], summary: `${transfers.length} USDC transfers. Net flow ${units(totals.net.toString())} USDC. Challenge each claim to reproduce its arithmetic.` };
  return result;
}
