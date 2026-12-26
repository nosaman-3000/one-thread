// One real hour of five networks and two days of price, read back from the chain, for the moment the wifi dies.
//   node data/record.mjs ethereum | optimism | unichain | arbitrum | base | pays | days     each part on its own, side by side
//   node data/record.mjs join                                                              puts the hour together
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { NETS, TRANSFER, readBlock } from '../kinds.js';
const here = path.dirname(fileURLToPath(import.meta.url)), part = process.argv[2], file = n => path.join(here, n + '.json'), HOUR = 3600, hex = n => '0x' + n.toString(16);
const save = (n, d) => { fs.writeFileSync(file(n), JSON.stringify(d)); console.log(n, fs.statSync(file(n)).size / 1e3 | 0, 'kB') };
// the nodes are free and shared: ask gently, step back when told, give up after three times
const ask = async (url, method, params) => { for (let k = 0; ; k++) try {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(12000) }), j = await r.json();
  if (j.result == null) throw Error(JSON.stringify(j.error || j).slice(0, 140)); return j.result } catch (e) { if (k > 2) throw e; await new Promise(r => setTimeout(r, 1500 * (k + 1))) } };
const pool = async (jobs, n) => { const out = [], q = jobs.map((f, i) => [f, i]); await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const [f, i] = q.shift(); out[i] = await f() } })); return out };
const url = n => 'https://' + NETS[n].host, top = async u => parseInt(await ask(u, 'eth_blockNumber', []));

if (part === 'ethereum') { const u = url(part), h = await top(u); save('part-ethereum', await pool(Array.from({ length: 300 }, (_, i) => async () => readBlock(await ask(u, 'eth_getBlockByNumber', [hex(h - 299 + i), true]))), 6)) }
else if (part === 'pays') { // real digital-dollar payments on Base: the amount and the block, nothing about people
  const u = url('base'), n = await top(u), seen = new Map(), logs = (await pool(Array.from({ length: 20 }, (_, i) => () => ask(u, 'eth_getLogs', [{ fromBlock: hex(n - i * 50 - 49), toBlock: hex(n - i * 50), address: NETS.base.usdc, topics: [TRANSFER] }])), 3)).flat();
  for (const l of logs) { const usd = Number(BigInt(l.data)) / 1e6; if (usd >= 4 && usd <= 6000) seen.set(usd < 20 ? usd.toFixed(1) : usd < 1000 ? usd.toFixed(0) : (usd / 50 | 0), [+usd.toFixed(2), parseInt(l.blockNumber)]) }
  save('part-pays', [...seen.values()].sort((a, b) => a[0] - b[0])) }
else if (NETS[part]) { // how much work each block carries, 0 to 99, ranked against its own network's hour. One call brings 1000 blocks
  const u = { base: 'https://base.drpc.org', arbitrum: 'https://arbitrum.drpc.org' }[part] || url(part), last = await top(u) - 5, first = last - Math.round(HOUR / NETS[part].every), [a, b] = [await ask(u, 'eth_getBlockByNumber', [hex(first), false]), await ask(u, 'eth_getBlockByNumber', [hex(last), false])];
  const work = (await pool(Array.from({ length: Math.ceil((last - first) / 1000) }, (_, i) => async () => { const end = Math.min(last, first + (i + 1) * 1000) - 1; return (await ask(u, 'eth_feeHistory', [hex(end - first - i * 1000 + 1), hex(end), []])).gasUsedRatio }), 2)).flat();
  const order = [...work].sort((x, y) => x - y), rank = v => { let lo = 0, hi = order.length; while (lo < hi) { const m = lo + hi >> 1; order[m] < v ? lo = m + 1 : hi = m } return Math.min(99, Math.floor(lo / order.length * 100)) };
  save('part-' + part, { first, t: parseInt(a.timestamp), every: (parseInt(b.timestamp) - parseInt(a.timestamp)) / (last - first), work: work.map(rank) }) }
else if (part === 'days') { const u = 'https://eth.drpc.org', h = await top(u) - 2, n = 14400, step = 960; // 48 hours, two numbers per block
  const r = await pool(Array.from({ length: n / step }, (_, i) => () => ask(u, 'eth_feeHistory', [hex(step), hex(h - n + (i + 1) * step), []])), 3), b = await ask(url('ethereum'), 'eth_getBlockByNumber', [hex(h), false]);
  save('days', { last: h, t: parseInt(b.timestamp), limit: parseInt(b.gasLimit), unit: 'fee in 0.0001 gwei, full in percent', fee: r.flatMap(x => x.baseFeePerGas.slice(0, step).map(v => Math.round(parseInt(v) / 1e5))), full: r.flatMap(x => x.gasUsedRatio.map(v => Math.round(v * 100))) }) }
else if (part === 'join') { const read = n => JSON.parse(fs.readFileSync(file('part-' + n))), e = read('ethereum'); save('hour', { from: e[0].t, to: e.at(-1).t, ethereum: e, pays: read('pays'), ...Object.fromEntries(['optimism', 'unichain', 'arbitrum', 'base'].map(n => [n, read(n)])) }) }
