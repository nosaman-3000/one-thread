// Arbitrum's past can't be asked for, so somebody has to sit and listen. One hour, one connection, saved every minute.
import fs from 'node:fs'; import { NETS } from '../kinds.js';
const all = [], t0 = Date.now(), out = new URL('./part-arbitrum.json', import.meta.url);
const save = () => { if (all.length < 50) return; const g = all.map(x => x[1]), o = [...g].sort((a, b) => a - b), rank = v => { let l = 0, h = o.length; while (l < h) { const m = l + h >> 1; o[m] < v ? l = m + 1 : h = m } return Math.min(99, Math.floor(l / o.length * 100)) };
  fs.writeFileSync(out, JSON.stringify({ first: all[0][0], t: Math.round(t0 / 1e3), every: +((Date.now() - t0) / 1e3 / all.length).toFixed(4), work: g.map(rank) })) };
const open = () => { const w = new WebSocket('wss://' + NETS.arbitrum.host); w.onopen = () => w.send(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_subscribe', params: ['newHeads'] }));
  w.onmessage = e => { const h = JSON.parse(e.data).params?.result; if (h) all.push([parseInt(h.number), parseInt(h.gasUsed)]) }; w.onclose = () => setTimeout(open, 1000); w.onerror = () => {} };
open(); setInterval(() => { save(); if (Date.now() - t0 > 36e5) process.exit() }, 6e4);
