import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Aurora } from "@/components/fx";

const sections: Array<[string, string]> = [
  ["Independent calculation", "The Flow Agent uses an ABI decoder. The verifier separately reads address topics and amount words from the raw logs. Exact integer equality is required — no rounding, no tolerance, no confidence override. Live verification retrieves the evidence again from the RPC and checks the canonical block."],
  ["Three verdicts", "Verified: the independent reconstruction matches the claim exactly. Contested: the evidence contradicts the claimed amount. Insufficient: required evidence is missing. Transfer logs alone can never prove a flash loan, so that hypothesis stays insufficient until protocol-level evidence exists."],
  ["Data provenance", "Demo uses synthetic logs and is always labelled as such. Import uses unauthenticated JSON and keeps an import marker even when it contains real hashes. Live uses one configured Ethereum RPC, which remains a single-provider trust assumption."],
  ["Amount limits", "Six-decimal USDC arithmetic uses BigInt. Net flow excludes gas, other tokens, cost basis and related transactions. It is not profit. Optional historical enrichment reads a block-bound Chainlink USDC/USD oracle; it is not the execution price."],
  ["Workers and receipts", "Chain, Flow, Contract, Price and Claim workers execute explicit rules and tools. The default flow is deterministic; optional API-model hypotheses remain unverified and are checked for fabricated citations. Onchain receipts commit hashes and identify an attester; they do not prove analytical truth. ERC-8004 feedback requires a configured deployed registry and registered agent."],
  ["Local operation", "This is a local single-user application. Cases are saved to the .data directory as plain JSON you can audit. Authentication and deployment hardening are required before any public exposure."],
];

export default function Methodology() {
  return <><SiteHeader /><main className="page-shell"><Aurora /><div className="methodology-page">
    <div className="eyebrow"><span>?</span> WHAT DOES A VERDICT PROVE</div>
    <h1>What does a verdict prove?</h1>
    <p className="lead">Evidence Court reconstructs the selected actor&apos;s USDC flow within one Ethereum transaction. Every amount cites raw Transfer logs. This page states exactly how far that proof reaches.</p>
    {sections.map(([title, body], index) => <section className="method-section" key={title}><h2><span>{String(index + 1).padStart(2, "0")}</span> {title}</h2><p>{body}</p></section>)}
  </div></main><SiteFooter /></>;
}
