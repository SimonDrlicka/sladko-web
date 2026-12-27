import { L, pixels } from '../core/assets';
import { CH, cof, town } from '../core/data';
import { GeoBuf } from '../core/geobuf';
import type { K } from './landmarks';

/** Halda niklovky pri Seredi: čierny lúženec, zarastený chrbát, lom a cesty. Výšky (Copernicus DEM) a farby robí tools/pipeline/sered/halda.py. */
const X0 = 6444, Z0 = -7532, S = 4; let W = 0, H = 0; let V: Float32Array | null = null, C: Uint8Array, B: Uint8Array, Q: Uint8Array;
export async function loadHalda() {
  const [v, f] = await Promise.all([pixels('data/halda_v.webp'), pixels('data/halda_f.webp')]); W = v.width; H = v.height; const n = W * H; const h = new Float32Array(n); C = new Uint8Array(n * 3); B = new Uint8Array(n); Q = new Uint8Array(n);
  for (let i = 0; i < n; i++) { h[i] = (v.data[i * 4] * 256 + v.data[i * 4 + 1]) / 100; Q[i] = v.data[i * 4 + 2] > 99 ? 1 : 0; const r = f.data[i * 4], g = f.data[i * 4 + 1], b = f.data[i * 4 + 2]; C[i * 3] = r; C[i * 3 + 1] = g; C[i * 3 + 2] = b; B[i] = g - Math.max(r, b) < 7 && r + g + b < 330 ? 1 : 0; }
  V = h; town.tops.push({ x: X0 + (W * S) / 2, z: Z0 + (H * S) / 2, r: Math.max(W, H) * S * 0.5, f: haldaY });
}
/** výška haldy, mimo nej −10; presne po trojuholníkoch siete */
export function haldaY(x: number, z: number) {
  if (!V) return -10; const u = (x - X0) / S, v = (z - Z0) / S, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return -10; const a = V[j * W + i], b = V[j * W + i + 1], c = V[(j + 1) * W + i], d = V[(j + 1) * W + i + 1]; if (a + b + c + d === 0) return -10; const p = u - i, q = v - j; return p + q <= 1 ? a + (b - a) * p + (c - a) * q : d + (c - d) * (1 - p) + (b - d) * (1 - q);
}
/** je v bode holý čierny lúženec? */
export const cierna = (x: number, z: number) => { if (!V) return false; const i = Math.round((x - X0) / S), j = Math.round((z - Z0) / S); return i >= 0 && j >= 0 && i < W && j < H && B[j * W + i] === 1 && V[j * W + i] > 0.25; };
/** povrch pod kolesom: 6 lúženec, 0 tráva, −1 mimo haldy */
export const haldaSurf = (x: number, z: number) => (x < X0 || z < Z0 || x > X0 + W * S || z > Z0 + H * S || haldaY(x, z) < 0.25 ? -1 : cierna(x, z) ? 6 : 0);

/** sieť po blokoch 200 m, aby sa kreslili len viditeľné a fyzika načítala len blízke */
export function haldaMarks(at: (x: number, y: number, f: (k: K) => void) => void, telesa: [number, number, GeoBuf][]) {
  if (!V) return; const h = V; /* na snímke je čierna plocha holá, stromy sú len na jej okrajoch */ const hole = (x: number, z: number) => cierna(x, z) && cierna(x + 4, z) && cierna(x - 4, z) && cierna(x, z + 4) && cierna(x, z - 4), cesta = (x: number, z: number) => { const i = Math.round((x - X0) / S), j = Math.round((z - Z0) / S); return i >= 0 && j >= 0 && i < W && j < H && Q[j * W + i] === 1; }; for (let x = X0; x < X0 + W * S + CH; x += CH) for (let z = Z0; z < Z0 + H * S + CH; z += CH) { const c = town.at(x, z); c.trees = c.trees.filter((t) => !hole(t.x, t.z) && !cesta(t.x, t.z)); }
  const P = new Map<string, [number, number][]>(); for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { if (h[j * W + i] + h[j * W + i + 1] + h[(j + 1) * W + i] + h[(j + 1) * W + i + 1] === 0) continue; const k = `${cof(X0 + (i + 0.5) * S)}|${cof(Z0 + (j + 0.5) * S)}`; let l = P.get(k); if (!l) P.set(k, (l = [])); l.push([i, j]); }
  for (const [key, cells] of P) { const [cx, cz] = key.split('|').map(Number), ox = (cx + 0.5) * CH, oz = (cz + 0.5) * CH;
    at(ox, -oz, (k) => { const u = k.u, T = new GeoBuf(1024), M = new Map<number, number>(), F = new Map<number, number>();
      const n = (i: number, j: number) => { const G = (a: number, b: number) => h[Math.max(0, Math.min(H - 1, b)) * W + Math.max(0, Math.min(W - 1, a))], gx = (G(i + 1, j) - G(i - 1, j)) / (2 * S), gz = (G(i, j + 1) - G(i, j - 1)) / (2 * S), l = Math.hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l]; };
      const vert = (i: number, j: number, l: number) => { const q = (j * W + i) * 64 + l; let r = M.get(q); if (r === undefined) { const o = j * W + i, N = n(i, j), x = X0 + i * S, z = Z0 + j * S; { const r = C[o * 3], g = C[o * 3 + 1], b = C[o * 3 + 2], q = B[o] ? 0.74 : l === L.soil ? 0.55 : 0.78; u.mat(l, (Math.min(255, Math.round(r * q)) << 16) | (Math.min(255, Math.round(g * q)) << 8) | Math.min(255, Math.round(b * (B[o] ? 0.76 : l === L.soil ? 0.34 : 0.315 + 0.25 * Math.max(0, Math.min(1, (r - g + 6) / 16))))), 255); } /* farba z ortofota je zladená s trávou okolia, tá je teplejšia; suchá tráva ostáva hnedá, nie žltá */ /* päta sa ponorí pod zem, aby pri nej nebola medzera */ r = u.v(x - k.ox, h[o] || -0.12, z - k.oz, N[0], N[1], N[2], x - k.ox, z - k.oz); M.set(q, r); } return r; };
      const fyz = (i: number, j: number) => { const o = j * W + i; let r = F.get(o); if (r === undefined) { r = T.v(X0 + i * S, h[o] || -0.12, Z0 + j * S, 0, 1, 0, 0, 0); F.set(o, r); } return r; };
      for (const [i, j] of cells) { const o = j * W + i, b = B[o] + B[o + 1] + B[o + W] + B[o + W + 1], hl = Math.max(h[o], h[o + 1], h[o + W], h[o + W + 1]) - Math.min(h[o], h[o + 1], h[o + W], h[o + W + 1]), l = b >= 2 ? (hl > 3 ? L.soil : L.dirt) : hl > 4.2 ? L.soil : L.grass, a = vert(i, j, l), c = vert(i + 1, j, l), d = vert(i, j + 1, l), e = vert(i + 1, j + 1, l); u.t(a, d, c); u.t(c, d, e); const a2 = fyz(i, j), c2 = fyz(i + 1, j), d2 = fyz(i, j + 1), e2 = fyz(i + 1, j + 1); T.t(a2, d2, c2); T.t(c2, d2, e2); }
      telesa.push([ox, oz, T]); }); }
}
