import { L } from '../core/assets';
import { town } from '../core/data';
import { GeoBuf } from '../core/geobuf';
import { pointInRing } from '../core/util';
import type { Style } from './buildings';
import { FA, SG } from './facade';
import { apron } from './fuel';
import { FP, blok, frame, gone, lid, own, wing } from './galanta';
import { type Fr, edge, even, flat, hedges, onWall, rect, roof, slab, toward } from './kosuty';
import { type K, SOLIDS, SPOT, bat, poiLights, rails } from './landmarks';
import { LM } from './lmatlas';
import { bench, bin } from './props';
import { P3, gula, kvety, pumpa, stena } from './senec';
import { dusnoMarks, dusnoStyles } from './dusno';
import { vahMarks, vahStyles } from './salavah';
import { parkMarks } from './parkdom';
import { V, thin } from './works';

/** Šaľa a Veča podľa skutočnosti: renesančný kaštieľ, kostol sv. Margity, námestie s Trojičným stĺpom, dom kultúry, obe stanice, kostoly vo Veči, štadión, pumpy a dedinské kostoly. Súradnice [x, sever]; nápisy sú vymyslené. */
type Q = [number, number]; type At = (x: number, y: number, f: (k: K) => void) => void;
const M2 = (a: Q, b: Q, t = 0.5): Q => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** poradie bodov pre apron() */
const cw = (r: Q[]) => { let A = 0; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; }); return A < 0 ? r : [...r].reverse(); };

/* ------------------------------------------------------------------ štýly domov ------------------------------------------------------------------ */
export function salaStyles() {
  const S = (x: number, y: number, s: Style | null, sg?: string, ty?: number, f?: Q, h?: number, R = 9) => { const b = bat(x, y, R) as any; if (!b) { console.warn('Šaľa: budova chýba', x, y); return; } if (s) b.style = s; if (sg) b.sign = sg; if (ty !== undefined) b.type = ty; b.nf = true; if (f) { b.f = edge(b, ...f); b.signE = b.f; } if (h) b.signY = h; };
  const P: Style = { wl: L.plasterA, trimOn: false, dirt: 0.1, soc: 0x9c988f, socH: 0.5 };
  // stred mesta
  S(17275, -5737, { ...P, st: 4, H: 13.2, wall: 0xf0dfb4, rt: 0, par: 0.7, sets: ['w2b', 'w2a'], fh: 3.2, y0: 1.2, gap: 1.1, soc: 0xb3a489, socH: 0.9 }, 'vurad', 4, [17292.2, -5754.1], 5.3);
  S(17322, -5785, { ...P, st: 3, H: 10.4, wall: 0xf1e3b6, rt: 1, roofC: 0xc05c3c, roofL: L.tile, pitch: 26, sets: ['w2b', 'w2a'], fh: 3.3, y0: 1.2, gap: 1.2, soc: 0xa9997c, socH: 0.9 }, 'vokr', 4, [17313.2, -5779.4], 5.2);
  S(17072, -6036, { ...P, st: 1, H: 5.2, wall: 0xc9a86a, rt: 0, par: 0.6, sets: ['wg3'], shop: ['gbg'], y0: 0.3, gap: 1.6, soc: 0x5c5750, socH: 0.3 }, 'vkni', 4, [17081.2, -6032.8], 3.7);
  S(17022.7, -5742.1, { ...P, st: 3, H: 10.6, wall: 0xe3ecd2, rt: 0, par: 0.5, sets: ['w3a', 'w2b'], fh: 3.3, y0: 1.3, gap: 1, soc: 0x8f9a86, socH: 0.9, door: 'gstd' }, 'spol2', 4, [17029.2, -5707], 4.6, 60);
  S(16928.5, -5988.9, { ...P, st: 4, H: 13.4, wall: 0xf0efea, rt: 0, par: 0.6, sets: ['wg3', 'w2b', 'wg1'], shop: ['gbg', 'sh2'], fh: 3.05, y0: 4.4, gap: 1.2, soc: 0x3f352e, socH: 3.4 }, 'vbrod', 4, [16918.6, -5977.8], 3.3, 20);
  S(16974.9, -6107.1, { ...P, st: 2, H: 7.6, wall: 0xa8685a, wl: L.brick, rt: 0, par: 0.6, sets: ['strip'], shop: ['gbg'], fh: 3.6, y0: 4.6, gap: 2.2, soc: 0xded9ce, socH: 0.4 }, 'mm', 4, [16935, -6077], 4.4, 30);
  S(17495, -5543, { ...P, st: 12, H: 38, wall: 0xeef0ee, rt: 0, par: 0.8, sets: ['wg3'], fh: 3.1, y0: 1.4, gap: 0.5, soc: 0x2f6fae, socH: 3.2 }, 'vvod', 4, [17489, -5549.5], 3.6);
  S(17470, -5682.7, { ...P, st: 3, H: 9.4, wall: 0xd9dad6, rt: 0, par: 0.5, sets: ['wg3'], fh: 3, y0: 1.2, gap: 0.3, soc: 0x9a9b98, socH: 0.8 }, undefined, 4); S(17473.7, -5668.7, { ...P, st: 1, H: 4.4, wall: 0xe8e7e1, rt: 0, par: 0.3, sets: [], soc: 0xa7a59d, socH: 0.4 }, undefined, 4, undefined, undefined, 4);
  S(17088, -5059, null); S(17528, -5546, null);
  // šport
  S(16679.7, -4974.4, { ...P, st: 1, H: 10, wall: 0xe9e6dc, rt: 2, roofC: 0x9aa3a6, roofL: L.corrugated, pitch: 9, sets: ['in1'], shop: ['gbg'], y0: 5.8, gap: 1.8, soc: 0x2f5f9a, socH: 1.4 }, 'vhal', 4, [16664, -4992.6], 4.4, 30);
  // Veča: obchodné stredisko z tmavého trapézového plechu, kultúrny dom
  S(18112.5, -4434.3, { ...P, st: 1, H: 7.8, wall: 0x4d5557, wl: L.corrugated, rt: 0, par: 0.7, sets: [], shop: ['gbg'], y0: 0.2, gap: 6, soc: 0x3a4042, socH: 0.5, dirt: 0.05 }, 'testo', 4, [18073.9, -4446.7], 4.7, 40);
  S(18585, -4012.2, { ...P, st: 2, H: 7.6, wall: 0xf1ecdc, rt: 0, par: 0.6, sets: ['wg3', 'w2b'], fh: 3.4, y0: 1.2, gap: 1, soc: 0x8a5a46, socH: 1 }, 'vkdv', 4, [18599.3, -4004.4], 5.2, 14);
  // služby: polícia, hasiči, stanica polície vo Veči
  S(16175, -6025, null, 'policia', 4, undefined, 5.2, 40); S(16185, -5807, null, 'hasici', 4, undefined, 4.8, 40); S(18115, -4398, null);
  S(16361.3, -6179.2, null, 'vbuf', 4, [16363.9, -6172.6], 3.4);
  S(17277.4, -5826.3, null, 'vvla', undefined, undefined, 2.72);
  // predajne pri čerpacích staniciach: presklené dvere smerom k stojanom
  const PS: Style = { ...P, st: 1, wall: 0xefefea, rt: 0, par: 0.35, sets: ['wg3'], shop: ['gbg'], door: 'gstd', y0: 0.9, gap: 1.6, soc: 0x8a8d8e, socH: 0.3 };
  S(16588, -5100, { ...PS, H: 4.2 }, 'slovshop', 4, [16596.7, -5101.2], 3.24); S(17935, -4494, { ...PS, H: 3.9 }, undefined, 4, [17933.6, -4489]); S(16844, -6167, { ...PS, H: 4 }, undefined, 4, [16837.1, -6166.1]); S(18805, -3758, { ...PS, H: 4 }, undefined, 4, [18809.3, -3755.2]); S(18016, -4356, { ...PS, H: 4.5 }, 'slovshop', 4, [18011.1, -4360.9], 3.24);
  // dediny
  S(10592, -1981, null, 'vkaj', 4, undefined, 3.4, 16);
  // dom pod kostolom a prístavby, ktoré kreslia ručné stavby
  dusnoStyles(S, P); vahStyles(S, P);
}

/* ------------------------------------------------------------------ kaštieľ ------------------------------------------------------------------ */
/** rohy: západ, juh, východ, sever; na každom stojí okrúhla vežička */
const KR: Q[] = [[17414.5, -5634.8], [17439.6, -5660.4], [17474.0, -5633.3], [17446.9, -5598.7]], KD: Q[] = [[17428.6, -5634.8], [17440.4, -5647.1], [17459.6, -5631.9], [17446.5, -5615.2]];
function kastiel(k: K) {
  const b = own(17442, -5633); if (!b) return; const H = 7.5, W = 0xf1efe8, RF = 0xad5236, ST = 0xcfc6b2, u = k.u, N = 4; b.wallH = H; b.top = 13; b.type = 4;
  const O = flat(KR), I = flat(KD); b.wings = KR.map((p, i) => { const v = V(p, KR[(i + 1) % N]); return wing(v, 0, v.l, -10.2, 0); }) as any;
  k.walls(O, -0.1, H, L.plasterA, W, 240); k.walls(O, -0.1, 0.7, L.plasterOld, 0xc9c2b2, 205, 0.07); k.walls(O, H - 0.36, H, L.plasterB, 0xfaf8f2, 255, 0.16);
  { const q: number[] = []; for (let i = 6; i >= 0; i -= 2) q.push(I[i], I[i + 1]); k.walls(q, -0.1, H, L.plasterA, W, 215); }
  // štyri krídla so sedlovými strechami zrezanými do rohov
  const A = (p: Q, y: number) => [p[0] - k.ox, y, -p[1] - k.oz], ob = (i: number, d: number): Q => { const c = KR[i], m = KD[i], l = Math.hypot(c[0] - m[0], c[1] - m[1]); return [c[0] + ((c[0] - m[0]) / l) * d, c[1] + ((c[1] - m[1]) / l) * d]; }, ib = (i: number, d: number): Q => { const c = KR[i], m = KD[i], l = Math.hypot(c[0] - m[0], c[1] - m[1]); return [m[0] - ((c[0] - m[0]) / l) * d, m[1] - ((c[1] - m[1]) / l) * d]; };
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, v = V(KR[i], KR[j]), Ri = M2(KR[i], KD[i]), Rj = M2(KR[j], KD[j]), l = v.l; u.mat(L.tile, RF, 128); toward(u, [A(ob(i, 0.75), H - 0.1), A(ob(j, 0.75), H - 0.1), A(Rj, H + 4), A(Ri, H + 4)], [[0, 0], [l, 0], [l - 5, 6.6], [5, 6.6]], [v.nx, 1, v.nz]); u.mat(L.tile, RF, 128); toward(u, [A(ib(j, 0.6), H - 0.1), A(ib(i, 0.6), H - 0.1), A(Ri, H + 4), A(Rj, H + 4)], [[0, 0], [l - 10, 0], [l - 5, 6.6], [-5, 6.6]], [-v.nx, 1, -v.nz]); u.mat(L.tile, 0x9c4a30, 128); u.tube(A(Ri, H + 4.02), A(Rj, H + 4.02), 0.13, 0.13, 6, true); }
  // malé okná v kamenných rámoch: spodné štvorcové, horné vyššie
  const okno = (v: Fr, s: number, y: number, w: number, h: number, i: number) => { slab(k, v, s, y - 0.16, 0, w + 0.36, h + 0.32, 0.07, L.plasterA, ST); onWall(k, v, i % 3 ? FA.o1 : FA.o4, s, y, 0.09, w, h, 60); };
  KR.forEach((p, i) => { const v = V(p, KR[(i + 1) % N]), n = i % 2 ? 10 : 8; even(v.l, n, 3.4).forEach((s, q) => { if (i === 0 && Math.abs(s - v.l * 0.49) < 2.6) return; okno(v, s, 1.35, 0.9, 1.05, q + i); okno(v, s, 4.55, 1.0, 1.45, q + i + 1); }); });
  KD.forEach((p, i) => { const w = V(KD[(i + 1) % N], p); even(w.l, i % 2 ? 6 : 4, 1.2).forEach((s, q) => { okno(w, s, 1.3, 1, 1.3, q); okno(w, s, 4.5, 1, 1.4, q + 1); }); });
  // okrúhle nárožné vežičky s kužeľovou strechou
  for (const c of KR) { const x = c[0], z = -c[1]; k.lathe(x, z, [[2.75, -0.1], [2.62, 0.8], [2.55, H + 0.5]], 18, L.plasterA, W, 0, 128); k.lathe(x, z, [[2.55, H + 0.35], [2.85, H + 0.5], [2.85, H + 0.62], [1.5, H + 2.5], [0.05, H + 4.4]], 18, L.tile, RF); k.lathe(x, z, [[0.05, H + 4.3], [0.2, H + 4.55], [0.05, H + 4.9], [0.02, H + 5.8]], 8, L.flat, 0x6d6a62, 0, 70); rails.push([x, z, 1, 0, 2, H / 2, 2]); const m = [(KR[0][0] + KR[2][0]) / 2, -(KR[1][1] + KR[3][1]) / 2], a = Math.atan2(z - m[1], x - m[0]); for (const d of [-0.75, 0, 0.75]) for (const y of [1.6, 4.8]) { const X = Math.cos(a + d), Z = Math.sin(a + d); k.box(x + X * 2.58, y, z + Z * 2.58, 0.75, 1.05, 0.08, L.plasterA, ST, -Z, X); k.cell(FA.o4, x + X * 2.6, y + 0.1, z + Z * 2.6, X, Z, 0.55, 0.85, 50); } }
  // komíny
  for (const [i, t] of [[0, 0.24], [0, 0.72], [1, 0.3], [2, 0.35], [2, 0.7], [3, 0.2], [3, 0.55], [3, 0.8]]) { const j = (i + 1) % N, p = M2(M2(KR[i], KD[i]), M2(KR[j], KD[j]), t), v = V(KR[i], KR[j]); k.box(p[0] + v.nx * 0.8, H + 2.6, -p[1] + v.nz * 0.8, 1, 2.6, 0.7, L.brick, 0xa85a3e, v.ux, v.uz); k.box(p[0] + v.nx * 0.8, H + 5.2, -p[1] + v.nz * 0.8, 1.2, 0.16, 0.9, L.concrete, 0xb9b2a2, v.ux, v.uz); }
  // brána v juhozápadnom krídle: portál, vrata, štít so strieškou, most cez bývalú priekopu
  { const v = V(KR[0], KR[1]), s = v.l * 0.49, f = frame(v, s - 3.1, 0.25, s + 3.1, 0.25); slab(k, v, s, -0.1, 0, 6.2, H + 1.5, 0.25, L.plasterA, W); slab(k, v, s, 0, 0.25, 4, 4.6, 0.12, L.plasterB, 0xc9bea6); onWall(k, v, LM.kdoor, s, 0.05, 0.4, 2.7, 3.9, 60); for (const e of [-1, 1]) okno(f, 3.1 + e * 1.5, 5, 0.9, 1.4, 1); okno(f, 3.1, 5, 0.9, 1.4, 2); const c = v.p(s, -2.6), r = 4.3; k.lathe(c[0], c[1], [[r, H + 1.4], [0.05, H + 5.4]], 4, L.tile, RF, Math.atan2(v.uz, v.ux) + Math.PI / 4); k.walls(rect(v, s - 3.1, s + 3.1, -5.6, 0.25), H - 0.4, H + 1.42, L.plasterA, W, 230); onWall(k, v, SG.vkas, s, 4.62, 0.4, 3.1, 0.52, 60); void f;
    apron([FP(v, s - 1.9, 0.2), FP(v, s + 1.9, 0.2), FP(v, s + 1.9, 8), FP(v, s - 1.9, 8)], 7, 0x9c968a, 0.05); for (const e of [-2, 2]) { const q = v.p(s + e, 4.3); k.box(q[0], 0, q[1], 0.35, 0.9, 7, L.stone, 0xbdb4a0, v.ux, v.uz); rails.push([q[0], q[1], v.nx, v.nz, 3.5, 0.45, 0.18, 1]); } const p = v.p(s, 1); for (const e of [-1.9, 1.9]) { const g = v.p(s + e, 0.7); poiLights.push({ x: g[0], y: 3.2, z: g[1], c: 0xffdca8, r: 10 }); } SPOT.vkas = v.p(s, 5.5) as Q; void p; }
  { const R = I.slice(); u.mat(L.pavers, 0x8f8c84, 128); u.poly(R.map((q, i) => q - (i % 2 ? k.oz : k.ox)), 0.05, []); }
}

/* ------------------------------------------------------------------ prírodné kino pri kaštieli ------------------------------------------------------------------ */
/** predná hrana javiska od severozápadu na juhovýchod, o > 0 je k divákom; výška javiska a posledného radu */
export const KINO = V([17499.6, -5635.4], [17509.4, -5647.7]), KINO_Y = 0.8, KINO_H = 1.2;
/** pozdĺžne okraje oboch blokov lavíc, vždy bod vpredu a vzadu: od kaštieľa k ulici */
const HL: [Q, Q][] = [[[17494.1, -5646.7], [17475.1, -5662]], [[17499, -5652.4], [17480.2, -5667.8]], [[17500.3, -5653.8], [17481.5, -5669.7]], [[17506.4, -5659.6], [17490.6, -5677.9]]];
/** celé hľadisko: vpredu pri kaštieli, vzadu pri kaštieli, vzadu pri ulici, vpredu pri ulici */
const HP: Q[] = [[17493.1, -5645.7], [17473.8, -5661.4], [17490.3, -5678.9], [17507.1, -5660.4]];
/** výška hľadiska: rovina, ktorá stúpa od javiska dozadu */
export const kinoH = (x: number, z: number) => 0.09 + Math.max(0, Math.min(1, ((x - 17500.1) * -0.771 + (z - 5653.2) * 0.637) / 25.6)) * (KINO_H - 0.09);
function kino(k: K) {
  const b = own(17516, -5633), u = k.u, v = KINO, WH = 0xf1f0ea; gone(17512.4, -5664.4, 4); if (!b) return;
  const P0: Q = [17507, -5629], PC: Q = [17515.8, -5634.15], P4: Q = [17519, -5642.3], oblk = Array.from({ length: 11 }, (_, i): Q => { const t = i / 10, a = (1 - t) * (1 - t), c = 2 * t * (1 - t), d = t * t; return [P0[0] * a + PC[0] * c + P4[0] * d, P0[1] * a + PC[1] * c + P4[1] * d]; });
  const S: Q[] = [[17499.6, -5635.4], [17509.4, -5647.7], [17513.3, -5649], ...[...oblk].reverse()];
  // zem: dlažba medzi javiskom a lavicami, pod hľadiskom nerastie tráva
  apron(cw([[17496.2, -5633.4], [17499.6, -5635.4], [17509.4, -5647.7], [17513.3, -5649], [17514.6, -5652], [17515.5, -5661.8], [17511, -5661.8], [17507.4, -5660.4], [17493.1, -5645.7], [17492.3, -5637.5], [17489.4, -5631], [17485.4, -5625.4], [17487.4, -5622.6], [17491.6, -5627]]), 7, 0x8d8981, 0.055);
  apron(cw([...S]), 7, 0x9c978d, 0.03); { const O: Q[] = [[17493.1, -5645.7], [17472.6, -5659.8], [17473.8, -5661.4], [17490.3, -5678.9], [17492, -5677.6], [17507.1, -5660.4]]; apron(cw(O), 7, 0x8f8a80, 0.02); }
  for (const [x, y, R] of [[17508, -5638, 13], [17498, -5656, 10], [17488, -5665, 11]]) thin(x, y, R);
  // javisko: dláždená doska na kamennom sokli, po stranách schodíky
  k.walls(flat(S), -0.05, KINO_Y, L.stone, 0xa39d91, 225); k.walls(flat(S), KINO_Y - 0.13, KINO_Y + 0.005, L.concrete, 0xc6c3ba, 240, 0.06); lid(k, flat(S), KINO_Y + 0.006, L.pavers, 0x96948d);
  const T = new GeoBuf(256), V3 = (q: Q, y: number) => T.v(q[0], y, -q[1], 0, 1, 0, 0, 0), QU = (a: Q, ay: number, c: Q, cy: number, d: Q, dy: number, e: Q, ey: number) => { const i = V3(a, ay), j = V3(c, cy), m = V3(d, dy), n = V3(e, ey); T.t(i, j, m); T.t(i, m, n); };
  for (let i = 1; i + 1 < S.length; i++) { const a = V3(S[0], KINO_Y), c = V3(S[i], KINO_Y), d = V3(S[i + 1], KINO_Y); T.t(a, c, d); } S.forEach((a, i) => { const c = S[(i + 1) % S.length]; QU(a, -0.05, c, -0.05, c, KINO_Y, a, KINO_Y); });
  for (const s of [2, v.l - 2]) for (let i = 0; i < 3; i++) { const h = 0.6 - i * 0.2, p = v.p(s, 0.17 + i * 0.34); k.box(p[0], 0, p[1], 2.2, h, 0.34, L.concrete, 0xb4b0a6, v.ux, v.uz); rails.push([p[0], p[1], v.ux, v.uz, 1.1, h / 2, 0.17, 1]); }
  // premietacia stena do oblúka s čiernym pásom dolu, vzadu rebrá a prístavba so zázemím
  const zad = oblk.map((q, i): Q => { const a = oblk[Math.max(0, i - 1)], c = oblk[Math.min(10, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [q[0] - ((c[1] - a[1]) / l) * 0.5, q[1] + ((c[0] - a[0]) / l) * 0.5]; }), W = [...oblk, ...[...zad].reverse()], H = 8.6;
  k.walls(flat(W), 0, H, L.plasterA, WH, 240); k.walls(flat(W), KINO_Y, KINO_Y + 0.95, L.plasterA, 0x262421, 230, 0.025); k.walls(flat(W), H - 0.12, H + 0.03, L.flat, 0xaeb3b5, 240, 0.05); lid(k, flat(W), H + 0.03, L.flat, 0xaeb3b5);
  for (let i = 0; i < 10; i++) { const e = V(oblk[i], oblk[i + 1]), p = e.p(e.l / 2, -0.25); rails.push([p[0], p[1], e.ux, e.uz, e.l / 2 + 0.05, H / 2, 0.25]); }
  { const R: Q[] = [...oblk.map((q, i) => M2(q, zad[i], 0.6)), [17523.3, -5634.7], [17513.5, -5624.7]], e = V(R[11], R[12]), g = V(R[10], R[11]); k.walls(flat(R), -0.1, 3.9, L.plasterA, 0xeeede6, 230); k.walls(flat(R), 3.72, 3.98, L.flat, 0x76828d, 240, 0.14); lid(k, flat(R), 3.98, L.corrugated, 0x7f8c98); b.wallH = 3.9; b.top = 9; b.type = 4; b.wings = [wing(e, 0.2, e.l - 0.4, -7, 0)] as any;
    for (const i of [2, 4, 6, 8]) { const f = V(oblk[i - 1], oblk[i + 1]), p = f.p(f.l / 2, -0.75); k.box(p[0], 3.9, p[1], 0.42, H - 4.3, 0.5, L.plasterA, 0xe4e3dc, f.ux, f.uz); }
    slab(k, g, 2.4, 0, 0, 1.1, 2.15, 0.05, L.flat, 0x4a5157); slab(k, g, 2.4, 2.35, 0, 1.6, 0.07, 0.7, L.flat, 0x76828d); for (const s of [3, 7, 11]) { slab(k, e, s, 1.7, 0, 1.1, 0.8, 0.04, L.flat, 0xf4f4f0); slab(k, e, s, 1.76, 0.03, 0.96, 0.68, 0.03, L.flat, 0x2b3338, 30, 60); } }
  // biele brány po oboch stranách javiska: tri stĺpy a preklad
  for (const [n, o] of [[V(P0, S[0]), 0], [V(S[2], P4), 1]] as [Fr, number][]) { const at = (s: number) => (o ? n.l - s : s), m = n.p(at(2.75), -0.6); for (const s of [0.6, 2.75, 4.9]) { const p = n.p(at(s), -0.6); k.box(p[0], KINO_Y, p[1], 0.85, 4.9, 0.95, L.plasterA, WH, n.ux, n.uz); k.box(p[0], KINO_Y, p[1], 0.95, 0.5, 1.1, L.plasterA, 0xd9d7cf, n.ux, n.uz); rails.push([p[0], p[1], n.ux, n.uz, 0.45, 2.45, 0.5, 0, KINO_Y]); } k.box(m[0], KINO_Y + 4.75, m[1], 5.3, 0.55, 1.05, L.plasterA, WH, n.ux, n.uz); const q = n.p(at(4.9), -1.15); k.box(q[0], KINO_Y + 4.9, q[1], 0.45, 0.34, 0.16, L.flat, 0x3a4044, n.ux, n.uz); poiLights.push({ x: q[0], y: 5.4, z: q[1], c: 0xfff0d4, r: 15 }); }
  // hľadisko: šikmá plocha, dva bloky lavíc, medzi nimi ulička
  const G = (q: Q, y = kinoH(q[0], -q[1])) => [q[0] - k.ox, y, -q[1] - k.oz], pole = (a: Q, c: Q, d: Q, e: Q, l: number, col: number, dy = 0) => { u.mat(l, col, 128); const w = Math.hypot(c[0] - a[0], c[1] - a[1]), h = Math.hypot(e[0] - a[0], e[1] - a[1]); toward(u, [a, c, d, e].map((q) => G(q, kinoH(q[0], -q[1]) + dy)), [[0, 0], [w, 0], [w, h], [0, h]], [0, 1, 0]); };
  pole(HP[0], HP[1], HP[2], HP[3], L.concreteOld, 0xa8a59b); pole(HL[0][0], HL[0][1], HL[1][1], HL[1][0], L.pavers, 0x94685c, 0.012); pole(HL[2][0], HL[2][1], HL[3][1], HL[3][0], L.gravel, 0x857d6c, 0.012); QU(HP[0], kinoH(HP[0][0], -HP[0][1]), HP[1], KINO_H, HP[2], KINO_H, HP[3], kinoH(HP[3][0], -HP[3][1]));
  // zadný múrik a trávnaté svahy po bokoch
  { const e = V(HP[1], HP[2]), p = e.p(e.l / 2, -0.12); k.box(p[0], 0, p[1], e.l, KINO_H + 0.12, 0.24, L.concreteOld, 0xa19c90, e.ux, e.uz); rails.push([p[0], p[1], e.ux, e.uz, e.l / 2, KINO_H / 2 + 0.06, 0.14, 1]); QU(HP[1], -0.05, HP[2], -0.05, HP[2], KINO_H, HP[1], KINO_H); for (let s = 0.2; s < e.l; s += 2.2) { const q = e.p(s, -0.12); k.box(q[0], KINO_H + 0.1, q[1], 0.05, 0.85, 0.05, L.flat, 0x8c9396, e.ux, e.uz); } for (const y of [0.5, 0.93]) k.box(p[0], KINO_H + y, p[1], e.l, 0.045, 0.045, L.flat, 0x8c9396, e.ux, e.uz); }
  for (const [a, c, x, y] of [[HP[0], HP[1], 17472.7, -5660], [HP[3], HP[2], 17491.8, -5680.3]] as [Q, Q, number, number][]) { const d: Q = [x, y]; u.mat(L.grass, 0x7d8f4e, 128); toward(u, [G(a), G(c), G(d, -0.02), G(a, -0.02)], [[0, 0], [25, 0], [25, 2], [0, 0.1]], [0, 1, 0]); QU(a, kinoH(a[0], -a[1]), c, KINO_H, d, -0.02, a, -0.02); }
  for (const [i, col] of [[0, 0x7c4336], [2, 0x57412f]]) for (let j = 0; j < 24; j++) { const t = (j + 0.8) / 24.6, e = V(M2(HL[i][0], HL[i][1], t), M2(HL[i + 1][0], HL[i + 1][1], t)), y = kinoH(e.x, e.z), n = Math.max(3, Math.round(e.l / 2.4)); for (const o of [-0.1, 0.1]) { const p = e.p(e.l / 2, o); k.box(p[0], y + 0.42, p[1], e.l - 0.1, 0.05, 0.17, L.planksH, (j * 7 + i) % 5 ? col : col + 0x0a0806, e.ux, e.uz); } for (let q = 0; q <= n; q++) { const p = e.p(0.2 + ((e.l - 0.4) * q) / n); k.box(p[0], y - 0.05, p[1], 0.07, 0.47, 0.34, L.flat, 0x3b3f40, e.ux, e.uz, 63, 90); } rails.push([e.x, e.z, e.ux, e.uz, e.l / 2 - 0.05, 0.24, 0.18, 1, y]); }
  SOLIDS.push([17500, 5650, T]); const Sz = flat(S), Hz = flat(HP); town.tops.push({ x: 17498, z: 5654, r: 29, f: (x, z) => (pointInRing(x, z, Sz) ? KINO_Y : pointInRing(x, z, Hz) ? kinoH(x, z) : -10) });
  // pokladnička: pultová strecha k ulici, dva plagáty, dvere od javiska
  { const f = V([17512.25, -5666.47], [17514.43, -5664.03]), l = f.l, D = 2.7, w = frame(f, l, -D, 0, -D), A = (s: number, o: number, y: number) => P3(k, f, s, o, y), hr = 2.35, hf = 3.1, st = (p: number[][], uv: number[][], ref: number[]) => { u.mat(L.plasterA, 0xf0efe9, 128); toward(u, p, uv, ref); };
    st([A(0, 0, 0), A(l, 0, 0), A(l, 0, hf), A(0, 0, hf)], [[0, 0], [l, 0], [l, hf], [0, hf]], [f.nx, 0, f.nz]); st([A(0, -D, 0), A(l, -D, 0), A(l, -D, hr), A(0, -D, hr)], [[0, 0], [l, 0], [l, hr], [0, hr]], [-f.nx, 0, -f.nz]); for (const [s, d] of [[0, -1], [l, 1]]) st([A(s, 0, 0), A(s, -D, 0), A(s, -D, hr), A(s, 0, hf)], [[0, 0], [D, 0], [D, hr], [0, hf]], [f.ux * d, 0, f.uz * d]);
    for (const [d, r] of [[0.1, 1], [0, -1]]) { u.mat(r > 0 ? L.corrugated : L.flat, r > 0 ? 0x5f6a74 : 0xb9bcba, 128); toward(u, [A(-0.25, 0.5, 3.24 + d), A(l + 0.25, 0.5, 3.24 + d), A(l + 0.25, -D - 0.2, 2.3 + d), A(-0.25, -D - 0.2, 2.3 + d)], [[0, 0], [l, 0], [l, D], [0, D]], [0, r, 0]); } slab(k, f, l / 2, 3.22, 0.48, l + 0.5, 0.16, 0.05, L.flat, 0x6b7378); for (const [s, d] of [[-0.25, -1], [l + 0.25, 1]]) { u.mat(L.flat, 0x6b7378, 128); toward(u, [A(s, 0.5, 3.22), A(s, -D - 0.2, 2.28), A(s, -D - 0.2, 2.42), A(s, 0.5, 3.36)], [[0, 0], [1, 0], [1, 1], [0, 1]], [f.ux * d, 0, f.uz * d]); }
    for (const [s, c, e] of [[0.95, 0xdfe7ee, 0x2f6fb5], [2.3, 0xd8d6cc, 0x3f9a63]]) { slab(k, f, s, 1.05, 0, 0.86, 0.98, 0.05, L.flat, 0x565d61); slab(k, f, s, 1.12, 0.04, 0.72, 0.84, 0.02, L.flat, c); slab(k, f, s, 1.5, 0.05, 0.5, 0.3, 0.02, L.flat, e); }
    slab(k, w, 0.85, 0, 0, 0.92, 2.02, 0.05, L.flat, 0x2f3539); slab(k, w, 2.3, 1.1, 0, 0.8, 0.7, 0.05, L.flat, 0x565d61); slab(k, w, 2.3, 1.16, 0.04, 0.68, 0.58, 0.03, L.flat, 0x20282d, 30, 60); const c = f.p(l / 2, -D / 2); rails.push([c[0], c[1], f.ux, f.uz, l / 2, 1.5, D / 2]); SPOT.vkin = f.p(l / 2, 1.6) as Q;
    // informačná tabuľa s programom
    const t = V([17505.9, -5668.7], [17507.6, -5667]); for (const s of [0, t.l]) slab(k, t, s, 0, -0.03, 0.07, 2.35, 0.07, L.flat, 0xe9eae6); slab(k, t, t.l / 2, 0.95, -0.02, t.l, 1.3, 0.05, L.flat, 0xf2f2ee); [[0.35, 0xb5483a], [0.95, 0xe7e2cf], [1.55, 0x3a7fb0], [2.05, 0x4c4a55]].forEach(([s, c], i) => slab(k, t, s, 1.12 + (i % 2) * 0.12, 0.03, 0.42, 0.82, 0.02, L.flat, c)); onWall(k, t, SG.samf, t.l / 2, 2.02, 0.05, 1.5, 0.28, 60); rails.push([t.x, t.z, t.ux, t.uz, t.l / 2, 1.15, 0.06]); }
  // múrik so zábradlím a živý plot nad chodníkom Školskej
  { const e = V([17491.2, -5685], [17505.4, -5668.9]), p = e.p(e.l / 2); k.box(p[0], 0, p[1], e.l, 0.5, 0.36, L.stone, 0x9a9385, e.ux, e.uz); rails.push([p[0], p[1], e.ux, e.uz, e.l / 2, 0.68, 0.18, 1]); for (let s = 0.1; s < e.l; s += 2.1) { const q = e.p(s); k.box(q[0], 0.5, q[1], 0.05, 0.85, 0.05, L.flat, 0x8c9396, e.ux, e.uz); } for (const y of [0.95, 1.32]) k.box(p[0], y, p[1], e.l, 0.045, 0.045, L.flat, 0x8c9396, e.ux, e.uz); hedges([FP(e, 1.5, -1.3), FP(e, e.l - 1, -1.3)], 0.95, 0.9); }
  // okienko premietacej kabíny
  { const c = bat(17473.7, -5668.7), e = V([17473.83, -5663.64], [17478.64, -5669.48]); if (c) for (const s of [2.4, 5.2]) { slab(k, frame(e, e.l, 0, 0, 0), s, 3.1, 0, 0.8, 0.6, 0.05, L.flat, 0x4a5157); slab(k, frame(e, e.l, 0, 0, 0), s, 3.16, 0.04, 0.66, 0.48, 0.03, L.flat, 0x1b2126, 30, 60); } }
  // topole medzi javiskom a ulicou
  for (const [x, y, h] of [[17513.6, -5653.2, 17], [17517.6, -5650.4, 19], [17520.4, -5647.6, 18], [17523.4, -5645, 19.5], [17526.6, -5642.2, 17.5]]) { const c = town.at(x, -y); c.trees = c.trees.filter((t) => Math.hypot(t.x - x, t.z + y) > 2); c.trees.push({ x, z: -y, r: 1.9, h, L: 74, ex: 0.12, br: 0.95, rg: 0.86, sp: 6 } as any); }
  for (const s of [1.5, 5.5]) { const p = V([17486.6, -5624], [17493.6, -5633]).p(s, 0.2); bin(u, p[0] - k.ox, p[1] - k.oz, 0.7, 0.7, 0x9a6b3a); } SPOT.vamf = v.p(v.l / 2, 6) as Q; SPOT.vamj = v.p(v.l / 2, -5) as Q;
}

/** biely vežiak pri kaštieli má navrchu lamelovú korunu s presahujúcou strechou */
function koruna(k: K) {
  const b = bat(17495, -5543); if (!b) return; const R = Array.from(b.ring), y = 38.7, n = R.length / 2; k.walls(R, y, y + 2.5, L.corrugated, 0x7d868b, 200, -0.7);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = V([R[i * 2], -R[i * 2 + 1]], [R[j * 2], -R[j * 2 + 1]]); if (e.l < 1.5) continue; const m = Math.max(1, Math.round(e.l / 1.1)); for (let q = 0; q <= m; q++) { const p = e.p((e.l * q) / m, -0.45); k.box(p[0], y, p[1], 0.16, 2.5, 0.5, L.plasterA, 0xf2f2ee, e.ux, e.uz, 51); } }
  k.walls(R, y + 2.5, y + 3, L.plasterA, 0xf4f4f0, 240, 0.55); lid(k, R, y + 3, L.concreteStain, 0xb9b8b2);
}

/* ------------------------------------------------------------------ kostol sv. Margity a námestie ------------------------------------------------------------------ */
function margita(k: K) {
  const b = own(17392, -5714); if (!b) return; const v = V([17374.4, -5718], [17383.6, -5728.6]), B = v.l, M = B / 2, H = 11.4, W = 0xefdba4, C = 0xf8efd6, RF = 0x84918b, ST = 0xb9b1a0, D = 36, u = k.u; b.type = 5; b.wallH = H; b.top = 31; b.wings = [wing(v, 0, B, -D, 0), wing(v, 1.2, B, -46, -D), wing(v, B, B + 4, -46, -37)] as any;
  const blk = (R: number[], h: number) => { k.walls(R, -0.1, h, L.plasterA, W, 238); k.walls(R, -0.1, 1, L.stone, ST, 205, 0.07); k.walls(R, h - 0.6, h, L.plasterB, C, 255, 0.24); };
  blk(rect(v, 0, B, -D, 0), H); roof(k, frame(v, M, 0, M, -D), 0, D, -M, M, H, 4.4, 5, 0, 0.45, RF, L.corrugated, undefined, 0x6a746f);
  blk(rect(v, 1.2, B, -46, -D), H); roof(k, frame(v, (B + 1.2) / 2, -D + 1, (B + 1.2) / 2, -46), 0, 11, -(B - 1.2) / 2, (B - 1.2) / 2, H, 4.1, 0, 4.6, 0.45, RF, L.corrugated, undefined, 0x6a746f);
  { const R = rect(v, B, B + 4, -46, -37); blk(R, 5.4); roof(k, frame(v, B + 4, -37, B + 4, -46), 0, 9, 0, 4.2, 5.4, 1.5, 2, 2, 0.35, RF, L.corrugated, undefined, 0x6a746f); }
  // bočné steny: pilastre a okná s polkruhom
  for (const f of [frame(v, 0, -D, 0, 0), frame(v, B, 0, B, -D)]) for (let i = 0; i < 6; i++) { slab(k, f, 0.6 + i * 6.95, 1, 0, 1, H - 1.6, 0.13, L.plasterA, C); if (i < 5) { onWall(k, f, LM.garom, 4.05 + i * 6.95, 4.4, 0, 1.8, 4, 90); slab(k, f, 4.05 + i * 6.95, 4.2, 0, 2.2, 0.18, 0.2, L.plasterB, C); } }
  // priečelie: štyri vysoké pilastre, rímsa s atikou, dvere, polkruhové okno, schody
  for (const s of [0.9, 3.4, B - 3.4, B - 0.9]) { slab(k, v, s, 1, 0, 1.15, H - 1.9, 0.22, L.plasterA, C); slab(k, v, s, H - 1.1, 0, 1.4, 0.35, 0.32, L.plasterB, C); slab(k, v, s, 0, 0, 1.45, 1, 0.32, L.stone, ST); }
  slab(k, v, M, H - 0.6, 0, B + 0.5, 0.75, 0.42, L.plasterB, C); slab(k, v, M, H + 0.15, 0, B + 0.1, 1.1, 0.25, L.plasterA, W); slab(k, v, M, H + 1.25, 0, B + 0.4, 0.22, 0.4, L.plasterB, C);
  slab(k, v, M, 0.6, 0, 3.4, 4.6, 0.2, L.plasterB, 0xcfc6b0); slab(k, v, M, 5.2, 0, 3.9, 0.35, 0.45, L.plasterB, 0xcfc6b0); onWall(k, v, LM.kdoor, M, 0.65, 0.21, 2.3, 4.2, 70); onWall(k, v, LM.garom, M, 6.2, 0.02, 2, 3.2, 110);
  for (let i = 0; i < 4; i++) { const p = v.p(M, 1.3 + i * 0.45); k.box(p[0], 0, p[1], 7.2 + i * 0.9, 0.6 - i * 0.15, 2.6 + i * 0.9 - i * 0.9, L.stone, ST, v.ux, v.uz); } { const p = v.p(M, 1.9); rails.push([p[0], p[1], v.ux, v.uz, 3.9, 0.12, 1.9, 1]); }
  // veža nad priečelím: ozvučnice, hodiny, nízka kupola s lucernou
  { const c = v.p(M, -2.75), T = 5.5, Y = 24, sq = (d: number) => k.ringOf(c[0], c[1], T + d, T + d, v.ux, v.uz); k.walls(sq(0), H - 1, Y, L.plasterA, W, 245); for (const y of [H + 1.2, 17.6]) k.walls(sq(0), y, y + 0.4, L.plasterB, C, 255, 0.2); k.walls(sq(0), Y - 0.6, Y, L.plasterB, C, 255, 0.4); lid(k, sq(0.8), Y, L.flat, RF);
    for (const [q, z] of [[v.nx, v.nz], [v.ux, v.uz], [-v.ux, -v.uz], [-v.nx, -v.nz]]) { const X = c[0] + (q * T) / 2, Z = c[1] + (z * T) / 2, f = V([X - z * 2.75, -(Z + q * 2.75)], [X + z * 2.75, -(Z - q * 2.75)]); for (const s of [0.45, T - 0.45]) slab(k, f, s, H + 1.6, 0, 0.8, Y - H - 2.2, 0.11, L.plasterA, C); onWall(k, f, LM.belfry, T / 2, 18.6, 0.02, 1.7, 3.5, 0); onWall(k, f, LM.gkclk, T / 2, 14.6, 0.04, 2, 2, 190); }
    k.lathe(c[0], c[1], [[3.4, Y], [3.3, Y + 0.5], [2.9, Y + 1.5], [2.1, Y + 2.5], [1.1, Y + 3.1]], 16, L.flat, RF, 0, 90); k.lathe(c[0], c[1], [[0.85, Y + 3], [0.8, Y + 4.7], [1.05, Y + 4.8], [0.9, Y + 5.2], [0.35, Y + 5.8], [0.05, Y + 6.3]], 12, L.flat, 0x74817b, 0, 90); k.lathe(c[0], c[1], [[0.05, Y + 6.2], [0.24, Y + 6.5], [0.05, Y + 6.8]], 8, L.flat, 0xcfa64a, 0, 40); k.cross(c[0], Y + 6.7, c[1], 1.3, v.ux, v.uz); }
  { const p = v.p(M, 8); poiLights.push({ x: p[0], y: 4.5, z: p[1], c: 0xffe0b0, r: 16 }); } SPOT.vkos = v.p(M, 9) as Q; void u;
}
/** Trojičný stĺp: podstavec so sochami, stĺp so súsoším, kovaná ohrádka */
export const TROJ: Q = [17352.6, 5745.2];
function trojica(k: K) {
  const [x, z] = TROJ, ux = 0.74, uz = 0.67, S = 0xefece3, u = k.u, at = (a: number, c: number): Q => [x + ux * a - uz * c, z + uz * a + ux * c]; thin(x, -z, 11);
  k.box(x, 0, z, 6.8, 0.14, 6.8, L.pavers, 0xb5ada0, ux, uz); for (const [w, y, h] of [[4.6, 0.14, 0.3], [3.8, 0.44, 0.3], [3, 0.74, 0.3], [2.1, 1.04, 1.5], [2.4, 2.54, 0.2], [1.7, 2.74, 1.5], [2, 4.24, 0.22]]) k.box(x, y, z, w, h, w, L.plasterA, S, ux, uz);
  // štyri sochy na nárožiach a vysoký stĺp
  const socha = (X: number, Z: number, y: number, h: number) => { k.lathe(X, Z, [[0.27 * h, y], [0.2 * h, y + 0.1 * h], [0.24 * h, y + 0.32 * h], [0.17 * h, y + 0.55 * h], [0.21 * h, y + 0.7 * h], [0.08 * h, y + 0.82 * h], [0.1 * h, y + 0.9 * h], [0.02, y + h]], 9, L.plasterA, S); };
  for (const [a, c] of [[-1.15, -1.15], [1.15, -1.15], [1.15, 1.15], [-1.15, 1.15]]) { const p = at(a, c); k.box(p[0], 1.04, p[1], 0.72, 1.4, 0.72, L.plasterA, S, ux, uz); socha(p[0], p[1], 2.44, 1.75); }
  k.lathe(x, z, [[0.72, 4.46], [0.5, 4.7], [0.44, 5], [0.37, 10], [0.5, 10.1], [0.62, 10.6], [0.7, 10.7], [0.7, 10.85]], 14, L.plasterA, S); socha(x - 0.28, z, 10.8, 1.3); socha(x + 0.28, z, 10.8, 1.3); k.lathe(x, z, [[0.45, 11.6], [0.55, 11.9], [0.3, 12.4], [0.05, 12.6]], 10, L.plasterA, S); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; u.mat(L.flat, 0xd6b04a, 50); u.tube([x - k.ox, 12.9, z - k.oz], [x + Math.cos(a) * 0.55 * ux - k.ox, 12.9 + Math.sin(a) * 0.55, z + Math.cos(a) * 0.55 * uz - k.oz], 0.035, 0.015, 4); }
  // ohrádka
  const P: [number, number][] = [[-3.2, -3.2], [3.2, -3.2], [3.2, 3.2], [-3.2, 3.2]]; P.forEach((p, i) => { const q = P[(i + 1) % 4], a = at(...p), b = at(...q), l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (const y of [0.3, 0.95]) k.box(c[0], y, c[1], l, 0.05, 0.05, L.flat, 0xf2f2ee, dx, dz); for (let s = 0; s <= l; s += 0.2) k.box(a[0] + dx * s, 0.14, a[1] + dz * s, 0.03, s % 1.6 < 0.1 ? 1.25 : 1, 0.03, L.flat, 0xf2f2ee, dx, dz, 51); k.box(a[0], 0.1, a[1], 0.3, 1.2, 0.3, L.plasterA, S, dx, dz); rails.push([c[0], c[1], dx, dz, l / 2, 0.6, 0.08, 1]); }); rails.push([x, z, ux, uz, 1.6, 3, 1.6]);
  // lavičky a guľové lampy okolo
  for (const [a, c, q] of [[-6, 3, 0], [6.5, 6, 1]] as number[][]) { const p = at(a, c); bench(u, p[0] - k.ox, p[1] - k.oz, q ? ux : -uz, q ? uz : ux); } SPOT.vtro = at(0, 6.5);
}

/* ------------------------------------------------------------------ dom kultúry ------------------------------------------------------------------ */
function kultura(k: K) {
  const b = own(17088, -5367); if (!b) return; const v = V([17074.4, -5401.9], [17105.3, -5369.5]), l = v.l, D = 44.4, H = 11, G = 0xb2b8ba, DK = 0x23282d, w = frame(v, l, 0, l, -D), n = frame(v, l, -D, 0, -D), s0 = frame(v, 0, -D, 0, 0); b.wallH = H; b.top = 13; b.type = 4; b.wings = [wing(v, 0, l, -D, 0)] as any;
  const R = rect(v, 0, l, -D, 0); blok(k, R, -0.1, H, L.plasterA, G, 0.9, 0xcfc4ae, 0xc9cdce); blok(k, rect(v, 12, 38, -40, -14), H, H + 2.6, L.plasterA, 0xa7acad, 0.4, 0x6a747b); for (const f of [v, w, n, s0]) for (let s = 2.2; s < f.l; s += 2.2) if (f !== v || s < 11) slab(k, f, s, 0.5, -0.02, 0.05, H + 0.4, 0.04, L.flat, 0x8f9698); k.walls(R, -0.1, 0.5, L.stone, 0x77797a, 210, 0.05);
  // priečelie: vľavo plná stena s nápisom, inak dva pásy tmavého skla
  for (const [y, h] of [[0.9, 3.9], [6, 3.4]]) { slab(k, v, 28.2, y, 0.02, l - 11.4, h, 0.1, L.flat, DK, 63, 40); for (let i = 0; i < 14; i++) onWall(k, v, LM.gbg, 12.6 + i * 2.37, y + 0.16, 0.13, 2.2, h - 0.34, 140); for (let i = 0; i <= 14; i++) slab(k, v, 11.42 + i * 2.37, y, 0.1, 0.1, h, 0.12, L.flat, 0x4a5055); }
  onWall(k, v, SG.vdk, 5.6, 7.1, 0.03, 8.6, 1.35, 150); for (const s of [1.5, 9.8]) slab(k, v, s, 0.5, 0, 0.12, H - 0.6, 0.04, L.flat, 0x8c9192);
  // vstup vpravo: strieška, schody, presklené dvere
  { const s = l - 6.4; slab(k, v, s, 4, 0, 7.4, 0.45, 3.6, L.flat, 0x8f9596); for (const e of [-3.3, 3.3]) { const p = v.p(s + e, 3.2); k.box(p[0], 0, p[1], 0.24, 4, 0.24, L.flat, 0x5b6164, v.ux, v.uz); rails.push([p[0], p[1], v.ux, v.uz, 0.14, 2, 0.14]); } for (const e of [-1.6, 1.6]) onWall(k, v, LM.gstd, s + e, 0.3, 0.16, 2.9, 3.2, 200); for (let i = 0; i < 2; i++) slab(k, v, s, 0, 0, 8.4 + i, 0.3 - i * 0.15, 2.4 + i * 0.5, L.stone, 0xbab5aa); const p = v.p(s, 2); poiLights.push({ x: p[0], y: 3.7, z: p[1], c: 0xfff0d2, r: 14 }); SPOT.vdk = v.p(s, 7) as Q; }
  for (const f of [w, n, s0]) for (const y of [1.2, 4.7, 8.1]) for (const s of even(f.l, 12, 2)) onWall(k, f, FA.wg3, s, y, 0.02, 2.4, 1.45, 60);
  // dlažba, lavičky, kvetináče
  apron([FP(v, -3, 0.2), FP(v, l + 4, 0.2), FP(v, l + 4, 17), FP(v, -3, 17)], 7, 0xc9c2b2, 0.045); for (const s of [6, 16, 26]) { const p = v.p(s, 8); kvety(k, p[0], p[1], 3.2, 1.6, [0xd8324a, 0xf2b42a, 0xf6f3ee], v.ux, v.uz, 0.45); rails.push([p[0], p[1], v.ux, v.uz, 1.6, 0.25, 0.8, 1]); const q = v.p(s + 3.4, 8); bench(k.u, q[0] - k.ox, q[1] - k.oz, v.ux, v.uz); } for (const s of [1, 20, 40]) gula(k, ...FP(v, s, 13));
}

/* ------------------------------------------------------------------ železničná a autobusová stanica ------------------------------------------------------------------ */
/** priečelie do ulice: s od východného konca na západ, o k autobusovej stanici */
export const VST = V([16362.9, -6208], [16294, -6177.6]);
function stanica(k: K) {
  const b = own(16327, -6196); if (!b) return; const v = VST, W = 0xd6deee, B = 0x86a5dc, GU = 0x3f70c8, RF = 0x8a5a48, SED = 0x8c9499, o0 = -8.7, u = k.u; b.type = 4; b.wallH = 5; b.top = 12;
  const blk = (a: number, c: number, p: number, q: number, h: number) => { const R = rect(v, a, c, p, q); k.walls(R, -0.1, h, L.plasterA, W, 238); k.walls(R, -0.1, 0.8, L.plasterA, B, 215, 0.06); k.walls(R, h - 0.35, h, L.plasterA, B, 255, 0.07); };
  b.wings = [wing(v, 1, 21.5, o0, 0.4), wing(v, 22.3, 55.5, o0, 3.6), wing(v, 56, 73.5, o0, 0.4)] as any;
  // dva sivé prízemné sklady na koncoch, tri diely výpravnej budovy
  blk(1, 21.5, o0, 0.4, 4.2); blk(56, 73.5, o0, 0.4, 4.2); for (const [a, c] of [[1, 21.5], [56, 73.5]]) roof(k, v, a, c, o0, 0.4, 4.2, 1.1, 0, 0, 0.5, SED, L.corrugated, [L.plasterA, W], GU);
  blk(22.3, 30, o0, 3.4, 4.4); blk(44, 55.5, o0, 3.4, 4.4); blk(30, 44, o0, 3.4, 8.3); blk(33, 41, 3.4, 4.4, 8.3); blk(33, 41, o0 - 0.9, o0, 8.3);
  for (const [a, c, h, r] of [[22.3, 30.2, 4.4, 2.6], [43.8, 55.5, 4.4, 2.6], [30, 44, 8.3, 3]]) roof(k, v, a, c, o0, 3.4, h, r, 0, 0, 0.55, RF, L.tile, [L.plasterA, W], GU); { const c = frame(v, 37, 4.4, 37, o0 - 0.9); roof(k, c, 0, c.l, -4, 4, 8.3, 3, 0, 0, 0.55, RF, L.tile, [L.plasterA, W], GU); }
  // modré pilastre a oblúčiky nad oknami
  const F: [Fr, number][] = [[v, 1], [frame(v, 73.5, o0, 1, o0), -1]];
  for (const [f, d] of F) {
    const S = (s: number) => (d > 0 ? s : 73.5 - s), O = d > 0 ? 3.4 : 0, X = d > 0 ? 4.4 : 0.9, ok = (s: number, y: number, o: number, w = 1.25, h = 2) => { onWall(k, f, LM.gstw, S(s), y, o + 0.02, w, h, 90); slab(k, f, S(s), y + h, o, w + 0.5, 0.28, 0.1, L.plasterA, B); slab(k, f, S(s), y - 0.14, o, w + 0.3, 0.12, 0.14, L.plasterA, B); };
    for (const s of [24.3, 27.8, 46.4, 49.8, 53.3]) ok(s, 1, O); for (const s of [31.6, 42.5]) { ok(s, 1, O); ok(s, 5.1, O); } for (const s of [34.7, 37, 39.3]) ok(s, 5.1, X, 1.15); onWall(k, f, LM.gsto, S(37), 8.9, X + 0.03, 1.2, 1.2, 60); for (const s of [35, 39]) onWall(k, f, LM.gstd, S(s), 0.05, X + 0.03, 2.5, 3, 190);
    for (const [s, o, h] of [[22.6, O, 4], [29.7, O, 8], [44.3, O, 8], [55.2, O, 4], [33.3, X, 8], [40.7, X, 8]] as number[][]) slab(k, f, S(s), 0.8, o, 0.7, h - 0.85, 0.12, L.plasterA, B); for (const s of [4, 8, 12, 16, 60, 64, 68, 71.5]) onWall(k, f, FA.wg3, S(s), 2.3, d > 0 ? 0.42 : 0.02, 1.8, 1, 60); onWall(k, f, SG.vsta, S(37), 3.45, X + 0.2, 4.6, 0.95, 220); slab(k, f, S(37), 3.4, X, 4.8, 1.05, 0.18, L.flat, 0x1b4f9a);
  }
  apron([FP(v, 21.8, o0 - 0.1), FP(v, 21.8, o0 - 5.4), FP(v, 56.2, o0 - 5.4), FP(v, 56.2, o0 - 0.1)], 4, 0x97938b, 0.058); // dlažba od výpravnej budovy po prvú koľaj; pred skladmi je tráva
  // prístrešok na nástupišti, lavičky, hodiny, kvetináče pred budovou
  { const f = F[1][0], R = rect(f, 18, 51.2, 0.9, 5.4); k.walls(R, 3.5, 3.75, L.flat, GU, 240); lid(k, R, 3.75, L.corrugated, 0x9aa6ac); lid(k, R, 3.5, L.flat, 0xe8ebec, false); for (let s = 20; s < 51; s += 6) { const p = f.p(s, 4.9); k.box(p[0], 0, p[1], 0.16, 3.5, 0.16, L.flat, GU, f.ux, f.uz); rails.push([p[0], p[1], 1, 0, 0.1, 1.7, 0.1]); const q = f.p(s + 3, 2.8); if (s < 48) poiLights.push({ x: q[0], y: 3.1, z: q[1], c: 0xfff0d2, r: 11 }); } for (const s of [22.5, 29, 42, 48]) { const p = f.p(s, 1.6); bench(u, p[0] - k.ox, p[1] - k.oz, f.ux, f.uz); } const p = f.p(36.5, 5.2); for (const q of [1, -1]) k.cell(LM.clock, p[0] + f.nx * 0.12 * q, 2.6, p[1] + f.nz * 0.12 * q, f.nx * q, f.nz * q, 0.8, 0.8, 170); SPOT.vper = f.p(36.5, 4) as Q; }
  for (const s of [25, 30.5, 43.5, 48, 53]) { const p = v.p(s, 5.6); k.lathe(p[0], p[1], [[0.42, 0], [0.62, 0.85], [0.66, 0.95], [0.56, 0.95], [0.5, 0.8]], 12, L.concrete, 0x7d7a76); k.lathe(p[0], p[1], [[0.55, 0.85], [0.7, 1.2], [0.5, 1.7], [0.05, 1.9]], 9, L.bark, 0x4f7a35); rails.push([p[0], p[1], 1, 0, 0.5, 0.5, 0.5, 1]); }
  { const p = v.p(37, 6); poiLights.push({ x: p[0], y: 3.4, z: p[1], c: 0xffe8c4, r: 14 }); } SPOT.vsta = v.p(37, 9) as Q;
}
/** tri nástupištia: dva konce osi a šírka; druhé číslo strechy: na ktorej strane je vyššia */
const NAS: [Q, Q, number, number][] = [[[16293.1, -6121.9], [16329.7, -6137.9], 5.3, 1], [[16286.8, -6136.8], [16323.1, -6152.5], 3.7, -1], [[16280.9, -6150.8], [16318.9, -6167.3], 2.9, -1]];
function autobusova(k: K) {
  const u = k.u, W = 0xb98a56, DK = 0x24282b, F: { v: Fr; w: number }[] = []; apron([[16287, -6112.5], [16277, -6158], [16321, -6177], [16326, -6165], [16340, -6135.5]].reverse() as Q[], 0, 0x74736f, 0.016);
  NAS.forEach(([a, b, w, hi], n) => {
    const v = V(a, b), l = v.l; F.push({ v, w }); k.walls(rect(v, 0, l, -w / 2, w / 2), -0.1, 0.15, L.concrete, 0xc4c1b8, 200); lid(k, rect(v, 0, l, -w / 2, w / 2), 0.15, L.pavers, 0xa9a39a);
    // strecha: jeden dlhý sklon s dreveným podhľadom, západný koniec vybieha do hrotu
    const e = w / 2 + 1.5, y = (s: number, o: number) => 3.75 + ((o * hi) / e + 1) * 0.55 + Math.max(0, 5 - s) * 0.12, C = (s: number, o: number, d = 0) => { const p = v.p(s, o); return [p[0] - k.ox, y(s, o) + d, p[1] - k.oz]; }, top = [C(-1, -e, 0.3), C(-4.5, e * hi * 0.6, 0.3), C(-1, e, 0.3), C(l + 1, e, 0.3), C(l + 1, -e, 0.3)], bot = [C(-1, -e), C(-4.5, e * hi * 0.6), C(-1, e), C(l + 1, e), C(l + 1, -e)], uv = [[0, 0], [-3, e], [0, 2 * e], [l, 2 * e], [l, 0]];
    u.mat(L.corrugated, 0x3a3f42, 120); toward(u, top, uv, [0, 1, 0]); u.mat(L.planksH, W, 128); toward(u, bot, uv.map(([p, q]) => [q, p]), [0, -1, 0]); for (let i = 0; i < 5; i++) { const j = (i + 1) % 5, m = [(bot[i][0] + bot[j][0]) / 2 + k.ox - v.x, 0, (bot[i][2] + bot[j][2]) / 2 + k.oz - v.z]; u.mat(L.flat, DK, 90); toward(u, [bot[i], bot[j], top[j], top[i]], [[0, 0], [3, 0], [3, 0.3], [0, 0.3]], m); }
    // čierne oceľové stĺpy do tvaru Y na tehlovej pätke, lavičky a čísla nástupíšť
    for (let i = 0, s = 2.4; s < l - 1; s += (l - 4.8) / 7, i++) { const p = v.p(s, 0), T = (o: number, h: number, d = 0) => { const q = v.p(s + d, o); return [q[0] - k.ox, h, q[1] - k.oz]; }; k.box(p[0], 0.15, p[1], 0.62, 0.55, 0.62, L.brick, 0x8a5a48, v.ux, v.uz); k.box(p[0], 0.7, p[1], 0.3, 1.75, 0.3, L.flat, DK, v.ux, v.uz, 63, 80); u.mat(L.flat, DK, 80); for (const o of [-1, 1]) u.tube(T(0, 2.35), T(o * (w / 2 + 0.6), y(s, o * (w / 2 + 0.6))), 0.15, 0.1, 6); for (const d of [-1, 1]) u.tube(T(0, 2.35), T(0, y(s, 0), d * 1.7), 0.12, 0.08, 6); rails.push([p[0], p[1], v.ux, v.uz, 0.31, 1.6, 0.31]); if (i % 2 === 1) { const q = v.p(s + 2.3, w > 3 ? -0.6 : 0); bench(u, q[0] - k.ox, q[1] - k.oz, v.ux, v.uz); } if (i % 3 === 0) { const q = v.p(s + 1.3, 0); poiLights.push({ x: q[0], y: 3.5, z: q[1], c: 0xffedcf, r: 11 }); } }
    { const p = v.p(1, 0.7); k.box(p[0], 0.15, p[1], 0.08, 2.7, 0.08, L.flat, 0x5b6468, v.ux, v.uz); k.box(p[0], 2.1, p[1], 0.05, 0.62, 0.62, L.flat, 0x1b5fae, v.ux, v.uz); const c = SG['vn' + (n + 1)]; for (const q of [1, -1]) k.cell(c, p[0] - v.ux * 0.01 * q, 2.12, p[1] - v.uz * 0.01 * q, v.ux * q, v.uz * q, 0.58, 0.58, 200); }
    { const p = v.p(l - 1.4, 0); bin(u, p[0] - k.ox, p[1] - k.oz, v.ux, v.uz, 0x3a4a3f); } rails.push([v.x, v.z, v.ux, v.uz, l / 2, 0.075, w / 2, 1]);
  });
  town.tops.push({ x: 16305, z: 6144, r: 34, f: (x, z) => { for (const { v, w } of F) { const dx = x - v.x, dz = z - v.z; if (Math.abs(dx * v.ux + dz * v.uz) < v.l / 2 && Math.abs(dx * v.nx + dz * v.nz) < w / 2 + 0.05) return 0.15; } return -10; } }); { const v = F[2].v; SPOT.vaut = v.p(v.l / 2, -3.4) as Q; }
}

/* ------------------------------------------------------------------ kostoly vo Veči ------------------------------------------------------------------ */
/** oválny betónový kostol s vysokou stenou a tenkým krížom */
function oval(k: K) {
  const b = own(18342, -4488); if (!b) return; const X = 18344.4, Z = 4490.4, A = 15.4, B = 13.1, W = 0xd0cfc8, H = 8.6, u = k.u, N = 40, E = (d: number) => Array.from({ length: N }, (_, i) => { const t = -(i / N) * Math.PI * 2; return [X + Math.cos(t) * (A + d), Z + Math.sin(t) * (B + d)]; }).flat(); b.type = 5; b.wallH = H; b.top = 21; const e = V([18330, -4490.4], [18358, -4490.4]);
  b.wings = [wing(e, 1, e.l - 1, -8, 8), wing(e, 6, e.l - 6, -12, 12), wing(V([18326, -4482], [18341, -4482]), 0, 15, -3, 9)] as any;
  k.walls(E(0), -0.1, H, L.plasterA, W, 232); k.walls(E(0), H - 0.5, H + 0.5, L.plasterA, 0xdedcd4, 255, 0.14); lid(k, E(0), H, L.concreteStain, 0xd9d5c9); k.walls(E(0), -0.1, 0.5, L.stone, 0x9b978e, 200, 0.05);
  // presklený pás na streche a pásové okná po obvode
  { const f = V([18329.8, -4493.5], [18350.5, -4493.5]); k.box(18340, H, 4492, 20.6, 0.55, 3.8, L.flat, 0x8fb2c6, 1, 0, 63, 30); void f; for (let x = 18331; x < 18350; x += 1.6) k.box(x, H + 0.5, 4492, 0.1, 0.12, 3.9, L.flat, 0xeceae2); }
  for (let i = 0; i < N; i++) { if (i % 5 > 2) continue; const t = -((i + 0.5) / N) * Math.PI * 2, x = X + Math.cos(t) * A, z = Z + Math.sin(t) * B, nl = Math.hypot(Math.cos(t) / A, Math.sin(t) / B), nx = Math.cos(t) / A / nl, nz = Math.sin(t) / B / nl; k.cell(FA.wg3, x, 5.7, z, nx, nz, 2.1, 1.1, 110); }
  // nižšia predsadená časť s predĺžením k veži
  { const R = flat([[18323.8, -4486], [18327.6, -4478], [18335.1, -4468.5], [18338.9, -4470], [18345.5, -4477.3], [18352, -4479.5], [18338, -4488]].reverse() as Q[]); k.walls(R, -0.1, 5.4, L.plasterA, W, 228); lid(k, R, 5.4, L.concreteStain, 0xcfcabd); k.walls(R, 5, 5.7, L.plasterA, 0xdedcd4, 255, 0.1); }
  { const v = V([18332.6, -4465.2], [18337.4, -4469.6]), p = v.p(v.l / 2, -0.9); k.box(p[0], -0.1, p[1], v.l, 15.6, 1.5, L.plasterA, W, v.ux, v.uz); rails.push([p[0], p[1], v.ux, v.uz, v.l / 2, 7, 0.75]); const c = 0x6f7475; k.box(p[0], 15.5, p[1], 0.12, 5.4, 0.12, L.flat, c, v.ux, v.uz); k.box(p[0], 19, p[1], 2.7, 0.12, 0.12, L.flat, c, v.ux, v.uz); }
  // vchod zo severovýchodu, drevený kríž pri plote
  { const v = V([18361.5, -4494.6], [18357.6, -4483.2]); slab(k, v, v.l / 2, 3, -1.2, 6, 0.35, 4, L.concrete, 0xdedcd4); for (const s of [v.l / 2 - 1.4, v.l / 2 + 1.4]) onWall(k, v, LM.gstd, s, 0.05, -0.5, 2.6, 2.9, 170); const p = v.p(v.l / 2, 3.4); poiLights.push({ x: p[0], y: 3, z: p[1], c: 0xffe8c4, r: 12 }); apron([FP(v, -2, -1), FP(v, v.l + 2, -1), FP(v, v.l + 4, 9), FP(v, -3, 9)], 7, 0xbdb7aa, 0.045); const q = v.p(v.l + 5, 4); k.box(q[0], 0, q[1], 0.26, 4.2, 0.26, L.woodV, 0x4a3423, v.ux, v.uz); k.box(q[0], 2.9, q[1], 1.7, 0.24, 0.24, L.woodV, 0x4a3423, v.ux, v.uz); rails.push([q[0], q[1], 1, 0, 0.16, 2, 0.16]); SPOT.vova = v.p(v.l / 2, 8) as Q; } void u;
}
interface Ded { at: Q; f: [Q, Q]; D: number; H: number; rh: number; wall: number; trim: number; rf: number; rl?: number; /** veža: stred pozdĺž priečelia, hĺbka, šírka, výška múru */ v: [number, number, number, number]; /** strecha veže: ihlan, cibuľa, nízka */ t: 'ihla' | 'cibula' | 'nizka'; tc: number; ap?: number; id: string; prie?: number; okna?: number }
/** jednoloďový kostol: priečelie od ľavého rohu k pravému, loď dozadu, veža, záver */
const dedinsky = (d: Ded) => (k: K) => {
  const b = own(...d.at); if (!b) return; const v = V(...d.f), B = v.l, M = B / 2, H = d.H, u = k.u, [vs, vo, T, Y] = d.v, rl = d.rl ?? L.tile; b.type = 5; b.wallH = H; b.top = Y + 8; const W: any[] = [wing(v, 0, B, -d.D, 0)]; if (vo + T / 2 > 0.3) W.push(wing(v, vs - T / 2, vs + T / 2, -0.2, vo + T / 2)); b.wings = W as any;
  const R = rect(v, 0, B, -d.D, 0); k.walls(R, -0.1, H, L.plasterA, d.wall, 235); k.walls(R, -0.1, 0.8, L.stone, 0xb3a994, 205, 0.06); k.walls(R, H - 0.45, H, L.plasterB, d.trim, 255, 0.2); if (d.prie !== undefined) { stena(k, v, 0, B, 0.03, 0.8, H - 0.45, L.plasterA, d.prie); const G: Q[] = [[0, H - 0.1], [B, H - 0.1], [M, H + d.rh + 0.2]]; u.mat(L.plasterA, d.prie, 128); toward(u, G.map(([s, y]) => P3(k, v, s, 0.2, y)), G, [v.nx, 0, v.nz]); }
  roof(k, frame(v, M, 0, M, -d.D), 0, d.D, -M, M, H, d.rh, 0, d.ap ? 0 : 3, 0.4, d.rf, rl, [L.plasterA, d.wall], 0x6d5a4c);
  if (d.ap) { const c = v.p(M, -d.D), r = d.ap, a0 = Math.atan2(-v.nz, -v.nx), P: number[] = []; for (let i = 0; i <= 8; i++) { const a = a0 - Math.PI / 2 + (i / 8) * Math.PI; P.push(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r); } const Z = P.length / 2; let ar = 0; for (let i = 0; i < Z; i++) { const j = (i + 1) % Z; ar += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; } const q: number[] = []; if (ar > 0) for (let i = Z - 1; i >= 0; i--) q.push(P[i * 2], P[i * 2 + 1]); else q.push(...P); k.walls(q, -0.1, H - 0.3, L.plasterA, d.wall, 230); const top = [c[0] - k.ox, H + d.rh * 0.8, c[1] - k.oz]; for (let i = 0; i + 1 < Z; i++) { u.mat(rl, d.rf, 128); const g = (e: number) => [c[0] + (P[e * 2] - c[0]) * 1.08 - k.ox, H - 0.4, c[1] + (P[e * 2 + 1] - c[1]) * 1.08 - k.oz]; toward(u, [g(i), g(i + 1), top], [[0, 0], [1.4, 0], [0.7, r]], [P[i * 2] - c[0], 2, P[i * 2 + 1] - c[1]]); } }
  const no = d.okna ?? Math.max(2, Math.round(d.D / 5.4)); for (const f of [frame(v, 0, -d.D, 0, 0), frame(v, B, 0, B, -d.D)]) for (const s of even(d.D, no, 1.6)) { onWall(k, f, LM.garom, s, H * 0.36, 0.01, 1.2, H * 0.42, 80); slab(k, f, s, H * 0.36 - 0.16, 0, 1.5, 0.14, 0.14, L.plasterB, d.trim); }
  // veža
  const c = v.p(vs, vo), sq = (e: number) => k.ringOf(c[0], c[1], T + e, T + e, v.ux, v.uz), y0 = vo + T / 2 > 0 ? -0.1 : H - 0.5; k.walls(sq(0), y0, Y, L.plasterA, d.prie ?? d.wall, 242); if (y0 < 0) k.walls(sq(0), -0.1, 0.8, L.stone, 0xb3a994, 205, 0.06); for (const y of [H + 0.2, Y - 0.4]) k.walls(sq(0), y, y + 0.35, L.plasterB, d.trim, 255, 0.18); lid(k, sq(0.36), Y, L.flat, d.tc);
  for (const [q, z] of [[v.nx, v.nz], [v.ux, v.uz], [-v.ux, -v.uz], [-v.nx, -v.nz]]) { const x = c[0] + (q * T) / 2, w = c[1] + (z * T) / 2; k.cell(LM.belfry, x, Y - T * 0.98, w, q, z, T * 0.34, T * 0.68, 0); if (Y - H > 6.5) k.cell(LM.gkclk, x, Y - T * 1.55, w, q, z, T * 0.34, T * 0.34, 170); }
  const r = T * 0.7, an = Math.atan2(v.uz, v.ux) + Math.PI / 4; if (d.t === 'ihla') { k.lathe(c[0], c[1], [[r + 0.25, Y], [r * 0.62, Y + 1.5], [r * 0.42, Y + 3.4], [0.05, Y + 8.6]], 8, L.flat, d.tc, an - Math.PI / 8, 90); k.cross(c[0], Y + 8.4, c[1], 1.1, v.ux, v.uz); } else if (d.t === 'cibula') { k.lathe(c[0], c[1], [[r + 0.15, Y], [r * 0.95, Y + 0.6], [r * 1.02, Y + 1.3], [r * 0.7, Y + 2.3], [r * 0.32, Y + 3], [r * 0.3, Y + 3.7], [r * 0.42, Y + 4.1], [r * 0.2, Y + 4.8], [0.05, Y + 6]], 12, L.flat, d.tc, 0, 90); k.cross(c[0], Y + 5.9, c[1], 1.1, v.ux, v.uz); } else { k.lathe(c[0], c[1], [[r + 0.25, Y], [0.05, Y + 2.6]], 4, L.tile, d.tc, an); k.cross(c[0], Y + 2.4, c[1], 1.1, v.ux, v.uz); }
  const fo = vo + T / 2 > 0 ? vo + T / 2 : 0; onWall(k, v, LM.kdoor, vs, 0.1, fo + 0.03, 1.7, 3, 40); slab(k, v, vs, 0, fo, 2.8, 0.14, 1, L.stone, 0xb9b1a0); if (Math.abs(vs - M) < 1) for (const s of [M - B * 0.33, M + B * 0.33]) onWall(k, v, LM.garom, s, H * 0.4, d.prie !== undefined ? 0.05 : 0.02, 0.9, H * 0.36, 60); { const p = v.p(vs, fo + 4); poiLights.push({ x: p[0], y: 3.6, z: p[1], c: 0xffe0b0, r: 12 }); } SPOT[d.id] = v.p(vs, fo + 6) as Q;
};
/** krížové rameno a záver kostola sv. Rodiny */
function rodina(k: K) { const RF = 0xc8452f, W = 0xf4f3ee, u = k.u, v = V([18595.6, -3888.2], [18599.0, -3893.2]); void u; for (const [a, b, D] of [[[18595.7, -3888.2], [18599.1, -3893.1], 8.4], [[18612.2, -3883.8], [18608.8, -3878.9], 8.4]] as [Q, Q, number][]) { const f = V(a, b); k.walls(rect(f, 0, f.l, -D, 0), -0.1, 6.4, L.plasterA, W, 235); k.walls(rect(f, 0, f.l, -D, 0), 6, 6.4, L.plasterB, 0xffffff, 255, 0.18); roof(k, frame(f, f.l / 2, 0, f.l / 2, -D), 0, D, -f.l / 2, f.l / 2, 6.4, 3.2, 2.6, 0, 0.4, RF, L.tile, undefined, 0x8b3a2c); onWall(k, f, LM.garom, f.l / 2, 2.4, 0.01, 1.3, 2.9, 80); const p = f.p(f.l / 2, -D / 2); rails.push([p[0], p[1], f.ux, f.uz, f.l / 2, 3.2, D / 2]); } void v; }

/* ------------------------------------------------------------------ štadión ------------------------------------------------------------------ */
/** krytá tribúna: päť radov sedačiek obrátených na západ k ihrisku */
function tribuna(k: K) {
  const b = own(17782, -4266); if (!b) return; const v = V([17768.3, -4225.3], [17789.5, -4309.3]), l = v.l, u = k.u, C = 0xb3b0a6; void u; const w = v.nx < 0 ? 1 : -1; b.wallH = 0.01; b.top = 8; b.wings = [] as any; const O = (o: number) => o * w;
  // o rastie od zadnej steny k ihrisku
  const f = w > 0 ? v : frame(v, l, 0, 0, 0), B = (s: number, o: number, y: number, W: number, h: number, d: number, la: number, c: number, fc = 63, ro = 128) => { const p = f.p(s, o); k.box(p[0], y, p[1], W, h, d, la, c, f.ux, f.uz, fc, ro); }; void O;
  for (let i = 0; i < 5; i++) { B(l / 2, -6.2 + i * 1.05, 0, l, 2.5 - i * 0.42, 1.06, L.concrete, C); for (let s = 1.4; s < l - 1; s += 0.62) { if (Math.abs(((s + 7) % 21) - 10.5) > 9.7) continue; B(s, -6.3 + i * 1.05, 2.5 - i * 0.42, 0.46, 0.08, 0.42, L.flat, (i + Math.floor(s / 21)) % 2 ? 0x1f5fb0 : 0xf2c52e, 63, 70); B(s, -6.52 + i * 1.05, 2.56 - i * 0.42, 0.46, 0.4, 0.06, L.flat, (i + Math.floor(s / 21)) % 2 ? 0x1f5fb0 : 0xf2c52e, 63, 70); } }
  B(l / 2, -6.9, 0, l, 6.4, 0.22, L.corrugated, 0x8f9aa0); for (const s of [0.1, l - 0.1]) B(s, -4, 0, 0.2, 5.6, 5.8, L.corrugated, 0x8f9aa0); for (let s = 3; s < l; s += 9.3) { B(s, -6.6, 0, 0.26, 6.6, 0.26, L.flat, 0x4a545a); const p = f.p(s, -6.6), q = f.p(s, 0.4); k.u.mat(L.flat, 0x4a545a, 90); k.u.tube([p[0] - k.ox, 6.5, p[1] - k.oz], [q[0] - k.ox, 7.3, q[1] - k.oz], 0.14, 0.1, 6); }
  { const A = (s: number, o: number, y: number) => { const p = f.p(s, o); return [p[0] - k.ox, y, p[1] - k.oz]; }; for (const [d, r] of [[0.12, 1], [0, -1]] as const) { k.u.mat(L.corrugated, r > 0 ? 0xa9b4b8 : 0xc9cfd0, 128); toward(k.u, [A(-0.4, -7.2, 6.6 + d), A(l + 0.4, -7.2, 6.6 + d), A(l + 0.4, 0.8, 7.4 + d), A(-0.4, 0.8, 7.4 + d)], [[0, 0], [l, 0], [l, 8], [0, 8]], [0, r, 0]); } B(l / 2, 0.8, 7.2, l + 0.8, 0.45, 0.1, L.flat, 0x1f5fb0); }
  onWall(k, frame(f, 0, 0.86, l, 0.86), SG.vsta2, l / 2, 7.24, 0, 7, 0.4, 120); { const p = f.p(l / 2, -4.4); rails.push([p[0], p[1], f.ux, f.uz, l / 2, 1.1, 1.9]); const q = f.p(l / 2, -6.9); rails.push([q[0], q[1], f.ux, f.uz, l / 2, 3, 0.15]); }
  for (const s of [l * 0.2, l * 0.8]) { const p = f.p(s, 0); poiLights.push({ x: p[0], y: 6.8, z: p[1], c: 0xf4f7ff, r: 16 }); } SPOT.vsta2 = f.p(l / 2, 5) as Q;
}

export function salaMarks(at: At) {
  at(17442, -5633, kastiel); at(17500, -5650, kino); at(17495, -5543, koruna); at(17392, -5714, margita); at(17352, -5745, trojica); at(17088, -5367, kultura); at(16327, -6196, stanica); at(16305, -6144, autobusova); at(18342, -4488, oval); at(17782, -4266, tribuna);
  at(18609, -3893, dedinsky({ at: [18609, -3893], f: [[18609.6, -3902.2], [18617.4, -3897.1]], D: 24, H: 7.2, rh: 4.2, wall: 0xf4f3ee, trim: 0xffffff, rf: 0xc8452f, v: [4.65, -0.4, 3.6, 16.5], t: 'ihla', tc: 0xc23a28, id: 'vrod', okna: 3 })); at(18605, -3886, rodina);
  at(16121, -3632, dedinsky({ at: [16121, -3632], f: [[16108.9, -3645.4], [16120.1, -3650.8]], D: 31, H: 7.6, rh: 4.4, wall: 0xefe6cc, trim: 0xf8f3e4, rf: 0xa9b1b3, rl: L.corrugated, v: [6.1, -2.3, 4.6, 17.5], t: 'cibula', tc: 0x4a5550, id: 'vdlh', prie: 0xb5644e, okna: 4 }));
  at(11271, -3385, dedinsky({ at: [11271, -3385], f: [[11258.4, -3387.4], [11264.6, -3396]], D: 21, H: 6.2, rh: 3.6, wall: 0xf4f0e2, trim: 0xe0cfa2, rf: 0xc9763e, v: [5.2, -1.7, 3.6, 13.2], t: 'cibula', tc: 0x6f7c78, ap: 4.6, id: 'vtop', okna: 4 }));
  at(10922, -1986, dedinsky({ at: [10921.9, -1985.9], f: [[10910.8, -1984.5], [10916, -1995.1]], D: 21.5, H: 6, rh: 5, wall: 0xf3ecd6, trim: 0xd8bf86, rf: 0xc76439, v: [5.9, -1.9, 3.8, 15], t: 'cibula', tc: 0x5a6a62, id: 'vkaj', okna: 3 }));
  at(10513, -1798, dedinsky({ at: [10513, -1798.5], f: [[10505.4, -1799.7], [10509.4, -1805.2]], D: 14.6, H: 5, rh: 3, wall: 0xf5f3ea, trim: 0xffffff, rf: 0xd8c08e, v: [3.4, -1.3, 2.9, 10.5], t: 'ihla', tc: 0x8a4a38, id: 'vevk', okna: 3 }));
  // čerpacie stanice: strecha presne nad skutočným pôdorysom, meno vymyslené
  const SK = ['gskeb', 0xffd21f, 0xc8161d] as const, OR = ['orlik', 0xf0f1ee, 0x1b4fa3] as const, SL = ['slovnuft', 0xf0ae26, 0x3c4956] as const, OH = ['sohm', 0x1f3fa0, 0x8fe04a] as const;
  /** pod strieškami na snímke zem nevidno: asfalt pokračuje z príjazdu */
  const pumpS = (gx: number, gy: number, x: number, y: number, a: Q, b: Q, w: number, n: number, zn: readonly [string, number, number], cen: Q, spoj?: number[], dvor: Q[][] = []) => { gone(gx, gy); at(x, y, (k) => { const e = V(b, a), G = 0.9; for (const r of [[FP(e, -G, -G), FP(e, e.l + G, -G), FP(e, e.l + G, w + G), FP(e, -G, w + G)], ...(spoj ? [spoj.reduce((A: Q[], v, i) => (i % 2 ? A : [...A, [v, spoj[i + 1]] as Q]), [])] : []), ...dvor] as Q[][]) apron(cw(r), 3, 0x8d8b87, 0.017); pumpa(a, b, w, n, ...zn, cen, spoj)(k); }); };
  pumpS(16829, -6171.1, 16822, -6171, [16817.9, -6167.9], [16826.5, -6179.8], 9.8, 2, OH, [16812.5, -6163.5], [16834.7, -6174.4, 16840, -6170.5, 16835.6, -6163.7, 16829.8, -6167.7]);
  pumpS(16102.8, -6747.8, 16102.8, -6747.8, [16098.3, -6745.5], [16100.6, -6752.4], 7, 1, OR, [16110.9, -6740.4]);
  pumpS(16608.9, -5102.7, 16609, -5103, [16596.2, -5104], [16620.6, -5109.2], 8, 3, SL, [16628, -5110], undefined, [[[16602.6, -5105], [16603.4, -5113.2], [16612, -5115.4], [16622.5, -5117.6], [16621, -5108]]]);
  pumpS(18817.5, -3746.4, 18819, -3744, [18830.5, -3750.3], [18816.6, -3730.8], 11.5, 3, OH, [18836, -3758], [18811, -3743.1, 18804.5, -3748.3, 18814.1, -3762, 18821.2, -3757]);
  pumpS(17928.7, -4480, 17929, -4477, [17920.9, -4485], [17939.8, -4478.4], 10, 3, SK, [17946, -4466], [17925.1, -4483.6, 17935.8, -4479.7, 17938.4, -4487.4, 17927.6, -4491.1], [[[17917, -4486], [17926.4, -4490.6], [17942.4, -4486], [17938.6, -4477], [17917, -4480]]]);
  pumpS(18006.2, -4369.2, 18006, -4371, [17996.8, -4367.8], [18007.8, -4380.6], 10.3, 2, SL, [17996, -4384], [18004.6, -4361.1, 18009.8, -4367.1, 18013.7, -4363.9, 18008.5, -4357.8]);
  dusnoMarks(at); vahMarks(at); parkMarks(at);
}
