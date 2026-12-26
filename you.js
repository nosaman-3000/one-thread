// What you chose: the road, and the amount you try things out with. Kept in this browser only.
const KEY = 'one-thread', kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } })();
export const you = { usd: 200, road: 'base', ...kept, keep() { try { localStorage.setItem(KEY, JSON.stringify({ usd: this.usd, road: this.road })) } catch { /* private window: fine */ } } };
export const money = n => n >= 10 ? Math.round(n).toLocaleString('en') : n.toFixed(n < 1 ? 2 : 1).replace(/\.0$/, '');
export const many = n => Math.round(n).toLocaleString('en');
// a sum of money, short: 1.2 million
export const sum_ = n => n >= 999500 ? `${(n / 1e6).toFixed(n < 1e8 ? 1 : 0).replace(/\.0$/, '')} million` : money(n);
