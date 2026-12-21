pragma circom 2.1.6;

include "../node_modules/circomlib/circuits/poseidon.circom";
include "../node_modules/circomlib/circuits/bitify.circom";

// Merkle membership checker: proves `leaf` is in the tree with root `root`.
// pathElements[i] = sibling hash at level i, pathIndices[i] = 0 if current
// node is the left child, 1 if it is the right child.
template MerkleTreeChecker(levels) {
    signal input leaf;
    signal input root;
    signal input pathElements[levels];
    signal input pathIndices[levels];

    component selectors[levels];
    component hashers[levels];

    for (var i = 0; i < levels; i++) {
        selectors[i] = Num2Bits(1);
        selectors[i].in <== pathIndices[i];

        hashers[i] = Poseidon(2);
        // left  = pathIndices[i] == 0 ? current : sibling
        // right = pathIndices[i] == 0 ? sibling : current
        var current = i == 0 ? leaf : hashers[i - 1].out;
        hashers[i].inputs[0] <== current + selectors[i].out[0] * (pathElements[i] - current);
        hashers[i].inputs[1] <== pathElements[i] + selectors[i].out[0] * (current - pathElements[i]);
    }

    root === hashers[levels - 1].out;
}

// Withdraw circuit for VeilPay fixed-denomination private payment pool.
//
// A note is a pair (nullifier, secret) known only to its owner.
//   commitment    = Poseidon(nullifier, secret)   -> inserted as a Merkle leaf at deposit
//   nullifierHash = Poseidon(nullifier)           -> revealed at withdrawal to prevent double-spend
//
// Public inputs:  root, nullifierHash, recipient
// Private inputs: nullifier, secret, pathElements, pathIndices
//
// The proof shows: "I know a note whose commitment is a leaf of the tree
// with this root, and this nullifierHash belongs to that note" — without
// revealing which leaf, the nullifier, or the secret. The recipient is a
// public input so a proof cannot be redirected by a front-runner.
template Withdraw(levels) {
    signal input root;
    signal input nullifierHash;
    signal input recipient;
    signal input nullifier;
    signal input secret;
    signal input pathElements[levels];
    signal input pathIndices[levels];

    // commitment = Poseidon(nullifier, secret)
    component commitmentHasher = Poseidon(2);
    commitmentHasher.inputs[0] <== nullifier;
    commitmentHasher.inputs[1] <== secret;

    // nullifierHash = Poseidon(nullifier)
    component nullifierHasher = Poseidon(1);
    nullifierHasher.inputs[0] <== nullifier;
    nullifierHasher.out === nullifierHash;

    // commitment must be a leaf of the tree
    component tree = MerkleTreeChecker(levels);
    tree.leaf <== commitmentHasher.out;
    tree.root <== root;
    for (var i = 0; i < levels; i++) {
        tree.pathElements[i] <== pathElements[i];
        tree.pathIndices[i] <== pathIndices[i];
    }

    // Bind recipient into the proof (prevents proof redirection).
    signal recipientSquare;
    recipientSquare <== recipient * recipient;
}

component main {public [root, nullifierHash, recipient]} = Withdraw(20);
