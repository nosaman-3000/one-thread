// The only file that talks to the networks. Three states, and it always says which one it is in:
//   live      a socket: the block arrives when the world gets it
//   slower    the socket is closed: ask every few seconds
//   recorded  nothing answers: one real hour, played at its true speed
import { NETS, TRANSFER, readBlock } from './kinds.js'; import { readTx } from './actions.js';
const query = new URLSearchParams(location.search), FORCED = query.get('live') === '0';
const hex = n => '0x' + n.toString(16), pause = ms => new Promise(r => setTimeout(r, ms));
const ears = {}, tell = (what, x) => (ears[what] || []).slice().forEach(f => f(x));

export const chain = {
  state: 'recorded', rows: [], hour: null, days: null, waiting: [], landed: {}, price: { usd: 1574, thb: 53300, live: false },
  on(what, f) { (ears[what] ??= []).push(f); return () => ears[what] = ears[what].filter(x => x !== f) },
  get last() { return this.rows.at(-1) },
  // seconds since the newest block was made
  get age() { const b = this.last; return b ? Math.max(0, this.now() - b.t) : 0 },
  now() { return this.state === 'recorded' ? tape.now() : Date.now() / 1e3 },
  // a date, only when the picture is not from this moment
  stamp() { const d = new Date(this.hour.from * 1e3); return `recorded ${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}, ${d.toTimeString().slice(0, 5)}` },
};

const state = s => { if (s === chain.state) return; chain.state = s; tell('state', s) };
const KEEP = 220;
const add = (b, live) => { const last = chain.last; if (last && b.n === last.n) return; if (last && b.n < last.n && live) chain.rows = chain.rows.filter(x => x.n < b.n); b.live = live; b.heard = performance.now(); chain.rows.push(b); if (chain.rows.length > KEEP) chain.rows.shift(); for (const n of b.lands) chain.landed[n] = b; tell('block', b) };

export const ask = async (net, method, params = [], host = NETS[net].host) => {
  if (FORCED) throw Error('recorded only');
  const r = await fetch('https://' + host, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(9000) }), j = await r.json();
  if (j.result == null) throw Error(j.error?.message || 'empty answer'); return j.result };

// ── the tape: the recorded hour, turned at true speed ─────────────────────────────────────────────
const tape = { began: 0, from: 0, i: 0,
  now() { return this.from + (performance.now() - this.began) / 1e3 },
  // start a third of the way in, so there is a past to show. When it ends, it begins again
  wind() { const h = chain.hour.ethereum; this.i = 120; this.from = h[this.i].t - 12 + (chain.last ? Math.min(11, 0) : 0); this.began = performance.now() },
  turn() { if (chain.state !== 'recorded' || !chain.hour) return; const h = chain.hour.ethereum;
    if (this.i >= h.length) { this.wind(); chain.rows = h.slice(0, 120).map(b => ({ ...b })) }
    while (this.i < h.length && h[this.i].t <= this.now()) add({ ...h[this.i++] }, false);
    // what is waiting now is what we know got into the next block
    const next = h[this.i]; if (next && Math.random() < .5) { chain.waiting.push(performance.now()); if (chain.waiting.length > 400) chain.waiting.shift(); tell('waiting') } } };

// ── the socket ────────────────────────────────────────────────────────────────────────────────────
const socket = (net, wants, hear) => { let ws, id = 1, dead = false, heard = performance.now(); const calls = new Map();
  try { ws = new WebSocket('wss://' + NETS[net].host) } catch { return { close() {}, ready: Promise.reject(Error('no socket')) } }
  const send = (method, params) => new Promise((ok, no) => { const i = id++; calls.set(i, [ok, no]); ws.send(JSON.stringify({ jsonrpc: '2.0', id: i, method, params })); setTimeout(() => calls.delete(i) && no(Error('slow')), 9000) });
  const ready = new Promise((ok, no) => { const t = setTimeout(() => no(Error('slow')), 6000); ws.onopen = async () => { try { for (const w of wants) await send('eth_subscribe', w); clearTimeout(t); ok() } catch (e) { no(e) } }; ws.onerror = () => no(Error('closed')) }); ready.catch(() => {});
  ws.onmessage = e => { heard = performance.now(); const m = JSON.parse(e.data); if (m.id && calls.has(m.id)) { const [ok, no] = calls.get(m.id); calls.delete(m.id); m.error ? no(Error(m.error.message)) : ok(m.result) } else if (m.params) hear(m.params.result, send) };
  return { ready, send, get quiet() { return (performance.now() - heard) / 1e3 }, get open() { return ws.readyState === 1 && !dead }, close() { dead = true; ws.close() } } };

// a block with everything in it: what each transaction did, and its number on the chain so that you can look it up
const rich = raw => { const b = readBlock(raw); b.tx = raw.transactions.map(t => readTx(t, b.fee)); b.h = raw.transactions.map(t => t.hash); b.rough = true; return b };
const full = async n => rich(await ask('ethereum', 'eth_getBlockByNumber', [n, true]));
const opened = new Map(); export const openBlock = async n => { const have = chain.rows.find(b => b.n === n && b.tx); if (have) return have; if (opened.has(n)) return opened.get(n); const b = await full(hex(n)); opened.set(n, b); if (opened.size > 40) opened.delete(opened.keys().next().value); return b };
// a block of a fast network, opened
export const openFast = async (net, n) => { const b = await ask(net, 'eth_getBlockByNumber', [n == null ? 'latest' : hex(n), true]), fee = parseInt(b.baseFeePerGas || '0') / 1e9; return { net, n: parseInt(b.number), fee, t: parseInt(b.timestamp), gas: parseInt(b.gasUsed), tx: b.transactions.map(t => readTx(t, fee)) } };
// what every transaction really used: only then do we know what it burned
export const settle = async b => { if (!b.rough || b.asked) return b; b.asked = true; try { const r = await ask('ethereum', 'eth_getBlockReceipts', [hex(b.n)]); r.forEach((x, i) => b.tx[i] && (b.tx[i][3] = parseInt(x.gasUsed))); b.rough = false; tell('settled', b) } catch { b.asked = false } return b };
// what is this one, that is still waiting?
export const details = async hashes => { const r = await fetch('https://' + NETS.ethereum.host, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(hashes.map((h, i) => ({ jsonrpc: '2.0', id: i, method: 'eth_getTransactionByHash', params: [h] }))), signal: AbortSignal.timeout(9000) }), j = await r.json(); return j.filter(x => x.result).map(x => [hashes[x.id], readTx(x.result, chain.last.fee), !!x.result.blockNumber]) };
// the minutes before you came
let filled = false; const backfill = async () => { if (filled) return; filled = true; const top = chain.last.n, want = innerWidth < 700 ? 20 : 44, q = Array.from({ length: want }, (_, i) => top - 1 - i); await Promise.all([0, 1].map(async () => { while (q.length) { const n = q.shift(); try { const b = await full(hex(n)); b.live = true; if (!chain.rows.some(x => x.n === n)) { chain.rows.push(b); chain.rows.sort((a, z) => a.n - z.n) } } catch { /* a gap is fine */ } } })); tell('past') };
let main = null, busy = false;
const goLive = async () => { main?.close(); const mine = main = socket('ethereum', [['newHeads'], ['newPendingTransactions']], async x => {
    if (typeof x === 'string') { chain.waiting.push(performance.now()); if (chain.waiting.length > 400) chain.waiting.shift(); return tell('waiting', x) }
    try { const b = await full(x.number); if (mine === main) { state('live'); add(b, true) } } catch { /* the watch below will notice */ } });
  await mine.ready };

// somebody has to notice when it goes quiet
const watch = async () => { let miss = 0;
  for (;;) { if (document.hidden) { await pause(1000); continue }
    if (FORCED || !navigator.onLine) { if (chain.state !== 'recorded') { fall() } await pause(1000); continue }
    if (main?.open && main.quiet < 30 && chain.age < 60 && chain.state !== 'recorded') { miss = 0; await pause(1500); continue }
    try { await goLive(); const b = await full('latest'); state('live'); add(b, true); setTimeout(backfill, 2500); miss = 0; await pause(1500) }
    catch { main?.close(); main = null;
      try { const b = await full('latest'); state('slower'); add(b, true); miss = 0; await pause(4000) } catch { if (++miss > 1) fall(); await pause(3000 + 2000 * Math.min(miss, 5)) } } } };
const fall = () => { if (chain.state === 'recorded') return; tape.wind(); state('recorded') };

// ── the fast networks: only while a scene needs them ─────────────────────────────────────────────
// Every head says how much work its block carries. That is ranked against the network's own last blocks, 0 to 99.
export const listen = net => { const N = NETS[net], past = [], rec = chain.hour?.[net]; let s = null, n = 0, off = false, heardLive = false, timer;
  const rank = v => { past.push(v); if (past.length > 240) past.shift(); return Math.floor(past.filter(x => x < v).length / past.length * 100) };
  const hear = h => { heardLive = true; tell('head', { net, n: parseInt(h.number), work: rank(parseInt(h.gasUsed)), live: true }) };
  const open = () => { if (off || FORCED || !navigator.onLine) return; s?.close(); s = socket(net, [['newHeads']], hear) }; open();
  const every = setInterval(() => { if (s && (!s.open || s.quiet > 12)) { heardLive = false; open() } else if (!s) open() }, 6000);
  // until the first live head comes, and whenever it stops, the tape speaks
  const beat = () => { if (off) return; if (!heardLive && rec && !document.hidden) { tell('head', { net, n: rec.first + n, work: rec.work[n % rec.work.length], live: false }); n++ } timer = setTimeout(beat, (rec?.every || N.every) * 1e3) }; timer = setTimeout(beat, 200);
  return { net, get live() { return heardLive }, close() { off = true; s?.close(); clearInterval(every); clearTimeout(timer) } } };

// What does one transfer of digital dollars cost there now? About, never exactly.
export const fare = async net => { const N = NETS[net], gas = parseInt(await ask(net, 'eth_gasPrice')); let wei = 45000 * gas;
  if (N.oracle) wei += parseInt(await ask(net, 'eth_call', [{ to: '0x420000000000000000000000000000000000000F', data: '0xf1c7a58b' + (180).toString(16).padStart(64, '0') }, 'latest']));
  return wei / 1e18 * chain.price.usd };
export const FARES = { ethereum: .018, optimism: .0001, unichain: .0001, arbitrum: .0014, base: .0006 }; // measured or worked out on 26 December, used until the live price answers

// Nobody has to pay to take part: the real payment closest to your amount, sent just now, stands in for yours.
export const standIn = async usd => { try { const top = parseInt(await ask('base', 'eth_blockNumber')), logs = await ask('base', 'eth_getLogs', [{ fromBlock: hex(top - 60), toBlock: hex(top), address: NETS.base.usdc, topics: [TRANSFER] }]);
    const best = logs.map(l => [Number(BigInt(l.data)) / 1e6, parseInt(l.blockNumber)]).reduce((a, b) => Math.abs(b[0] - usd) < Math.abs(a[0] - usd) ? b : a); return { usd: best[0], block: best[1], live: true } }
  catch { const best = chain.hour.pays.reduce((a, b) => Math.abs(b[0] - usd) < Math.abs(a[0] - usd) ? b : a); return { usd: best[0], block: best[1], live: false } } };

// all ether burned since August 2021
export const burned = { eth: 4650126, day: 26, hour: .64, live: false, async ask() { const j = await (await fetch('https://ultrasound.money/api/v2/fees/burn-sums', { signal: AbortSignal.timeout(9000) })).json(); burned.eth = Math.max(burned.eth, j.since_burn.sum.eth); burned.day = j.d1.sum.eth; burned.hour = j.h1.sum.eth; burned.live = true; tell('burned') } };
const rates = async () => { const r = (await (await fetch('https://api.coinbase.com/v2/exchange-rates?currency=ETH', { signal: AbortSignal.timeout(9000) })).json()).data.rates; chain.price = { usd: +r.USD, thb: +r.THB, live: true }; tell('price') };

export const begin = async () => { const get = f => fetch(new URL('./data/' + f, import.meta.url)).then(r => r.json());
  [chain.hour, chain.days, chain.deep, chain.money] = await Promise.all(['hour.json', 'days.json', 'deep.json', 'money.json'].map(get)); for (const b of chain.hour.ethereum) if (chain.deep[b.n]) b.tx = chain.deep[b.n];
  chain.rows = chain.hour.ethereum.slice(0, 120).map(b => ({ ...b })); for (const b of chain.rows) for (const n of b.lands) chain.landed[n] = b;
  tape.wind(); setInterval(() => tape.turn(), 120); watch(); if (!FORCED) { rates().catch(() => {}); burned.ask().catch(() => {}); setInterval(() => document.hidden || rates().catch(() => {}), 12e4); } };
