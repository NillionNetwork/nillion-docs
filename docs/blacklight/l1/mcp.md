---
title: Covenants MCP
description: Connect Claude, ChatGPT, Codex, Grok Build (formerly Cursor), VS Code and other AI assistants to Nillion Covenants with the Covenants MCP server. Explain the protocol, test app ideas, encode conditions, and build and test apps on the testnet, including a sealed Hyperliquid stop.
sidebar_label: Covenants MCP
---

# Covenants MCP

The Covenants MCP server connects AI assistants to Nillion Covenants through the [Model Context Protocol](https://modelcontextprotocol.io). With it, your assistant can help you:

- **Understand:** learn how Covenants works, what its terms mean and how the cryptography works, with answers drawn from the Covenants docs.
- **Ideate:** come up with ideas you could build with Covenants and iterate on them. Your assistant works through whether an idea fits, how it could be built and how to make it better.
- **Build:** set up your agentic build environment for Covenants, so your agent knows how to start building: from tested app patterns and the SDK reference, encoding release conditions and decoding errors along the way.

There are two ways to use it. The **hosted server** below needs nothing installed and is read-only: it explains, judges ideas and serves the build knowledge. The **local server** runs on your machine with your own RPC endpoint and testnet wallet, so your assistant can also read the live network and build, post and test on the Sepolia testnet. See [Build on testnet with your assistant](#build-on-testnet-with-your-assistant).

## Connect

The server's address is:

```text
https://covenants-mcp.nillion.network/mcp
```

It works in Claude (web, desktop and mobile), the ChatGPT desktop app, Claude Code, Codex, Grok Build (formerly Cursor), VS Code and any client that supports remote MCP servers. It needs no API key, account or sign-in, and all of its tools are read-only.

None of its tools ask for your RPC endpoint, wallet or payloads, so there's no reason to share them. An assistant can still put anything from your conversation into a tool call, so keep private keys and secret payloads out of chats that use it.

### Claude

1. In Claude, open **Customize → Connectors**.
2. Choose **+ Add → Add custom connector**.
3. Name it `Nillion Covenants`, paste the address above, and select **Continue**. If you're asked about authentication, choose **No sign-in**. Then select **Add**.
4. In a chat, select **+ → Connectors** and turn on Nillion Covenants. Then ask a question such as *"How does a covenant stay secret until its condition is met?"*

Add the connector on web or desktop. It then works in the Claude mobile apps too. On the Free plan, you can add one custom connector.

On Team and Enterprise plans, only an Owner can add it, under **Organization settings → Connectors**. Members then find it in **Customize → Connectors** and select **Connect**.

### Claude Code

```bash
claude mcp add --transport http covenants https://covenants-mcp.nillion.network/mcp
```

This adds it to the current project. Add `--scope user` to use it in every project.

### ChatGPT

In the ChatGPT desktop app:

1. Open **Settings → Plugins**.
2. Choose **Add → Add MCP server**.
3. Name it `covenants`, set **Type** to **Streamable HTTP**, and paste the address above. Leave the other fields empty.
4. Select **Save**.

Then ask a question such as *"Using Nillion Covenants, how does a covenant stay secret until its condition is met?"*

### Codex

The Codex CLI, the Codex IDE extension and the ChatGPT desktop app share one configuration. Add the server from a terminal:

```bash
codex mcp add covenants --url https://covenants-mcp.nillion.network/mcp
```

Or add it to `~/.codex/config.toml`:

```toml
[mcp_servers.covenants]
url = "https://covenants-mcp.nillion.network/mcp"
```

### Grok Build (formerly Cursor)

Cursor was renamed Grok Build in November 2026. The settings file is still in the `.cursor` folder.

Add this to `~/.cursor/mcp.json`, or to `.cursor/mcp.json` in your project:

```json
{
  "mcpServers": {
    "covenants": {
      "url": "https://covenants-mcp.nillion.network/mcp"
    }
  }
}
```

In Grok Build's MCP settings, `covenants` should then show as connected, with 15 tools. Its Ask mode doesn't run MCP tools, so use the chat in Agent mode, the default.

### VS Code

Add this to `.vscode/mcp.json` in your workspace:

```json
{
  "servers": {
    "covenants": {
      "type": "http",
      "url": "https://covenants-mcp.nillion.network/mcp"
    }
  }
}
```

### Other clients

Any client that supports remote MCP servers over Streamable HTTP can connect with the address above.

## What you can ask

| Ask | What happens |
| --- | --- |
| *"How does a covenant stay secret until its condition is met?"* | Searches and reads the Covenants docs, then explains the lifecycle and what the cryptography protects. |
| *"I want tender bids to stay sealed until Friday at 5pm, then all open together. Can Covenants do that, and how would I build it?"* | Judges the idea, suggests the sealed-bid auction pattern, and lists the questions to answer before building. |
| *"Encode a public condition that fires if BTC is at or above $150,000 between 1 and 8 November."* | Builds the 52-byte condition record and reads it back in plain words, with warnings. |
| *"What's the ETH price right now, as the Covenants nodes would see it?"* | Returns the median spot price across exchange venues. |
| *"Show me the timed-disclosure pattern's hook contract and explain how it works."* | Fetches the pattern's files and walks through the contract. |
| *"My trigger post reverted with `0x…`. What went wrong?"* | Decodes the revert data against the protocol's contracts and suggests a fix. |
| *"What kinds of covenant are there, and which network supports what?"* | Explains the three kinds, cancel, and what mainnet and the Sepolia testnet each support. |
| *"I want a stop loss on my ETH long on Hyperliquid that nobody can see on the book. Would this work?"* | Reads the Hyperliquid testnet market, checks the order against the exchange's rules, and gives the catches: testnet only, sent once, and visible to the committee. |

## Tools

The hosted server has 15 tools. All of them are read-only.

| Tool | What it does |
| --- | --- |
| `get_guide` | Returns step-by-step guidance for one kind of request: understand, explore, ideate, set up or build. |
| `search_docs` | Searches the Covenants docs, the agent brief and the hook checklist. |
| `read_doc` | Returns a whole docs page, or one section of it. |
| `read_sdk_reference` | Returns one module of the `@nillion/covenants-sdk` type definitions. |
| `list_patterns` | Lists the tested app patterns: stop-loss, sealed-bid auction, timed disclosure, dead-man switch, and a sealed Hyperliquid stop. |
| `get_pattern` | Returns a pattern's files: design notes, scripts, and for most patterns a hook contract with Foundry tests. |
| `get_network` | Returns a deployment's chain ID, contract addresses and faucet links, the kinds of covenant it supports, and the SDK version to pin. |
| `list_assets` | Lists the assets a release condition can use, and how nodes judge a price. |
| `get_spot_price` | Returns an asset's current USD price, computed the way the nodes compute it. |
| `encode_condition` | Encodes a price and/or time condition into a trigger's condition record, and reads it back in words. |
| `explain_error` | Decodes revert data or an error message and suggests the likely cause and fix. |
| `list_hyperliquid_markets` | Lists perpetuals on the Hyperliquid testnet with the mark price nodes compare, and the exchange's price and size rules. |
| `check_hyperliquid_order` | Checks an order for a [Hyperliquid covenant](/blacklight/l1/hyperliquid) before your app signs it: rounding, the minimum size, whether it would fire at once, and the account's funds. |
| `get_hyperliquid_account` | Reads a Hyperliquid testnet account's funds, positions and approved agents. |
| `get_hyperliquid_order_status` | Reads what happened to a sealed order on the exchange. |

## Build on testnet with your assistant

The local server is the same server with more tools: live network reads, testnet setup, and a toolbox that posts, watches, cancels and settles triggers on the Sepolia testnet. It runs on your machine, with an RPC endpoint and a testnet wallet that you own. It comes with five skills (understand, explore, ideate, set up and build) that guide your assistant through each kind of request.

### Install

**Claude Code:**

```bash
claude plugin marketplace add https://covenants-mcp.nillion.network/marketplace.json
```

```bash
claude plugin install covenants@nillion
```

**Codex:**

```bash
codex mcp add covenants -- npx -y @nillion/covenants-mcp
```

```bash
npx -y @nillion/covenants-mcp install-skills
```

**Grok Build (formerly Cursor):** add this to `~/.cursor/mcp.json`, then run the same `install-skills` command.

```json
{
  "mcpServers": {
    "covenants": {
      "command": "npx",
      "args": ["-y", "@nillion/covenants-mcp"]
    }
  }
}
```

Then ask your assistant to *"set me up to build on Covenants"*. It offers a free public Sepolia endpoint and a fresh testnet wallet, and tells you what to send from the faucets.

### Your keys

Keys are saved in `~/.covenants/testnet.env` on your machine. The tools return addresses only: a key never appears in the conversation, and you should never paste one into a chat. Use testnet-only keys. The tools sign on the Sepolia testnet; mainnet writes are a separate, opt-in set that you confirm one by one.

Your RPC endpoint must allow log queries over 2,000 blocks. The free public Sepolia endpoint does. Some free plans cap log queries at 10 blocks and will not work; the setup check tells you.

### Build a sealed Hyperliquid stop

Ask: *"Build me a private stop loss on Hyperliquid testnet."* Your assistant will:

1. Tell you what you are approving, and ask you to confirm.
2. Set up two keys: a posting wallet for Sepolia, and a separate trader key for the Hyperliquid testnet. You fund the posting wallet from the faucets and send the trader a little testnet USDC.
3. Check your order against the exchange's rules and show you the cost: the NIL fee and gas, with no ETH escrow.
4. Write the app from the `hyperliquid-stop` pattern: scripts only, with no contract.
5. Approve the app's agent key on your testnet account, fire a small test order to prove the path, then arm your stop and show you how to read its outcome and how to cancel.

Before you approve, know that:

- The app's agent key can trade on your account and cannot withdraw from the exchange.
- The committee's nodes can read your level, and any three of the five could send the order early.
- The order is one limit order, sent once. In a fast move it can miss. It is not a guaranteed exit.
- The only cancel is revoking the agent key, which ends every order the app armed.
- It runs on the Sepolia testnet with the Hyperliquid testnet only.

See [Hyperliquid covenants](/blacklight/l1/hyperliquid) for how it works.

## Data and privacy

The server needs no account and no sign-in. None of its tools ask for your RPC endpoint, private keys or payloads, and it keeps no session state between requests. It doesn't log what you ask or what its tools return. Our hosting provider keeps standard request metadata (such as IP address, user agent, request path and status) for one day for operations and rate limiting. To compute spot prices, the server queries public exchange price feeds.

See Nillion's [Privacy Policy](https://nillion.com/legal/privacy-policy/) and [Terms of Service](https://nillion.com/legal/terms-of-service/).

## Troubleshooting

| Problem | Fix |
| --- | --- |
| The assistant says it can't read the live network or post triggers | The hosted server is read-only. Install the [local server](#build-on-testnet-with-your-assistant), or use the [SDK and CLI](/blacklight/l1/sdk). |
| Quotes and posts fail on the Sepolia testnet with `quoteEscrow` reverted | An older SDK. The testnet needs `@nillion/covenants-sdk@0.8.0-rc.3` (npm `next`); update the local server to 0.5 or later. |
| `This RPC endpoint refuses log queries over more than a few blocks` | Your RPC plan caps log queries. Use another endpoint, or the free public Sepolia one. |
| A Hyperliquid action is refused with `Must deposit before performing actions` | The trader account has no testnet USDC yet. Send it some from an existing testnet account. |
| `rate limited` (HTTP 429) | Wait a minute and try again. |
| A condition on LINK or XRP never fires | Nodes don't price those assets. Ask for `list_assets` to see which assets can fire. |

## Support

- Email: [messages@nillion.com](mailto:messages@nillion.com)
- [Discord](https://discord.com/invite/nillionnetwork)
- [Community and support](/community/community-and-support)

## Where next

- [How it Works](/blacklight/l1/how-it-works): the lifecycle end to end
- [Build on mainnet](/blacklight/l1/sdk) and [Build on testnet](/blacklight/l1/build-on-testnet): the SDK and CLI your app calls
- [Faucet](/blacklight/l1/faucet): testnet NIL and Sepolia ETH
