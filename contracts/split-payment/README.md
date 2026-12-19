# Split Payment Contract

`split_payment(from, token, amount, splits)` transfers a SEP-41 token from
`from` to the listed recipients. `amount` uses the token's smallest units;
each split's `bps` is its share in basis points, and the total must equal
10,000. The final recipient receives any units left over after flooring the
other shares. The sender must authorize the call and have enough token balance.

Build and test from the repository root:

```bash
cargo test -p split-payment
stellar contract build --package split-payment --optimize=false
```

Deploy to Testnet after configuring a funded Stellar CLI identity:

```bash
stellar keys generate alice --network testnet --fund
stellar contract deploy \
  --wasm target/wasm32v1-none/release/split_payment.wasm \
  --source-account alice \
  --network testnet
```
