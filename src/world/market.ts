import { L } from '../core/assets';
import { town } from '../core/data';
import { hash2 } from '../core/util';
import { layout } from './buildings';
import { FA, SG } from './facade';
import { apron } from './fuel';
import { type K, bat, poiLights, rails, reshape, split } from './landmarks';
import { LM } from './lmatlas';
import { bench } from './props';

/** Potraviny, trhovisko a parčík pri Fučíkovej, nová hala s pylónom pri nákupnom centre – podľa pohľadu z ulice a ortofotomapy. */
type Q = [number, number];
const disc = (x: number, y: number, r: number, n = 28): Q[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28319) * r, y + Math.sin((i / n) * 6.28319) * r] as Q);
/** súradnice pozdĺž hrany (a → b, kolmica von je vpravo v smere hrany) */
function along(a: Q, b: Q) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return { l, ux: dx, uz: -dy, nx: dy, nz: dx, p: (s: number, o = 0): [number, number] => [a[0] + dx * s + dy * o, -(a[1] + dy * s - dx * o)] }; }
const FRONT = along([-143.4, 138], [-121.5, 153.8]);
/** vchod do potravín (x, z) */
export const testoDoor = FRONT.p(3.2, 3.4);

export function marketStyles() {
  const a = bat(-163.9, 107.2); if (a) { // bledomodrý dom: poschodová časť so štítom, nízka časť s hnedou strechou
    const low = split(a, [[-164.5, 95.3], [-154.7, 88.8], [-147.4, 94.9], [-154.9, 103.8], [-162.2, 97.4]], 2, [[-155.6, 95.8, -0.64, 0.77, 15.4, 9.8]]); (low as any).nf = true; low.st = 1;
    (low as any).style = { st: 1, H: 3.9, wall: 0x9fc9e0, wl: L.plasterA, rt: 2, roofC: 0x84503f, roofL: L.tile, pitch: 20, sets: ['w3a', 'w2a'], y0: 1.25, gap: 1.6, trimOn: false, soc: 0x2f5597, socH: 0.6, dirt: 0.05 };
    reshape(a, [[-176.9, 110.3], [-164.5, 95.3], [-152.6, 105.7], [-165, 120.9]], 2, [[-164.7, 108, -0.63, 0.776, 19.6, 15.9]]); (a as any).nf = true; a.type = 4;
    (a as any).style = { st: 2, H: 6.7, wall: 0xa9d0e6, wl: L.plasterA, rt: 1, roofC: 0xd3d7d8, roofL: L.corrugated, pitch: 21, sets: ['w2a', 'w2b'], fh: 3.2, y0: 1.2, gap: 1.5, trimOn: false, soc: 0x2f5597, socH: 0.6, dirt: 0.05 };
  }
  const h = bat(-983.4, -569.2); if (h) { (h as any).nf = true; h.type = 4; (h as any).style = { st: 1, H: 5.5, wall: 0xf1f3f3, wl: L.corrugated, rt: 0, roofC: 0xc4c7c8, sets: [], trimOn: false, soc: 0x9a9c9c, socH: 0.3, dirt: 0.02, par: 0.4 }; }
}
/** parčík s kruhovým záhonom, plochy a stromy */
export function park() {
  apron(disc(-30.3, 121.6, 8.3), 4, 0xa59d91, 0.066); apron(disc(-31.8, 122.2, 5.9), 4, 0xa88474, 0.071); apron(disc(-31.8, 122.2, 4.2), 5, 0x6d5a45, 0.076, [], L.dirt);
  const drop = (x: number, y: number, r: number) => { for (let i = -1; i <= 1; i += 2) for (let j = -1; j <= 1; j += 2) { const c = town.at(x + i * r, -y + j * r); c.trees = c.trees.filter((t) => Math.hypot(t.x - x, t.z + y) > r); } };
  const T = (x: number, y: number, r: number, h: number, sp: number, tint?: number[]) => town.at(x, -y).trees.push({ x, z: -y, r, h, L: 74, ex: 0.1, br: 0.95, rg: 0.85, sp, tint, hh: sp === 4 ? h : undefined } as any);
  drop(-46, 114, 7.5); drop(-40, 112, 4); T(-40, 121, 3.1, 16.8, 4); T(-36, 131, 2.4, 14.8, 4); T(-33.6, 132, 2.2, 13.6, 4);
  for (const [x, y, h] of [[-51, 118.5, 12], [-47.4, 121.4, 10.6], [-52.2, 125, 10]]) T(x, y, 3.5, h, 1, [0.42, 0.55, 0.5]); T(-45.5, 115.6, 1.8, 3.3, 1, [1.1, 1.12, 0.9]);
  for (const [x, y, r] of [[-39.6, 103.6, 1.5], [-41.8, 105.4, 1.3], [-37.8, 106.2, 1.2], [-21, 116.6, 0.8]]) T(x, y, r, 1.7, 7, [0.6, 0.72, 0.62]);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.55 + 3.1 * Math.sqrt(i / 26); T(-31.8 + Math.cos(a) * r, 122.2 + Math.sin(a) * r, 0.62 + hash2(i, 3) * 0.25, 0.8, 7, hash2(i, 9) < 0.3 ? [1.25, 0.55, 0.75] : [1, 1.05, 0.95]); }
  drop(-149, 111, 8); drop(-142, 117.5, 5); drop(-146, 127, 5); drop(-157, 128, 8); T(-146.2, 126.4, 2.3, 3.9, 0, [1.05, 1.1, 0.9]); // dvor pri pošte
  { const a: Q = [-86.8, 108.6], b: Q = [-120.4, 152.2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (let s = 3; s < l; s += 6) drop(a[0] + ux * s - 2.4 * uy, a[1] + uy * s + 2.4 * ux, 4.4); for (let s = 1; s < l - 2; s += 1.15) if (Math.abs(s - 22) > 1.6) T(a[0] + ux * s, a[1] + uy * s, 0.92 + hash2(Math.round(s * 9), 2) * 0.25, 1.75, 7, [1.05, 1.08, 0.75]); } // živý plot pred školou
  apron([[-637, 249], [-616, 243.6], [-596, 239.6], [-560, 223.6], [-553.6, 221], [-557.5, 212.4], [-566.5, 212.8], [-586, 222.8], [-641, 245.6]], 5, 0xaaa7a1, 0.026, [], L.gravel); // štrková plocha pred sýpkou
  apron([[-137, 86.8], [-122.4, 99.4], [-108.2, 88.4], [-112.6, 82.6], [-124, 72.8]], 4, 0xa9a59b, 0.064); // trhovisko
  // topole a orechy pri cestách za mestom podľa skutočnosti: pri Dánoši na strane poľa nič, pri Veľkoúľanskej nízke orechy
  for (const c of town.chunks.values()) if (c.edges.size) c.trees = c.trees.filter((t) => { if (t.r < 1.2 || t.sp === 7) return true; const q = town.nearest(t.x, t.z, 15, (e) => e.cls === 1); if (!q) return true; const n = town.names[q.e.name]; if (n === 'Dánoš' && t.z > -1160 && t.z < -745) { const e = q.tz > 0 ? q.tz : -q.tz, k = q.tz > 0 ? -q.tx : q.tx; return (t.x - q.x) * e + (t.z - q.z) * k < 0; } if (n === 'Veľkoúľanská' && t.x < -1700 && t.z < q.z && t.sp !== 11 && t.rg !== 0.5) { t.sp = 2; t.r = Math.min(t.r, 2.1 + hash2(Math.round(t.x), 4) * 0.9); t.h = 5 + hash2(Math.round(t.x), 6) * 2; } return true; });
}
/** predajňa potravín: drevený vchod s bielym pútačom, výklady, oceľové stĺpiky, prístrešok na vozíky */
export function market(k: K) {
  const F = FRONT, u = k.u, B = (s: number, o: number, y: number, lx: number, ly: number, lz: number, l: number, c: number, ro = 128, f = 63) => { const [x, z] = F.p(s, o); k.box(x, y, z, lx, ly, lz, l, c, F.ux, F.uz, f, ro); }, C = (c: any, s: number, o: number, y: number, w: number, h: number, lit = 40) => { const [x, z] = F.p(s, o); k.cell(c, x, y, z, F.nx, F.nz, w, h, lit); };
  for (let y = 0.7; y < 5.4; y += 0.58) B(F.l / 2, 0.02, y, F.l - 0.1, 0.03, 0.05, L.flat, 0x6f7977, 110);
  B(4.7, 0.5, 0, 10.4, 4.1, 1.7, L.planksH, 0x8d5a42, 120); { const [x, z] = F.p(4.7, 0.52); rails.push([x, z, F.ux, F.uz, 5.2, 2.05, 0.88, 0]); } B(4.8, 0.9, 4.1, 12, 2.2, 2.9, L.flat, 0xf6f6f4, 90); C(SG.testo, 4.8, 2.36, 4.2, 7.1, 1.98, 255); { const [x, z] = F.p(-1.22, 0.9); k.cell(SG.testo, x, 4.5, z, -F.ux, -F.uz, 2.6, 0.73, 200); }
  B(3.2, 1.36, 0, 4.2, 3.5, 0.06, L.flat, 0x2b2f33, 70); C(LM.loft, 3.2, 1.4, 0.05, 3.9, 3.3, 120); C(FA.sd, 3.2, 1.46, 0.02, 2.1, 2.65, 200); C(LM.adRepa, 7.9, 1.37, 1.25, 2.9, 1.65, 60);
  for (let i = 0; i < 3; i++) { B(12.2 + i * 3.1, 0.05, 0.25, 3.0, 3.2, 0.1, L.flat, 0xd8dcdc, 80); C(LM.loft, 12.2 + i * 3.1, 0.1, 0.3, 2.85, 3.05, 120); } C(LM.adLang, 23.2, 0.03, 1.4, 2.2, 1.9, 40);
  for (let i = 0; i < 7; i++) { const [x, z] = F.p(-2.2 + i * 2.05, 4.3 - Math.abs(i - 3) * 0.28); k.lathe(x, z, [[0.12, 0], [0.12, 0.98], [0.09, 1.03], [0, 1.04]], 9, L.flat, 0x5b6063, 0, 90); rails.push([x, z, 1, 0, 0.12, 0.52, 0.12, 1]); }
  // prístrešok s vozíkmi
  const W = along([-131, 128.6], [-126.8, 122.6]), V = (s: number, o: number, y: number, lx: number, ly: number, lz: number, l: number, c: number, ro = 100) => { const [x, z] = W.p(s, o); k.box(x, y, z, lx, ly, lz, l, c, W.ux, W.uz, 63, ro); };
  for (const s of [0.1, W.l / 2, W.l - 0.1]) for (const o of [-1.2, 1.2]) V(s, o, 0, 0.09, 2.25, 0.09, L.flat, 0xb9bfc2); for (let i = 0; i < 5; i++) { const t = (i - 2) / 2; V(W.l / 2, t * 1.15, 2.25 + 0.4 * (1 - t * t), W.l + 0.4, 0.05, 0.66, L.flat, 0xbfd3de, 50); } for (const o of [-1.2, 1.2]) V(W.l / 2, o, 0.95, W.l, 0.06, 0.05, L.flat, 0x9ba2a6);
  for (const o of [-0.55, 0.5]) for (let i = 0; i < 8; i++) { V(0.9 + i * 0.62, o, 0.48, 0.56, 0.42, 0.52, L.flat, 0x9fa6aa, 60); V(0.62 + i * 0.62, o, 0.98, 0.05, 0.06, 0.54, L.flat, 0x1f4fa8, 90); V(0.9 + i * 0.62, o, 0.12, 0.5, 0.05, 0.44, L.flat, 0x7e868a, 60); } { const [x, z] = W.p(W.l / 2, 0); rails.push([x, z, W.ux, W.uz, W.l / 2, 1.1, 1.25, 1]); }
  // trhové stoly
  const M = along([-137, 86.8], [-122.4, 99.4]), COL = [0xc2473e, 0x4d92c6, 0xdd8a9c, 0x62ae7d, 0x4d92c6, 0xc2473e, 0x62ae7d, 0xdd8a9c, 0xc2473e];
  for (let i = 0; i < 9; i++) { const s = 3.6 + (i % 3) * 6.1, o = 3.4 + Math.floor(i / 3) * 4.7, [x, z] = M.p(s, o); if (i === 8) continue; k.box(x, 0, z, 2.9, 0.82, 0.86, L.concrete, COL[i], M.ux, M.uz, 63, 110); k.box(x, 0.82, z, 3.2, 0.08, 1.15, L.concrete, 0xd9d6cd, M.ux, M.uz); rails.push([x, z, M.ux, M.uz, 1.55, 0.46, 0.55, 1]);
    if (i % 4 === 0) { for (const q of [-1.45, 1.45]) { const [a, b] = M.p(s + q, o + 0.5), [c, d] = M.p(s + q, o - 0.7); k.box(a, 0, b, 0.06, 2.35, 0.06, L.flat, 0xc9cdcf, M.ux, M.uz, 63, 80); k.box(c, 0, d, 0.06, 2.0, 0.06, L.flat, 0xc9cdcf, M.ux, M.uz, 63, 80); } u.mat(L.corrugated, 0xb7bcbf, 90); const P = (q: number, w: number, y: number) => { const [a, b] = M.p(s + q, o + w); return [a - k.ox, y, b - k.oz]; }; u.quad(P(-1.7, 0.9, 2.42), P(1.7, 0.9, 2.42), P(1.7, -0.95, 1.98), P(-1.7, -0.95, 1.98), 0, 0, 3.4, 1.9, [0, 1, 0]); u.quad(P(1.7, 0.9, 2.41), P(-1.7, 0.9, 2.41), P(-1.7, -0.95, 1.97), P(1.7, -0.95, 1.97), 0, 0, 3.4, 1.9, [0, -1, 0]); } }
  // balíkový automat pri modrom dome, tmavomodré pásy a červená strieška
  const N = along([-154.9, 103.8], [-147.4, 94.9]), n = (s: number, o: number, y: number, lx: number, ly: number, lz: number, c: number, l: number = L.flat) => { const [x, z] = N.p(s, o); k.box(x, y, z, lx, ly, lz, l, c, N.ux, N.uz, 63, 90); };
  n(5.6, -1.2, 0, 0.1, 0.1, 0.1, 0xffffff); { const s = 5.6, o = -0.75; n(s, o, 0, 7.2, 2.25, 0.8, 0xe0962b); for (let i = -4; i <= 4; i++) if (i) for (let y = 0.25; y < 2; y += 0.42) n(s + i * 0.8, o - 0.41, y, 0.72, 0.36, 0.02, 0xeaa644); n(s, o - 0.42, 0.7, 0.72, 0.95, 0.03, 0x22262b); const [x, z] = N.p(s, o - 0.42); k.cell(SG.posta, x, 1.86, z, -N.nx, -N.nz, 2.4, 0.36, 60); const [a, b] = N.p(s, o); rails.push([a, b, N.ux, N.uz, 3.6, 1.1, 0.42, 1]); }
  const DB = 0x2b4f97; for (const [R, Y] of [[[-176.9, 110.3, -164.5, 95.3, -152.6, 105.7, -165, 120.9], [[3.25, 3.6], [6.15, 6.7]]], [[-164.5, 95.3, -154.7, 88.8, -147.4, 94.9, -154.9, 103.8], [[3.2, 3.86]]]] as [number[], number[][]][]) { const r = R.map((v, i) => (i % 2 ? -v : v)); for (const [a, b] of Y) k.walls(r, a, b, L.plasterA, DB, 255, 0.04); }
  { const E = along([-165, 120.9], [-152.6, 105.7]), [x, z] = E.p(11.5, -0.7); k.box(x, 2.95, z, 9, 0.1, 1.5, L.corrugated, 0xb5533f, E.ux, E.uz); k.box(x, 2.7, z, 9.1, 0.28, 0.08, L.flat, 0xb5533f, E.ux, E.uz); }
  // betónový laťkový plot okolo dvora a pozdĺž uličky
  for (const L0 of [[[-152.2, 106.2], [-140.4, 118]], [[-142, 121.4], [-156.6, 138.8], [-166.4, 129.8]], [[-158.6, 141], [-171.8, 163]]] as Q[][]) for (let j = 0; j + 1 < L0.length; j++) { const E = along(L0[j], L0[j + 1]), m = Math.floor(E.l / 0.24); for (let i = 0; i < m; i++) { const [x, z] = E.p((i + 0.5) * (E.l / m)), h = 1.62 + hash2(i, j * 7 + 1) * 0.1; k.box(x, 0, z, 0.15, h, 0.05, L.concreteOld, 0xc9c4b8, E.ux, E.uz, 63 - 8); } const [cx, cz] = E.p(E.l / 2, -0.06); for (const y of [0.45, 1.25]) k.box(cx, y, cz, E.l, 0.1, 0.06, L.concreteOld, 0xa8a398, E.ux, E.uz); rails.push([cx, cz, E.ux, E.uz, E.l / 2, 0.85, 0.1, 0]); }
  { const E = along([-140.4, 118], [-142, 121.4]), [x, z] = E.p(E.l / 2); k.box(x, 0.12, z, E.l, 1.6, 0.06, L.corrugated, 0x3f78b5, E.ux, E.uz); }
  // parčík: lavičky, koše a guľové lampy
  for (const [a, r] of [[-62, 7.3], [18, 7.2], [82, 7.3], [150, 7.2], [215, 7.3]]) { const t = (a * Math.PI) / 180, x = -30.3 + Math.cos(t) * r, y = 121.6 + Math.sin(t) * r; bench(u, x - k.ox, -y - k.oz, Math.sin(t), Math.cos(t)); { const X = x + Math.sin(t) * 1.4, Z = -y + Math.cos(t) * 1.4; k.lathe(X, Z, [[0.2, 0.08], [0.23, 0.82], [0.25, 0.84], [0.25, 0.9], [0.05, 0.98], [0, 0.98]], 10, L.flat, 0x2c5f3f, 0, 100); } }
  for (const [x, y] of [[-41.2, 115.4], [-25.2, 129.8]]) { k.lathe(x, -y, [[0.06, 0], [0.045, 3.1]], 8, L.flat, 0xd4d6d4, 0, 90); k.lathe(x, -y, [[0.05, 3.1], [0.19, 3.2], [0.24, 3.36], [0.19, 3.52], [0, 3.6]], 10, L.flat, 0xfff6e2, 0, 120, 100); poiLights.push({ x, y: 3.3, z: -y, c: 0xffe2b0, r: 11 }); }
}
/** nová biela hala s presklenou predajňou a pylón nákupného centra */
export function hall(k: K) {
  const F = along([-976.3, -600.8], [-955.3, -585.4]), G = along([-955.3, -585.4], [-990.5, -537.7]), H = 5.5, B = (E: typeof F, s: number, o: number, y: number, lx: number, ly: number, lz: number, l: number, c: number, ro = 128) => { const [x, z] = E.p(s, o); k.box(x, y, z, lx, ly, lz, l, c, E.ux, E.uz, 63, ro); }, C = (E: typeof F, c: any, s: number, o: number, y: number, w: number, h: number, lit = 40) => { const [x, z] = E.p(s, o); k.cell(c, x, y, z, E.nx, E.nz, w, h, lit); };
  B(F, F.l / 2, 0.06, 0, F.l + 0.1, H + 0.35, 0.14, L.flat, 0xf4f5f4, 95); for (const y of [H - 0.9, H - 0.15]) B(F, 4.3, 0.2, y, 8.6, 0.12, 0.2, L.flat, 0xb9bdbf, 90);
  for (let i = 0; i < 4; i++) { B(F, F.l - 10.4 + i * 2.75, 0.16, 0.1, 2.7, 3.0, 0.08, L.flat, 0x2f3438, 70); C(F, i === 1 ? LM.loft : LM.loft, F.l - 10.4 + i * 2.75, 0.2, 0.15, 2.55, 2.9, 150); } C(F, FA.sd, F.l - 7.7, 0.24, 0.12, 2, 2.6, 200);
  B(F, F.l - 6.4, 0.2, 3.75, 11.6, 1.15, 0.14, L.flat, 0xe9edf2, 90); C(F, SG.ocpoint, F.l - 6.4, 0.28, 3.8, 3.9, 1.04, 220); C(F, SG.sinaj, F.l - 2.5, 0.28, 3.92, 3, 0.84, 200); C(F, SG.teti, F.l - 10.3, 0.28, 3.92, 3, 0.84, 200);
  for (let i = 0; i < 6; i++) { B(G, 2.2 + i * 2.9, 0.06, 0.1, 2.8, 3.0, 0.08, L.flat, 0x2f3438, 70); C(G, LM.loft, 2.2 + i * 2.9, 0.12, 0.15, 2.65, 2.9, 150); } B(G, 9.4, 0.7, 3.4, 18, 0.18, 1.5, L.flat, 0xe6e9ea, 90); C(G, SG.sinaj, 6, 0.1, 3.9, 4.6, 1.29, 220); C(G, SG.teti, 14, 0.1, 3.9, 4.6, 1.29, 220);
  for (const [a, b] of [[8, -7], [22, -9], [27, -6], [41, -10], [46, -7]]) { const [x, z] = G.p(a, b); k.box(x, H, z, 2, 1, 1.4, L.flat, 0xc3c8ca, G.ux, G.uz, 63, 80); }
  const x = -950, z = 581.8, ux = F.ux, uz = F.uz; k.box(x, 0, z, 2.3, 10.4, 0.7, L.flat, 0x3d444a, ux, uz, 63, 85); rails.push([x, z, ux, uz, 1.15, 3, 0.35, 0]);
  for (const q of [1, -1]) { const nx = F.nx * q, nz = F.nz * q; let y = 9.55; for (const s of ['ocpoint', 'byla', 'teti', 'pepco', 'mm', 'sinaj', 'lekaren']) { const c = SG[s], h = s === 'ocpoint' ? 0.58 : (2.1 * c.h) / c.w; y -= s === 'ocpoint' ? 0 : h + 0.1; k.cell(c, x + nx * 0.35, y, z + nz * 0.35, nx, nz, 2.1, h, 255); if (s === 'ocpoint') y -= 0.12; } }
}
