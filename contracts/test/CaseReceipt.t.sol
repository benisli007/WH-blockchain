// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {CaseReceipt} from "../src/CaseReceipt.sol";
interface Vm { function prank(address) external; function expectRevert(bytes4) external; }
contract CaseReceiptTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    function testFuzz_CommitmentCannotBeOverwritten(bytes32 key, bytes32 evidence, bytes32 proof) public {
        if (key == 0 || evidence == 0 || proof == 0) return;
        CaseReceipt registry = new CaseReceipt();
        registry.attest(key, evidence, proof);
        vm.expectRevert(CaseReceipt.AlreadyAttested.selector);
        registry.attest(key, evidence, proof);
        // Other signers can attest independently without overwriting the first signer.
        vm.prank(address(0x1234)); registry.attest(key, evidence, proof);
        (bytes32 storedEvidence, bytes32 storedProof,) = registry.receipts(address(this), key);
        require(storedEvidence == evidence && storedProof == proof, "commitment changed");
    }
    function test_RejectsEmptyCommitment() public {
        CaseReceipt registry = new CaseReceipt();
        vm.expectRevert(CaseReceipt.EmptyCommitment.selector); registry.attest(0, bytes32(uint256(1)), bytes32(uint256(2)));
    }
}
