import { L } from '../core/assets';
import { type ChunkData, ckey, cof, town } from '../core/data';
import { pointInRing } from '../core/util';
import type { Out } from './buildings';
import { apron } from './fuel';
import { rails } from './landmarks';
import { park } from './market';

/** Fučíkova a parkoviská prečítané z ortofotomapy: vjazdy cez zelený pás, štrkové rigoly, zálivy zastávok, stojiská a stĺpiky. */
type Q = [number, number];
// druh plochy: povrch, vrstva, farba, výška
const KIND: Record<string, [number, number | undefined, number, number]> = {
  g: [5, L.gravel, 0xb4ab9a, 0.026], G: [5, L.gravel, 0xa9a69e, 0.024], c: [2, undefined, 0xada79b, 0.029], a: [3, undefined, 0x8a8782, 0.031], A: [0, undefined, 0x85827d, 0.026], p: [4, undefined, 0xb08f80, 0.034], P: [4, undefined, 0x86796a, 0.06], d: [5, L.gravel, 0xe2ded4, 0.032], L: [0, undefined, 0x817f7a, 0.025], N: [0, undefined, 0x6a6966, 0.027],
};
/** rady stojísk: hrana x0,y0 → x1,y1 (y = sever), hĺbka (+ vľavo v smere hrany, − vpravo), obsadenosť, 1 = bez čiar, os státia */
const ROWS: number[][] = [
  [122.6, 253.6, 158.8, 276.9, -5.2, 0.6], [-194, 8, -172, 24, -5, 0.6], [-188, -5, -166, 11, 5, 0.55], [-245, -33, -206, -4.2, -5, 0.65], [-238, -45.5, -197, -15, 5, 0.7], [-285, 15.5, -248, -33, -4.8, 0.45],
  [-15.5, 144.5, -6.5, 131.5, -5, 0.5], [0.3, 163.2, 9.5, 150, 5, 0.5], [11.6, 165, 19.2, 150.5, 5, 0.5], [22.6, 176, 31, 163, -5, 0.6], [31.5, 181.2, 42, 165.3, 5, 0.55], [32.6, 179.5, 41, 166.8, -5, 0.5],
  [-148, 105, -133, 117.5, -5, 0.5], [-137.7, 92.5, -130.5, 98.6, 5, 0.5], [-133.2, 143.5, -120.7, 152.7, -5, 0.55], [-128.6, 126.2, -116.2, 135.5, 5, 0.6], [-128.6, 126.2, -116.2, 135.5, -5, 0.55], [-116.5, 112.9, -106.5, 120.4, 5, 0.6], [-116.5, 112.9, -106.5, 120.4, -5, 0.55], [-116.8, 149.3, -103.5, 131.6, -5, 0.5], [-105.6, 97.3, -88.5, 110, 5, 0.55],
  [-246.7, 65.6, -227.5, 41, 5, 0.45], [-56.5, 119.5, -45, 102, -5, 0.5], [-98.4, 48, -76.2, 63.7, -5, 0.5], [-116.9, 34.7, -111.7, 27.4, -5, 0.6], [-132.3, 23.5, -127.5, 17, 5, 0.6], [-145.1, 9.4, -142.1, 5.3, 5, 0.6], [-139.5, -289, -118.5, -273.2, -5, 0.4], [-126.4, -260.2, -99.9, -239.7, 5, 0.4],
  [-964.5, -772.3, -936, -779.5, 5, 0.5, 0, 0.72, 0.7], [-964.5, -772.3, -936, -779.5, -5, 0.5, 0, 0.72, 0.7], [-1007.6, -767.5, -982, -773.3, -5, 0.5], [-1011.8, -785.9, -986.1, -791.7, 5, 0.5],
  [-973.6, -544.2, -937, -515.5, -5, 0.45], [-957.9, -552, -931.6, -531.6, 5, 0.4], [-957.9, -552, -931.6, -531.6, -5, 0.35], [-947.3, -565.3, -921.2, -545.2, 5, 0.3], [-947.3, -565.3, -921.2, -545.2, -5, 0.3], [-925.5, -527.2, -911.3, -516, -5, 0.4], [-975, -551.5, -950.5, -584.3, 5, 0.25],
  [-637.1, -775.3, -588.9, -737.4, -5.2, 0.55], [-626, -786, -583.5, -752.5, 5, 0.55], [-383.3, -575.6, -368, -594, -5, 0.5], [-145, -432.6, -130.5, -451.5, 5, 0.4, 1], [859.5, -225.5, 880, -209.5, -5, 0.4],
];
/** nízke farebné zarážky pred radom áut (hotel pri Fučíkovej) */
const BAR: number[][] = [[-238, -45.5, -197, -15]];
export const bays: { x: number; z: number; yaw: number; f: number }[] = [];
const posts = new Map<number, number[][]>();
/** druh povrchu na mieste (podľa plôch, nie rastra, ten sa počíta až potom) */
const kindAt = (x: number, z: number) => { let k = -1, top = -1; for (const s of town.at(x, z).surf) if (pointInRing(x, z, s.ring) && !s.holes.some((h) => pointInRing(x, z, h))) { const y = s.y ?? (s.m === 4 || s.m === 7 ? 0.06 : 0.02); if (y > top) { top = y; k = s.m; } } return { k, top }; };
const line = (p: number[], w: number, y: number, dash = 0, gap = 0) => town.at((p[0] + p[2]) / 2, (p[1] + p[3]) / 2).marks.push({ w, dash, gap, y, p: Float32Array.from(p) });

export function lots() {
  const D = town.ms, pts = (r: number[]): Q[] => { const o: Q[] = []; for (let i = 0; i + 1 < r.length; i += 2) o.push([r[i] / 100, r[i + 1] / 100]); return o; };
  for (const [k, r, ...h] of D.pave) { const [m, l, c, y] = KIND[k]; apron(pts(r), m, c, y, h.map(pts), l); }
  // značenie: dlhé čiary po kúskoch, aby patrili do svojho bloku mapy
  for (const [w, a, g, ...r] of D.mk) { const p = pts(r); let cur: number[] = [], ck = -1; const put = () => { if (cur.length >= 4) town.at(cur[0], cur[1]).marks.push({ w: w / 100, dash: a / 100, gap: g / 100, y: 0.041, p: Float32Array.from(cur) }); }; for (const [x, y] of p) { const k = ckey(cof(x), cof(-y)); cur.push(x, -y); if (ck >= 0 && k !== ck) { put(); cur = [x, -y]; } ck = k; } put(); }
  for (const [x, y, k, dx, dy] of D.bol) { const X = x / 100, Z = -y / 100, q = ckey(cof(X), cof(Z)); let l = posts.get(q); if (!l) posts.set(q, (l = [])); l.push([X, Z, k, (dx || 0) / 100, -(dy || 0) / 100]); if (k !== 1) rails.push([X, Z, 1, 0, 0.09, 0.5, 0.09, 1]); }
  for (const q of town.at(106, -216).surf) if (q.m === 7 && pointInRing(100, -230, q.ring)) q.c = 0x86796a; // dlažba námestia
  for (const [x, y, r, h, sp, c] of D.trees) town.at(x / 100, -y / 100).trees.push({ x: x / 100, z: -y / 100, r: r / 100, h: h / 100, L: 78, ex: 0.1, br: 0.95, rg: 0.85, sp, tint: c?.map((v: number) => v / 100) }); // až po plochách, tie pod sebou stromy mažú
  for (const [x0, y0, x1, y1, dep, f, bare, ax, ay] of ROWS) {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.round(len / (ax ? 2.8 : 2.5)), ux = (x1 - x0) / len, uy = (y1 - y0) / len, sg = Math.sign(dep), d = Math.abs(dep); let vx = -uy * sg, vy = ux * sg; if (ax) { const t = Math.sign(ax * vx + ay * vy); vx = ax * t; vy = ay * t; } const w = len / n;
    for (let i = 0; i <= n; i++) {
      const X = x0 + ux * w * i, Y = y0 + uy * w * i, cx = X + ux * w * 0.5 + vx * d * 0.5, cy = Y + uy * w * 0.5 + vy * d * 0.5, q = kindAt(cx, -cy), y = q.k < 0 ? 0.036 : Math.max(0.036, q.top + 0.008);
      if (i < n) { if (q.k < 0) apron([[X, Y], [X + ux * w, Y + uy * w], [X + ux * w + vx * d, Y + uy * w + vy * d], [X + vx * d, Y + vy * d]], 3, 0x8a8782, 0.028); bays.push({ x: cx, z: -cy, yaw: Math.atan2(vx, -vy), f }); }
      if (!bare) line([X, -Y, X + vx * d, -(Y + vy * d)], 0.1, y);
    }
  }
  // priechody na parkovisku pred potravinami
  apron([[-147, 134.4], [-143.6, 131.6], [-131.2, 141], [-133.6, 144.6]], 4, 0xada598, 0.066); // dlažba pred vchodom
  for (const [ax, ay, bx, by] of [[-136.8, 133.9, -131.8, 126.6], [-127.2, 120.2, -120.8, 112.4], [-115.2, 106.4, -109.2, 98.9], [-106.3, 91.9, -103.6, 88]]) { const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, n = Math.max(3, Math.round(l / 1.0)); apron([[ax - dx * 0.4 + dy * 2.3, ay - dy * 0.4 - dx * 2.3], [bx + dx * 0.4 + dy * 2.3, by + dy * 0.4 - dx * 2.3], [bx + dx * 0.4 - dy * 2.3, by + dy * 0.4 + dx * 2.3], [ax - dx * 0.4 - dy * 2.3, ay - dy * 0.4 + dx * 2.3]], 3, 0x8a8782, 0.0665); for (let i = 0; i < n; i++) { const s = ((i + 0.5) * l) / n, x = ax + dx * s, y = ay + dy * s; line([x + dy * 1.8, -(y - dx * 1.8), x - dy * 1.8, -(y + dx * 1.8)], 0.5, 0.072); } }
  park();
  for (const [x0, y0, x1, y1] of BAR) { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.round(l / 2.5), ux = (x1 - x0) / l, uz = -(y1 - y0) / l; for (let i = 0; i < n; i++) { const s = ((i + 0.5) * l) / n, x = x0 + ux * s, z = -y0 + uz * s, q = ckey(cof(x), cof(z)); let a = posts.get(q); if (!a) posts.set(q, (a = [])); a.push([x, z, 9, ux, uz, (l / n) * 0.72]); } }
}

/** stĺpiky, kamene a zábradlia v blízkom okolí */
export function chunkLots(c: ChunkData, O: Out, ox: number, oz: number) {
  const u = O.u; for (const p of posts.get(ckey(c.cx, c.cz)) || []) {
    const x = p[0] - ox, z = p[1] - oz;
    if (p[2] === 0) { u.mat(L.concrete, 0xe9e6de, 110); u.tube([x, -0.05, z], [x, 0.5, z], 0.075, 0.07, 7, true); }
    else if (p[2] === 1) { u.mat(L.concrete, 0xe4e0d6, 128); u.tube([x, -0.05, z], [x, 0.2, z], 0.24, 0.17, 7, true); u.tube([x, 0.2, z], [x, 0.29, z], 0.17, 0.05, 7, true); }
    else if (p[2] === 2) { u.mat(L.flat, 0x4a4f52, 70); u.tube([x, 0, z], [x, 0.92, z], 0.038, 0.038, 7, true); if (p[3] || p[4]) { u.mat(L.flat, 0x33383c, 80); u.tube([x, 0, z], [x, 0.98, z], 0.07, 0.065, 8); u.tube([x, 0.98, z], [x, 1.08, z], 0.09, 0.02, 8); u.mat(L.flat, 0x2e3032, 60); let q = [x, 0.84, z]; for (let i = 1; i <= 6; i++) { const t = i / 6, e = [x + p[3] * t, 0.84 - 0.34 * 4 * t * (1 - t) * 0.75, z + p[4] * t]; u.tube(q, e, 0.014, 0.014, 4); q = e; } } else { u.mat(L.flat, 0xe8e6e0, 60); u.tube([x, 0.7, z], [x, 0.8, z], 0.041, 0.041, 7); } }
    else { const [, , , ux, uz, w] = p; [0x3f7d46, 0xe9e7e0, 0xb23a32].forEach((c, i) => { const a = (i / 3 - 0.5) * w, b = ((i + 1) / 3 - 0.5) * w; u.mat(L.flat, c, 80); u.tube([x + ux * a, 0.15, z + uz * a], [x + ux * b, 0.15, z + uz * b], 0.045, 0.045, 7, true); }); u.mat(L.flat, 0x8d9092, 90); for (const s of [-0.42, 0.42]) u.box(x + ux * w * s, 0, z + uz * w * s, 0.05, 0.12, 0.05, ux, uz, 51); }
  }
}
