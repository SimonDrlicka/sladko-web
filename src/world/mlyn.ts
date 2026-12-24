import { L } from '../core/assets';
import type { Bld } from '../core/data';
import { rng } from '../core/util';
import type { Style } from './buildings';
import { SG } from './facade';
import { type K, SPOT, bat, rails, reshape, split } from './landmarks';
import { LM } from './lmatlas';

type Q = [number, number];
/** úsečka v rovine mapy; p(s, o) = bod s metrov od začiatku a o metrov von (doprava od smeru je dovnútra) */
const V = (a: Q, b: Q) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = -(b[1] - a[1]) / l; return { l, ux, uz, nx: -uz, nz: ux, p: (s: number, o = 0): Q => [a[0] + ux * s - uz * o, -a[1] + uz * s + ux * o] }; };
const mid = (r: Q[]): Q => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
const ORANGE = 0xd0805a, BRICK = 0xb9643f, PANEL = 0xbfc0bf;
/** obrysy z ortofotomapy: A = mlynica so štítom na sever, B = krídlo so štítom do cesty, C = dlhá časť do dvora, D = diel s červenou strechou */
const A: Q[] = [[-77.9, -536.9], [-91, -542.3], [-79.1, -571.15], [-66, -565.75]];
const B: Q[] = [[-56.9, -547.9], [-70.95, -553.7], [-66, -565.8], [-52, -560]];
const C: Q[] = [[-84.06, -559.1], [-106.5, -568.4], [-101.6, -580.4], [-79.1, -571.15]];
const D: Q[] = [[-106.5, -568.4], [-116.6, -572.55], [-111.7, -584.6], [-101.6, -580.4]];
const RUIN: Q[] = [[-106, -554.2], [-118.8, -559.4], [-114.1, -571.3], [-101.2, -566]];
/** silo: obvod so zaoblením podľa mapy, dva rady po šiestich komorách */
const ROW: [Q, Q][] = [[[-136.05, -574.35], [-165.5, -586.15]], [[-130.4, -588.5], [-159.75, -600.3]]];
const SILO = 38.5, TOWER = 45.5, R = 3.12;

export function mlynStyles() {
  const m = bat(-92, -569, 30), S = (b: Bld, s: Style) => { (b as any).style = s; (b as any).nf = true; b.type = 3; return b; }; if (!m) return;
  const base: Style = { st: 4, H: 17.7, wall: ORANGE, wl: L.plasterB, rt: 1, roofC: 0x9aa2a6, roofL: L.corrugated, pitch: 24, sets: [], trimOn: false, soc: 0x8f5a43, socH: 1.1, dirt: 0.16 };
  const ax = (r: Q[], i: number, j: number): [number, number] => { const l = Math.hypot(r[j][0] - r[i][0], r[j][1] - r[i][1]); return [(r[j][0] - r[i][0]) / l, (r[j][1] - r[i][1]) / l]; }, W = (r: Q[], i: number, j: number) => { const [cx, cy] = mid(r), [ux, uy] = ax(r, i, j), len = Math.hypot(r[j][0] - r[i][0], r[j][1] - r[i][1]), k = (j + 1) % 4; return [[cx, cy, ux, uy, len, Math.hypot(r[k][0] - r[j][0], r[k][1] - r[j][1])]]; };
  const c = split(m, C, 0, W(C, 0, 1)), d = split(m, D, 0, W(D, 0, 1)), e = split(m, RUIN, 0, W(RUIN, 0, 1)); reshape(m, A, 0, W(A, 1, 2)); S(m, base);
  S(c, { ...base, st: 3, H: 12.6, roofC: 0xaab3b8, pitch: 20, sets: ['bw2'], fh: 3.7, y0: 1.6, gap: 3.4 }); S(d, { ...base, st: 3, H: 14.2, wall: 0xb4785c, wl: L.brickOld, roofC: 0xb2503d, pitch: 26, sets: ['bw', 'bw2'], fh: 4.2, y0: 1.6, gap: 2.8 }); (e as any).custom = true; (e as any).nf = true; e.type = 3;
  const b = bat(-61, -557, 20); if (b && b !== m) { reshape(b, B, 0, W(B, 0, 1)); S(b, { ...base, wall: BRICK, roofC: 0x6d4a41, soc: 0x7e4b3a }); }
  const s = bat(-146, -587, 20); if (s) { (s as any).custom = true; (s as any).nf = true; }
  // nízka hala pri sile, úzka vysoká budova a červený sklad pri vlečke
  const h = bat(-132, -600, 14); if (h) S(h, { st: 1, H: 5, wall: 0xa9a59b, wl: L.concreteOld, rt: 0, roofC: 0x55575a, sets: [], par: 0.3, trimOn: false, dirt: 0.5 });
  const n = bat(-113.8, -603, 8); if (n) S(n, { st: 3, H: 14, wall: 0xc4c0b4, wl: L.concreteOld, rt: 0, roofC: 0xd5d6cf, sets: ['ws'], fh: 4.4, y0: 2.6, gap: 3, par: 0.2, trimOn: false, dirt: 0.5 });
  const w = bat(-113, -614, 14); if (w) S(w, { st: 2, H: 7.6, wall: 0xc3ad92, wl: L.plasterOld, rt: 1, roofC: 0xb4513e, roofL: L.corrugated, pitch: 21, sets: ['o3', 'ws'], fh: 3.4, y0: 1.6, gap: 3.6, trimOn: false, soc: 0x94867a, socH: 0.8, dirt: 0.4 });
}

/** betónové obilné silo pri vlečke */
export function silo(k: K) {
  const b = bat(-146, -587, 20); if (!b) return; b.wallH = SILO; b.top = TOWER; const u = k.u, r = rng(91), ux = -0.9284, uz = 0.3716, nx = 0.3716, nz = 0.9284; // u = na západ pozdĺž sila, n = na juh (x, z)
  ROW.forEach(([p, q]) => { for (let i = 0; i < 6; i++) { const t = i / 5, x = p[0] + (q[0] - p[0]) * t, z = -(p[1] + (q[1] - p[1]) * t), c = r.pick([0xb3ada0, 0xaba598, 0xb9b3a7, 0xaea89b]); k.lathe(x, z, [[R, -0.2], [R, 13], [R, 26], [R, SILO]], 20, L.concreteStain, c, 0.1); } });
  const G: Q = [-147.9, 587.3], at = (s: number, d: number): Q => [G[0] + ux * s + nx * d, G[1] + uz * s + nz * d], bx = (s: number, y: number, d: number, l: number, h: number, w: number, la: number, c: number, f = 63) => { const p = at(s, d); k.box(p[0], y, p[1], l, h, w, la, c, ux, uz, f); };
  bx(0.6, -0.2, 0, 35.5, SILO + 0.2, 15.2, L.concreteStain, 0x8d887d); bx(0.4, SILO, 0, 38.4, 0.45, 22.4, L.concreteOld, 0x9a958a); bx(0.4, SILO + 0.45, 0, 37.6, 0.5, 21.6, L.concreteOld, 0x8b867c, 47); bx(0.4, SILO + 0.4, 0, 37.2, 0.12, 21.2, L.asphalt, 0x6b6d6e, 4);
  // nadstavba s dopravníkmi a strojmi na streche
  bx(-4.5, SILO + 0.4, 0.4, 27, 3.7, 7.4, L.concreteStain, 0xa39e93); bx(-4.5, SILO + 4.1, 0.4, 27.8, 0.25, 8.2, L.concreteOld, 0x7f7b73); for (let i = 0; i < 7; i++) { const s = -15.5 + i * 3.7; for (const o of [-1, 1]) { const p = at(s, 0.4 + o * 3.74); k.box(p[0], SILO + 1.4, p[1], 1.5, 1.4, 0.08, L.flat, 0x3c4549, ux, uz, 63, 60); } }
  for (const [s, d] of [[11, -5], [14, 4], [12.5, 7], [6, -7.5], [-3, 7.8], [3, 7.4]] as Q[]) { bx(s, SILO + 0.4, d, 1.5, 1.7, 1.3, L.corrugated, 0xaab0b2); const p = at(s + 1.3, d); k.lathe(p[0], p[1], [[0.3, SILO + 0.4], [0.3, SILO + 2.6], [0.05, SILO + 3]], 8, L.corrugated, 0x9da4a7); }
  // strojová veža na východnom konci
  const T = 22.4; bx(-T, -0.2, 0, 6.6, TOWER + 0.2, 15.4, L.concreteStain, 0x938d81); bx(-T, TOWER, 0, 7.8, 0.35, 16.6, L.concreteOld, 0x77736b); bx(-T - 0.4, TOWER + 0.35, 2, 4.2, 2.6, 5, L.concreteStain, 0x8f8a7f); bx(-T + 3.6, -0.2, -5, 1.6, SILO + 3, 3.4, L.concreteStain, 0x837d72);
  for (let y = 3.4; y < TOWER - 3; y += 3.7) { for (const o of [-1, 1]) for (const s of [-1.5, 1]) { const p = at(-T + s, o * 7.74); k.box(p[0], y, p[1], 1.05, 1.5, 0.08, L.flat, 0x454c4f, ux, uz, 63, 60); } for (const d of [-5, -1.6, 1.8, 5.2]) { const p = at(-T - 3.34, d); k.box(p[0], y, p[1], 0.08, 1.4, 1.1, L.flat, 0x454c4f, ux, uz, 63, 60); } }
  { const p = at(-T - 3.42, 3.4); u.mat(L.flat, 0x7f8487, 90); for (const o of [-0.25, 0.25]) k.box(p[0] + nx * o, 2.4, p[1] + nz * o, 0.05, TOWER - 1.6, 0.05, L.flat, 0x7f8487, ux, uz, 63, 90); for (let y = 2.6; y < TOWER; y += 0.6) k.box(p[0], y, p[1], 0.04, 0.04, 0.5, L.flat, 0x7f8487, ux, uz, 63, 90); }
  // plechové prístrešky pri vlečke a potrubný most k mlynu
  { const p: Q = [-142.6, 604.6]; for (const s of [-5, 0, 5]) for (const d of [-3, 3]) k.box(p[0] + nx * s + ux * d, 0, p[1] + nz * s + uz * d, 0.22, 5.2, 0.22, L.flat, 0x7d8284, ux, uz, 51, 90); k.box(p[0], 5.2, p[1], 7.4, 0.3, 12.6, L.corrugated, 0x9ba3a7, ux, uz); }
  const e = V([-125.4, -577.4], [-116.4, -573.6]); for (const y of [9.6, 10.6]) { const m = e.p(e.l / 2); k.box(m[0], y, m[1], e.l, 0.1, 0.1, L.flat, 0x8b9093, e.ux, e.uz, 63, 90); } for (let i = 0; i < 6; i++) { const m = e.p(((i + 0.5) * e.l) / 6); k.box(m[0], 9.6, m[1], 0.08, 1.05, 0.7, L.flat, 0x8b9093, e.ux, e.uz, 63, 90); }
  SPOT.mlyn = [-126, 563];
}

/** vysoký oranžový mlyn pri Košútskej, jeho dvor, komín a plechový prístrešok pri ceste */
export function oldMill(k: K) {
  const face = (a: Q, b: Q) => { const e = V(b, a); return { ...e, put: (s: number, y: number, w: number, h: number, l: number, c: number, o = 0.05, t = 0.1, ro = 128) => { const p = e.p(s, o); k.box(p[0], y, p[1], w, h, t, l, c, e.ux, e.uz, 63, ro); } }; };
  const seams = (f: ReturnType<typeof face>, s: number, y0: number, y1: number, w: number) => { f.put(s, y0, w, y1 - y0, L.concrete, PANEL, 0.03, 0.12, 105); const n = Math.round((y1 - y0) / 1.25); for (let i = 1; i < n; i++) f.put(s, y0 + ((y1 - y0) * i) / n, w, 0.035, L.flat, 0xa3a5a5, 0.1, 0.02); f.put(s, y0, 0.035, y1 - y0, L.flat, 0xa3a5a5, 0.1, 0.02); f.put(s, y0 - 0.22, w + 0.3, 0.2, L.plasterB, 0x9a5b42, 0.1, 0.24); };
  // A: tri vysoké výplne na strane k ceste, dve na štíte
  const E = face(A[3], A[0]), N = face(A[0], A[1]); for (const s of [3.5, 10.4, 17]) seams(E, E.l - s, 4.6, 16.3, 3.6); for (const s of [4, 9.9]) { seams(N, s, 4.6, 16.4, 3.5); seams(N, s, 0.8, 3.7, 3.2); }
  { const p = N.p(N.l / 2, 0.02); k.cell(LM.arch, p[0], 17.9, p[1], N.nx, N.nz, 0.95, 1.7, 60); }
  for (const f of [E, N]) { f.put(f.l / 2, 17.05, f.l + 0.3, 0.32, L.plasterB, 0xc4714c, 0.14, 0.34); f.put(f.l / 2, 16.75, f.l + 0.1, 0.3, L.plasterB, 0xbb6a47, 0.06, 0.2); }
  for (const s of [0.5, N.l - 0.5]) N.put(s, 16.8, 1.3, 1.75, L.plasterB, 0xc9764f, -0.2, 0.75);
  // B: tri betónové polia s oknami, úzke zamurované okná na štíte do cesty
  const S = face(B[0], B[1]), G = face(B[3], B[0]), hole = (f: ReturnType<typeof face>, s: number, y: number, w: number, h: number) => { f.put(s, y, w, h, L.flat, 0x545d63, 0.1, 0.04, 45); f.put(s, y + h * 0.62, w, 0.06, L.flat, 0xb9bab6, 0.13, 0.03); f.put(s, y, 0.07, h, L.flat, 0xb9bab6, 0.13, 0.03); };
  for (const t of [2.2, 7, 11.7]) { const s = S.l - t; S.put(s, 4.7, 3, 11.4, L.concrete, 0xc6c3bb, 0.03, 0.12, 110); for (const y of [15.35, 12.4, 12, 9.1, 8.75, 5.5]) S.put(s, y, 2.5, 0.24, L.brick, 0xc0633d, 0.1, 0.03); S.put(s, 12.85, 2.6, 2.3, L.concrete, 0xb9bab9, 0.1, 0.03, 105); for (const y of [9.6, 6.1]) for (const o of [-0.68, 0.68]) hole(S, s + o, y, 1.1, 2.1); for (const o of [-0.7, 0.7]) hole(S, s + o, 2.5, 1, 1.25); S.put(s, 4.4, 3.3, 0.22, L.plasterB, 0x82513f, 0.1, 0.26); }
  for (const s of [3.1, 6.5, 9.9]) { const h = Math.abs(s - 6.5) < 1 ? 1.2 : 0; for (const [y, H] of [[12.4, 3.4 + h], [7.4, 3.3], [2.6, 2.8]]) { const p = G.p(s, 0.02); k.cell(LM.arch, p[0], y, p[1], G.nx, G.nz, 0.95, H, 60); } }
  for (const f of [S, G]) { f.put(f.l / 2, 17.05, f.l + 0.3, 0.32, L.brick, 0xb05c3a, 0.14, 0.34); f.put(f.l / 2, 16.75, f.l + 0.1, 0.3, L.brick, 0xa85636, 0.06, 0.2); } for (const s of [0.5, G.l - 0.5]) G.put(s, 16.8, 1.3, 1.75, L.brick, 0xb9643f, -0.2, 0.75);
  // výťahová nadstavba na spoji striech, nápis firmy
  k.box(-72.6, 16, 561.2, 8.2, 8.2, 6, L.concreteStain, 0xbab6ac, 0.9245, 0.3813); k.box(-72.6, 24.2, 561.2, 8.8, 0.3, 6.6, L.corrugated, 0x5d5450, 0.9245, 0.3813);
  { const f = face(A[2], A[3]); for (const s of [3.6, 10.6]) seams(f, s, 3.4, 15.4, 2.8); }
  // plechový prístrešok pri ceste, otvorený na sever
  const ux = -0.3795, uz = -0.9252, x = -69.8, z = 543.4; k.box(x, 0, z, 15, 5.6, 8.2, L.corrugated, 0x99a2a7, ux, uz, 63, 105); k.box(x, 5.6, z, 15.8, 0.25, 9, L.corrugated, 0x7f888d, ux, uz, 63, 105); k.box(x + ux * 7.52, 0, z + uz * 7.52, 0.06, 3.4, 6.9, L.flat, 0x231c1a, ux, uz, 63, 150); rails.push([x, z, ux, uz, 7.5, 2.8, 4.1, 0]);
  // nízke dielne za štítom, ruina bez strechy, tehlový komín
  k.box(-95.5, 0, 545.4, 10.2, 4.4, 6.9, L.plasterOld, 0xb6aa98, 0.3813, 0.9245); k.box(-95.5, 4.4, 545.4, 10.6, 0.2, 7.3, L.concreteOld, 0xa7a59c, 0.3813, 0.9245); rails.push([-95.5, 545.4, 0.3813, 0.9245, 5.1, 2.2, 3.5, 0]);
  k.box(-92.6, 0, 556.8, 9.9, 6.2, 10, L.plasterOld, 0xa89c8b, 0.9245, 0.3813); k.box(-92.6, 6.2, 556.8, 10.3, 0.25, 10.4, L.concreteOld, 0x77756f, 0.9245, 0.3813); rails.push([-92.6, 556.8, 0.9245, 0.3813, 4.95, 3.1, 5, 0]);
  const b = bat(-110, -562.7, 8); if (b) b.wallH = 8.6; for (let i = 0; i < 4; i++) { const a = RUIN[i], c = RUIN[(i + 1) % 4], e = V(c, a), m = e.p(e.l / 2, -0.25); k.box(m[0], -0.1, m[1], e.l, 8.7, 0.5, L.brickOld, 0xa98d78, e.ux, e.uz); k.box(m[0], 8.6, m[1], e.l + 0.1, 0.16, 0.66, L.concreteOld, 0xb8b7b0, e.ux, e.uz); const n = Math.round(e.l / 3.3); for (let j = 0; j < n; j++) for (const y of [1.3, 5]) { const p = e.p(((j + 0.5) * e.l) / n, 0); k.cell(LM.bw2, p[0], y, p[1], e.nx, e.nz, 1.35, 2.1, 30); } }
  k.lathe(-102.5, 545.2, [[1.25, 0], [1.2, 2.2], [0.98, 2.5], [0.72, 21.8], [0.9, 22.1], [0.9, 22.7], [0.6, 22.9]], 14, L.brickOld, 0xa05c43); rails.push([-102.5, 545.2, 1, 0, 0.9, 5, 0.9, 0]);
  // brána so sieťou a hrdzavým plechom medzi múrom pri ceste a betónovým stĺpom, za ňou panelový plot k rozvodni
  const rust = 0x86604c; for (const [a, b2] of [[[-67, -513.2], [-67.7, -517.6]], [[-67.7, -517.6], [-66.8, -522.6]], [[-66.8, -522.6], [-64.1, -527.8]]] as [Q, Q][]) { const M = V(a, b2), n = Math.max(2, Math.round(M.l / 1.95)), w = M.l / n; for (let t = 0; t < n; t++) { const s = (t + 0.5) * w, p = M.p(s); k.box(p[0], 0.12, p[1], w - 0.08, 0.62, 0.05, L.flat, 0xb79d8e, M.ux, M.uz, 63, 120); for (const y of [0.12, 0.74, 2.05]) k.box(p[0], y, p[1], w, 0.06, 0.07, L.flat, rust, M.ux, M.uz, 63, 120); for (const o of [-w / 2, 0, w / 2]) { const q = M.p(s + o); k.box(q[0], 0.12, q[1], 0.055, 1.95, 0.07, L.flat, rust, M.ux, M.uz, 55, 120); } for (let i = 1; i < 9; i++) { const q = M.p(s - w / 2 + (i * w) / 9); k.box(q[0], 0.78, q[1], 0.012, 1.28, 0.012, L.flat, 0x7d6a5f, M.ux, M.uz, 51, 130); } for (let i = 1; i < 6; i++) k.box(p[0], 0.74 + i * 0.22, p[1], w, 0.012, 0.012, L.flat, 0x7d6a5f, M.ux, M.uz, 63, 130); } const c = M.p(M.l / 2); rails.push([c[0], c[1], M.ux, M.uz, M.l / 2, 1, 0.08, 0]); }
  k.box(-63.9, -0.1, 528, 0.42, 2.95, 0.42, L.concreteOld, 0xa39d90, 0.46, 0.89); k.box(-67, -0.1, 513.2, 0.3, 2.3, 0.3, L.concreteOld, 0xa39d90, 0.36, 0.93); rails.push([-63.9, 528, 1, 0, 0.21, 1.5, 0.21, 0]);
  for (const [a, b2] of [[[-63.9, -528.2], [-62.1, -530.5]], [[-58.9, -534.2], [-55.4, -541.4]]] as [Q, Q][]) { const M = V(a, b2), n = Math.max(1, Math.round(M.l / 2)), w = M.l / n; for (let t = 0; t <= n; t++) { const q = M.p(t * w); k.box(q[0], -0.1, q[1], 0.15, 2, 0.15, L.concreteOld, 0xa9a59b, M.ux, M.uz); if (t < n) { const p = M.p((t + 0.5) * w); for (let i = 0; i < 4; i++) k.box(p[0], i * 0.45, p[1], w - 0.1, 0.44, 0.06, L.concreteOld, (t + i) % 3 ? 0xb4b0a6 : 0xa5a197, M.ux, M.uz); } } const c = M.p(M.l / 2); rails.push([c[0], c[1], M.ux, M.uz, M.l / 2, 0.95, 0.08, 0]); }
  { const f = V([-70.3, -504.6], [-72.5, -498.8]), p = f.p(3, 0.12); k.box(p[0], 0.55, p[1], 3.5, 0.95, 0.04, L.flat, 0xf4efdf, f.ux, f.uz); k.cell(SG.mlyn, p[0] + f.nx * 0.02, 0.62, p[1] + f.nz * 0.02, f.nx, f.nz, 3.3, 0.8, 60); }
}
