---
title: Build on testnet
description: Build a Covenants app on the Blacklight L1 testnet on Sepolia, including the private relay, Hyperliquid covenants and cancel, which mainnet does not have yet.
sidebar_label: Build on testnet
---

import AgentPrompt from '@site/src/components/AgentPrompt';

# Build on testnet

:::caution Testnet

This page is for the **Sepolia testnet**. Testnet NIL and ETH have no value, and the testnet deployment may be replaced without notice.

:::

Everything on [Build on mainnet](/blacklight/l1/sdk) works on testnet, with the changes below. Testnet also runs a newer protocol version, so it has features that mainnet does not have yet.

| | Mainnet | Testnet |
| --- | --- | --- |
| Chain | Ethereum mainnet (chain ID `1`) | Ethereum Sepolia (chain ID `11155111`) |
| Protocol version | **1** | **3** |
| SDK | `latest` (0.6.1) or `next` | `next` (0.8.0-rc.3) |
| Tokens | real NIL and ETH | from the [Faucet](/blacklight/l1/faucet) |

Contract addresses for both are on [Contracts](/blacklight/l1/contracts).

<AgentPrompt />

## Testnet only

- **[Private relay](/blacklight/l1/private-relay).** The committee sends its shares node to node, not on-chain, and one member posts the result.
- **[Hyperliquid covenants](/blacklight/l1/hyperliquid).** A trader's pre-signed Hyperliquid order, sent to the exchange when the condition holds.
- **[Cancel a covenant](#cancel-a-covenant).** The author cancels their own covenant before it fires.

Do not design a mainnet app around them yet.

## Install

```bash
npm install @nillion/covenants-sdk@next viem
npm pkg set type=module   # required: the package is ESM-only
```

## Point the SDK at testnet

Pointing `RPC_URL` at a Sepolia endpoint is all it takes:

```bash
export RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
npx covenants candidates
```

The CLI then uses the built-in testnet `CONFIG_ADDRESS`, and announces it on stderr. Every command on [Build on mainnet](/blacklight/l1/sdk) works the same way on testnet.

Get testnet NIL from the [Faucet](/blacklight/l1/faucet), and Sepolia ETH from any public Sepolia faucet.

In code, the library takes no defaults: create your viem clients for Sepolia, and pass the testnet `CONFIG_ADDRESS` to `resolveAddresses`:

```ts
import { createPublicClient, http } from 'viem';
import { sepolia } from 'viem/chains';
import { resolveAddresses } from '@nillion/covenants-sdk';

const pub = createPublicClient({ chain: sepolia, transport: http(process.env.RPC_URL) });
const addresses = await resolveAddresses(pub, '0x137c8BFdEd755FD61486e648b2494BE1A1264619');
```

## Protocol versions

The `TriggerMarket` contract reports its rule set with `PROTOCOL_VERSION()`. Mainnet runs version **1**. Testnet runs version **3**.

SDK 0.8 reads the market's version at `connect` (`client.protocolVersion`), so one app works on both networks. On mainnet, it refuses the testnet-only features and sends nothing. SDK 0.6 does not work on testnet.

## Cancel a covenant

The author can cancel their own covenant before it fires. The market pays the committee for the shares already posted, and refunds the rest of the escrow. The NIL protocol fee paid at posting is not refunded.

```bash
AUTHOR_KEY=0xYOUR_PRIVATE_KEY npx covenants cancel 42
```

In code:

```ts
const client = await connect({ pub, wallet });
if (client.supportsCancel) {
  const { cancellable } = await client.cancelState(42n);
  if (cancellable) await client.cancel(42n);
}
```

- **Only the author can cancel**, and the author pays the gas.
- **A Hyperliquid covenant is not cancelled on-chain.** See [Hyperliquid covenants](/blacklight/l1/hyperliquid#cancel).
- **A cancel does not make the payload secret again.** The committee members already hold their shares, and `k` of them together can still rebuild the payload.

## Where next

- [Private relay](/blacklight/l1/private-relay) — shares sent off-chain
- [Hyperliquid covenants](/blacklight/l1/hyperliquid) — conditional Hyperliquid orders
- [Try covenants on testnet](https://blacklight-l1.testnet.nillion.com/try) — post one from the browser
- [Run a testnet node](/blacklight/l1/run-a-testnet-node) — serve testnet covenants
