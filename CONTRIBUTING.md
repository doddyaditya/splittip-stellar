# Contributing

## Development

Install dependencies from the repository root and run the Vite app:

```bash
npm install
npm run dev
```

The app and its shared wallet/payment helpers are under `app/` and `app-lib/`.
The Soroban split-payment contract is in `contracts/split-payment/`.

## Checks

```bash
npm run lint
npm run build --workspace app
npm test --workspace e2e
cargo test -p split-payment
```

Keep frontend configuration public and Testnet-only. Never add wallet secret
keys or other secrets to `VITE_*` variables.
