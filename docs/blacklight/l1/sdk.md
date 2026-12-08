---
title: Build a Covenants app
description: Build a Covenants app on Blacklight L1 with @nillion/covenants-sdk — seal a payload to a committee of nodes, post it with an on-chain release condition, and reconstruct it when the condition fires.
---

import AgentPrompt from '@site/src/components/AgentPrompt';

# Build a Covenants app

A Covenants app seals a payload to a committee of Blacklight L1 nodes, posts it with an on-chain release condition, and reconstructs it when the condition fires. `@nillion/covenants-sdk` is the TypeScript SDK and CLI for building one.

- **npm:** [`@nillion/covenants-sdk`](https://www.npmjs.com/package/@nillion/covenants-sdk)
- Works in Node and in the browser. Both bindings drive the same Rust core compiled to WASM — the same code the nodes run natively.

<AgentPrompt />

## Install

```bash
npm install @nillion/covenants-sdk viem
npm pkg set type=module   # required: the package is ESM-only
```

`viem` is a **peer** dependency, so it is not bundled and you will not end up with two copies.

The package installs a `covenants` binary. To use the CLI without installing the package:

```bash
npx -p @nillion/covenants-sdk covenants candidates
```

## Configure

Two settings pick the network: `RPC_URL`, and `CONFIG_ADDRESS`, the `ProtocolConfig` address of the deployment you target. The CLI defaults to mainnet, and picks the deployment from the chain `RPC_URL` serves, so reads work on a machine with nothing set up:

```bash
npx covenants candidates      # who can be picked
npx covenants status --id N   # is it resolved
npx covenants shares --id N   # what has been posted
```

The default endpoint is a keyless public one with no SLA. For anything that matters, use your own:

### Writing needs one thing: `AUTHOR_KEY`

Anything that sends a transaction — `post`, `reveal`, `reconstruct`, `claim-recon`, `withdraw-refund` — needs your own funded key. There is no default, and the CLI refuses rather than guess:

```bash
AUTHOR_KEY=0xYOUR_PRIVATE_KEY npx covenants post ...
```

That key needs ETH for gas and the escrow, and NIL for the protocol fee. It is read from the environment only, never a flag, so it cannot land in your shell history.

### Environment

| var | required | default |
| --- | --- | --- |
| `AUTHOR_KEY` | **writes only** | none — writes refuse without it |
| `RPC_URL` | no | `https://ethereum-rpc.publicnode.com` (mainnet) |
| `CONFIG_ADDRESS` | no | the live deployment on the chain `RPC_URL` serves, announced on stderr each run |
| `CHAIN_ID` | no | detected from `RPC_URL` |

`CONFIG_ADDRESS` is the one address an integration pins — every other address resolves from it on-chain. The CLI has a built-in default for mainnet (chain `1`) and the Sepolia testnet (chain `11155111`): whichever deployment was live when that SDK version was published. When you rely on it, the CLI prints it on stderr on every run, because a superseded deployment keeps answering rather than going dark. To target any other deployment, set `CONFIG_ADDRESS` explicitly. See [Contracts](/blacklight/l1/contracts) for what is live.

## Testnet

Pointing `RPC_URL` at a Sepolia endpoint is all it takes:

```bash
export RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
npx covenants candidates
```

The CLI then uses the built-in testnet `CONFIG_ADDRESS`, and announces it on stderr. Every command on this page works the same way on testnet.

Testnet NIL and ETH have no value. Get testnet NIL from the [Faucet](/blacklight/l1/faucet), and Sepolia ETH from any public Sepolia faucet. The testnet deployment may be replaced without notice.

In code, the library takes no defaults: create your viem clients for Sepolia, and pass the testnet `CONFIG_ADDRESS` to `resolveAddresses`:

```ts
import { createPublicClient, http } from 'viem';
import { sepolia } from 'viem/chains';
import { resolveAddresses } from '@nillion/covenants-sdk';

const pub = createPublicClient({ chain: sepolia, transport: http(process.env.RPC_URL) });
const addresses = await resolveAddresses(pub, '0x137c8BFdEd755FD61486e648b2494BE1A1264619');
```

:::note Renamed from `@nillion/blacklight-l1-sdk`

The SDK was published as `@nillion/blacklight-l1-sdk`, with a `blacklight-l1-sdk` binary. It is now `@nillion/covenants-sdk`, and the binary is `covenants`. If a testnet tutorial uses the old names, swap in the new ones.

:::

## Protocol versions

The `TriggerMarket` contract reports its rule set with `PROTOCOL_VERSION()`.

| Network | Protocol version | SDK |
| --- | --- | --- |
| Mainnet | **1** | `latest` (0.6.1) or `next` |
| Testnet (Sepolia) | **3**. Adds the [private relay](/blacklight/l1/private-relay), [Hyperliquid covenants](/blacklight/l1/hyperliquid) and [cancel](#cancel-a-covenant). | `next` (0.8.0-rc.3) |

```bash
npm install @nillion/covenants-sdk@next viem
```

SDK 0.8 reads the market's version at `connect` (`client.protocolVersion`), so one app works on both networks. On mainnet, it refuses the testnet-only features and sends nothing. SDK 0.6 does not work on testnet.

## Quickstart

**1. See who is available.**

```bash
npx covenants candidates
```

Lists registered nodes with their stake, markup, and how many shares they have posted. No configuration needed.

**2. Post a trigger.** This sends a transaction, so it needs `AUTHOR_KEY`.

```bash
AUTHOR_KEY=0xYOUR_PRIVATE_KEY npx covenants post \
  --condition "BTC >= 100000" \
  --payload "the secret" \
  --mode private \
  --k 3 --m 5
```

This seals the payload to a committee of 5, requires any 3 of them to open it, and escrows payment. `--mode private` keeps the condition itself hidden on-chain; `--mode public` publishes it.

**3. Watch it.**

```bash
npx covenants status --id 1
npx covenants shares --id 1
```

**4. Reconstruct once `k` shares are in.**

```bash
npx covenants reconstruct --id 1
npx covenants reveal --id 1
```

Reconstruction is permissionless and carries a bounty the author escrowed, so anyone can perform it — the contract checks the result against the author's commitment.

## Choosing a committee

Either name the nodes explicitly:

```bash
npx covenants post --condition "…" --nodes 3,7,12,15,19 --k 3
```

Or pick a strategy and let the SDK select:

| Strategy | Selects for |
| --- | --- |
| `balanced` (default) | 0.5 response rate + 0.3 stake + 0.2 cost |
| `experienced` | most shares posted |
| `staked` | highest stake |
| `cheapest` | lowest committee cost |

```bash
npx covenants post --condition "…" --strategy staked --m 5 --k 3
```

Escrow for a committee is the **sum of the `k` highest markups**, not the average — raising `k` can raise your cost as well as your collusion resistance.

The SDK refuses a committee in which a single operator controls `k` or more slots, since that operator could open the payload alone. Override only when testing against your own nodes.

## Conditions

Conditions can be absolute or relative to the current cross-venue median price:

```bash
--condition "BTC >= 100000"
--condition "BTC >= @market" --at-market-bps -100    # 1% below spot at post time
```

An optional `--window +60:+900` restricts when the condition may fire.

## Settlement hooks

A trigger can name a contract to call on reveal, so a downstream protocol acts on the revealed value atomically:

```bash
npx covenants post --condition "…" --hook 0xYourContract --hook-gas 250000
```

Hook gas is escrowed at your ceiling and refunded down to what it actually uses. If a settlement resolves without acknowledging, `retry --id N` re-runs it.

## Sponsored posting

An author with an empty wallet can seal and sign offline, and let somebody else pay:

```bash
npx covenants sign-authorization --condition "…" --out auth.json
npx covenants post-sponsored --authorization auth.json
```

Omitting `--payer` means anyone may submit the bundle, so treat the file as a bearer instrument and transmit it privately.

## Cancel a covenant

:::caution Testnet only

Cancel works on the Sepolia testnet only for now.

:::

The author can cancel their own covenant before it fires. The market pays the committee for the shares already posted, and refunds the rest of the escrow.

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

## Programmatic use

The same operations are available as functions. `seal` produces the ciphertext layers and the commitment; `post` submits them; `reconstruct` and `reconstructAndPost` recover the payload.

```ts
import { seal, post, reconstruct, commitOf } from '@nillion/covenants-sdk';
```

Also exported: `resolveAddresses`, `openLayer`, `mpkFromSecret`, `validateMpk`, `rankSlots`, `layerLenForPayload`, and the `Mode` and `SealResult` types. Exact signatures ship with the package's type definitions.

## Command reference

| Command | Purpose |
| --- | --- |
| `candidates` | list registered nodes |
| `post` | seal a payload and fire a trigger |
| `status --id N` | trigger state |
| `shares --id N` | shares posted so far |
| `reconstruct --id N` | read shares, interpolate, reveal on-chain |
| `reveal --id N` | print the revealed payload |
| `retry --id N` | re-run a settlement that resolved unacknowledged |
| `claim-recon` | withdraw accrued reconstructor fees |
| `withdraw-refund --id N` | pull a refund the automatic push could not deliver |
| `sign-authorization` | seal and sign offline, for sponsored posting |
| `post-sponsored` | submit and pay for someone else's authorization |
| `exit-status --node N` | stake, pending tranches, and maturity dates |
| `retire` / `unretire` | stop or resume accepting work and emissions |
| `cancel ID` | cancel your own covenant before it fires (testnet only) |

`post --covenant-version 2` posts a [private relay](/blacklight/l1/private-relay) covenant (testnet only). The CLI does not post Hyperliquid covenants: use the SDK functions on [Hyperliquid covenants](/blacklight/l1/hyperliquid).

The full brief lives in the **Agentic coding** banner at the top of this page —
copy it straight to your clipboard there, no expanding required.

## Where next

- [How it Works](/blacklight/l1/how-it-works) — the lifecycle end to end
- [Private relay](/blacklight/l1/private-relay) — testnet only, shares sent off-chain
- [Hyperliquid covenants](/blacklight/l1/hyperliquid) — testnet only, conditional Hyperliquid orders
- [Cryptography](/blacklight/l1/cryptography) — what the guarantees rest on
- [Contracts](/blacklight/l1/contracts) — mainnet and testnet addresses
- [Faucet](/blacklight/l1/faucet) — testnet NIL and Sepolia ETH
- [Covenants MCP](/blacklight/l1/mcp) — let an AI assistant explain, design and build with you
