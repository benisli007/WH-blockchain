// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Immutable, signer-scoped commitments. An attestation is not a proof of truth.
/// No tokens, external calls, administrator, upgrade or deletion powers.
contract CaseReceipt {
    struct Receipt { bytes32 evidenceHash; bytes32 proofHash; uint64 timestamp; }
    mapping(address => mapping(bytes32 => Receipt)) public receipts;
    event Attested(address indexed attester, bytes32 indexed caseKey, bytes32 evidenceHash, bytes32 proofHash);
    error EmptyCommitment();
    error AlreadyAttested();

    function attest(bytes32 caseKey, bytes32 evidenceHash, bytes32 proofHash) external {
        if (caseKey == bytes32(0) || evidenceHash == bytes32(0) || proofHash == bytes32(0)) revert EmptyCommitment();
        if (receipts[msg.sender][caseKey].timestamp != 0) revert AlreadyAttested();
        receipts[msg.sender][caseKey] = Receipt(evidenceHash, proofHash, uint64(block.timestamp));
        emit Attested(msg.sender, caseKey, evidenceHash, proofHash);
    }
}
