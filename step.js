// The back gesture of a phone. It takes you one screen back inside the work. Only from the first screen does it leave the page.
//   0 the coin slot, where you came in    1 the valley    2 a place, or the story    +1 an open card, or the about page
export const steps = (S, to) => { const $ = s => document.querySelector(s), at = [], H = history; let skip = 0, went = -9e9;
  const over = () => S.reading || !S.trip.on && !$('#card').hidden, deep = () => (S.trip.on ? 2 : S.id === 'pay' && document.body.classList.contains('landing') ? 0 : S.id === 'home' ? 1 : 2) + (over() ? 1 : 0), put = (how, d) => H[how]({ d, i: at.length - 1 }, '', to.url());
  addEventListener('popstate', e => { went = performance.now(); if (skip) { skip--; const d = deep(); at[at.length - 1] = d; return put('replaceState', d) } const s = e.state; if (!s || s.d == null) return; if (s.i >= at.length) { at.push(s.d); return }
    at.length = s.i + 1; at[s.i] = s.d; const was = deep(); if (s.d >= was) return; if (over()) to.shut(); if (deep() > s.d) s.d ? to.valley() : to.start(); const d = deep(); at[s.i] = d; put('replaceState', d) });
  return { get back() { return performance.now() - went < 400 },
    look() { if (skip) return; const d = deep(), top = at.at(-1); if (top == null) { at.push(d); return put('replaceState', d) } if (d === top) return; if (d > top) { at.push(d); return put('pushState', d) }
      // you went back with a button on the page: take the same steps away here
      let n = 0; while (at.length > 1 && at.at(-1) > d && at.at(-2) >= d) { at.pop(); n++ } if (n) { skip++; H.go(-n) } else { at[at.length - 1] = d; put('replaceState', d) } } } };
