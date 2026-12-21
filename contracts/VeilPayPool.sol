// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IPoseidonT3 {
    function poseidon(uint256[2] memory input) external pure returns (uint256);
}

interface IVerifier {
    function verifyProof(
        uint256[2] calldata a,
        uint256[2][2] calldata b,
        uint256[2] calldata c,
        uint256[3] calldata input
    ) external view returns (bool);
}

/// @title VeilPayPool — fixed-denomination private payment pool on BNB Chain
/// @notice Deposit a fixed amount with a Poseidon commitment; withdraw to any
///         address with a Groth16 proof that the commitment sits in the
///         Merkle tree, without revealing which deposit is being spent.
///         Designed for private payroll / remittance notes: an employer
///         deposits notes, each employee receives a note secret off-chain
///         and withdraws to a fresh address. Fixed denominations keep
///         amounts unlinkable; note secrets double as selective-disclosure
///         keys an employee can show an auditor.
contract VeilPayPool {
    uint256 public constant FIELD_SIZE =
        21888242871839275222246405745257275088548364400416034343698204186575808495617;
    uint32 public constant LEVELS = 20;
    uint32 public constant ROOT_HISTORY_SIZE = 30;

    IPoseidonT3 public immutable hasher;
    IVerifier public immutable verifier;
    uint256 public immutable denomination;

    uint256[LEVELS] public filledSubtrees;
    uint256[LEVELS] public zeros;
    uint256 public currentRootIndex;
    uint32 public nextIndex;
    uint256[ROOT_HISTORY_SIZE] public roots;

    mapping(uint256 => bool) public nullifierSpent;
    mapping(uint256 => bool) public commitments;

    event Deposit(uint256 indexed commitment, uint32 leafIndex, uint256 timestamp);
    event Withdrawal(address indexed to, uint256 nullifierHash);

    constructor(IPoseidonT3 _hasher, IVerifier _verifier, uint256 _denomination) {
        require(_denomination > 0, "denomination must be positive");
        hasher = _hasher;
        verifier = _verifier;
        denomination = _denomination;

        // Zero leaf = Poseidon(0, 0) chain, matching the off-chain tree.
        uint256 currentZero = 0;
        for (uint32 i = 0; i < LEVELS; i++) {
            zeros[i] = currentZero;
            filledSubtrees[i] = currentZero;
            currentZero = hashLeftRight(currentZero, currentZero);
        }
        roots[0] = currentZero;
    }

    function hashLeftRight(uint256 left, uint256 right) public view returns (uint256) {
        require(left < FIELD_SIZE && right < FIELD_SIZE, "hash input out of field");
        return hasher.poseidon([left, right]);
    }

    /// @notice Deposit exactly `denomination` wei bound to `commitment`.
    /// @dev commitment = Poseidon(nullifier, secret), computed off-chain.
    function deposit(uint256 commitment) external payable {
        require(msg.value == denomination, "deposit must equal denomination");
        require(!commitments[commitment], "commitment already deposited");
        uint32 insertedIndex = _insert(commitment);
        commitments[commitment] = true;
        emit Deposit(commitment, insertedIndex, block.timestamp);
    }

    /// @notice Withdraw `denomination` to `recipient` with a ZK proof.
    /// @dev Public inputs: [root, nullifierHash, recipient]. The proof
    ///      attests knowledge of a note in the tree with that root whose
    ///      Poseidon(nullifier) equals nullifierHash.
    function withdraw(
        uint256[2] calldata a,
        uint256[2][2] calldata b,
        uint256[2] calldata c,
        uint256 root,
        uint256 nullifierHash,
        address payable recipient
    ) external {
        require(!nullifierSpent[nullifierHash], "note already spent");
        require(isKnownRoot(root), "unknown merkle root");
        require(
            verifier.verifyProof(a, b, c, [root, nullifierHash, uint256(uint160(address(recipient)))]),
            "invalid proof"
        );
        nullifierSpent[nullifierHash] = true;
        emit Withdrawal(recipient, nullifierHash);
        (bool ok, ) = recipient.call{value: denomination}("");
        require(ok, "transfer failed");
    }

    function isKnownRoot(uint256 root) public view returns (bool) {
        if (root == 0) return false;
        uint256 i = currentRootIndex;
        do {
            if (root == roots[i]) return true;
            if (i == 0) i = ROOT_HISTORY_SIZE;
            i--;
        } while (i != currentRootIndex);
        return false;
    }

    function getLastRoot() public view returns (uint256) {
        return roots[currentRootIndex];
    }

    function _insert(uint256 leaf) internal returns (uint32 index) {
        index = nextIndex;
        require(index < 2 ** LEVELS, "merkle tree is full");
        uint256 currentIndex = index;
        uint256 currentHash = leaf;
        for (uint32 i = 0; i < LEVELS; i++) {
            if (currentIndex % 2 == 0) {
                filledSubtrees[i] = currentHash;
                currentHash = hashLeftRight(currentHash, zeros[i]);
            } else {
                currentHash = hashLeftRight(filledSubtrees[i], currentHash);
            }
            currentIndex /= 2;
        }
        uint256 newRootIndex = (currentRootIndex + 1) % ROOT_HISTORY_SIZE;
        currentRootIndex = newRootIndex;
        roots[newRootIndex] = currentHash;
        nextIndex = index + 1;
    }
}
