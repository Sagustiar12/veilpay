// Deploy VeilPay to a network and run the full private-payroll E2E:
//   employer deposits 3 payroll notes -> employee withdraws 1 note to a
//   fresh address with a ZK proof -> double-spend attempt must revert.
//
// Usage:
//   node scripts/deploy-e2e.js            # local ganache
//   RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545 node scripts/deploy-e2e.js
// Wallet: testnet-wallet.json (deployer/employer). On local ganache the
// well-known ganache account #0 is used instead.
const { ethers } = require("ethers");
const { poseidonContract } = require("circomlibjs");
const snarkjs = require("snarkjs");
const fs = require("fs");
const path = require("path");
const { poseidon, createNote, noteToString, MerkleTree } = require("./veilpay");

const root = path.join(__dirname, "..");
const DENOMINATION = ethers.parseEther(process.env.DENOMINATION || "0.1");

function loadArtifact(name) {
  return JSON.parse(fs.readFileSync(path.join(root, "build", `${name}.json`), "utf8"));
}

async function main() {
  const rpcUrl = process.env.RPC_URL || null;
  let provider, employer;
  if (rpcUrl) {
    provider = new ethers.JsonRpcProvider(rpcUrl);
    const w = JSON.parse(fs.readFileSync(path.join(root, "testnet-wallet.json"), "utf8"));
    employer = new ethers.Wallet(w.privateKey, provider);
  } else {
    const ganache = require("ganache");
    provider = new ethers.BrowserProvider(ganache.provider({ logging: { quiet: true } }));
    employer = await provider.getSigner(0);
  }
  const network = await provider.getNetwork();
  console.log("network chainId:", network.chainId.toString());
  console.log("employer:", employer.address);
  console.log("employer balance:", ethers.formatEther(await provider.getBalance(employer.address)));

  // 1) Poseidon hasher (T3 = 2 inputs)
  const poseidonFactory = new ethers.ContractFactory(
    poseidonContract.generateABI(2),
    poseidonContract.createCode(2),
    employer
  );
  const hasher = await poseidonFactory.deploy();
  await hasher.waitForDeployment();
  console.log("PoseidonT3:", await hasher.getAddress());

  // 2) Groth16 verifier
  const verifierArtifact = loadArtifact("Groth16Verifier");
  const verifier = await new ethers.ContractFactory(
    verifierArtifact.abi, verifierArtifact.bytecode, employer
  ).deploy();
  await verifier.waitForDeployment();
  console.log("Groth16Verifier:", await verifier.getAddress());

  // 3) Pool
  const poolArtifact = loadArtifact("VeilPayPool");
  const pool = await new ethers.ContractFactory(
    poolArtifact.abi, poolArtifact.bytecode, employer
  ).deploy(await hasher.getAddress(), await verifier.getAddress(), DENOMINATION);
  await pool.waitForDeployment();
  const poolAddress = await pool.getAddress();
  console.log("VeilPayPool:", poolAddress);

  // 4) Employer deposits 3 payroll notes (0.1 each)
  const H = await poseidon();
  const notes = [];
  const commitments = [];
  for (let i = 0; i < 3; i++) {
    const note = await createNote();
    notes.push(note);
    commitments.push(note.commitment);
    const tx = await pool.deposit(note.commitment, { value: DENOMINATION });
    const receipt = await tx.wait();
    console.log(`deposit note ${i}: tx ${receipt.hash} leafIndex ${i}`);
    console.log(`  note slip for employee ${i}: ${noteToString(note)}`);
  }

  // Cross-check on-chain root vs local tree
  const tree = new MerkleTree(H, commitments);
  const onchainRoot = await pool.getLastRoot();
  console.log("local root  :", tree.root().toString());
  console.log("onchain root:", onchainRoot.toString());
  if (tree.root() !== onchainRoot) throw new Error("root mismatch local vs on-chain");

  // 5) Employee 1 withdraws to a fresh address with a ZK proof
  const employee = ethers.Wallet.createRandom().connect(provider);
  const note = notes[1];
  const { pathElements, pathIndices, root: treeRoot } = tree.proof(1);
  const input = {
    root: treeRoot.toString(),
    nullifierHash: note.nullifierHash.toString(),
    recipient: BigInt(employee.address).toString(),
    nullifier: note.nullifier.toString(),
    secret: note.secret.toString(),
    pathElements: pathElements.map(String),
    pathIndices: pathIndices.map(String),
  };
  console.log("generating Groth16 proof...");
  const { proof, publicSignals } = await snarkjs.groth16.fullProve(
    input,
    path.join(root, "circuits/withdraw_js/withdraw.wasm"),
    path.join(root, "circuits/withdraw_final.zkey")
  );
  const vkey = JSON.parse(fs.readFileSync(path.join(root, "circuits/verification_key.json"), "utf8"));
  const okLocal = await snarkjs.groth16.verify(vkey, publicSignals, proof);
  console.log("off-chain proof verify:", okLocal);

  const a = [proof.pi_a[0], proof.pi_a[1]];
  const b = [[proof.pi_b[0][1], proof.pi_b[0][0]], [proof.pi_b[1][1], proof.pi_b[1][0]]];
  const c = [proof.pi_c[0], proof.pi_c[1]];

  const balBefore = await provider.getBalance(employee.address);
  // Any relayer can submit; employer submits here, funds go to employee.
  const wtx = await pool.withdraw(a, b, c, publicSignals[0], publicSignals[1], employee.address);
  const wReceipt = await wtx.wait();
  const balAfter = await provider.getBalance(employee.address);
  console.log(`withdraw tx: ${wReceipt.hash}`);
  console.log(`employee fresh address ${employee.address} balance: ${ethers.formatEther(balBefore)} -> ${ethers.formatEther(balAfter)}`);

  // 6) Double-spend must revert
  let doubleSpendReverted = false;
  try {
    const tx2 = await pool.withdraw(a, b, c, publicSignals[0], publicSignals[1], employee.address);
    await tx2.wait();
  } catch (e) {
    doubleSpendReverted = true;
    console.log("double-spend correctly reverted:", (e.shortMessage || e.message || "").slice(0, 120));
  }
  if (!doubleSpendReverted) throw new Error("double-spend was NOT rejected");

  const spent = await pool.nullifierSpent(note.nullifierHash);
  console.log("nullifierSpent on-chain:", spent);
  console.log("pool balance after:", ethers.formatEther(await provider.getBalance(poolAddress)));

  const result = {
    chainId: network.chainId.toString(),
    poseidon: await hasher.getAddress(),
    verifier: await verifier.getAddress(),
    pool: poolAddress,
    denomination: DENOMINATION.toString(),
    withdrawTx: wReceipt.hash,
    employeeFreshAddress: employee.address,
    doubleSpendReverted,
    timestamp: new Date().toISOString(),
  };
  const outName = rpcUrl ? "deployment-testnet.json" : "deployment-local.json";
  fs.writeFileSync(path.join(root, outName), JSON.stringify(result, null, 2));
  console.log("E2E PASSED ->", outName);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
