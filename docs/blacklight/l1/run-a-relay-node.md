---
title: Run a private relay node
description: Turn on the relay on a Blacklight L1 testnet node, so it serves private relay and Hyperliquid covenants.
sidebar_label: Run a private relay node
---

# Run a private relay node

:::caution Testnet only

The relay runs on the **Sepolia testnet only** for now. Do not set these variables on a mainnet node. Start from [Run a testnet node](/blacklight/l1/run-a-testnet-node).

:::

A node with the relay on also serves [private relay](/blacklight/l1/private-relay) and [Hyperliquid](/blacklight/l1/hyperliquid) covenants. The committee members send their shares to each other over the relay, not on-chain. A node without the relay serves the usual covenants only, and opens no port.

## What you need

- **Node `0.4.0-rc.2` or later.**
- **A public IP address or DNS name that does not change.**
- **Linux with host networking** (`--network host`). The relay limits connections by source address, and Docker Desktop's port forwarding hides it. Use macOS or Windows for tests only.
- **Some extra ETH on the operator address.** The node publishes its relay record from the operator key, and a result with a settlement hook could use more gas than a share.

## The run command

Add `--network host`, `RELAY_PUBLIC_ADDR` and, for Hyperliquid, `HYPERCORE_NETWORK` to your run command:

```bash
docker run -d --restart unless-stopped --init --name blacklight-l1-node \
  --network host \
  -v blacklight-l1-node-state:/data/state \
  -e RPC_URL=<YOUR_SEPOLIA_RPC_URL> \
  -e CONFIG_ADDRESS=0x137c8BFdEd755FD61486e648b2494BE1A1264619 \
  -e STATE_FILE=/data/state/node-state.json \
  -e FEED_MODE=real \
  -e RELAY_PUBLIC_ADDR=<YOUR_PUBLIC_HOST>:7400 \
  -e HYPERCORE_NETWORK=testnet \
  ghcr.io/nillionnetwork/blacklight-l1-node/node:0.4.0-rc.2
```

| Variable | Meaning |
| --- | --- |
| `RELAY_PUBLIC_ADDR` | **The switch.** Where other nodes connect to you, as `host:port`. Unset: the relay is off. |
| `HYPERCORE_NETWORK` | `testnet` also serves Hyperliquid covenants. Remove it to serve private relay covenants only. |

The relay listens on port `7400` and its health check on `7401`. The [node README](https://github.com/NillionNetwork/blacklight-l1-node) lists the other variables, such as other ports and proxies.

At startup, the node publishes its relay record on-chain. The log says `published`. If the operator has no ETH, the node tries again later.

## Firewall

- **Open TCP port 7400 to the internet.**
- **Keep port 7401 closed.** Open it only to your monitoring.
- **You do not need a TLS certificate.** The nodes encrypt every message, and each side proves itself with its operator key.

For Hyperliquid, the node also needs outbound access to `api.hyperliquid-testnet.xyz` and a clock set by NTP. It needs no exchange account and no funds.

## Check it

```bash
curl http://localhost:7401/health
cast call $REGISTRY_ADDRESS "relayRecordOf(uint256)(bytes,uint256)" $NODE_ID --rpc-url $RPC_URL
```

Find the testnet `NodeRegistry` address on [Contracts](/blacklight/l1/contracts). The second value of the relay record shows what the node serves: `6` is private relay, and `14` is private relay and Hyperliquid.

## Back up

Back up the state directory every hour, as on [Run a testnet node](/blacklight/l1/run-a-testnet-node#back-up-the-nodes-state-file). With the relay on, it also holds the relay's address book and log.

If you move the node to a new machine, set `RELAY_PUBLIC_ADDR` to the new address.

## Earning

On a private relay covenant, only the member whose result lands gets the ETH escrow and bounty, which pay for its gas. This does not change your NIL rewards: your node still earns them based on its stake, the same as any other node.
