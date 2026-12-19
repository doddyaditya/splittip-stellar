# SplitTip

SplitTip is a Stellar Testnet demo for splitting token payments between
recipients. The frontend is built with React, TypeScript, and Vite; the Soroban
contract source is in `contracts/split-payment/`.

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
start blank). Amount estimates are calculated locally before RPC simulation;
fiat prices are not fetched. Contract simulation, wallet signing, submission,
and confirmation are live when valid Testnet IDs and a compatible wallet are
configured.
