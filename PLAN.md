# Evidence Court execution record

Updated 2026-10-07. Repository: D:\code\codex\Evidence Court. Read outputs/HANDOFF.md for the full AI handoff.

## Product boundary

One desktop web workflow: Start Case → actual tool investigation → evidence graph → Claim Challenge → independent Verdict. Primary case is a large USDC flow on Ethereum mainnet. No fine-tuning, marketplace, generic chat or multi-asset profit claim.

## Phase 1: local interactive product — complete

- [x] Five-stage interaction and methodology page
- [x] Evidence inspector, transfer relationship canvas, functional zoom
- [x] Three verdict presentations
- [x] History and JSON exports
- [x] Desktop/browser QA; basic responsive layout

## Phase 2: deterministic engine — complete within USDC scope

- [x] Raw transaction/receipt/log schemas and identity checks
- [x] ABI Transfer parsing and BigInt amounts
- [x] Inflow/outflow/net calculation
- [x] Evidence-bound claims and independently decoded verifier
- [x] Keccak evidence/proof artifacts and atomic local JSON storage
- [x] Demo/live/import modes and real RPC transaction capture
- [x] Live challenge re-fetch and canonical block consistency check
- [x] Edge cases, tampering, missing references and precision tests

## Phase 3: tool workers and optional AI — implemented, external model acceptance pending

Latest owner choice: DeepSeek. AI_PROVIDER=deepseek selected locally; API key configured and verified on 2026-10-07 (model deepseek-flash confirmed as a valid official model name). Adapter uses official Chat Completions JSON mode plus local strict schema/citation checks. 18 TypeScript tests pass; real provider inference accepted end-to-end (API + browser UI).

- [x] Named Chain, Flow, Contract, Price, Claim workers with real events
- [x] Known-answer flow probe
- [x] Explicit missing protocol/price evidence state
- [x] Optional OpenAI Responses structured analysis, refusal/incomplete handling, bounded evidence input and citation validation
- [x] Model output kept separate from deterministic verdicts
- [x] Real model call and provider-specific end-to-end acceptance (DeepSeek key configured 2026-10-07; structured output with valid citations verified via API and browser panel)
- [x] Historical Chainlink USDC/USD block-hash reads, freshness checks and independent ABI-word reproduction
- [x] Geth callTracer adapter, bounded call tree, reverted-ancestor propagation, independent reproduction and raw export
- [x] Actual live sample: oracle 0.99990411 USD, 156 call frames; outputs/historical-enrichment.json
- [x] Configuration checklist page /setup and read-only integration diagnostics
- [ ] Protocol-specific verified ABI labeling and flash-loan causal classification (trace presence alone does not establish either)

## Phase 4: onchain integration — local code complete, deployment pending

- [x] Minimal immutable signer-scoped CaseReceipt contract
- [x] Solidity compile and actual local EVM transaction tests
- [x] Foundry unit/fuzz test source
- [x] Wallet connection/network/submit/confirmation UI and pending recovery
- [x] Server validates exact attestation event and canonical block
- [x] Reuse original proof bytes and prevent demo/import mainnet preparation
- [x] ERC-8004 feedback encoding and registered identity checks
- [ ] Run forge fuzz and static contract analyzer (not installed)
- [x] Verify official BOT chain ID 677, RPC/explorer docs; successful read-only chainId probe (subsequent Node probes intermittently time out)
- [x] ERC-8004 prepare-only registration CLI, metadata, chain/interface/simulation gates and post-registration ownership/URI validation
- [ ] Obtain owner wallet, organizer Gas and explicit deployment/registration approval
- [ ] Deploy/exercise CaseReceipt on BOT testnet with the user's wallet; local EVM tests are not BOT testnet acceptance
- [ ] Only after BOT testnet acceptance, prepare the one-time organizer mainnet Gas application (user submission/authorization required)
- [ ] Deploy and verify source on BOT mainnet; exercise real wallet flow
- [ ] Register ERC-8004 identity and submit independently signed feedback with durable public proof URI

## Phase 5: submission materials — local documents complete, public artifacts pending

- [x] README/run instructions and competition provenance
- [x] Architecture and CROPS trust review
- [x] Four-minute/six-minute demo scripts
- [x] Full Chinese AI handoff with file/API/configuration map
- [x] Real receipt sample and provenance
- [x] Recorded local browser demo and production screenshots in outputs
- [ ] Owner's team details, project license and public repository choice
- [ ] Public hosting, narrated competition video and final submission form
- [ ] Mainnet explorer links if BOT deployment is completed

## Verification

Deterministic/model validation tests, 1000 seeded conservation cases, local EVM test, typecheck, lint and production build are runnable. API smoke exercises the running local service including fresh live Ethereum retrieval. Browser verified the supported flow and insufficient-evidence branch; final release checks are documented in the handoff and QA report.

2026-10-07 (late): fixed a real browser-blocking bug — Next 16 normalizes route-handler `request.url` to the bound hostname, so visiting via 127.0.0.1 made every POST fail the origin check. `checkOrigin` now compares Origin against the Host header (standard same-origin check) with the old comparison as fallback; `tests/http.test.ts` added (18 TS tests total). Full five-stage flow re-verified in the browser on the production build at 127.0.0.1:3001; screenshot in outputs/final-verdict-2026-10-07.png.

No deployment or external write has been performed. No real API-model inference has been claimed. The user authorized continuing all local stages; remaining external execution needs actual credentials, user-controlled signatures, funding and publication choices.
