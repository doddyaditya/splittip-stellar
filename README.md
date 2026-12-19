# SplitTip

SplitTip is a Stellar Testnet demo for splitting token payments between
recipients. The frontend is built with React, TypeScript, and Vite; the Soroban
contract source is in `contracts/split-payment/`.

## Project overview

Creators, freelancers, and small teams often need to divide one payment among
multiple collaborators. SplitTip lets a payer define recipient shares in basis
points and distributes a SEP-41 token in a single Soroban contract invocation.
Every share is validated to total 10,000 bps; any rounding remainder goes to the
last recipient for a deterministic result.

The Testnet demo includes a live split preview, recipient editing, Varial wallet
connection, contract simulation, signing, submission, and transaction
confirmation. It is designed to make shared payouts easy to inspect before
signing, rather than to claim a new payment primitive for Stellar.

## Setup

Requirements: Node.js 22+, npm, Rust/Cargo, and the Stellar CLI for contract
builds and deployment.

```bash
npm install
cp app/.env.example app/.env
npm run dev
```

Set these public values in `app/.env` before submitting transactions:

```dotenv
VITE_STELLAR_NETWORK=testnet
VITE_STELLAR_RPC_URL=https://soroban-testnet.stellar.org
VITE_SPLIT_CONTRACT_ID=
VITE_TOKEN_CONTRACT_ID=
VITE_TOKEN_SYMBOL=USDC
```

Deploy the `split-payment` contract and a SEP-41 token/SAC to Testnet, then set
their contract IDs. Connect with the Varial Stellar wallet extension, select
Testnet, fund the account with test XLM for fees, and ensure it holds the token.
Recipients of non-XLM assets need the relevant trustline and issuer
authorization.

## Checks and contract build

```bash
npm run build --workspace app
npm run lint --workspace app
npm test --workspace e2e
cargo test -p split-payment
stellar contract build
```

The presets and recipient addresses are demo placeholders (recipient addresses
start blank). Contract simulation, wallet signing, submission, and confirmation
are live when valid Testnet IDs and a compatible wallet are configured.
