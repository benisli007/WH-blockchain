"use client";
import { useEffect, useRef, useState } from "react";
import { formatUnits } from "viem";
import type { AgentEvent, CaseRecord, Claim, Mode, Verdict } from "@/lib/domain";
import { ReceiptPanel } from "./ReceiptPanel";
import { AnalysisPanel } from "./AnalysisPanel";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import { Aurora, CountUp, DecodeText, Reveal, Spotlight } from "./fx";
import { CourtStamp, CursorLens, Magnet, ParticleField } from "./fx3";
import { FlowGraph } from "./FlowGraph";
type Screen = "start" | "investigating" | "graph" | "verifying" | "verdict";
type HistoryItem = Pick<CaseRecord, "id" | "createdAt" | "mode" | "query" | "summary">;
const short = (value: string) => `${value.slice(0, 8)}…${value.slice(-6)}`;
const amount = (value: string | null) => value === null ? "Unavailable" : `${formatUnits(BigInt(value), 6)} USDC`;
const amountNumber = (value: string) => { const formatted = formatUnits(BigInt(value), 6); return { value: Number(formatted), decimals: formatted.includes(".") ? formatted.split(".")[1].length : 0 }; };
const SAMPLE_TX = "0xce970e26c2df33ab787531d37d5e9123bf80b6c6b858441f289f670e2458efee";
const SAMPLE_ACTOR = "0xbbbbbbbbbb9cc5e90e3b3af64bdaf62c37eeffcb";
function download(name: string, value: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = name; anchor.click(); URL.revokeObjectURL(url);
}
async function jsonRequest<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const value = await response.json(); if (!response.ok) throw new Error(value.error || "Request failed."); return value as T;
}
function Address({ value, live }: { value: string; live: boolean }) {
  const [copied, setCopied] = useState(false);
  return <span className="address" title={value}>{live ? <a href={`https://etherscan.io/address/${value}`} target="_blank" rel="noreferrer">{short(value)} ↗</a> : <span>{short(value)}</span>}<button aria-label={`Copy ${value}`} onClick={async () => { try { await navigator.clipboard.writeText(value); setCopied(true); } catch { setCopied(false); } }}>{copied ? "✓" : "⧉"}</button></span>;
}
export function EvidenceCourt() {
  const [screen, setScreen] = useState<Screen>("start");
  const [mode, setMode] = useState<Mode>("demo");
  const [scenario, setScenario] = useState("supported");
  const [query, setQuery] = useState("");
  const [actor, setActor] = useState("");
  const [record, setRecord] = useState<CaseRecord | null>(null);
  const [selected, setSelected] = useState<Claim | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const operation = useRef(0);
  const refreshHistory = () => jsonRequest<HistoryItem[]>("/api/cases").then(setHistory).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only: open the case shared in the URL once
  useEffect(() => { void refreshHistory(); const shared = new URLSearchParams(window.location.search).get("case"); if (shared) void reopen(shared); }, []);
  function syncUrl(id: string | null) { try { window.history.replaceState(null, "", id ? `/?case=${id}` : "/"); } catch { /* history unavailable */ } }
  function reset() { operation.current++; syncUrl(null); setScreen("start"); setRecord(null); setSelected(null); setVerdict(null); setError(""); setBusy(false); void refreshHistory(); }
  async function openCase() {
    if (busy) return; const token = ++operation.current; setBusy(true); setError(""); setEvents([]); setRecord(null); setVerdict(null);
    try {
      const input = mode === "demo" ? { mode, scenario } : mode === "live" ? { mode, query: query.trim(), ...(actor.trim() ? { actor: actor.trim() } : {}) } : { mode, snapshot: JSON.parse(query), ...(actor.trim() ? { actor: actor.trim() } : {}) };
      setScreen("investigating");
      const response = await fetch("/api/cases", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
      if (!response.ok) { const body = await response.json(); throw new Error(body.error || "Invalid input."); }
      const reader = response.body?.getReader(); if (!reader) throw new Error("The investigation stream is unavailable.");
      const decoder = new TextDecoder(); let buffer = "", received = false;
      while (true) {
        const { value, done } = await reader.read(); buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split("\n"); buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.trim()) continue; const message = JSON.parse(line);
          if (token !== operation.current) { await reader.cancel(); return; }
          if (message.type === "error") throw new Error(message.error);
          if (message.type === "event") setEvents((existing) => [...existing, message.event]);
          if (message.type === "result") { received = true; setRecord(message.record); setSelected(message.record.claims[0]); syncUrl(message.record.id); void refreshHistory(); }
        }
        if (done) break;
      }
      if (!received) throw new Error("Investigation ended without an artifact.");
    } catch (failure) { if (token === operation.current) { setError(failure instanceof Error ? failure.message : "Investigation failed."); setScreen("start"); } }
    finally { if (token === operation.current) setBusy(false); }
  }
  async function reopen(id: string) {
    const token = ++operation.current; setBusy(true); setError("");
    try { const value = await jsonRequest<CaseRecord>(`/api/cases/${id}`); if (token !== operation.current) return; setRecord(value); setSelected(value.claims[0]); setVerdict(null); setScreen("graph"); syncUrl(value.id); }
    catch { setError("Could not reopen this case."); }
    finally { if (token === operation.current) setBusy(false); }
  }
  async function removeCase(id: string) {
    try { await fetch(`/api/cases/${id}`, { method: "DELETE" }); if (record?.id === id) { operation.current++; setScreen("start"); setRecord(null); setSelected(null); setVerdict(null); syncUrl(null); } void refreshHistory(); } catch { /* leave the case in place */ }
  }
  async function challenge() {
    if (!record || !selected || busy) return; const token = ++operation.current; setBusy(true); setError(""); setVerdict(null); setScreen("verifying");
    try { const value = await jsonRequest<Verdict>(`/api/cases/${record.id}/challenge`, { claimId: selected.id }); if (token === operation.current) setVerdict(value); }
    catch (failure) { if (token === operation.current) { setError(failure instanceof Error ? failure.message : "Verification failed."); setScreen("graph"); } }
    finally { if (token === operation.current) setBusy(false); }
  }
  const [copiedLink, setCopiedLink] = useState(false);
  const tag = record?.mode || mode;
  const linksLive = record?.mode === "live";
  return <div className="app-frame">
    <CursorLens />
    <SiteHeader center={`${tag === "demo" ? "SYNTHETIC DEMO" : tag === "import" ? "UNTRUSTED IMPORT" : "ETHEREUM RPC"} · USDC INVESTIGATION`}>{screen !== "start" && <button className="outline-button" onClick={reset}>＋ New case</button>}<a className="text-button" href="/methodology">Methodology</a><a className="text-button" href="/setup">Setup</a></SiteHeader>
    {screen === "start" && <main className="start-shell"><Aurora /><ParticleField /><section className="hero"><Reveal><div className="eyebrow"><span>01</span> OPEN AN INVESTIGATION</div></Reveal><h1><DecodeText text="Don't trust the answer." delay={150} /><br /><em><DecodeText text="Verify it." delay={900} /></em></h1><Reveal delay={500}><p className="hero-copy">Follow a large stablecoin flow. Inspect its evidence. Challenge every conclusion.</p></Reveal>
      <Reveal delay={650}><div className="mode-tabs">{(["demo", "live", "import"] as Mode[]).map((item) => <button key={item} onClick={() => { setMode(item); setQuery(""); setError(""); }} className={mode === item ? "chosen" : ""}>{item === "demo" ? "Demo case" : item === "live" ? "Ethereum transaction" : "Import raw evidence"}</button>)}</div></Reveal>
      <Reveal delay={800}><Spotlight><div className="case-input-wrap"><div className="input-label"><span>{mode === "demo" ? "REPRODUCIBLE SYNTHETIC CASE" : mode === "live" ? "CONFIRMED ETHEREUM TRANSACTION HASH" : "RAW SNAPSHOT JSON: { TRANSACTION, RECEIPT }"}</span><span>USDC · 6 DECIMALS</span></div>
      {mode === "demo" ? <div className="scenario-choice"><label><input type="radio" name="scenario" checked={scenario === "supported"} onChange={() => setScenario("supported")} />Supported arithmetic · 426,991 USDC</label><label><input type="radio" name="scenario" checked={scenario === "contested"} onChange={() => setScenario("contested")} />Incorrect claim · 900,000 USDC</label><small>Four synthetic Transfer logs. No real transaction is implied.</small></div> : <><textarea aria-label={mode === "live" ? "Ethereum transaction hash" : "Raw evidence JSON"} placeholder={mode === "live" ? "0x… (64 hex characters)" : "Paste transaction and receipt JSON"} value={query} onChange={(event) => setQuery(event.target.value)} /><label className="actor-input">Actor address (optional, defaults to transaction sender)<input aria-label="Actor address" value={actor} onChange={(event) => setActor(event.target.value.trim())} placeholder="0x… (40 hex characters)" pattern="0x[0-9a-fA-F]{40}" /></label>{mode === "live" && <button className="sample-fill" type="button" onClick={() => { setQuery(SAMPLE_TX); setActor(SAMPLE_ACTOR); }}>↧ Fill a verified mainnet sample (1.36M USDC outflow, captured 2026-10-07)</button>}</>}
      <div className="input-footer"><span>Amounts are token flows. USD value requires historical pricing.</span><Magnet><button className="fx-shine" disabled={busy || (mode !== "demo" && !query.trim())} onClick={openCase}>{busy ? "OPENING…" : "OPEN CASE ↗"}</button></Magnet></div></div></Spotlight></Reveal>
      {error && <p className="error-banner" role="alert">{error}</p>}
      <details className="history"><summary>Saved cases · {history.length}</summary>{history.map((item) => <button disabled={busy} key={item.id} onClick={() => reopen(item.id)}><b>{short(item.id)} · {item.mode}</b><span>{item.summary}</span></button>)}{!history.length && <p>Your investigation artifacts will appear here.</p>}</details>
    </section><SiteFooter /></main>}
    {screen === "investigating" && <main className="investigation-shell"><section className="case-heading"><div><div className="eyebrow"><span>{record ? short(record.id) : "NEW CASE"}</span> INVESTIGATION</div><h2>Following the money.</h2></div><span className="data-badge">{tag.toUpperCase()}</span></section><div className={`progress-track ${busy ? "busy" : ""}`}><span style={{ width: busy ? "72%" : "100%" }} /></div><div className="investigation-grid"><section className="steps-panel"><div className="panel-heading"><span>OBSERVABLE TOOL ACTIONS</span><b className={busy ? "live" : ""}>{busy ? "EXECUTING" : "COMPLETE"}</b></div>{events.map((event, index) => <div className={`investigation-step ${event.status === "running" ? "running" : "done"}`} key={`${event.agent}-${index}`}><span className="step-number">{event.status === "limited" ? "!" : event.status === "complete" ? "✓" : "…"}</span><div><strong>{event.action}</strong><small>{event.detail}</small></div><span className="step-state">{event.status.toUpperCase()}</span></div>)}</section><aside className="agent-stream"><div className="panel-heading">SPECIALIST WORKERS · RULE-BASED</div><div className="stream-body">{events.map((event, index) => <div className="agent-event" key={index}><span className="agent-icon">{event.agent[0]}</span><div><b>{event.agent}</b><p>{event.detail}</p><time>{new Date(event.timestamp).toLocaleTimeString()}</time></div></div>)}</div></aside></div><div className="investigation-actions"><p>{record?.summary || "Checking raw evidence and reconstructing balances…"}</p><button className="primary-button fx-shine" disabled={busy || !record} onClick={() => setScreen("graph")}>REVIEW EVIDENCE GRAPH →</button></div></main>}
    {screen === "graph" && record && selected && <main className="workspace"><aside className="case-rail"><div className="rail-label">SAVED CASES</div>{history.slice(0, 8).map((item) => <div className={`rail-case-wrap ${item.id === record.id ? "active" : ""}`} key={item.id}><button className="rail-case" disabled={busy} onClick={() => reopen(item.id)}><span>{short(item.id)}</span><strong>USDC flow case</strong><small>{item.mode} · {new Date(item.createdAt).toLocaleDateString()}</small></button><button className="rail-delete" aria-label={`Delete case ${short(item.id)}`} disabled={busy} onClick={() => removeCase(item.id)}>×</button></div>)}<div className="rail-caption">{record.mode.toUpperCase()} EVIDENCE<br />{record.mode === "live" ? "ONE RPC SOURCE" : "NOT AUTHENTICATED ONCHAIN"}</div></aside>
      <section className="graph-stage"><div className="graph-header"><div><div className="eyebrow"><span>{short(record.id)}</span> EVIDENCE GRAPH</div><h2>USDC transaction flow</h2></div><span className="data-badge">{record.transfers.length} TRANSFERS</span></div><div className="graph-canvas real-graph"><div className="flow-subject"><span>SELECTED ACTOR</span><Address value={record.actor} live={!!linksLive} /><strong>{record.summary}</strong></div><FlowGraph actor={record.actor} transfers={record.transfers} highlightIds={selected.evidenceIds} onEvidence={(id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" })} /></div><div className="claim-strip">{record.claims.map((claim) => <button key={claim.id} className={`claim-card ${claim.id === selected.id ? "active" : ""}`} onClick={() => { setSelected(claim); setError(""); }}><div><span>{claim.id}</span><span className="claim-status">{claim.status}</span></div><strong>{claim.title}</strong><small>{claim.kind.toUpperCase()} · CONFIDENCE NOT CALIBRATED</small></button>)}</div></section>
      <aside className="inspector"><div className="inspector-head"><span>CLAIM INSPECTOR</span><b>{selected.id.toUpperCase()}</b></div><div className="claim-type">{selected.kind.toUpperCase()}</div><h3>{selected.statement}</h3><div className="section-label">BOUND EVIDENCE · {selected.evidenceIds.length}</div><div className="evidence-list">{record.evidence.filter((item) => selected.evidenceIds.includes(item.id)).map((item) => <details className="evidence-item evidence-detail" key={item.id} id={item.id}><summary>{item.id.toUpperCase()} · {item.label}</summary><p>{item.value}</p><small>{item.source}</small>{item.url && <a href={item.url} target="_blank" rel="noreferrer">View transaction logs ↗</a>}<pre>{JSON.stringify(record.snapshot.receipt.logs.find((log) => log.logIndex === item.logIndex), null, 2)}</pre></details>)}</div><div className="method"><span>VERIFICATION METHOD</span><p>{selected.method} · independent raw ABI words · exact integer comparison</p></div><button className="challenge-button fx-shine" disabled={busy} onClick={challenge}>CHALLENGE THIS CLAIM ⚖</button>{error && <p className="error-banner" role="alert">{error}</p>}<details className="limitations"><summary>Evidence limits</summary>{record.limitations.map((limit) => <p key={limit}>{limit}</p>)}</details><AnalysisPanel key={record.id} caseId={record.id} /><button className="outline-button" onClick={() => download(`case-${record.id}.json`, record)}>EXPORT CASE JSON</button></aside></main>}
    {screen === "verifying" && selected && <main className="verification-shell"><section className="verification-card"><div className="seal"><span>V</span></div><div className="eyebrow"><span>INDEPENDENT VERIFIER</span> {selected.id}</div><h2>Trust must survive a second look.</h2><p className="verify-claim">“{selected.statement}”</p><div className="separation-note"><b>SEPARATE COMPUTATION</b><span>Raw receipt + bound claim. Flow Agent&apos;s decoded balances are excluded. Live cases re-fetch source evidence.</span></div><div className="verification-list">{busy && <span className="fx-scanline" />}{(verdict?.checks || ["Loading source evidence…", "Checking commitment and recalculating…"]).map((check, index) => <div className={verdict ? "checked" : "checking"} key={index}><span>{verdict ? "✓" : "…"}</span><strong>{check}</strong></div>)}</div><button className="primary-button fx-shine verdict-cta" disabled={!verdict || busy} onClick={() => setScreen("verdict")}>{busy ? "VERIFYING…" : "REVEAL VERDICT →"}</button></section></main>}
    {screen === "verdict" && verdict && record && selected && <main className="verdict-shell"><ParticleField /><section className={`verdict-card verdict-${verdict.status}`}><div className="verdict-aura" /><CourtStamp status={verdict.status} /><div className="eyebrow"><span>{short(verdict.id)}</span> {record.mode.toUpperCase()} EVIDENCE</div><h1><DecodeText text={verdict.status.toUpperCase()} delay={350} perChar={70} /></h1><p>{verdict.reason}</p><p className="verdict-statement">{selected.statement}</p><div className="verdict-metrics"><div><span>CLAIMED</span><strong>{verdict.claimedRaw === null ? amount(null) : <CountUp to={amountNumber(verdict.claimedRaw).value} decimals={amountNumber(verdict.claimedRaw).decimals} suffix=" USDC" />}</strong><small>Submitted claim</small></div><div><span>REPRODUCED</span><strong>{verdict.reproducedRaw === null ? amount(null) : <CountUp to={amountNumber(verdict.reproducedRaw).value} decimals={amountNumber(verdict.reproducedRaw).decimals} suffix=" USDC" />}</strong><small>Independent reconstruction</small></div><div><span>TOLERANCE</span><strong>Exact</strong><small>No rounding or confidence override</small></div></div><div className="proof-card"><div><span>PROOF OF SERVICE · KECCAK-256</span><b>LOCAL ARTIFACT</b></div><dl><dt>Evidence hash</dt><dd title={verdict.evidenceHash}>{short(verdict.evidenceHash)}</dd><dt>Proof hash</dt><dd title={verdict.proofHash}>{short(verdict.proofHash)}</dd><dt>Verifier</dt><dd>{verdict.proof.verifier}</dd><dt>Data provenance</dt><dd>{record.mode}</dd></dl></div><ReceiptPanel record={record} verdict={verdict} /><div className="verdict-actions"><button className="outline-button" onClick={() => setScreen("graph")}>BACK TO EVIDENCE</button><button className="outline-button" onClick={async () => { try { await navigator.clipboard.writeText(window.location.href); setCopiedLink(true); setTimeout(() => setCopiedLink(false), 1600); } catch { /* clipboard unavailable */ } }}>{copiedLink ? "LINK COPIED ✓" : "COPY CASE LINK"}</button><button className="primary-button fx-shine" onClick={() => download(`proof-${verdict.id}.json`, { case: record, verdict })}>EXPORT PROOF JSON</button></div><small className="fixture-disclosure">Arithmetic verification supports the supplied evidence. It does not establish economic profit, causality or independent provider consensus.</small></section></main>}
  </div>;
}
