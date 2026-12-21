// VeilPay note + Merkle tree utilities (shared by scripts and the web demo).
const { buildPoseidon } = require("circomlibjs");
const crypto = require("crypto");

const LEVELS = 20;
const FIELD_SIZE = BigInt(
  "21888242871839275222246405745257275088548364400416034343698204186575808495617"
);

let poseidonFn = null;
async function poseidon() {
  if (!poseidonFn) {
    const p = await buildPoseidon();
    poseidonFn = (inputs) => BigInt(p.F.toString(p(inputs.map((x) => BigInt(x)))));
  }
  return poseidonFn;
}

function randomFieldElement() {
  // 31 random bytes < FIELD_SIZE with overwhelming probability; retry loop for exactness.
  for (;;) {
    const v = BigInt("0x" + crypto.randomBytes(31).toString("hex"));
    if (v < FIELD_SIZE) return v;
  }
}

/** Create a fresh note: { nullifier, secret, commitment, nullifierHash } */
async function createNote() {
  const H = await poseidon();
  const nullifier = randomFieldElement();
  const secret = randomFieldElement();
  return {
    nullifier,
    secret,
    commitment: H([nullifier, secret]),
    nullifierHash: H([nullifier]),
  };
}

/** Serialize a note for handing to its owner (payroll slip / remittance code). */
function noteToString(note) {
  return `veilpay-note-v1:${note.nullifier.toString(16)}:${note.secret.toString(16)}`;
}

function noteFromString(str) {
  const parts = str.trim().split(":");
  if (parts.length !== 3 || parts[0] !== "veilpay-note-v1") throw new Error("invalid note format");
  return {
    nullifier: BigInt("0x" + parts[1]),
    secret: BigInt("0x" + parts[2]),
  };
}

/**
 * Fixed-depth Poseidon Merkle tree matching VeilPayPool.sol exactly:
 * zero leaf = 0, zeros[i] = hash of the empty subtree of height i.
 */
class MerkleTree {
  constructor(H, leaves = []) {
    this.H = H;
    this.leaves = leaves.slice();
    this.zeros = [0n];
    for (let i = 1; i <= LEVELS; i++) {
      this.zeros.push(H([this.zeros[i - 1], this.zeros[i - 1]]));
    }
    this.layers = [this.leaves.slice()];
    for (let level = 0; level < LEVELS; level++) {
      const layer = this.layers[level];
      const next = [];
      for (let i = 0; i < Math.max(layer.length, 1); i += 2) {
        const left = i < layer.length ? layer[i] : this.zeros[level];
        const right = i + 1 < layer.length ? layer[i + 1] : this.zeros[level];
        next.push(H([left, right]));
      }
      this.layers.push(next);
    }
  }

  root() {
    return this.layers[LEVELS][0];
  }

  /** Merkle proof for leaf index: { pathElements, pathIndices, root } */
  proof(index) {
    if (index >= this.leaves.length) throw new Error("leaf index out of range");
    const pathElements = [];
    const pathIndices = [];
    let idx = index;
    for (let level = 0; level < LEVELS; level++) {
      const layer = this.layers[level];
      const siblingIndex = idx % 2 === 0 ? idx + 1 : idx - 1;
      pathElements.push(
        siblingIndex < layer.length ? layer[siblingIndex] : this.zeros[level]
      );
      pathIndices.push(idx % 2);
      idx = Math.floor(idx / 2);
    }
    return { pathElements, pathIndices, root: this.root() };
  }
}

module.exports = { LEVELS, FIELD_SIZE, poseidon, createNote, noteToString, noteFromString, MerkleTree };
