// The mountain of the naga, and the way its body lies on it. The ground cuts a ledge along this way, so the body lies on the outside, turn above turn.
// An upright screen has its own smaller mountain, closer to the middle, so nothing of the animal is cut off.
import * as THREE from 'three'; const UP = innerHeight > innerWidth * 1.05, C0 = [-30, 1]; export const K = UP ? .66 : 1, HILL = UP ? [-14.5, 7] : C0, FOOT = 20 * K, TALL = 37 * K; const V = p => new THREE.Vector3(...p), TURNS = 2.62, A0 = .36;
export const put = ([x, y, z]) => [HILL[0] + (x - C0[0]) * K, y * K, HILL[1] + (z - C0[1]) * K];
export const cone = r => TALL * Math.max(0, 1 - r / FOOT);
export const girth = u => K * (u < .09 ? .78 + (u / .09) ** 1.4 * .9 : u < .2 ? 1.68 + (u - .09) / .11 * .52 : 2.2 * Math.pow(1 - (u - .2) / .8, .55) + .12);
const ring = []; for (let i = 0; i <= 46; i++) { const s = i / 46, a = A0 - s * TURNS * Math.PI * 2, r = 18.6 - 14.6 * Math.pow(s, .94), w = girth(.11 + s * .89) / K; ring.push([C0[0] + Math.sin(a) * (r + w * .25), 37 * (1 - r / 20) + w * .9 + .5, C0[1] + Math.cos(a) * (r + w * .25)]) }
export const BODY = [[-11.7, 20.6, 28], [-12.4, 16.8, 24.8], [-14, 12.2, 21.8], [-17, 7.6, 20.2], ...ring].map(put);
export const curve = new THREE.CatmullRomCurve3(BODY.map(V), false, 'centripetal'); curve.arcLengthDivisions = 1200;
const line = []; for (let i = 40; i <= 900; i++) { const u = i / 900, p = curve.getPointAt(u); if (u > .12) line.push([p.x, p.y, p.z, girth(u)]) }
// how high the ground is here, if the mountain has a say in it
export const hill = (x, z, h, rough) => { const r = Math.hypot(x - HILL[0], z - HILL[1]), E = 9 * K; if (r > FOOT + E) return h; const t = Math.max(0, Math.min(1, (FOOT + E - r) / E)), k = t * t * (3 - 2 * t); let y = h * (1 - k) + (cone(r) + (rough - .5) * 2.6 * K + 1.2 * K) * k; for (const p of line) { const dx = p[0] - x, dz = p[2] - z, d = dx * dx + dz * dz, w = p[3] + .55; if (d < w * w) y = Math.min(y, p[1] - Math.sqrt(Math.max(0, p[3] * p[3] - d * .8)) * .92) } return Math.max(.4, y) };
