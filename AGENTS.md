# Evidence Court - repository instructions

## Product mission

Build a desktop-first investigation workspace that turns an Ethereum anomaly into evidence-bound claims, lets a user challenge a claim, independently verifies it, and produces a transparent verdict.

The memorable product promise is: **Don't trust the answer. Verify it.**

## Required product flow

Preserve this flow unless the user explicitly changes it:

1. Start Case
2. Live Investigation
3. Evidence Graph
4. Challenge a Claim
5. Independent Verdict

The primary MVP scenario is one large stablecoin outflow on Ethereum. Do not broaden the MVP to generic wallet analytics, a chatbot, a marketplace, or multiple anomaly types before this flow is reliable.

## Evidence rules

- Every material claim must have structured evidence references.
- Separate observed facts, hypotheses, derived calculations, and verdicts.
- Show confidence and uncertainty; never imply that mocked or cached demo data is live.
- The verifier must be conceptually independent from the investigator. It receives the claim and cited evidence, not hidden chain-of-thought.
- Prefer deterministic checks for amounts, transfers, addresses, and transaction facts.

## Engineering rules

- Keep the app runnable after every milestone.
- Use TypeScript with strict typing.
- Prefer small, readable components and explicit domain types.
- Keep secrets out of the repository. Add new keys to `.env.example` only as placeholders.
- Add tests for deterministic investigation and verification logic when those modules are introduced.
- Before considering a milestone complete, run `npm run typecheck`, `npm run lint`, and `npm run build`.
- Update `PLAN.md` when scope, progress, or major decisions change.
- Record competition-period work and reused third-party components in `docs/COMPETITION_NOTES.md`.

## Ethereum and onchain work

Before writing Solidity, deploying contracts, integrating DeFi, or building a production dApp frontend, read https://ethskills.com/SKILL.md and follow it.

Use the relevant ETHSKILLS modules instead of relying on memory:

- `ship` for end-to-end delivery and routing
- `standards` for ERC-8004 and token standards
- `tools` for current Ethereum tooling
- `indexing` for reading and querying onchain data
- `security` before any contract deployment
- `testing` for contract tests
- `frontend-ux` for wallet and transaction UX
- `qa` before shipping

Verify chain IDs, RPC endpoints, contract addresses, explorer links, and current standards against primary sources before use. Never send funds or deploy to mainnet without explicit user confirmation.

## Competition constraints

- Submission deadline: 2026-10-08 12:00 China Standard Time.
- The work must run and expose an experienceable interaction.
- Optimize for a six-minute first-round demo and a four-minute final demo.
- Judging is evenly split across technical completion, innovation, scenario value, track fit, and presentation quality.
- BOT Chain deployment evidence must include verifiable mainnet explorer links, transaction records, and applicable contract/application addresses.

## Current phase boundary

The complete Phase 1 flow has been verified. The current build includes raw USDC parsing, independent verification, demo/live/import modes, local JSON persistence, optional structured model analysis and prepared onchain integrations. Read outputs/HANDOFF.md and PLAN.md before further work. Do not claim historical pricing, trace decoding, real profit analysis, registered ERC-8004 identity, mainnet deployment or production hosting until their specific evidence exists.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
