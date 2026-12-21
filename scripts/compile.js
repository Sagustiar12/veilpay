// Compile contracts with solc and write artifacts to build/.
const solc = require("solc");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const sources = {
  "VeilPayPool.sol": { content: fs.readFileSync(path.join(root, "contracts/VeilPayPool.sol"), "utf8") },
  "Verifier.sol": { content: fs.readFileSync(path.join(root, "contracts/Verifier.sol"), "utf8") },
};

const input = {
  language: "Solidity",
  sources,
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));
if (output.errors) {
  for (const e of output.errors) {
    console.log(e.severity.toUpperCase(), e.formattedMessage);
    if (e.severity === "error") process.exit(1);
  }
}

fs.mkdirSync(path.join(root, "build"), { recursive: true });
for (const [file, contracts] of Object.entries(output.contracts)) {
  for (const [name, c] of Object.entries(contracts)) {
    fs.writeFileSync(
      path.join(root, "build", `${name}.json`),
      JSON.stringify({ abi: c.abi, bytecode: "0x" + c.evm.bytecode.object }, null, 2)
    );
    console.log("compiled", name, "bytecode bytes:", c.evm.bytecode.object.length / 2);
  }
}
