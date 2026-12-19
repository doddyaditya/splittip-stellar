# CLAUDE.md

## Commands

```bash
npm run dev
npm run build --workspace app
npm run lint --workspace app
npm run test --workspace e2e
```

## App structure

- `src/components/SplitPaymentCheckout.tsx`: split editor, validation, wallet
  status, and transaction progress.
- `src/lib/splitPaymentConfig.ts`: public Testnet RPC, contract, and token
  configuration.
- `app-lib/split-payment.ts`: contract simulation, wallet signing, submission,
  and confirmation.
- `app-lib/wallet.ts`: Varial-only Stellar wallet module and wallet utilities.
- `contracts/split-payment/`: Soroban contract and native Rust tests.

The browser app targets Stellar Testnet. Configure public `VITE_*` variables in
`app/.env`; never put secret keys in frontend environment variables. A connected
Varial wallet must also be on Testnet and funded with test XLM for fees.
