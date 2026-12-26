// The deeper record: what every transaction in 130 blocks did and burned.
//   node data/record-deep.mjs blocks
import fs from 'node:fs'; import { NETS } from '../kinds.js'; import { readTx } from '../actions.js';
const out = n => new URL('./' + n + '.json', import.meta.url), save = (n, d) => { fs.writeFileSync(out(n), JSON.stringify(d)); console.log(n, fs.statSync(out(n)).size / 1e3 | 0, 'kB') }, hex = n => '0x' + n.toString(16), U = 'https://' + NETS.ethereum.host;
const ask = async (method, params) => { for (let k = 0; ; k++) try { const j = await (await fetch(U, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(20000) })).json(); if (j.result == null) throw Error(JSON.stringify(j.error || j).slice(0, 120)); return j.result } catch (e) { if (k > 9) throw e; await new Promise(r => setTimeout(r, 1500 * (k + 1))) } };
const pool = async (jobs, n) => { const r = [], q = jobs.map((f, i) => [f, i]); await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const [f, i] = q.shift(); r[i] = await f() } })); return r };
const part = process.argv[2];
if (part === 'blocks') { const h = JSON.parse(fs.readFileSync(out('part-ethereum'))).slice(0, 130); // the same hour as hour.json
  save('deep', Object.fromEntries((await pool(h.map(b => async () => { const [x, r] = await Promise.all([ask('eth_getBlockByNumber', [hex(b.n), true]), ask('eth_getBlockReceipts', [hex(b.n)])]); return [b.n, x.transactions.map((t, i) => { const a = readTx(t, b.fee); a[3] = parseInt(r[i].gasUsed); return a })] }), 3)))) }
