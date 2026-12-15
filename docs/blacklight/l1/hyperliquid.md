---
title: Hyperliquid covenants
description: Hyperliquid covenants on Blacklight L1. Seal a trader's pre-signed Hyperliquid order to a committee, and the committee sends it to Hyperliquid when the condition holds.
sidebar_label: Hyperliquid covenants
---

# Hyperliquid covenants

:::caution Testnet only

Hyperliquid covenants run on the **Sepolia testnet and the Hyperliquid testnet only** for now. Mainnet does not have them yet. See [Build on testnet](/blacklight/l1/build-on-testnet) for how testnet differs from mainnet.

:::

In a **Hyperliquid covenant**, the sealed payload is a trader's own pre-signed order for a Hyperliquid perpetual. When the condition holds, the committee sends the order to Hyperliquid. Use it for a private stop loss, take profit or entry: nobody outside the committee sees the order before it fires.

The orders go to **HyperCore**, Hyperliquid's own exchange layer with its order book. They do not use HyperEVM or a smart contract. This is why the SDK functions and the node settings have `hypercore` in their names.

## How it works

1. **The app signs the order** with an agent key, as a ladder of copies that covers the covenant's lifetime.
2. **The trader approves the agent** at the exchange. The agent can place orders, but it cannot withdraw funds.
3. **The app posts the covenant** on Sepolia. It needs no ETH deposit; the NIL fee is the only cost.
4. **The nodes watch the exchange's mark price.** When the condition holds, they exchange their shares over the [private relay](/blacklight/l1/private-relay), rebuild the order and send it to the exchange.

The order executes at most once. Nothing comes back on-chain: read the outcome from the exchange.

## Build and post one

:::tip Building with a coding agent?

The **Agentic coding** brief at the top of [Build on testnet](/blacklight/l1/build-on-testnet) tells your agent how to use Hyperliquid covenants. Give it to your agent before you start.

:::

A stop loss: sell 0.01 ETH, reduce-only, when the ETH mark price falls to 3,000 USD or below.

```ts
import { parseAbi } from 'viem';
import {
  buildHyperCoreLadder,
  connect,
  hypercoreAssets,
  hypercoreSignUserAction,
} from '@nillion/covenants-sdk';

// pub, wallet: viem clients on Sepolia. Use a posting key that is not the trader's address.
// trader: the trader's Hyperliquid address. traderWallet: a viem wallet client for the trader.
const client = await connect({ pub, wallet });

const assets = await hypercoreAssets('testnet');
const maxTtl = await pub.readContract({
  address: client.addr.config,
  abi: parseAbi(['function maxTTL() view returns (uint32)']),
  functionName: 'maxTTL',
});

// 1. Sign the order ladder.
const ladder = await buildHyperCoreLadder({
  network: 'testnet',
  user: trader,
  order: { asset: assets.ETH.index, isBuy: false, price: '2850', size: '0.01', reduceOnly: true },
  condition: 'ETH <= 3000',
  assets,
  horizonSecs: 7 * 86_400,
  maxTtlSecs: Number(maxTtl),
});

// 2. The trader approves the agent. Check that the exchange answers "status": "ok".
const approval = await hypercoreSignUserAction(ladder.approveAgentAction!, traderWallet);
await fetch('https://api.hyperliquid-testnet.xyz/exchange', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(approval),
});

// 3. Post the covenant to nodes that serve Hyperliquid.
const committee = await client.selectCommittee({ m: 5, k: 3, covenantVersion: 3 });
await client.post({
  payload: ladder.payload,
  mode: 'PRIVATE_CONDITION',
  conditionRecord: ladder.record,
  keys: committee.keys,
  k: committee.k,
  ttl: ladder.ttlSecs,
  ceilingWei: 0n,
  postByMs: ladder.postByMs,
});
```

- **Post within 25 minutes** of signing (`ladder.postByMs`), or build the ladder again.
- **Sign the trader's actions with `hypercoreSignUserAction`**, not your wallet library's `signTypedData`.
- **Keep the posting key unrelated to the trader.** If the trader's own address posts, anyone can link the covenant to the account.
- **One agent per app.** An account can hold only three agent keys. `hypercoreAppAgent` gives one reusable agent for each app and trader.

Read the outcome with `hypercoreOrderStatus('testnet', trader, ladder.labelBase, 0)`.

## Cancel

You cannot cancel a Hyperliquid covenant on-chain. Revoke the agent at the exchange instead: `revokeAgentAction('testnet', ladder.agentNameBase)` builds the action, and the trader signs it. With an app agent, this cancels **every** covenant of that app for the trader.

## What to tell traders

Show these points to traders in your app before they approve the agent.

- **Private until it fires, except from the committee.** Nobody outside the committee knows the order before it fires. Each committee node can read the condition, which includes the price level, and any `k` of them together can open the order. Nothing on Ethereum names the trader's account. Anyone who watches the account can see that an agent was approved, and roughly when.
- **The funds stay on the exchange.** The agent can place and cancel orders, change leverage, and move funds to sub-accounts or vaults. It cannot withdraw. Your app must not keep the agent key.
- **The order fills at most once**, at the limit price or better, or not at all.
- **It relies on the committee.** The order fires when `k` of the committee's nodes agree that the level is hit, so the trader trusts them to act honestly and on time. The app picks the committee.
- **Revoking the agent cancels every covenant** of your app for that trader.

## Where next

- [Private relay](/blacklight/l1/private-relay) — how the committee exchanges shares
- [Build on testnet](/blacklight/l1/build-on-testnet) — testnet setup, and cancel
- [Run a relay node](/blacklight/l1/run-a-relay-node) — serve Hyperliquid covenants from your node
