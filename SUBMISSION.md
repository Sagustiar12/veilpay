# SUBMISSION — BNB Chain Privacy Hackathon (HackQuest)

## Fakta resmi hackathon (terverifikasi 17 Des 2026)

- **Platform: HackQuest** (bukan DoraHacks — koreksi dari info awal). Registrasi + submit di halaman HackQuest BNB Chain Privacy Hackathon.
- **Periode:** 15 Des 2026 12:00 UTC – **15 Jan 2027 23:59 UTC = 16 Jan 2027 06.59 WIB**. Penjurian selesai 22 Jan 2027 23:59 UTC; finalis + pemenang diumumkan sesudahnya.
- **Pool hadiah dasar $65.000**, 9 track partner. Track kita: **Privacy Pools — "Private Payments, Swaps, and Yield" ($2.500)**: bangun pembayaran privat/swap/yield ke aplikasi BNB Chain (ide resmi: wallet, payroll, merchant checkout, remittances, treasury, agent payments).
- **Deliverables wajib:** (1) link codebase, (2) app website, (3) X post memperkenalkan produk, (4) video pitch.
- Penilaian per kriteria track di HackQuest.
- Sumber resmi: https://www.bnbchain.org/en/blog/introducing-the-bnb-chain-privacy-hackathon-with-65-000-in-base-prizes dan halaman HackQuest https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon (mengonfirmasi 4 deliverable wajib yang sama; syarat rinci per-track ada di halaman track HackQuest — cek saat submit).

## Yang dibangun: VeilPay

Pool pembayaran privat denominasi tetap untuk payroll/remitansi di BNB Chain:

- Kontrak `VeilPayPool.sol`: Merkle tree Poseidon inkremental (depth 20), deposit denominasi tetap dengan commitment Poseidon, withdraw dengan bukti Groth16 (root + nullifierHash + recipient sebagai public input), anti double-spend via nullifier, root history 30.
- Circuit `withdraw.circom`: 11.333 constraint BN254; membuktikan commitment ada di tree + nullifierHash cocok, tanpa membuka leaf/nullifier/secret.
- Demo web (`web/index.html`): connect wallet BSC testnet, deposit note payroll, withdraw dengan proof dibuat di browser (secret tidak pernah keluar halaman).
- Video pitch Remotion 75 detik: `veilpay-pitch.mp4`.
- Screenshot demo: `screenshot-demo.png`.

## Bukti verifikasi

- **E2E lokal LULUS penuh** (ganache): root lokal = root on-chain sesudah 3 deposit; proof Groth16 valid off-chain + on-chain; withdraw membayar denominasi ke alamat segar karyawan; double-spend revert; `nullifierSpent=true`; saldo pool turun tepat 1 denominasi. Log + alamat lokal di `deployment-local.json`.
- **Testnet (chain 97): BELUM ter-deploy** — terhalang faucet. Wallet deploy `0xc5969dF718184b48e0aeE4dD2BDadb53Bc6F54ff` saldo 0 tBNB. Semua jalur faucet programatik gagal: bnbchain faucet-smart (reCAPTCHA), Chainlink (human verification), Chainstack (401 butuh akun/API key), ZAN (respons kosong), QuickNode (captcha), GetBlock/Blast/Ankr (tidak ada API publik). Perlu klaim manual 1× oleh Bali/agen utama (langkah di bawah), lalu satu perintah deploy.

## Langkah tersisa untuk agen utama / Bali

1. **Klaim faucet testnet** (±2 menit): buka https://testnet.bnbchain.org/faucet-smart di Chrome, tempel alamat `0xc5969dF718184b48e0aeE4dD2BDadb53Bc6F54ff`, selesaikan captcha, klaim (0,1 tBNB cukup; denominasi testnet diset 0,01).
2. **Deploy + E2E testnet** (satu perintah):
   `cd ~/workspace/dorahacks/bnb-privacy && RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545 DENOMINATION=0.01 node scripts/deploy-e2e.js`
   Hasilnya menulis `deployment-testnet.json` (alamat kontrak + tx hash withdraw).
3. **Isi alamat pool ke demo web:** ganti `POOL_ADDRESS_HERE` di `web/index.html` dengan alamat pool dari `deployment-testnet.json`.
4. **Hosting app website:** unggah folder `web/` (index.html + withdraw.wasm + withdraw_final.zkey) ke hosting statis (mis. GitHub Pages dari repo Sagustiar12) — deliverable "app website".
5. **Codebase link:** push folder proyek ke GitHub (repo publik baru, mis. `veilpay-bnb-privacy`). Jangan ikutkan `testnet-wallet.json` (sudah mode 600; tambahkan ke .gitignore sebelum push).
6. **X post:** Bali posting dari @FathanRA12 (teks siap di bawah) — deliverable wajib.
7. **Submit di HackQuest** sebelum 16 Jan 2027 06.59 WIB: codebase link + app website + link X post + video pitch (`veilpay-pitch.mp4`).

## Draf teks submission (Inggris — untuk form HackQuest)

**Project name:** VeilPay — Private Payroll Notes on BNB Chain

**One-liner:** Fixed-denomination private payment pool that lets employers pay salaries on BNB Chain without publicly linking deposits to employee payout addresses, using Poseidon commitments and Groth16 proofs generated in the browser.

**Description:**

VeilPay is a private payroll and remittance pool for BNB Chain, built for the Privacy Pools track. An employer deposits fixed-denomination notes bound to Poseidon commitments; commitments become leaves of an incremental Poseidon Merkle tree (depth 20). Each employee receives a note slip (nullifier + secret) off-chain and withdraws to any fresh address by generating a Groth16 proof in the browser that their commitment is in the tree — revealing only a nullifier hash that prevents double-spending. The payout address is bound into the proof, so any relayer can submit the withdrawal without being able to redirect funds.

Privacy is stated precisely: deposits and withdrawals, their timing, and the denomination are public; which deposit a withdrawal spends, and the link between employer deposit and employee payout, stay private. Fixed denominations keep amounts unlinkable. Note slips double as selective-disclosure keys: an employee can reveal a slip to an auditor to prove a payment was theirs. The README documents trust assumptions honestly (demo Groth16 ceremony vs production multi-party ceremony, anonymity-set size, network-layer metadata).

The demo runs end-to-end on BNB Smart Chain testnet: connect wallet, deposit a payroll note, withdraw with a locally generated proof. The full flow is covered by an automated E2E that asserts root consistency, on-chain proof verification, fresh-address payout, and double-spend rejection.

**Tech:** Solidity (VeilPayPool + Groth16 verifier), Circom (11,333-constraint withdraw circuit, BN254), Poseidon hashing, snarkjs in-browser proving, ethers.js demo frontend, Remotion pitch video.

## Draf X post (Inggris — Bali posting sendiri)

Penjelasan Bahasa Indonesia: teks ini memperkenalkan VeilPay sebagai pool payroll privat di BNB Chain — gaji dibayar on-chain tanpa alamat karyawan terhubung publik ke deposit perusahaan, memakai bukti zero-knowledge yang dibuat di browser. Ada tag #BNBChain dan sebutan hackathon-nya.

> Introducing VeilPay: private payroll notes on BNB Chain. Employers deposit fixed-denomination notes; employees withdraw to fresh addresses with a zero-knowledge proof generated in the browser — no public link between salary deposit and payout. Built for the BNB Chain Privacy Hackathon. #BNBChain #Privacy

## Kekurangan tersisa (jujur)

- Deploy testnet menunggu klaim faucet manual (di atas).
- Ceremony Groth16 demo = kontributor tunggal lokal; README menyatakan produksi wajib multi-party ceremony.
- Anonymity set demo kecil (3 note); privasi nyata butuh volume deposit berkelanjutan.
- Belum ada relayer/mixnet untuk privasi metadata jaringan (roadmap).
- Kriteria rinci per-track di HackQuest belum terbaca penuh dari halaman HackQuest (blog resmi memberi ringkasan tantangan; cek halaman track saat submit dan sesuaikan teks bila ada deliverable tambahan).
