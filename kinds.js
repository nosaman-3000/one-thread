// What the five networks are, and what a transaction is. One definition, used by the page and by the recorder.
export const NETS = {
  ethereum: { name: 'Ethereum', host: 'ethereum-rpc.publicnode.com', every: 12, usdc: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' },
  optimism: { name: 'Optimism', host: 'optimism-rpc.publicnode.com', every: 2, usdc: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85', lands: '0xff00000000000000000000000000000000000010', oracle: true },
  unichain: { name: 'Unichain', host: 'unichain-rpc.publicnode.com', every: 1, usdc: '0x078D782b760474a361dDA0AF3839290b0EF57AD6', lands: '0xff00000000000000000000000000000000000130', oracle: true },
  arbitrum: { name: 'Arbitrum', host: 'arbitrum-one-rpc.publicnode.com', every: .3, usdc: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', lands: '0x1c479675ad559dc151f6ec7ed3fbf8cee79582b6' },
  base: { name: 'Base', host: 'base-rpc.publicnode.com', every: .2, usdc: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', lands: '0xff00000000000000000000000000000000008453', oracle: true },
};
const LANDS = Object.fromEntries(Object.entries(NETS).filter(([, n]) => n.lands).map(([k, n]) => [n.lands, k]));

// p plain payment · t token · g any other program · c a new program
const TOKEN = new Set(['0xa9059cbb', '0x23b872dd', '0x095ea7b3']);
export const kindOf = tx => !tx.to ? 'c' : tx.input === '0x' ? 'p' : TOKEN.has(tx.input.slice(0, 10)) ? 't' : 'g';

// A block, cut down to what the works need. No addresses are kept.
export const readBlock = b => {
  const used = parseInt(b.gasUsed), fee = parseInt(b.baseFeePerGas);
  return { n: parseInt(b.number), t: parseInt(b.timestamp), fee: fee / 1e9, full: +(used / parseInt(b.gasLimit)).toFixed(4), burn: +(used * fee / 1e18).toFixed(7),
    k: b.transactions.map(kindOf).join(''), lands: [...new Set(b.transactions.map(t => LANDS[t.to?.toLowerCase()]).filter(Boolean))] };
};
export const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
