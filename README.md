# @hinkal-protocol/wdk-protocol-privacy-hinkal-evm

**Note**: This package is in beta. Test thoroughly in development before production use.

A [WDK (Wallet Development Kit)](https://docs.wdk.tether.io/) community module that adds **Hinkal shielded transactions** to any WDK EVM wallet account.

This follows the same integration pattern used for other partner SDKs (for example, the [Request Network fork](https://github.com/Hinkal-Protocol/requestNetwork-integration)): Hinkal ships a standalone adapter repo that wraps the public `@hinkal/common` SDK, rather than modifying WDK core.

## Features

- Shield (deposit public → private balance)
- Withdraw to a public address
- Private-to-private transfer
- Private send public → public (`depositAndWithdraw`)
- Read shielded balances
- Works with standard `WalletAccountEvm` accounts from `@tetherto/wdk-wallet-evm`

## Supported chains

| Chain | Chain ID |
|-------|----------|
| Ethereum | 1 |
| Optimism | 10 |
| Base | 8453 |
| Polygon | 137 |
| Arbitrum | 42161 |

## Installation

```bash
npm install @hinkal-protocol/wdk-protocol-privacy-hinkal-evm @tetherto/wdk-wallet-evm @hinkal/common
```

## Quick start

```javascript
import WDK from '@tetherto/wdk'
import WalletManagerEvm from '@tetherto/wdk-wallet-evm'
import HinkalProtocolEvm from '@hinkal-protocol/wdk-protocol-privacy-hinkal-evm'

const seedPhrase = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'

const wdk = new WDK(seedPhrase).registerWallet('ethereum', WalletManagerEvm, {
  provider: 'https://mainnet.infura.io/v3/YOUR_KEY'
})

const account = await wdk.getAccount('ethereum', 0)
const hinkal = new HinkalProtocolEvm(account)

// Shield 1 USDC (6 decimals)
await hinkal.deposit({
  token: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  amount: 1_000_000n
})

// Private send to a public address
await hinkal.privateSendToPublic({
  token: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  amount: 500_000n,
  recipient: '0xRecipientAddress...'
})

// Read shielded balances
const balances = await hinkal.getShieldedBalances()
console.log(balances)

hinkal.dispose()
wdk.dispose()
```

## API

### `new HinkalProtocolEvm(account, options?)`

- `account` — `WalletAccountEvm` with a configured RPC `provider`
- `options.hinkalConfig` — optional `@hinkal/common` config
- `options.chainId` — optional chain guard
- `options.useRelayer` — use Hinkal relayer for withdraw flows (default: `true`)

### Methods

| Method | Description |
|--------|-------------|
| `deposit({ token, amount })` | Shield tokens into Hinkal |
| `withdraw({ token, amount, recipient })` | Withdraw shielded tokens to a public address |
| `transfer({ token, amount, recipient })` | Private-to-private transfer |
| `privateSendToPublic({ token, amount, recipient })` | One-step private public send |
| `getShieldedBalances()` | List shielded token balances |
| `getSupportedChainIds()` | Supported EVM chain IDs |
| `dispose()` | Release cached Hinkal state |

## Architecture

```text
WDK App
  └── WalletAccountEvm (WDK)
        └── HinkalProtocolEvm (this module)
              └── @hinkal/common (Hinkal SDK)
                    └── Hinkal smart contracts + ZK proofs
```

WDK remains the wallet and key manager. Hinkal remains the privacy layer. This module only adapts between the two.

## Development

```bash
npm install
npm test
npm run build
```

## License

Apache-2.0
