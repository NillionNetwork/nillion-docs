// Blacklight L1 has its own sidebar rather than a section inside the Blacklight (L2) one.
// They are separate networks with separate lifecycles, and nesting one inside the other made
// the L2 sidebar read as though L1 were a component of it. Docusaurus picks the sidebar from whichever one contains the current doc,
// so every page under docs/blacklight/l1 gets this automatically.
// Testnet-only pages sit under Build on testnet and Run a testnet node. A page's URL comes from its file,
// not its place here, so a feature that reaches mainnet moves out without a URL change.
const blacklightL1Sidebar = [
  {
    type: 'html',
    className: 'sidebar-title',
    value: 'Learn',
    defaultStyle: true,
  },
  'blacklight/l1/overview',
  'blacklight/l1/how-it-works',
  'blacklight/l1/cryptography',
  'blacklight/l1/contracts',
  'blacklight/l1/mcp',
  {
    type: 'html',
    className: 'sidebar-title',
    value: 'Build',
    defaultStyle: true,
  },
  'blacklight/l1/sdk',
  {
    type: 'category',
    label: 'Build on testnet',
    link: { type: 'doc', id: 'blacklight/l1/build-on-testnet' },
    collapsed: false,
    items: [
      'blacklight/l1/private-relay',
      'blacklight/l1/hyperliquid',
      {
        type: 'link',
        label: 'Try covenants on testnet',
        href: 'https://blacklight-l1.testnet.nillion.com/try',
      },
    ],
  },
  {
    type: 'html',
    className: 'sidebar-title',
    value: 'Participate',
    defaultStyle: true,
  },
  'blacklight/l1/run-a-node',
  {
    type: 'category',
    label: 'Run a testnet node',
    link: { type: 'doc', id: 'blacklight/l1/run-a-testnet-node' },
    collapsed: false,
    items: ['blacklight/l1/run-a-relay-node'],
  },
  'blacklight/l1/faucet',
];

module.exports = {
  blacklightL1Sidebar,
};
