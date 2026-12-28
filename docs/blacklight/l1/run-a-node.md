---
title: Run a mainnet node
description: Run a Blacklight L1 node on Ethereum mainnet, with real NIL and ETH.
sidebar_label: Run a mainnet node
---

# Run a mainnet node

:::note Mainnet

This page is for **Ethereum mainnet**. To run a node on the Sepolia testnet, see [Run a testnet node](/blacklight/l1/run-a-testnet-node).

:::

Node operators are selected to watch conditions by Nillion governance authors. When a condition is met, they post their share of the secret payload on-chain.

Node operators are rewarded in NIL, proportional to their stake, for their availability to accept covenants assignments. They are also rewarded for the work they do in ETH as a markup of the gas they spend when a covenant is triggered.

:::info setting up your Blacklight L1 node

The **Blacklight L1 node app** at [blacklight-l1.nillion.com](https://blacklight-l1.nillion.com/) walks you through the whole process, including the on-chain registration that needs your wallet. Start there rather than assembling the steps by hand.

:::

:::info managed node alternative

If you prefer not to run a machine, the **managed node** option at [managed-blacklight.nillion.com](https://managed-blacklight.nillion.com/) is there for convenience. You stake NIL, and Nillion sets up, monitors and maintains the node and pays its gas. Rewards are harvested automatically, and a service fee is taken from them. The minimum stake is 500,000 NIL (as opposed to 70,000 NIL for a self-hosted node).

:::

## What you need

- **A machine that stays online.** A node ticks continuously and misses paid work while it is down. A small VPS is plenty.
- **Docker.**
- **Your own Ethereum mainnet RPC endpoint.** See [step 3](#3-set-your-rpc-endpoint) for what it needs.
- **A wallet with ETH and NIL (both L1)** for the stake, the registration and the node's initial gas float: 70,000 NIL (the minimum stake) and about 0.015 ETH.

The minimum stake is a protocol parameter, read live from `ProtocolConfig`; the app shows the current value before you register.

## How setup works

The app takes you through seven steps.

### 1. Get funds ready

Connect the wallet that will own the node. The app checks it holds enough NIL and ETH for the steps below.

### 2. Install Docker

The node runs as a Docker container on Linux, macOS or Windows.

### 3. Set your RPC endpoint

Your node reads the chain through an RPC endpoint, and it needs its own: there is no shared default.

- **Infura's free tier works** and is the recommended path. Paste only your API key; the app fills in the rest of the URL.
- **Any other provider** works if the endpoint:
  - serves Ethereum mainnet (chain ID `1`) over HTTP(S);
  - answers `eth_getLogs` across **10,000 blocks** per request;
  - is **archive-capable**.
- **Most other free tiers will not work.** Alchemy and QuickNode cap the block range of log queries too tightly on their free plans, and the node stalls while syncing. Their paid plans are fine.

The app checks the endpoint live and puts it straight into your `docker run` command. It is never sent to Nillion.

### 4. Run the node

Pull the image and run it with the command the app gives you; your RPC URL from step 3 is already in it. If you skipped step 3, replace the RPC placeholder in the command yourself before running it.

Ran a node on this machine before? Remove its old container first with `docker rm -f blacklight-l1-node-mainnet`. The keys stay in the volume.

The node runs in the background. On first boot it generates its own keys and shows a **REGISTRATION REQUIRED** card with three values in its log. Read the log with `docker logs blacklight-l1-node-mainnet`, leave the node running and paste **all three** into the app:

- its **operator address**;
- its **master public key (`mpk`)**;
- its **proof of possession**, which proves the node holds the secret behind that `mpk`.

The three belong together, so copy them from the same card. If the node ever regenerates its key, read a fresh card and copy all three again.

### 5. Register your node

Sign the registration from your wallet. This approves the NIL stake and registers the node, and you become its **owner**.

### 6. Fund the node

Send the operator a little ETH so it can post shares and rotate its key.

### 7. You are live

The node detects the registration on-chain within seconds and starts working. No restart needed. Then [back up its state](#back-up-the-nodes-state-file) every hour.

The node never holds your owner key. It only holds its own operator key, which is a hot key with no authority over your stake or earnings.

## Two keys, two roles

| | Owner wallet | Operator key |
| --- | --- | --- |
| Lives | in your wallet | on the node |
| Controls | stake, earnings, retirement | posting shares, rotating keys |
| Needs | NIL + ETH to register | a small ETH float for gas |

Stake and earnings always follow the **owner**, which is why losing the node's state file costs you the node but not your funds.

## Back up the node's state file

The node keeps its operator key, its node ID and its IBE master secrets in a state file in its Docker volume.

**Back up every hour, not once.** The node makes a new master secret before each key expires (every 30 days), and the new secret is only in the live state file. A covenant is sealed to the key that is valid when it is posted. If you restore an old backup, the node logs `ORPHANED KEY` and cannot open covenants sealed to keys made after that backup.

Copy the whole state directory:

```bash
docker cp blacklight-l1-node-mainnet:/data/state ./blacklight-l1-node-state-mainnet-$(date -u +%Y%m%dT%H%M%SZ)
```

Run it every hour (for example with cron; in a crontab, write each `%` as `\%`), and keep the copies off the machine. `docker cp` works while the container exists, running or stopped. After `docker rm -f blacklight-l1-node-mainnet` removes it, the files are only in the volume, and you must start the node again to copy them out.

Treat every backup like a wallet private key: it is unencrypted, and anyone holding it can act as your node.

Losing it does **not** cost you your stake or your earnings — both follow your owner wallet. It costs you this node: you would have to register a new one, and any work already assigned to the old one goes unpaid.

## Restart or move your node

The node's keys live in its Docker volume, not in the container. The run command uses `--restart unless-stopped`, so Docker starts the node again after a crash or a reboot. If you stopped the node, remove its container with `docker rm -f blacklight-l1-node-mainnet` and run the same command again. The volume and the keys in it stay. The node picks up its keys and catches up with the chain on its own; there is nothing to register and nothing to sign.

### The run command

This is the command the app gives you at step 4. Replace the RPC placeholder with your endpoint.

```bash
docker run -d --restart unless-stopped --init --name blacklight-l1-node-mainnet \
  -v blacklight-l1-node-state-mainnet:/data/state \
  -e RPC_URL=<YOUR_MAINNET_RPC_URL> \
  -e CONFIG_ADDRESS=0xa75716772c17818A73104344b5A8888ae24ADc03 \
  -e STATE_FILE=/data/state/node-state.json \
  -e FEED_MODE=real \
  ghcr.io/nillionnetwork/blacklight-l1-node/node:0.2.6
```

- **Windows:** put the command on one line and drop the `\` line breaks.
- **Image tag:** the app always shows the current one. If it differs from the tag here, use the app's.
- **Keep the volume name.** A different volume name starts a node with new keys, which would need registering again.
- **To upgrade,** back up, remove the container with `docker rm -f blacklight-l1-node-mainnet`, and run the same command with the new tag. The state and the variables stay the same.

If the node was down long enough for its key to expire, it was removed from emissions and stopped earning NIL. On startup it rotates a fresh key; then open the node in the app and click **Rejoin emissions**. Emissions resume from that moment.

### Moving to a new machine

You need your newest backup from the [section above](#back-up-the-nodes-state-file).

1. **Stop the node on the old machine.** Never run two copies with the same state file: both would act as the same node.
2. **On the new machine,** install Docker, put the backup folder in your current directory as `blacklight-l1-node-state-backup`, and restore it into the node's volume **before** starting the node:

   ```bash
   docker run --rm --user root \
     -v blacklight-l1-node-state-mainnet:/data/state \
     -v "$PWD/blacklight-l1-node-state-backup":/backup:ro \
     --entrypoint sh \
     ghcr.io/nillionnetwork/blacklight-l1-node/node:0.2.6 \
     -c 'cp -a /backup/. /data/state/ && chown -R dusk:dusk /data/state && chmod 600 /data/state/node-state.json'
   ```

   This copies the files into the volume, owned by the node's user. On Windows, use one line; in cmd.exe, replace `"$PWD/blacklight-l1-node-state-backup"` with `"%cd%\blacklight-l1-node-state-backup"`.
3. **Start the node** with the run command above. It boots as the same node, with the same operator address the app shows for it.

If its log shows a **REGISTRATION REQUIRED** card instead, it did not find the restored file and generated new keys. Remove its container with `docker rm -f blacklight-l1-node-mainnet`, repeat step 2, which overwrites the keys, and start the node again. Don't register the new keys: that creates a second node.

## Earning

A node earns two kinds of reward. The app shows both in the node's **Rewards** tab.

| | Paid in | For | Collect with |
| --- | --- | --- | --- |
| **Availability rewards** | NIL | being staked and online | **Claim rewards** |
| **Working rewards** | ETH | work the node does on triggers | **Withdraw fees** |

**Availability rewards** are protocol emissions. They accrue every second, weighted by your stake, from the moment you register, as long as the node is not retired, its stake is at or above the minimum and its key is valid.

**Working rewards** come out of the ETH that authors escrow when they post a trigger. They have two parts:

- **Share pay** — for each share your node posts on a trigger. Your *markup* prices it; you set it at registration and can change it later in the app.
- **Reconstruction pay** — when your node reconstructs a trigger's payload once enough shares are in, on triggers whose author offers a reconstruction bounty.

Both are paid to your owner wallet, never to the node. Anyone can trigger a claim or a withdrawal, but the funds always go to the owner.

## Leaving

Retiring stops new work and settles emissions to that moment, and is reversible. Stake itself leaves only through the unbonding queue — start it, wait out the unbonding period, then withdraw. Nothing else touches your stake.
