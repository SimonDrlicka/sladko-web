import { L } from '../core/assets';
import { town } from '../core/data';
import { hash2, pointInRing, rng } from '../core/util';
import { type Style, face } from './buildings';
import { apron } from './fuel';
import { type K, bat, poiLights, rails } from './landmarks';
import { bench } from './props';
import { band, thin } from './works';

/** Kemp vo Vincovom lese podľa leteckej snímky: chatky v krúžkoch okolo chodníčkov, terasa reštaurácie, plážové a detské ihrisko. Súradnice [x, sever]. */
type Q = [number, number];
const RINGS: Q[] = [[2404, 180], [2444, 159], [2494, 165], [2500, 211], [2503, 255], [2500, 290]];
const isCabin = (b: { type: number; x: number; z: number }) => b.type === 1 && b.x > 2370 && b.x < 2525 && b.z > -305 && b.z < -135;
const cabins: { x: number; z: number; nx: number; nz: number; h: number }[] = [];

const PATHS: Q[][] = [
  // západný krúžok
  [[2392.4, 194], [2393.6, 192], [2395.2, 189], [2396, 184], [2396.3, 180], [2397.6, 175.6], [2399.6, 172], [2402, 170.4], [2405, 170.2], [2408, 171], [2411, 173.2], [2412.8, 176.5], [2412.9, 179.5], [2411.6, 182.2], [2409.7, 184.3], [2405.8, 186.1]],
  [[2393.7, 192.4], [2397.4, 195]], [[2395.5, 189.3], [2397.4, 188.4]], [[2396.4, 179], [2394.3, 179]], [[2410, 184.3], [2412, 184], [2414.7, 182.9]], [[2412.5, 174.7], [2414, 173.8]],
  // stredný
  [[2425.6, 200.6], [2432, 194.6], [2438, 187], [2441.6, 180.6], [2443.5, 173.4], [2446, 168.6], [2449.4, 163.6], [2450.2, 159.4], [2449.2, 154.8], [2447.2, 151.6], [2444, 150.5], [2441, 151.8], [2438.3, 155], [2436.9, 159], [2438, 162.4], [2441, 167.4], [2442.9, 171.6]],
  [[2443.7, 172.9], [2449.4, 170.7]], [[2436.8, 158.8], [2435.7, 158.6]], [[2442.7, 150.8], [2441.7, 148.4]], [[2447.5, 151.6], [2447.6, 149.8]], [[2449.3, 154.3], [2451.3, 153.4]], [[2450.4, 160.9], [2453.6, 160]],
  // východný
  [[2473.2, 199], [2478.8, 188.4], [2483.4, 180], [2485, 175.6], [2484.5, 171], [2484.6, 165], [2485.4, 160.6], [2487.6, 157.2], [2491, 155.1], [2495.5, 155], [2498.8, 157.2], [2501.4, 162], [2502.6, 168], [2502, 174], [2500.6, 177.6]],
  [[2484.6, 171.2], [2482.4, 172]], [[2484.4, 164.8], [2483.2, 164.8]], [[2501, 177.4], [2504.4, 178]], [[2498.9, 157.4], [2500.9, 156.6]],
  // severovýchodný
  [[2487, 221], [2490.8, 214.7], [2494, 210], [2498, 207], [2502, 206.3], [2506, 207.2], [2507.6, 209.8], [2507.2, 212.4], [2505, 214.7], [2501.5, 215.8], [2496, 215.9], [2492.4, 215.3]],
  [[2495.9, 216.1], [2495.5, 218.4]], [[2503.7, 215.5], [2505.2, 219.4]], [[2507.6, 211], [2511.4, 212.8]], [[2506.4, 207.2], [2507.8, 205.9]], [[2504.4, 206.4], [2504.4, 204.4]],
  // severný
  [[2488.8, 258.5], [2495, 257.2], [2499, 253.2], [2502, 251.2], [2505, 251], [2508, 252.6], [2509, 255.5], [2508.3, 258], [2505.8, 259.3], [2502, 259.4], [2497.6, 258.4]],
  [[2508.4, 258.2], [2510.8, 262.4]], [[2509.2, 254.6], [2511, 254]], [[2506.4, 251], [2508.5, 248.4], [2513, 245]], [[2508, 248.7], [2506.8, 245.5]],
];
/** hladká krivka cez body */
const curve = (p: Q[], n = 4): Q[] => { if (p.length < 3) return p; const o: Q[] = []; for (let i = 0; i + 1 < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, f = (q: number) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1)]); } } o.push(p[p.length - 1]); return o; };

/** chatky: biele steny, drevený štít, sivá sedlová strecha, dvere do krúžku */
export function kempStyles() {
  kempHouses();
  for (const b of town.b) {
    if (!isCabin(b)) continue; const R = b.ring, n = R.length / 2, r = rng(b.seed ^ 0x2c1), C = RINGS.reduce((a, q) => (Math.hypot(q[0] - b.x, q[1] + b.z) < Math.hypot(a[0] - b.x, a[1] + b.z) ? q : a)), ops: NonNullable<Style['ops']> = [], E = [...Array(n).keys()].map((i) => { const j = (i + 1) % n, dx = R[j * 2] - R[i * 2], dz = R[j * 2 + 1] - R[i * 2 + 1], l = Math.hypot(dx, dz) || 1e-3; return { i, l, nx: -dz / l, nz: dx / l, x: R[i * 2] + dx / 2, z: R[i * 2 + 1] + dz / 2 }; });
    let F = E[0], best = -9; for (const e of E) { if (e.l < 3) continue; const dx = C[0] - e.x, dz = -C[1] - e.z, q = (e.nx * dx + e.nz * dz) / (Math.hypot(dx, dz) || 1) + (e.l < 4.6 ? 0.3 : 0); if (q > best) { best = q; F = e; } } b.f = F.i;
    for (const e of E) { if (e.l < 2.4) continue; const g = e.l < 4.6; if (e === F) { if (g) ops.push([e.i, e.l * 0.3, 0.2, 'd2', 'd'], [e.i, e.l * 0.71, 0.93, 'w1a', 'w']); else ops.push([e.i, e.l / 2, 0.2, 'd2', 'd'], [e.i, e.l * 0.19, 0.93, 'w1a', 'w'], [e.i, e.l * 0.81, 0.93, 'w1b', 'w']); } else if (g) ops.push([e.i, e.l / 2, 1.05, 'at1', 'w']); else ops.push([e.i, e.l * 0.27, 0.93, 'w1a', 'w'], [e.i, e.l * 0.73, 0.93, 'w1b', 'w']); }
    (b as any).style = { st: 1, H: 2.55, rt: 1, wall: r.pick([0xf4f2ec, 0xf1eee4, 0xf5f4f0]), wl: L.plasterA, roofC: Math.hypot(b.x - 2429.5, b.z + 188.6) < 3 ? 0x7b6c62 : r.pick([0x66686b, 0x6e6f71, 0x5f6266]), roofL: L.tileFlat, pitch: 33, ov: 0.45, gab: [L.planksH, r.pick([0x8a6240, 0x7c5636, 0x966c46])], ops, soc: 0x8f8c85, socH: 0.2, dirt: 0.12 } as Style; (b as any).nf = true; cabins.push({ x: F.x, z: F.z, nx: F.nx, nz: F.nz, h: hash2(b.i, 5) });
  }
}
/** reštaurácia a hospodárska budova pri nej */
function kempHouses() {
  for (const [x, y, fx, fy, s] of [[2462.2, 226.8, 2458, 214, { st: 1, H: 3.2, rt: 1, wall: 0xf0e8d4, wl: L.plasterA, roofC: 0x8a7566, roofL: L.tileFlat, pitch: 27, ov: 0.55, gab: [L.planksH, 0x8a6240], sets: ['w2a', 'w2b'], shop: ['sh4', 'w2a', 'sh4'], y0: 1.0, gap: 1.5, door: 'd4', trimOn: false, soc: 0x9a8b78, socH: 0.35, dirt: 0.1 }], [2457.7, 239.7, 2452, 230, { st: 1, H: 2.9, rt: 1, wall: 0xf0e8d4, wl: L.plasterA, roofC: 0x86766a, roofL: L.tileFlat, pitch: 27, ov: 0.45, gab: [L.planksH, 0x8a6240], sets: ['w1a', 'w2a'], y0: 1.0, gap: 2, door: 'd2', trimOn: false, soc: 0x9a8b78, socH: 0.3, dirt: 0.15 }]] as [number, number, number, number, Style][]) {
    const b = bat(x, y, 8); if (!b) continue; (b as any).style = s; (b as any).nf = true; b.type = 4; if (s.shop) (b as any).sign = 'bufet'; const R = b.ring, n = R.length / 2; let best = -9; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = R[j * 2] - R[i * 2], dz = R[j * 2 + 1] - R[i * 2 + 1], l = Math.hypot(dx, dz); if (l < 9) continue; const mx = fx - R[i * 2] - dx / 2, mz = -fy - R[i * 2 + 1] - dz / 2, q = (mx * -dz + mz * dx) / l; if (q > best) { best = q; b.f = i; } }
  }
}
const T: Q[] = [[2446.4, 222.2], [2450.6, 226], [2457.6, 217.6], [2465.6, 223], [2470.4, 214.4], [2474, 209.8], [2471.2, 207.4], [2465.3, 215.9], [2454.2, 209.5], [2448.3, 218.8]];
export function kempGround() {
  // betónová cesta kempom, širšia než poľná, a státia pri nej
  const e = town.nearest(2452, -200, 25)?.e, CO = 0x8e8f86; if (e) { const p: Q[] = []; for (let i = 0; i < e.p.length; i += 2) p.push([e.p[i], -e.p[i + 1]]); band(p, 4.5, 2, CO, 0.0235, L.concrete); }
  for (const r of [[[2377, 194.8], [2380.5, 191], [2388.3, 193.9], [2387.6, 203.4], [2378, 199.4]], [[2408.5, 207.4], [2408.5, 200.5], [2414.5, 199.5], [2421, 198.4], [2424.6, 204.4]], [[2462.5, 201.6], [2466.5, 195.6], [2475.5, 201], [2480.6, 208.3], [2476.3, 213], [2468.6, 206.6]], [[2479, 221.4], [2486.5, 219.6], [2487, 224], [2485.5, 235.5], [2480.4, 236]], [[2481, 251], [2485.5, 250.5], [2488.8, 252], [2488.8, 263.5], [2484.5, 265], [2481.2, 263]], [[2471.5, 234.6], [2473.5, 233], [2479.4, 232], [2480, 240.5], [2475, 239]]] as Q[][]) apron(r, 2, CO, 0.0232, [], L.concrete);
  for (const p of PATHS) band(curve(p), 0.72, 4, 0xa3a498, 0.034, L.concrete);
  apron(T, 4, 0x9a9b92, 0.04, [], L.pavers); apron([[2439, 232], [2442.8, 234.5], [2446.4, 228.6], [2442.7, 226.5]], 4, 0xa3a39a, 0.04, [], L.pavers);
  thin(2414, 223, 10.5); apron([[2403.4, 222.3], [2419.4, 231.2], [2424, 224], [2408.2, 214.4]], 5, 0xc6b483, 0.02, [], L.dirt); thin(2463.5, 187, 6); apron([[2457.4, 188.2], [2466.1, 193], [2470, 186.2], [2461.2, 181.2]], 5, 0xb9b4a4, 0.02, [], L.gravel);
}
/** drevený stôl s lavicami */
function table(k: K, x: number, y: number, ux: number, uz: number, c: number) {
  const z = -y, B = (a: number, h: number, b: number, lx: number, ly: number, lz: number, q = c) => k.box(x + ux * a - uz * b, h, z + uz * a + ux * b, lx, ly, lz, L.planksH, q, ux, uz, 63, 130);
  for (const b of [-0.26, 0, 0.26]) B(0, 0.74, b, 1.9, 0.045, 0.24); for (const s of [-1, 1]) { B(0, 0.43, s * 0.74, 1.9, 0.045, 0.27); for (const a of [-0.68, 0.68]) { B(a, 0, s * 0.33, 0.09, 0.74, 0.09, 0x6b4c30); B(a, 0, s * 0.72, 0.09, 0.43, 0.09, 0x6b4c30); } } for (const a of [-0.68, 0.68]) B(a, 0.36, 0, 0.08, 0.08, 1.6, 0x6b4c30);
  rails.push([x, z, ux, uz, 0.95, 0.39, 0.86, 1]);
}
/** sedlová strieška nad obdĺžnikom, viditeľná aj zospodu */
function gable(k: K, x: number, y: number, ux: number, uz: number, l: number, w: number, h: number, t: number, layer: number, c: number) {
  const P = (a: number, b: number, H: number) => [x + ux * a - uz * b - k.ox, H, -y + uz * a + ux * b - k.oz], sl = Math.hypot(w / 2, t); for (const s of [1, -1]) { const q = [P((-l / 2) * s, (w / 2) * s, h), P((l / 2) * s, (w / 2) * s, h), P((l / 2) * s, 0, h + t), P((-l / 2) * s, 0, h + t)], uv = [[0, 0], [l, 0], [l, sl], [0, sl]]; k.u.mat(layer, c, 128); face(k.u, q, uv); k.u.mat(L.planksH, 0x8a6a48, 128); face(k.u, q.map((v) => [v[0], v[1] - 0.05, v[2]]).reverse(), uv.slice().reverse()); }
}
/** malá búdka so sedlovou strechou */
function hut(k: K, x: number, y: number, ux: number, uz: number, l: number, w: number, h: number, wall: number, roof: number) {
  const R = k.ringOf(x, -y, l, w, ux, uz), P = (a: number, b: number, H: number) => [x + ux * a - uz * b - k.ox, H, -y + uz * a + ux * b - k.oz]; k.walls(R, 0, h, L.planksH, wall); for (const s of [1, -1]) face(k.u, [P((l / 2) * s, (w / 2) * s, h), P((l / 2) * s, (-w / 2) * s, h), P((l / 2) * s, 0, h + w * 0.3)], [[0, 0], [w, 0], [w / 2, w * 0.3]]); gable(k, x, y, ux, uz, l + 0.5, w + 0.5, h - 0.12, (w + 0.5) * 0.3, L.tileFlat, roof); k.box(x + ux * (l / 2 + 0.01), 0.02, -y + uz * (l / 2 + 0.01), 0.04, 1.75, 0.78, L.planksH, 0x5d4028, ux, uz); rails.push([x, -y, ux, uz, l / 2, h / 2, w / 2, 0]);
}
const post = (k: K, x: number, y: number, r: number, h: number, c: number, y0 = 0) => k.lathe(x, -y, [[r, y0], [r, h], [0.01, h + r * 0.4]], 8, L.flat, c, 0, 100);
export function kemp(k: K) {
  const u = k.u, X = 0.866, Z = -0.5, BR = 0x7a5636, r = rng(2414);
  // terasa: stoly, slnečníky, zábradlie
  for (const [x, y, s] of [[2450.6, 221.4, 1], [2452.3, 218.6, 1], [2454, 215.7, 1], [2454.6, 212, 1], [2458.4, 216.6, 0], [2458.3, 213.4, 0], [2461.6, 215.3, 0], [2464, 218.6, 0]]) table(k, x, y, s ? -Z : X, s ? X : Z, 0xb9682f);
  for (const [x, y] of [[2449, 219], [2456.4, 212.4], [2460, 217.6]]) { post(k, x, y, 0.03, 2.45, 0xd8d4c8); k.lathe(x, -y, [[1.5, 2.1], [0.03, 2.55]], 8, L.flat, 0xf3f0e6, 0.3, 200); k.lathe(x, -y, [[0.03, 2.52], [1.48, 2.08]], 8, L.flat, 0xe9e5d8, 0.3, 200); }
  for (const [a, b] of [[T[7], T[8]], [T[8], T[9]], [T[9], T[0]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = -(b[1] - a[1]) / l, x = (a[0] + b[0]) / 2, z = -(a[1] + b[1]) / 2, m = Math.round(l / 1.9); for (const h of [0.45, 0.92]) k.box(x, h, z, l, 0.1, 0.045, L.planksH, BR, ux, uz); for (let i = 0; i <= m; i++) k.box(a[0] + ux * (i / m) * l, 0, -a[1] + uz * (i / m) * l, 0.1, 1.05, 0.1, L.planksH, BR, ux, uz); rails.push([x, z, ux, uz, l / 2, 0.52, 0.08, 1]); }
  // altánok s ohniskom, červená búdka, kôlňa pri príjazde
  gable(k, 2444.2, 229.7, X, Z, 3.5, 3.4, 2.25, 0.9, L.tileFlat, 0x7d6558); for (const [a, b] of [[-1.5, -1.45], [1.5, -1.45], [-1.5, 1.45], [1.5, 1.45]]) { const x = 2444.2 + X * a - Z * b, z = -229.7 + Z * a + X * b; k.box(x, 0, z, 0.14, 2.3, 0.14, L.planksH, BR, X, Z); rails.push([x, z, X, Z, 0.08, 1.1, 0.08, 0]); } table(k, 2444.2, 229.7, X, Z, 0x9a7048);
  k.lathe(2441.2, -231.6, [[0.75, 0], [0.75, 0.5], [0.52, 0.5], [0.5, 0.12]], 12, L.stone, 0x9a938a); rails.push([2441.2, -231.6, 1, 0, 0.6, 0.25, 0.6, 1]);
  hut(k, 2473.4, 219.4, 0.42, -0.91, 3.6, 2.1, 2.1, 0x9b7350, 0xa8483a); hut(k, 2476.6, 267.8, 0.02, -1, 3.8, 2.2, 2.1, 0x9b7350, 0xa65a48);
  // plážový volejbal
  { const a: Q = [2411.3, 226.95], b: Q = [2416.2, 219], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = -(b[1] - a[1]) / l; for (const [x, y] of [a, b]) { post(k, x, y, 0.055, 2.55, 0xc9cdd0); rails.push([x, -y, 1, 0, 0.08, 1.3, 0.08, 0]); } const n = 72; for (let i = 1; i < n; i++) k.box(a[0] + ux * l * (i / n), 1.45, -a[1] + uz * l * (i / n), 0.012, 0.95, 0.012, L.flat, 0x2e3438, ux, uz, 51); for (let i = 1; i < 8; i++) k.box((a[0] + b[0]) / 2, 1.45 + i * 0.12, -(a[1] + b[1]) / 2, l, 0.012, 0.012, L.flat, 0x2e3438, ux, uz); for (const h of [1.43, 2.4]) k.box((a[0] + b[0]) / 2, h, -(a[1] + b[1]) / 2, l, 0.05, 0.02, L.flat, 0xf0efe9, ux, uz); const vx = -uz, vz = ux, B = (s: number, t: number, L0: number, along: boolean) => k.box((a[0] + b[0]) / 2 + ux * s + vx * t, 0.012, -(a[1] + b[1]) / 2 + uz * s + vz * t, L0, 0.035, 0.07, L.flat, 0x2c5fa8, along ? ux : vx, along ? uz : vz); for (const t of [-7.2, 7.2]) B(0, t, 7, true); for (const s of [-3.5, 3.5]) B(s, 0, 14.4, false); }
  // detské ihrisko: vežička so šmykľavkou, hojdačka, pružinové zvieratká
  { const x = 2462, y = 184.9, z = -y, P = (a: number, b: number): [number, number] => [x + X * a - Z * b, z + Z * a + X * b]; for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const [p, q] = P(a, b); k.box(p, 0, q, 0.11, 2.35, 0.11, L.planksH, 0x3f6fb0, X, Z); } k.box(x, 1.15, z, 1.35, 0.08, 1.35, L.planksH, 0xb08a5c, X, Z); gable(k, x, y, X, Z, 1.7, 1.7, 2.3, 0.6, L.flat, 0xc8463c); for (const s of [-0.62, 0.62]) { const [p, q] = P(0, s); k.box(p, 1.25, q, 1.2, 0.5, 0.04, L.planksH, 0xf0bd2a, X, Z); } for (let i = 0; i < 9; i++) { const [p, q] = P(0.85 + i * 0.24, 0); k.box(p, 1.14 - i * 0.125, q, 0.26, 0.05, 0.5, L.flat, 0xd8d9d6, X, Z, 63, 50); for (const s of [-0.27, 0.27]) { const [e, f] = P(0.85 + i * 0.24, s); k.box(e, 1.14 - i * 0.125, f, 0.26, 0.2, 0.04, L.flat, 0xf0bd2a, X, Z); } } for (let i = 0; i < 4; i++) { const [p, q] = P(-0.75 - 0.09 * (3 - i), 0); k.box(p, 0.2 + i * 0.27, q, 0.07, 0.05, 0.75, L.planksH, 0x8a6a48, X, Z); } rails.push([x, z, X, Z, 0.7, 1.2, 0.7, 0]); const [p, q] = P(1.8, 0); rails.push([p, q, X, Z, 1.05, 0.4, 0.3, 1]); }
  { const x = 2466.6, y = 187.4, z = -y, ux = 0.5, uz = 0.866, P = (a: number, b: number): [number, number] => [x + ux * a - uz * b, z + uz * a + ux * b]; k.box(x, 2.1, z, 3.1, 0.09, 0.09, L.flat, 0x3f8f58, ux, uz); for (const a of [-1.5, 1.5]) for (const b of [-0.75, 0.75]) { const [p, q] = P(a, b), [e, f] = P(a, 0); u.mat(L.flat, 0x3f8f58, 90).tube([p - k.ox, 0, q - k.oz], [e - k.ox, 2.13, f - k.oz], 0.045, 0.045, 6); rails.push([(p + e) / 2, (q + f) / 2, ux, uz, 0.08, 0.9, 0.4, 0]); } for (const a of [-0.65, 0.65]) { const [p, q] = P(a, 0); k.box(p, 0.45, q, 0.44, 0.04, 0.2, L.flat, 0xc8463c, ux, uz); for (const s of [-0.2, 0.2]) { const [e, f] = P(a + s, 0); k.box(e, 0.47, f, 0.015, 1.65, 0.015, L.flat, 0x8d9296); } } }
  for (const [x, y, c] of [[2460.4, 187.6, 0xd0453a], [2463.4, 190, 0x3f8f58]]) { k.lathe(x, -y, [[0.07, 0], [0.09, 0.12], [0.07, 0.22], [0.09, 0.32], [0.07, 0.42]], 8, L.flat, 0x44484b); k.box(x, 0.42, -y, 0.75, 0.24, 0.26, L.flat, c, X, Z); k.box(x + X * 0.36, 0.6, -y + Z * 0.36, 0.24, 0.3, 0.2, L.flat, c, X, Z); rails.push([x, -y, X, Z, 0.4, 0.4, 0.15, 1]); }
  bench(u, 2458.6 - k.ox, -190 - k.oz, -X, -Z); for (const [x, y, a] of [[2412.2, 246.6, 0.4], [2397.6, 233.6, 0.5], [2402.6, 238.6, 0.2], [2383.5, 224, 1.2]]) table(k, x, y, Math.cos(a), Math.sin(a), 0x9a7a56);
  // kotlík uprostred západného krúžku
  { const x = 2404.4, y = 177.4, z = -y; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; k.box(x + Math.cos(a) * 0.62, 0, z + Math.sin(a) * 0.62, 0.24, 0.17, 0.2, L.stone, 0x8f8a82, Math.sin(a), -Math.cos(a)); } k.lathe(x, z, [[0.5, 0.03], [0.02, 0.09]], 10, L.gravel, 0x2b2826); for (let i = 0; i < 3; i++) { const a = 0.4 + (i / 3) * 6.283; u.mat(L.barkGrey, 0x6b563f, 130).tube([x + Math.cos(a) * 0.85 - k.ox, 0, z + Math.sin(a) * 0.85 - k.oz], [x - k.ox, 1.75, z - k.oz], 0.035, 0.03, 6); } k.box(x, 0.95, z, 0.012, 0.75, 0.012, L.flat, 0x3a3a3a); k.lathe(x, z, [[0.02, 0.45], [0.24, 0.5], [0.3, 0.68], [0.27, 0.88], [0.25, 0.88], [0.24, 0.8], [0.01, 0.8]], 12, L.flat, 0x26282a, 0, 70); k.lathe(x, z, [[0.245, 0.82], [0.01, 0.83]], 12, L.flat, 0x9a3a1c, 0, 60); for (const a of [0.9, 2.6, 4.4]) { const cx = x + Math.cos(a) * 2, cz = z + Math.sin(a) * 2, tx = -Math.sin(a), tz = Math.cos(a); u.mat(L.bark, 0x8a6f52, 150).tube([cx - tx * 0.8 - k.ox, 0.2, cz - tz * 0.8 - k.oz], [cx + tx * 0.8 - k.ox, 0.2, cz + tz * 0.8 - k.oz], 0.2, 0.19, 9, true); rails.push([cx, cz, tx, tz, 0.8, 0.2, 0.2, 1]); } rails.push([x, z, 1, 0, 0.5, 0.5, 0.5, 1]); }
  // stolíky pri chatkách, mimo chodníčkov a príjazdu buldozérov
  const pts = PATHS.flatMap((p) => curve(p, 6)), near = (x: number, z: number) => pts.some(([a, b]) => Math.hypot(a - x, b + z) < 1.7) || town.b.some((b) => Math.abs(b.x - x) < 12 && Math.abs(b.z - z) < 12 && (pointInRing(x, z, b.ring) || pointInRing(x + 0.9, z, b.ring) || pointInRing(x - 0.9, z, b.ring))); const L0: Q = [2345, -190], L1: Q = [2396, -171], ld = Math.hypot(L1[0] - L0[0], L1[1] - L0[1]);
  for (const c of cabins) { if (c.h > 0.62 || c.z < -270) continue; const s = c.h > 0.3 ? 1 : -1, x = c.x + c.nx * 2.5 - c.nz * s * 1.9, z = c.z + c.nz * 2.5 + c.nx * s * 1.9, a = ((x - L0[0]) * (L1[1] - L0[1]) - (z - L0[1]) * (L1[0] - L0[0])) / ld; if (near(x, z) || (Math.abs(a) < 4.5 && x < 2403)) continue; table(k, x, -z, -c.nz, c.nx, r.pick([0x9a7a56, 0x8a6a48, 0xb08a5c])); }
  // nízke lampy pri vstupoch na chodníčky a pri terase
  for (const [x, y] of [[2391.4, 193.4], [2440.4, 181.8], [2480.4, 187.4], [2488.6, 220.4], [2490, 259.4], [2466.6, 214.6], [2447, 224], [2457, 193.2]]) { k.lathe(x, -y, [[0.09, 0], [0.09, 0.25], [0.045, 0.3], [0.04, 3.3]], 8, L.flat, 0x3c4245, 0, 90); k.lathe(x, -y, [[0.05, 3.3], [0.17, 3.42], [0.17, 3.62], [0.06, 3.72]], 10, L.flat, 0xf6f0dc, 0, 60, 140); poiLights.push({ x, y: 3.5, z: -y, c: 0xffdca6, r: 11 }); rails.push([x, -y, 1, 0, 0.09, 1.7, 0.09, 0]); }
}
