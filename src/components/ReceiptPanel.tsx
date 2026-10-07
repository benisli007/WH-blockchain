"use client";
import { useRef, useState } from "react";
import type { CaseRecord, Verdict } from "@/lib/domain";
type Provider = { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };
type Prepared = { to: string; data: string; chainId: number; explorer: string; proofHash: string };
export function ReceiptPanel({ record, verdict }: { record: CaseRecord; verdict: Verdict }) {
  const [prepared, setPrepared] = useState<Prepared | null>(null), [account, setAccount] = useState(""), [chain, setChain] = useState(0), [pending, setPending] = useState(false), [error, setError] = useState(""), [confirmed, setConfirmed] = useState("");
  const locked = useRef(false);
  const [submitted, setSubmitted] = useState("");
  const provider = () => (window as Window & { ethereum?: Provider }).ethereum;
  async function action(task: () => Promise<void>) { if (locked.current) return; locked.current = true; setPending(true); setError(""); try { await task(); } catch (failure) { setError(failure instanceof Error ? failure.message : "Wallet action failed or was rejected."); } finally { locked.current = false; setPending(false); } }
  async function prepare() {
    const response = await fetch(`/api/cases/${record.id}/receipt`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ claimId: verdict.claimId, verdictId: verdict.id }) });
    const body = await response.json(); if (!response.ok) throw new Error(body.error); setPrepared(body);
  }
  async function connect() {
    const wallet = provider(); if (!wallet) throw new Error("Use a browser with an Ethereum wallet extension to sign a receipt.");
    const accounts = await wallet.request({ method: "eth_requestAccounts" }) as string[]; if (!accounts[0]) throw new Error("No account selected."); setAccount(accounts[0]);
    setChain(Number(BigInt(await wallet.request({ method: "eth_chainId" }) as string)));
  }
  async function switchNetwork() { await provider()?.request({ method: "wallet_switchEthereumChain", params: [{ chainId: `0x${prepared!.chainId.toString(16)}` }] }); setChain(prepared!.chainId); }
  async function submit() {
    const wallet = provider(); if (!wallet || !prepared) throw new Error("Wallet unavailable.");
    const currentChain = Number(BigInt(await wallet.request({ method: "eth_chainId" }) as string));
    const accounts = await wallet.request({ method: "eth_accounts" }) as string[];
    if (currentChain !== prepared.chainId) { setChain(currentChain); setSubmitted(""); throw new Error("Wallet network changed. Switch back before submitting."); }
    if (accounts[0]?.toLowerCase() !== account.toLowerCase()) { setAccount(accounts[0] || ""); setSubmitted(""); throw new Error("Wallet account changed. Review it before submitting."); }
    const storageKey = `ec-pending-${verdict.id}-${prepared.chainId}-${prepared.to.toLowerCase()}-${account.toLowerCase()}`;
    let hash = localStorage.getItem(storageKey) || "";
    if (!hash) {
      const gas = await wallet.request({ method: "eth_estimateGas", params: [{ from: account, to: prepared.to, data: prepared.data }] });
      hash = await wallet.request({ method: "eth_sendTransaction", params: [{ from: account, to: prepared.to, data: prepared.data, value: "0x0", gas }] }) as string;
      localStorage.setItem(storageKey, hash);
    }
    setSubmitted(hash);
    for (let tries = 0; tries < 60; tries++) {
      const receipt = await wallet.request({ method: "eth_getTransactionReceipt", params: [hash] }) as { status: string } | null;
      if (receipt) {
        if (receipt.status !== "0x1") { localStorage.removeItem(storageKey); setSubmitted(""); throw new Error("Transaction reverted."); }
        const checked = await fetch(`/api/proofs/${verdict.id}/confirmation`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hash, account }) });
        const body = await checked.json(); if (!checked.ok) throw new Error(body.error);
        setConfirmed(hash); localStorage.removeItem(storageKey); return;
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    throw new Error(`Confirmation timeout. Check transaction ${hash} before resubmitting.`);
  }
  const eligible = record.mode === "live" && verdict.status === "verified";
  const buttonLabel = pending ? "PROCESSING…" : !prepared ? "PREPARE RECEIPT" : !account ? "CONNECT WALLET" : chain !== prepared.chainId ? "SWITCH TO BOT CHAIN" : submitted ? "CHECK CONFIRMATION" : "SIGN AND SUBMIT RECEIPT";
  return <div className="receipt-panel"><span className="section-label">BOT CHAIN RECEIPT</span>{!eligible ? <p>Onchain submission requires verified live evidence. This {record.mode} artifact remains local.</p> : <><p>Attest to an evidence hash using your wallet. The contract does not certify analysis truth.</p>{prepared && <p className="receipt-address">Contract: {prepared.to}<br />Wallet: {account || "Not connected"}<br />Chain: {prepared.chainId} · No token approvals</p>}{submitted && !confirmed && <p>Pending transaction: {submitted}. Retry checks confirmation without sending another transaction.</p>}{confirmed ? <p>{prepared?.explorer ? <a href={`${prepared.explorer}/tx/${confirmed}`} target="_blank" rel="noreferrer">Confirmed receipt ↗</a> : `Confirmed transaction ${confirmed}`}</p> : <button className="outline-button" disabled={pending} onClick={() => action(!prepared ? prepare : !account ? connect : chain !== prepared.chainId ? switchNetwork : submit)}>{buttonLabel}</button>}</>}{error && <p className="error-banner" role="alert">{error}</p>}</div>;
}
