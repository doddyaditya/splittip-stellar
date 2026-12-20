# SplitTip

SplitTip is a Stellar Testnet demo for splitting token payments between
recipients. The frontend is built with React, TypeScript, and Vite; the Soroban
contract source is in `contracts/split-payment/`.

[Try the live demo](https://splittip-stellar-app.vercel.app/)

![SplitTip live demo showing the split editor, recipient estimates, and contract inspector](./app/public/splittip-demo.png)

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

## Run locally

Requirements to run the frontend: Node.js 22+ and npm.

1. Clone the repository and enter its directory:

   ```bash
   git clone https://github.com/doddyaditya/splittip-stellar.git
   cd splittip-stellar
   ```

2. Install the dependencies from the repository root:

   ```bash
   npm ci
   ```

3. Create the local frontend environment file:

   ```bash
   cp app/.env.example app/.env
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL printed by Vite (normally `http://localhost:5173`). The
   split preview works without contract IDs. To submit a payment, set the
   deployed Testnet contract IDs in `app/.env` first:

```dotenv
VITE_STELLAR_NETWORK=testnet
VITE_STELLAR_RPC_URL=https://soroban-testnet.stellar.org
VITE_SPLIT_CONTRACT_ID=<SplitPayment contract ID>
VITE_TOKEN_CONTRACT_ID=<SEP-41 token or SAC contract ID>
VITE_TOKEN_SYMBOL=<USDC>
```

Deploy the `split-payment` contract and a SEP-41 token/SAC to Testnet if you do
not already have contract IDs. Connect with the Varial Stellar wallet extension,
select Testnet, fund the account with test XLM for fees, and ensure it holds the
token. Recipients of non-XLM assets need the relevant trustline and issuer
authorization. Never put secret keys in `VITE_*` variables.

Rust/Cargo and the Stellar CLI are only required for building and deploying the
contract, not for running the frontend.

## Deploy SplitPayment to Testnet

Install the
[Stellar CLI](https://developers.stellar.org/docs/tools/developer-tools/cli/install-cli)
and the Rust Wasm target if you have not already:

```bash
rustup target add wasm32v1-none
```

From the repository root:

1. Generate and fund a Testnet deployer identity. Keep its recovery phrase
   private:

   ```bash
   stellar keys generate splittip-payer --network testnet --fund
   ```

2. Build the contract Wasm:

   ```bash
   stellar contract build --package split-payment
   ```

   The artifact is written to `target/wasm32v1-none/release/split_payment.wasm`.

3. Deploy the Wasm to Testnet:

   ```bash
   stellar contract deploy \
     --wasm target/wasm32v1-none/release/split_payment.wasm \
     --source-account splittip-payer \
     --network testnet
   ```

   Save the contract ID printed by the command; it starts with `C`.

4. Put the deployed SplitPayment ID and a separate SEP-41 token/SAC contract ID
   in `app/.env`:

   ```dotenv
   VITE_SPLIT_CONTRACT_ID=<deployed SplitPayment contract ID>
   VITE_TOKEN_CONTRACT_ID=<deployed token or SAC contract ID>
   ```

   Restart `npm run dev` after changing the environment file. For a Vercel
   deployment, update the project environment variables and redeploy. This
   contract only splits tokens; it does not issue or deploy a token.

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
