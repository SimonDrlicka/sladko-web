import { hash2, rng } from './util';

/** Procedurálne vrstvy: škridla, bobrovka, eternitové kosoštvorce, živý plot, hladký náter. Farba = sqrt(rel/4), normála GL. */
const S = 512;
const enc = (rel: number) => Math.max(0, Math.min(255, Math.sqrt(Math.max(0, rel) / 4) * 255));
function noise(seed: number, f: number) { const g = new Float32Array(f * f), r = rng(seed); for (let i = 0; i < f * f; i++) g[i] = r(); return (x: number, y: number) => { const X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = (m: number, n: number) => g[(((n % f) + f) % f) * f + (((m % f) + f) % f)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; }

function write(A: Uint8Array, B: Uint8Array, layer: number, fn: (x: number, y: number) => [number, number, number, number?], bump: number) {
  const H = new Float32Array(S * S), o = layer * S * S * 4; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const [h, r, ro, t] = fn((x + 0.5) / S, (y + 0.5) / S), i = y * S + x, k = o + i * 4, w = t ?? 0; H[i] = h; A[k] = enc(r * (1 + w)); A[k + 1] = enc(r); A[k + 2] = enc(r * (1 - w * 1.4)); A[k + 3] = 255; B[k + 2] = ro * 255; B[k + 3] = 255; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = (H[y * S + ((x + 1) & 511)] - H[y * S + ((x + 511) & 511)]) * bump, dy = (H[((y + 1) & 511) * S + x] - H[((y + 511) & 511) * S + x]) * bump, l = 1 / Math.hypot(dx, dy, 1), k = o + (y * S + x) * 4; B[k] = (-dx * l * 0.5 + 0.5) * 255; B[k + 1] = (dy * l * 0.5 + 0.5) * 255; }
}
const st = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** pomer jasu textúry živého plota a listov z atlasu, aby vetvičky na povrchu nesvietili */
export const hedgeK = { v: 0.75 };
export function procLayers(A: Uint8Array, B: Uint8Array, L: Record<string, number>, leaf: HTMLCanvasElement) {
  const n1 = noise(1, 8), n2 = noise(2, 40), n3 = noise(3, 128);
  // vlnovková škridla 9 × 8 kusov na 2,7 m
  const tile = (cols: number, rows: number, vary: number, moss: number, seed: number, flat: number) => (x: number, y: number): [number, number, number, number] => {
    const c = x * cols, r = y * rows, i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, k = hash2(i + seed, j * 7), wv = flat ? st(0, 0.05, u) * st(1, 0.95, u) : 0.5 - 0.5 * Math.cos(u * Math.PI * 4), gr = st(0.0, 0.05, u) * st(1, 0.95, u); const h = wv * (flat ? 0.12 : 0.55) + v * 0.75 - (1 - gr) * 0.35;
    const lap = st(0, 0.17, v), lip = st(1, 0.93, v); let rel = (1 - vary / 2 + vary * k) * (0.46 + 0.54 * lap) * (0.80 + 0.20 * wv) * (0.72 + 0.28 * lip) * (0.75 + 0.25 * gr) * 1.18; const m = st(0.52, 0.85, n1(x, y) * 0.55 + n2(x, y) * 0.45); rel *= 1 - moss * m * 0.42; rel *= 0.94 + 0.12 * n3(x, y); return [h, rel, 0.82 + 0.12 * k, (k - 0.5) * 0.08 - moss * m * 0.05]; };
  write(A, B, L.tile, tile(9, 8, 0.28, 1, 3, 0), 7); write(A, B, L.tileFlat, tile(8, 7, 0.08, 0.25, 9, 0), 6);
  // eternitové štvorce na koso
  write(A, B, L.eternit, (x, y) => { const n = 7, a = (y + x) * n, b = (y - x) * n + 64 * n, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = hash2(((i % n) + n) % n + 11, ((j % n) + n) % n), sh = st(0, 0.1, u) * st(0, 0.1, v), ed = st(1, 0.965, u) * st(1, 0.965, v), m = n1(x, y) * 0.5 + n2(x, y) * 0.5; return [(u + v) * 0.35, (0.94 + 0.16 * k) * (0.52 + 0.48 * sh) * (0.82 + 0.18 * ed) * (1.12 - 0.34 * st(0.4, 0.8, m)) * (0.95 + 0.1 * n3(x, y)) * 1.08, 0.9, 0.01 - 0.05 * st(0.5, 0.8, m)]; }, 4);
  write(A, B, L.flat, (x, y) => [0, 0.98 + 0.04 * n2(x, y), 1], 0);
  // živý plot: naskladané vetvičky z listového atlasu
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true })!, r = rng(77); g.fillStyle = 'rgb(74,92,40)'; g.fillRect(0, 0, S, S);
  for (let p = 0; p < 6; p++) { if (p) { g.fillStyle = 'rgba(20,30,8,.13)'; g.fillRect(0, 0, S, S); } for (let i = 0; i < 130; i++) { const z = r.range(80, 140), x = r() * S, y = r() * S, a = r() * 6.283, fl = r.chance(0.5) ? -1 : 1; for (const dx of [0, S, -S]) for (const dy of [0, S, -S]) { const X = x + dx, Y = y + dy; if (X < -90 || Y < -90 || X > S + 90 || Y > S + 90) continue; g.setTransform(Math.cos(a) * fl, Math.sin(a) * fl, -Math.sin(a), Math.cos(a), X, Y); g.drawImage(leaf, leaf.width * 0.75, 0, leaf.width * 0.25, leaf.height * 0.5, -z / 2, -z / 2, z, z); } } g.setTransform(1, 0, 0, 1, 0, 0); }
  { const q = document.createElement('canvas'), w = Math.floor(leaf.width / 4), h = Math.floor(leaf.height / 2); q.width = w; q.height = h; const a = q.getContext('2d', { willReadFrequently: true })!; a.drawImage(leaf, leaf.width * 0.75, 0, w, h, 0, 0, w, h); const e = a.getImageData(0, 0, w, h).data, f = g.getImageData(0, 0, S, S).data; let s = 0, n = 0, t = 0; for (let i = 0; i < e.length; i += 4) if (e[i + 3] > 128) { s += e[i] ** 2 * 0.3 + e[i + 1] ** 2 * 0.6 + e[i + 2] ** 2 * 0.1; n++; } for (let i = 0; i < f.length; i += 4) t += f[i] ** 2 * 0.3 + f[i + 1] ** 2 * 0.6 + f[i + 2] ** 2 * 0.1; hedgeK.v = Math.sqrt(((t / (f.length / 4)) * 4) / ((s / Math.max(1, n)) * 4.6)); }
  const d = g.getImageData(0, 0, S, S).data, o = L.hedge * S * S * 4, lum = (i: number) => (d[i * 4] + d[i * 4 + 1] * 1.5 + d[i * 4 + 2] * 0.5) / 765; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, k = o + i * 4; A[k] = d[i * 4]; A[k + 1] = d[i * 4 + 1]; A[k + 2] = d[i * 4 + 2]; A[k + 3] = 255; const dx = (lum(y * S + ((x + 2) & 511)) - lum(y * S + ((x + 510) & 511))) * 2.2, dy = (lum(((y + 2) & 511) * S + x) - lum(((y + 510) & 511) * S + x)) * 2.2, l = 1 / Math.hypot(dx, dy, 1); B[k] = (-dx * l * 0.5 + 0.5) * 255; B[k + 1] = (dy * l * 0.5 + 0.5) * 255; B[k + 2] = 205; B[k + 3] = 255; }
}
