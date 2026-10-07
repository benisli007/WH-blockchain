# Evidence Court architecture and trust review

## Runtime

Next.js App Router with React client UI and Node Route Handlers. The server consumes an Ethereum raw transaction/receipt, parses USDC Transfer logs and executes named tool workers. It streams observable events as NDJSON, binds claims to raw logs, saves immutable local artifacts and re-executes claims through a separate manual ABI-word decoder.

AI explanations are optional, unverified annotations with schema and citation checks. They do not change amounts or verdicts. Contract and price workers expose missing evidence rather than synthesizing protocol identities or pricing.

## Data and commitments

All token amounts use BigInt base units and six USDC decimals. One snapshot's block/transaction identities must agree, logs must be unique and not removed, and a live receipt's block must remain canonical.

Evidence commitment: `keccak256(canonical({chainId: 1, mode, snapshot}))`.

Proof commitment: `keccak256(canonical(proof))`. GET `/api/proofs/:id` serves precisely those bytes. The proof includes case/claim IDs, claim hash, evidence hash, verifier version, mode and timestamp.

The CaseReceipt key commits caseId + claimId + evidenceHash and is namespaced by wallet attester. No attester can overwrite an existing commitment. The contract accepts arbitrary attestation hashes: it does not validate offchain truth. Public consumers must inspect proof content, provenance and signer identity.

## CROPS Review

Chosen default: local server and exportable raw evidence, replaceable read-only RPC, optional external model, one immutable asset-free attestation contract, user-controlled wallet signing.

Censorship resistance: RPC, optional model and BOT network can block their paths. Users can replace RPC, use import/demo, export artifacts, self-host the source and invoke the published ABI directly. There is no contract admin, pause, allowlist or upgrade. BOT consensus/liveness remains an external assumption; no bridge or asset transfer is implemented.

Open visibility: frontend, backend, ABI, contract, scripts and schemas are all available locally with a lockfile and build instructions. The repository has not been publicly published. No private indexer is required. A dedicated production RPC and hosted proof URL would be infrastructure dependencies.

Free licensing: dependencies retain their upstream licenses. A project-wide license has not been selected by the owner, so do not claim the whole project is legally open source yet. Public release requires the owner's license decision.

Privacy: demo/import remain local. Live RPC sees the requested transaction and server network metadata. Explicit AI requests send up to 80 evidence items to OpenAI. Wallet attestation makes submitter address, timing and commitment hashes public; it does not broadcast the complete case in the contract. No analytics or external font request is required.

Security: no application custody, delegated wallet spending, token approval or asset bridge. Signatures occur in the user's wallet. Local files assume a trusted machine. Provider authenticity is not cryptographically verified. Evidence hashes detect changes relative to the stored commitment, not a forged provider's initial data. JSON schemas, bounded bodies, same-origin writes, strict amounts and independent reconstruction reduce accidental acceptance. Public hosting needs authentication, rate limits and durable access-controlled storage.

Accepted compromises: configured provider trust, USDC-only flow accounting, no causal exploit classification or multi-asset PnL, local JSON persistence, optional model requiring a paid API key, chain integration awaiting actual deployment and wallet testing. Optional enrichment retrieves historical Chainlink USDC/USD at the receipt block hash and a Geth callTracer tree. A separate commitment and independent raw-word/frame reproduction protect internal consistency without claiming proof of provider honesty. Old case/proof bytes remain unchanged.
