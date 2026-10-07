# Evidence Court

Don't trust the answer. Verify it.

A desktop investigation workspace for one Ethereum stablecoin transaction. Raw USDC transfers become evidence-bound claims. Challenge a claim to re-run an independent implementation and obtain VERIFIED, CONTESTED or INSUFFICIENT. Cases and proofs are exportable and saved locally.

## Start

Node.js 22+ recommended. Tested on Node 24.15.0 / Windows.

```powershell
Set-Location 'D:\code\codex\Evidence Court'
npm ci
npm run dev -- --port 3001 --hostname 127.0.0.1
```

Open http://localhost:3001. Supported and incorrect synthetic cases run without external services. Live mode uses `ETHEREUM_RPC_URL` in `.env.local`. This installation already has a public read-only Ethereum RPC configured; replace it with a dedicated provider for reliable operation. Raw import accepts `{transaction, receipt}` snapshot JSON and remains explicitly unauthenticated.

## Check

```powershell
npm run typecheck
npm run test
npm run test:contracts
npm run compile:contracts
npm run lint
npm run build
npm audit --omit=dev
```

With the server running, `npm run test:api` exercises demo/live/import, all three verdicts, evidence exports, origin/input checks and the real captured Ethereum case. It creates local test records. Production build/start should run separately from the dev server to avoid .next contention.

## What is implemented

- Typed raw transaction and receipt validation; USDC ABI decoding and exact 6-decimal BigInt arithmetic.
- Observable named tool workers and known-answer service probe.
- Independent raw-word verifier with evidence coverage and integrity checks; fresh RPC retrieval for live challenges.
- Claim/evidence inspector, transfer relationships, history, zoom and JSON exports.
- Keccak proof commitments with a byte-reproducible canonical proof endpoint.
- Optional OpenAI Responses analysis with schema and citation validation, explicitly unverified.
- Immutable signer-scoped CaseReceipt Solidity contract, local EVM execution tests, deployment preparation and wallet flow with exact event confirmation.
- ERC-8004 feedback preparation against configured registered identities.

## Honest scope

Token flow is not profit. Historical Chainlink USDC/USD block-end observations and Geth callTracer evidence are implemented, independently reproduced and available on demand in the inspector. The captured live sample has a $0.99990411 oracle price and 156 call frames (outputs/historical-enrichment.json). Protocol-specific ABI labeling, flash-loan causal confirmation and multi-asset PnL are not implemented. Optional model inference has not been exercised without an API key. BOT mainnet deployment, source verification, real wallet signing, ERC-8004 registration/feedback submission and public hosting remain external acceptance steps. The app is local single-user software, not an authenticated public service. See /setup and docs/INTEGRATION_CHECKLIST.md for the exact configuration and owner actions.

The test chain tooling is development-only; use `npm audit --omit=dev` for production dependency status. Foundry fuzz test source is supplied, but forge was not installed or run. solc + EthereumJS VM execute signed local EVM transactions in memory. The older Ganache dependency was removed; development lint tooling still has upstream audit warnings.

## Configuration

See `.env.example`. No wallet private key is stored in the application. The optional mainnet deployment script requires shell-only `DEPLOY_PRIVATE_KEY`, verified `BOT_RPC_URL` and explicit `CONFIRM_MAINNET_DEPLOY=I_AUTHORIZE_BOT_MAINNET`; it has not been run. Obtain user approval and organizer gas support before deployment.

## Handoff and submission

- [Full Chinese AI handoff](outputs/HANDOFF.md)
- [Final acceptance report](outputs/QA.md)
- [Recorded browser demo](outputs/demo.webm)
- [Current plan](PLAN.md)
- [Architecture and trust review](docs/ARCHITECTURE.md)
- [Demo script](docs/DEMO_SCRIPT.md)
- [Competition provenance](docs/COMPETITION_NOTES.md)
- [Captured real snapshot](docs/examples/live-snapshot.json)
- [Captured source metadata](docs/examples/live-provenance.json)

The project-wide license and public repository have not been selected/published by the owner. Dependencies retain upstream licenses.
