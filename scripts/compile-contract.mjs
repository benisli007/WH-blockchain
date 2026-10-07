import fs from "node:fs";
import path from "node:path";
import solc from "solc";
export function compile() {
  const source = fs.readFileSync(path.resolve("contracts/src/CaseReceipt.sol"), "utf8");
  const input = { language: "Solidity", sources: { "CaseReceipt.sol": { content: source } }, settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: "shanghai", outputSelection: { "*": { "*": ["abi", "evm.bytecode", "evm.deployedBytecode"] } } } };
  const output = JSON.parse(solc.compile(JSON.stringify(input)));
  const errors = (output.errors || []).filter((error) => error.severity === "error");
  if (errors.length) throw new Error(errors.map((error) => error.formattedMessage).join("\n"));
  return output.contracts["CaseReceipt.sol"].CaseReceipt;
}
if (process.argv[1]?.endsWith("compile-contract.mjs")) {
  const artifact = compile(); fs.mkdirSync("contracts/artifacts", { recursive: true });
  fs.writeFileSync("contracts/artifacts/CaseReceipt.json", JSON.stringify(artifact, null, 2));
  console.log(`CaseReceipt compiled with solc ${solc.version()}; ${artifact.evm.bytecode.object.length / 2} byte creation code.`);
}
