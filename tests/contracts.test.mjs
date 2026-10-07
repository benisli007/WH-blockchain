import test from "node:test";
import assert from "node:assert/strict";
import { Common, Hardfork, Mainnet } from "@ethereumjs/common";
import { createBlock } from "@ethereumjs/block";
import { createLegacyTx } from "@ethereumjs/tx";
import { createAccount, createAddressFromPrivateKey, hexToBytes, bytesToHex } from "@ethereumjs/util";
import { createVM, runTx } from "@ethereumjs/vm";
import { encodeFunctionData, decodeFunctionResult, keccak256, toHex } from "viem";
import { compile } from "../scripts/compile-contract.mjs";

test("local EVM: commitments are immutable, signer-scoped, event-backed and nonzero", async () => {
  const common = new Common({ chain: Mainnet, hardfork: Hardfork.Shanghai });
  const vm = await createVM({ common });
  const block = createBlock({ header: { timestamp: 1n } }, { common });
  // Synthetic test-only keys used exclusively in this in-memory EVM.
  const aliceKey = hexToBytes(`0x${"20".repeat(32)}`), bobKey = hexToBytes(`0x${"21".repeat(32)}`);
  const alice = createAddressFromPrivateKey(aliceKey), bob = createAddressFromPrivateKey(bobKey);
  for (const address of [alice, bob]) await vm.stateManager.putAccount(address, createAccount({ balance: 10n ** 20n }));
  async function send(key, data, to) {
    const address = createAddressFromPrivateKey(key), account = await vm.stateManager.getAccount(address);
    const tx = createLegacyTx({ nonce: account.nonce, data, to, gasLimit: 1000000n, gasPrice: 1000000000n }, { common }).sign(key);
    return runTx(vm, { tx, block });
  }
  const artifact = compile();
  const deployed = await send(aliceKey, `0x${artifact.evm.bytecode.object}`);
  assert.equal(deployed.execResult.exceptionError, undefined);
  const address = deployed.createdAddress; assert.ok(address);
  assert.ok((await vm.stateManager.getCode(address)).length > 0);
  const key = keccak256(toHex("case")), evidence = keccak256(toHex("evidence")), proof = keccak256(toHex("proof"));
  const encode = (args) => encodeFunctionData({ abi: artifact.abi, functionName: "attest", args });
  const first = await send(aliceKey, encode([key, evidence, proof]), address);
  assert.equal(first.execResult.exceptionError, undefined); assert.equal(first.execResult.logs.length, 1);
  const duplicate = await send(aliceKey, encode([key, proof, evidence]), address);
  assert.ok(duplicate.execResult.exceptionError, "Same signer must not overwrite an existing commitment");
  const secondSigner = await send(bobKey, encode([key, proof, evidence]), address);
  assert.equal(secondSigner.execResult.exceptionError, undefined);
  const read = await vm.evm.runCall({ to: address, caller: alice, block, data: hexToBytes(encodeFunctionData({ abi: artifact.abi, functionName: "receipts", args: [alice.toString(), key] })) });
  const stored = decodeFunctionResult({ abi: artifact.abi, functionName: "receipts", data: bytesToHex(read.execResult.returnValue) });
  assert.equal(stored[0], evidence); assert.equal(stored[1], proof); assert.equal(stored[2], 1n);
  const zero = `0x${"0".repeat(64)}`;
  for (const args of [[zero, evidence, proof], [keccak256(toHex("new1")), zero, proof], [keccak256(toHex("new2")), evidence, zero]]) {
    const rejected = await send(aliceKey, encode(args), address); assert.ok(rejected.execResult.exceptionError);
  }
});
