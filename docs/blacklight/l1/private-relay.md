---
title: Private relay
description: Private relay covenants on Blacklight L1. The committee sends its shares to each other privately, and one member posts the payload in a single transaction.
sidebar_label: Private relay
---

# Private relay

:::caution Testnet only

Private relay covenants run on the **Sepolia testnet only** for now. Mainnet does not have them yet. See [Build on testnet](/blacklight/l1/build-on-testnet) for how testnet differs from mainnet.

:::

In a **private relay** covenant, the committee members do not post their shares on-chain. They send the shares to each other privately. When the condition holds, one member rebuilds the payload and posts it in one transaction.

## How it works

1. **You post the covenant** to a committee, as usual, with `covenantVersion: 2` in the condition record.
2. **The condition holds.** Each member checks it on its own price feed.
3. **The members exchange shares** over an encrypted connection. Each share is sealed to the node that receives it.
4. **One member posts the result**, with signed attestations from `k` members. The market checks it and pays that member.

No share goes on-chain. The payload becomes public in the result transaction, the same as a usual reveal.

## What is different

- **The bounty is required.** It pays the member that posts the result. With `noBounty`, the SDK throws `BountyRequiredError`.
- **The escrow pays one member**, the one whose result lands, not each member that posts a share.
- **Below `k`, nothing happens.** If fewer than `k` members are online and agree, there is no result and no trace on-chain. Choose `m` and `k` with care. After expiry, call `settleExpired` to get your deposit back.

## Post one

:::tip Building with a coding agent?

The **Agentic coding** brief at the top of [Build on testnet](/blacklight/l1/build-on-testnet) tells your agent how to use private relay covenants. Give it to your agent before you start.

:::

With the CLI:

```bash
AUTHOR_KEY=0xYOUR_PRIVATE_KEY npx covenants post \
  --covenant-version 2 \
  --condition "ETH >= 5000" \
  --payload "the secret" \
  --mode private \
  --k 3 --m 5
```

With the SDK (`npm install @nillion/covenants-sdk@next viem`):

```ts
import { compileCondition, connect, suggestCeiling } from '@nillion/covenants-sdk';

// pub, wallet: viem clients on Sepolia.
const client = await connect({ pub, wallet });

// Only nodes that run the relay.
const committee = await client.selectCommittee({ m: 5, k: 3, covenantVersion: 2 });

const basefee = (await pub.getBlock()).baseFeePerGas ?? 0n;
const result = await client.post({
  payload: new TextEncoder().encode('the secret'),
  mode: 'PRIVATE_CONDITION',
  conditionRecord: compileCondition('ETH >= 5000', undefined, { covenantVersion: 2 }),
  keys: committee.keys,
  k: committee.k,
  ttl: 86_400,
  ceilingWei: suggestCeiling(basefee, { floorWei: 10n ** 9n }),
});
```

- `selectCommittee` with `covenantVersion: 2` picks only nodes that run the [relay](/blacklight/l1/run-a-relay-node).
- `postSealed`, `postSponsored` and `signPostAuthorization` do not read the record. Pass `escrowShape: 'SINGLE_POSTER'` to them.

## Where next

- [Hyperliquid covenants](/blacklight/l1/hyperliquid) — conditional Hyperliquid orders, which also use the relay
- [Build on testnet](/blacklight/l1/build-on-testnet) — testnet setup, and cancel
- [Run a relay node](/blacklight/l1/run-a-relay-node) — serve these covenants from your node
