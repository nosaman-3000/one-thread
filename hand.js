// Touch, mouse and keys, said in one way: down, move, up, and a direction when it comes from a key.
export const hand = (el, tell) => { const on = new Map(); let first = null;
  const at = e => { const b = el.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top } };
  const spread = () => { const [a, b] = [...on.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 };
  el.addEventListener('pointerdown', e => { const p = at(e); try { el.setPointerCapture(e.pointerId) } catch { /* a made-up pointer, in a test */ } on.set(e.pointerId, p); if (on.size === 1) { first = p; tell({ is: 'down', ...p, dx: 0, dy: 0, far: 0, fingers: 1 }) } else tell({ is: 'two', ...p, wide: spread(), fingers: on.size }) });
  el.addEventListener('pointermove', e => { const p = at(e), was = on.get(e.pointerId); if (!was) return e.pointerType === 'mouse' && tell({ is: 'over', ...p }); on.set(e.pointerId, p); if (on.size > 1) return tell({ is: 'spread', ...p, wide: spread(), fingers: on.size }); tell({ is: 'move', ...p, dx: p.x - was.x, dy: p.y - was.y, tx: p.x - first.x, ty: p.y - first.y, fingers: 1 }) });
  const up = e => { const p = on.get(e.pointerId); if (!p) return; on.delete(e.pointerId); if (!on.size) tell({ is: 'up', ...p, tx: p.x - first.x, ty: p.y - first.y, fingers: 0 }) };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); tell({ is: 'wheel', dy: e.deltaY, ...at(e) }) }, { passive: false });
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', ' ': 'hold', Enter: 'enter' };
  addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA|BUTTON|A/.test(e.target.tagName) && e.target !== el || !KEYS[e.key]) return; e.preventDefault(); tell({ is: 'key', go: KEYS[e.key], again: e.repeat }) });
  addEventListener('keyup', e => { if (KEYS[e.key] && e.target.tagName !== 'INPUT') tell({ is: 'keyup', go: KEYS[e.key] }) }) };
