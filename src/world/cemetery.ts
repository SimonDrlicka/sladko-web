import { L } from '../core/assets';
import { type ChunkData, ckey, cof, town } from '../core/data';
import type { GeoBuf } from '../core/geobuf';
import { hash2, pointInRing, rng } from '../core/util';
import type { Out } from './buildings';
import { FE } from './facade';
import { hedge } from './fences';
import { apron } from './fuel';
import { rails } from './landmarks';

/** Cintoríny: každý hrob stojí tam, kde na ortofotomape (tools/pipeline/graves*.py), múriky a zábradlia podľa pohľadu z ulice. Žiadne mená, žiadne herné úlohy. */
type Q = [number, number]; // x, sever
// r = nízky betónový múr so svetlým trubkovým zábradlím, k = to isté s čiernym zábradlím, p = panelový plot, z = porastený múr
const WALLS: ['r' | 'k' | 'p' | 'z', Q[]][] = [
  ['r', [[-484, 362.6], [-468, 350], [-388.5, 283], [-305, 354.5], [-284.5, 367]]], ['r', [[-285.5, 382], [-278, 371.5], [-254.7, 385.8], [-256, 389]]], ['r', [[-252.6, 390.6], [-246.7, 394.8], [-239.5, 396], [-231, 390.6]]], ['r', [[-228.6, 388.2], [-215, 379.5], [-197.5, 376.6], [-192.5, 383]]],
  ['r', [[-125, 467], [-131, 471], [-138.6, 477.4]]], ['r', [[-141.8, 479.8], [-151, 487], [-161, 495], [-179.5, 510], [-193, 515.5], [-207, 522], [-218, 526]]],
  ['p', [[-484, 363.5], [-467.4, 380.3]]], ['p', [[-463.2, 384.8], [-439, 409.7], [-388.5, 464.5], [-385, 467], [-307, 411], [-218, 526]]], ['p', [[-192.5, 383], [-143, 444.5], [-125, 467]]],
  ['k', [[247.5, 2088], [283, 2078.5], [330, 2066.5], [368, 2062.6]]], ['k', [[373.5, 2061.8], [423, 2055]]], ['p', [[423, 2055], [419.5, 2031], [399, 2027], [372, 2020.5]]],
  // Košúty: tmavé zábradlie na múriku pozdĺž cesty, inde panely a porastený plot; medzera je pri bráne a dome smútku
  ['k', [[1299.6, -3945.6], [1300.8, -3957], [1302.6, -3972], [1304.4, -3987]]], ['k', [[1303.8, -3993.5], [1301.6, -4012], [1297.6, -4040], [1291.6, -4082]]], ['p', [[1291.6, -4084], [1342, -4066.5], [1393.6, -4047.4]]], ['p', [[1394.6, -4046.6], [1441, -4010.6]]], ['z', [[1441.4, -4009.2], [1417.6, -3978.6], [1377, -3948.6]]], ['p', [[1376, -3947.8], [1339, -3928]]],
  ['z', [[-778, 290], [-752.8, 279.8]]], ['z', [[-785, 237.4], [-806, 252.6], [-778, 290]]],
];
/** staré kamene pod stromami za porasteným múrom pri Pionierskej */
const OLD: number[][] = [[-781, 262], [-779.4, 263.6], [-776.6, 265.8], [-784.2, 258.4], [-787.6, 256], [-783, 267.4], [-779.8, 270], [-776.2, 272.2], [-789.4, 260.4], [-772.8, 268.4], [-786.6, 264.4], [-782.4, 274.6], [-774.6, 276.4], [-791.6, 252.8]];
type Item = { t: 'w' | 'g' | 'o' | 'x' | 'b' | 'l'; k?: string; v: number[] };
const items = new Map<number, Item[]>(); const put = (x: number, z: number, i: Item) => { const k = ckey(cof(x), cof(z)); let l = items.get(k); if (!l) items.set(k, (l = [])); l.push(i); };

export function cemetery() {
  // vysoké husté gaštany a lipy medzi hrobmi; koruna z leteckej snímky presahuje, kmeň stojí za plotom
  for (const l of town.lu) if (l.kind === 'cemetery') { const R = l.ring as Float32Array, x0 = cof(R[0] - 260), x1 = cof(R[0] + 320), z0 = cof(R[1] - 220), z1 = cof(R[1] + 220), S = WALLS[0][1];
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) for (const t of town.chunk(cx, cz).trees) {
      if (R[0] > -700 && R[0] < 0 && R[1] > -700 && R[1] < -200) for (let i = 0; i + 1 < S.length; i++) { const ax = S[i][0], az = -S[i][1], bx = S[i + 1][0], bz = -S[i + 1][1], q = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / q, uz = (bz - az) / q, s = (t.x - ax) * ux + (t.z - az) * uz, d = (t.z - az) * ux - (t.x - ax) * uz; if (s > 0 && s < q && d > -0.6 && d < 3.8) { t.x += uz * (d + 1.7); t.z -= ux * (d + 1.7); break; } }
      if (t.r < 2.7 || t.sp !== undefined || !pointInRing(t.x, t.z, R)) continue; const h = hash2(Math.round(t.x * 3), Math.round(t.z * 5)); t.sp = h < 0.75 ? 1 : 0; t.r = Math.max(t.r, 3.6 + h * 0.8); t.h = Math.max(t.h, 10.5 + h * 3.2); t.L = Math.min(t.L, 70);
    } }
  for (const [k, p] of WALLS) for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(l / 28)), ux = (bx - ax) / l, uz = -(by - ay) / l;
    for (let j = 0; j < n; j++) { const a = (j * l) / n, e = ((j + 1) * l) / n; put(ax + ux * (a + e) / 2, -ay + uz * (a + e) / 2, { t: 'w', k, v: [ax + ux * a, -ay + uz * a, ax + ux * e, -ay + uz * e, i === 0 && j === 0 ? 1 : 0] }); }
    rails.push([(ax + bx) / 2, -(ay + by) / 2, ux, uz, l / 2, k === 'r' || k === 'k' ? 0.85 : 1.05, 0.2, 0]);
  }
  for (const g of town.graves) { const x = g[0] / 100, z = -g[1] / 100, a = g[2] / 1000, ux = Math.sin(a), uz = -Math.cos(a); put(x, z, { t: 'g', v: [x, z, ux, uz, g[3] / 100, g[4], g[5]] }); rails.push([x, z, ux, uz, 1.04, 0.17, g[3] / 200, 1]); }
  for (const [x, y] of OLD) put(x, -y, { t: 'o', v: [x, -y] });
  put(-255.9, -401.6, { t: 'x', v: [-255.9, -401.6, 0.66, 0.75] }); put(-139.9, -480.4, { t: 'b', v: [-142.4, -481.2, 0.62, -0.78] }); put(-229, -388.9, { t: 'b', v: [-228.2, -386.9, 0.55, 0.83] });
  for (const [x, y] of [[-351.2, 435.2], [-338, 421], [-319, 399.6], [-304, 382], [-262.6, 396.2], [-275, 412], [-448, 368.6], [1350, -3957], [1382, -3992], [1322, -4022]]) put(x, -y, { t: 'l', v: [x, -y] });
  // parkovisko za cintorínom, vjazdy a chodníky medzi hrobmi
  apron([[-486.3, 365.4], [-464.4, 386.9], [-451.4, 400.4], [-455, 405.5], [-464, 403.4], [-478, 393.6], [-488.4, 378], [-489.4, 367.6]], 5, 0xd6d1c4, 0.024, [], L.gravel);
  const path = (w: number, c: number, ...p: Q[]) => { const n = p.length, S: Q[] = [], T: Q[] = []; for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * w, ny = ((b[0] - a[0]) / l) * w; S.push([p[i][0] + nx, p[i][1] + ny]); T.unshift([p[i][0] - nx, p[i][1] - ny]); } apron([...S, ...T], 6, c, 0.021); };
  path(1.05, 0x9d9a92, [-403.5, 389.5], [-352.6, 436.4]); path(1.05, 0x9d9a92, [-389.5, 372], [-339.4, 419.2]); path(1.05, 0x9d9a92, [-356, 362], [-318.4, 396.6]); path(1.15, 0x9d9a92, [-353.4, 437.4], [-305, 383], [-297.6, 374.6]); path(1.6, 0xb9b5aa, [-347, 328.4], [-305, 364], [-284.8, 376.5]);
  path(1.7, 0xc6c2b6, [-465.4, 382.6], [-435.6, 359.8], [-418, 341.6], [-409, 349]); path(1.05, 0xaaa69c, [-417, 341], [-402, 328], [-371.6, 300.6]); path(0.75, 0x9d9a92, [-196, 491], [-171, 470]); path(0.8, 0xa5a197, [-230, 389.6], [-214.5, 404.4], [-190, 424]);
  path(1.7, 0xb5b0a4, [371, 2064], [370.4, 2049], [366, 2046.4], [340, 2044]);
  // Košúty: hlavná cesta od domu smútku k bráne a tri chodníky medzi hrobmi
  path(1.5, 0xa8a398, [1310, -3925], [1317, -3938], [1325, -3949], [1331, -3959], [1336, -3969], [1338.5, -3981]); path(1.3, 0xa8a398, [1338.5, -3982], [1329, -3985.5], [1319, -3988], [1304, -3990.4]); path(1, 0x9d9a92, [1318.5, -3991], [1324, -4009], [1331, -4030], [1335, -4044.5]); path(0.85, 0x9d9a92, [1306.2, -4004], [1305.8, -4022], [1304.8, -4051]); path(0.9, 0x9d9a92, [1304.8, -4052.5], [1309, -4053], [1322, -4050.5], [1335, -4045.5]); path(1.3, 0xa8a398, [1341, -3984], [1343.5, -3986.5], [1354, -3998], [1367, -4017]);
}
const box = (u: GeoBuf, x: number, y: number, z: number, lx: number, h: number, lz: number, ux: number, uz: number, l: number, c: number, ro = 128, f = 63 - 8, fl = 0) => { u.mat(l, c, ro, fl); u.a = 235; u.box(x, y, z, lx, h, lz, ux, uz, f); };
const STONE = [0x3a3b3e, 0x2d2e31, 0x4c4a4a, 0x35373a, 0x7f7c77, 0x6a6864, 0x5f463f, 0x5a605c, 0x8f8b82, 0x474d52, 0x55575a], BLOOM = [0xc23a34, 0xe0b52c, 0xf0ede2, 0xb8437c, 0xd97a2b, 0x8a5aa8, 0xe6dfa8];

function grave(u: GeoBuf, v: number[], ox: number, oz: number) {
  const [X, Z, ux, uz, w, B, shade] = v, r = rng(Math.round(X * 31) * 7 + Math.round(Z * 17)), x = X - ox, z = Z - oz, nx = -uz, nz = ux, at = (a: number, b: number): Q => [x + ux * a + nx * b, z + uz * a + nz * b];
  const b = shade ? r.range(95, 175) : B, frame = b > 160 ? r.pick([0xc3bfb4, 0xb5b1a7, 0xcac6bc]) : b > 125 ? r.pick([0xa09c93, 0x928f88, 0xaaa59a]) : r.pick([0x7a7772, 0x6a6865, 0x86817a]), h = r.range(0.16, 0.34), dark = r.chance(b > 150 ? 0.68 : 0.88), stone = dark ? r.pick(STONE) : frame;
  box(u, x, 0, z, 2.08, h, w, ux, uz, L.concrete, frame, 120);
  const green = r.chance(0.17); box(u, ...((q) => [q[0], h, q[1]] as [number, number, number])(at(-0.1, 0)), 1.62, green ? 0.05 : 0.055, w - 0.2, ux, uz, green ? L.hedge : L.flat, green ? 0x5f7a35 : dark ? r.pick(STONE) : frame, green ? 128 : 46);
  if (w > 1.5 && r.chance(0.55) && !green) box(u, ...((q) => [q[0], h + 0.05, q[1]] as [number, number, number])(at(-0.1, 0)), 1.62, 0.008, 0.035, ux, uz, L.flat, 0x25262a, 120, 4);
  const [hx, hz] = at(0.9, 0), k = r(), hh = r.range(0.62, 1.12), hw = Math.min(w * 0.88, w > 1.5 ? r.range(1.0, 1.7) : r.range(0.55, 0.85)), T = r.range(0.11, 0.17);
  box(u, hx, h, hz, 0.3, 0.12, hw + 0.14, ux, uz, L.flat, stone, 70);
  if (k < 0.1) { box(u, hx, h + 0.12, hz, 0.12, 1.15, 0.15, ux, uz, L.concrete, 0xa29d92); box(u, hx, h + 0.82, hz, 0.11, 0.15, 0.62, ux, uz, L.concrete, 0xa29d92, 128, 63); }
  else if (k < 0.3 && w > 1.5) for (const s of [-1, 1]) { const q = at(0.9, s * hw * 0.27); box(u, q[0], h + 0.12, q[1], T, hh * (s > 0 ? 1 : 0.84), hw * 0.44, ux, uz, L.flat, stone, 48); }
  else { box(u, hx, h + 0.12, hz, T, hh, hw, ux, uz, L.flat, stone, 48); if (k > 0.72) box(u, hx, h + 0.12 + hh, hz, T, 0.1, hw * 0.6, ux, uz, L.flat, stone, 48); }
  if (k >= 0.1 && dark) { const f = 0.9 - T / 2 - 0.004, c = r.pick([0xc9ad62, 0xd8d5cc, 0xc9ad62]), y = h + 0.12 + hh * 0.72, m = k < 0.3 && w > 1.5 ? [-hw * 0.27, hw * 0.27] : [0]; for (const o of m) for (const [dy, q] of [[0, 0.3], [-0.1, 0.22], [-0.17, 0.16]]) { const p = at(f, o); box(u, p[0], y + dy, p[1], 0.004, 0.028, hw * (m.length > 1 ? 0.8 : 1) * q, ux, uz, L.flat, c, 90, 2); } } // riadky písma bez mien
  const n = r.int(0, 3); for (let i = 0; i < n; i++) { const q = at(r.range(0.38, 0.68), r.range(-0.36, 0.36) * w), s = r.range(0.13, 0.22); box(u, q[0], h + 0.05, q[1], s, s * 0.7, s, ux, uz, L.hedge, 0x55703a); box(u, q[0], h + 0.05 + s * 0.6, q[1], s * 0.85, s * 0.45, s * 0.85, nx, nz, L.flat, r.pick(BLOOM), 130); }
  if (r.chance(0.2)) { const q = at(r.range(0.2, 0.6), r.range(-0.3, 0.3) * w); box(u, q[0], h + 0.05, q[1], 0.075, 0.13, 0.075, ux, uz, L.flat, 0xb02a1e, 60, 63 - 8, 100); box(u, q[0], h + 0.18, q[1], 0.08, 0.03, 0.08, ux, uz, L.flat, 0xc9a94a, 50, 63 - 8, 200); }
}
function wall(O: Out, k: string, v: number[], ox: number, oz: number) {
  const u = O.u, ax = v[0] - ox, az = v[1] - oz, bx = v[2] - ox, bz = v[3] - oz, l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, mx = (ax + bx) / 2, mz = (az + bz) / 2;
  if (k === 'z') { hedge(O, [v[0], v[1], v[2], v[3]], 2.35, 1.1, ox, oz, 0x586b2c); return; }
  if (k === 'p') { const n = Math.max(1, Math.round(l / 2.05)), w = l / n; for (let i = 0; i < n; i++) { const a = (i + 0.5) * w; for (let q = 0; q < 4; q++) { u.mat(L.concreteOld, 0xd2ccbc, 128); u.a = 200; u.box(ax + dx * a, q * 0.47, az + dz * a, w - 0.1, 0.455, 0.06, dx, dz, 1 | 2 | 4 | 16 | 32, i * 0.7 + q); } } for (let i = 0; i <= n; i++) { u.mat(L.concrete, 0xc3bdae); u.box(ax + dx * i * w, -0.1, az + dz * i * w, 0.14, 2.06, 0.14, dx, dz); } return; }
  const B = k === 'k' ? 0.34 : 0.58, H = k === 'k' ? 0.98 : 1.04, C = k === 'k' ? 0x24282b : 0xc9cccb; u.mat(L.concreteOld, k === 'k' ? 0x857e72 : 0x8d8472, 128); u.a = 90; u.box(mx, -0.12, mz, l + 0.02, B + 0.12, 0.34, dx, dz, 63 - 8);
  const n = Math.max(1, Math.round(l / 2.55)), w = l / n, c = FE.cemr; for (let i = 0; i < n; i++) { const a = i * w + 0.07, e = (i + 1) * w - 0.07; O.f.mat(0, C, 90); O.f.quad([ax + dx * a, B + 0.05, az + dz * a], [ax + dx * e, B + 0.05, az + dz * e], [ax + dx * e, B + 0.05 + H, az + dz * e], [ax + dx * a, B + 0.05 + H, az + dz * a], c.u0, c.v0, c.u1, c.v1, [-dz, 0, dx]); for (const s of i ? [i * w - 0.07, i * w + 0.07] : [0.07]) { const X = ax + dx * s, Z = az + dz * s; u.mat(L.flat, C, 80, 200); u.tube([X, B - 0.02, Z], [X, B + H + 0.12, Z], 0.028, 0.028, 5, true); } }
  { const s = l - 0.07, X = ax + dx * s, Z = az + dz * s; u.mat(L.flat, C, 80, 200); u.tube([X, B - 0.02, Z], [X, B + H + 0.12, Z], 0.028, 0.028, 5, true); }
}
export function chunkCemetery(c: ChunkData, O: Out, ox: number, oz: number) {
  const u = O.u; for (const { t, k, v } of items.get(ckey(c.cx, c.cz)) || []) {
    const x = v[0] - ox, z = v[1] - oz; if (t === 'w') wall(O, k!, v, ox, oz); else if (t === 'g') grave(u, v, ox, oz);
    else if (t === 'o') { const r = rng(Math.round(v[0] * 9 + v[1] * 5)), a = 0.4 + r.range(-0.12, 0.12), h = r.range(0.8, 1.35), w = r.range(0.5, 0.72); u.mat(L.concreteOld, r.pick([0x9b968a, 0x85837a, 0xaaa496]), 128); u.a = 60; u.box(x, -0.1, z, w, h, 0.17, Math.cos(a), Math.sin(a), 63 - 8); u.box(x, h - 0.1, z, w * 0.72, 0.14, 0.17, Math.cos(a), Math.sin(a), 63 - 8); }
    else if (t === 'x') { const [, , ux, uz] = v; box(u, x, 0, z, 2.2, 0.18, 2.2, ux, uz, L.concrete, 0xa8a398); box(u, x, 0.18, z, 1, 0.9, 1, ux, uz, L.concreteOld, 0xb5af9f); box(u, x, 1.08, z, 0.22, 3.2, 0.22, ux, uz, L.concrete, 0x6f6a62, 128, 63); box(u, x, 3.05, z, 1.5, 0.22, 0.22, ux, uz, L.concrete, 0x6f6a62, 128, 63); }
    else if (t === 'b') { const [, , ux, uz] = v; for (const s of [-0.5, 0.5]) box(u, x + ux * s, 0, z + uz * s, 0.06, 1.95, 0.06, ux, uz, L.flat, 0x3c6b45, 90); box(u, x, 1, z, 0.96, 0.8, 0.05, ux, uz, L.flat, 0x2f7a46, 90, 63); box(u, x, 1.12, z, 0.62, 0.56, 0.07, ux, uz, L.flat, 0xe9e7dd, 120, 63); }
    else { u.mat(L.flat, 0x2b2f30, 90, 200); u.tube([x, 0, z], [x, 3.4, z], 0.055, 0.04, 6, true); u.tube([x, 3.4, z], [x, 3.62, z], 0.12, 0.24, 8, true); u.mat(L.flat, 0xf3e6c4, 90, 100); u.tube([x, 3.3, z], [x, 3.42, z], 0.09, 0.12, 8, true); }
  }
}
