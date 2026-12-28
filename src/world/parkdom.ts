import { L } from '../core/assets';
import { town } from '../core/data';
import { SG } from './facade';
import { FP, frame, lid, own, wing } from './galanta';
import { type Fr, flat, onWall, rect, slab } from './kosuty';
import { type K, poiLights } from './landmarks';
import { LM } from './lmatlas';
import { V } from './works';

/** Parkovací dom vo Veči, Fr. Kráľa 6A. Pôdorys je z OpenStreetMap, strecha z ortofota, sivomodré panely, oranžové zvislé lamely a previsnutá strecha podľa pohľadu z ulice. Súradnice [x, sever]. */
type Q = [number, number];
/** obrys: juhovýchodný roh, východný roh, schodisková veža, severný roh, západný roh, malý výstupok */
const R: Q[] = [[18143, -4645.4], [18157.3, -4618.2], [18152, -4615.4], [18153.4, -4612.8], [18147.6, -4609.7], [18146.2, -4612.3], [18125, -4601.2], [18110.8, -4628.2], [18116.1, -4631], [18114.7, -4633.6], [18120.5, -4636.7], [18121.9, -4634.1]];
/** výška strechy, na ktorej má stanovisko pani Kukátková, a výška schodiskovej veže */
export const PARK_H = 10.6, VEZA_H = 13.3;
const PAN = 0x9aa2b4, PRIZ = 0xb3b8c4, SKARA = 0x6f7688, LAM = 0xd9662b, RAM = 0xb04f1e, HRANA = 0x565b63, LEM = 0xc4c1b6;

/** zvislý pás oranžových lamiel */
function lamely(k: K, v: Fr, s: number, y0: number, y1: number, w = 1.15) {
  slab(k, v, s, y0, 0.02, w + 0.12, y1 - y0, 0.07, L.flat, RAM); const o = 0.12, a = v.p(s - w / 2, o), b = v.p(s + w / 2, o), A = [a[0] - k.ox, y0 + 0.05, a[1] - k.oz], B = [b[0] - k.ox, y0 + 0.05, b[1] - k.oz], C = [b[0] - k.ox, y1 - 0.05, b[1] - k.oz], D = [a[0] - k.ox, y1 - 0.05, a[1] - k.oz];
  /* vlnitý plech otočený o štvrť otáčky: drážky idú vodorovne ako lamely */ k.u.mat(L.corrugated, LAM, 150); k.u.quad(B, C, D, A, y0, 0, y1, w, [v.nx, 0, v.nz]);
}
/** panely so škárami: jedna vodorovná nad prízemím, jedna v polovici, zvislé po 2,4 m */
function panely(k: K, v: Fr, H: number) {
  slab(k, v, v.l / 2, 0, 0, v.l, 3.0, 0.02, L.plasterA, PRIZ); for (const y of [3.0, 6.7]) slab(k, v, v.l / 2, y, 0.005, v.l, 0.035, 0.022, L.flat, SKARA); const n = Math.max(1, Math.round(v.l / 2.4)); for (let i = 1; i < n; i++) slab(k, v, (i * v.l) / n, 0.1, 0.005, 0.03, H - 0.3, 0.022, L.flat, SKARA);
}
/** previsnutý okraj strechy pozdĺž jednej strany */
function okraj(k: K, v: Fr, H: number, von = 1.05, dnu = 1.0) { const w = von + dnu, o = (von - dnu) / 2, p = v.p(v.l / 2, o); k.box(p[0], H - 0.26, p[1], v.l + von * 2, 0.28, w, L.flat, HRANA, v.ux, v.uz); k.box(p[0], H + 0.02, p[1], v.l + von * 2 - 0.12, 0.05, w - 0.12, L.concrete, LEM, v.ux, v.uz); }

function dom(k: K) {
  const b = own(18134, -4623.2); if (!b) return; const H = PARK_H, S = (i: number, j: number) => V(R[i], R[j]); b.wallH = H; b.top = H + 0.3; b.type = 4; b.f = 5;
  const NE = S(5, 6), ZA = S(6, 7), JV = S(0, 1), JZ = S(11, 0), vz = S(3, 4); /* telesá: hlavný dom, výstupok na juhozápade, päta schodiskovej veže */ b.wings = [wing(NE, -4.6 - 6.5, NE.l, -30.5, 0), wing(S(9, 10), 0, S(9, 10).l, -3.2, 0), wing(vz, 0, vz.l, -4, 0)] as any;
  k.walls(flat(R), -0.1, H, L.plasterA, PAN, 235); lid(k, flat(R), H, L.concreteStain, 0xa9a391);
  /* na snímke sú na streche mláky a machy v pásoch */ for (const [s, o, a, c, f] of [[6, -7, 9, 1.6, 0x8d8769], [15, -11, 12, 2.1, 0x9a947d], [8, -17, 10, 1.4, 0x878060], [17, -22, 11, 1.8, 0x959078], [7, -25, 7, 1.2, 0x837f64]]) { const p = NE.p(s, o); k.box(p[0], H + 0.005, p[1], a, 0.012, c, L.concreteStain, f, NE.ux, NE.uz, 4); }
  for (const v of [NE, ZA, JV, JZ, S(7, 8), S(1, 2)]) panely(k, v, H); for (const v of [NE, ZA, JV, JZ, S(7, 8), S(9, 10), S(1, 2)]) okraj(k, v, H);
  for (const s of [2.3, 4.5, 7.8, 10.1, 13.6, 16]) lamely(k, NE, s, 3.1, H - 0.45); for (const c of [2.5, 9.2, 15.4, 21.6, 27.8]) for (const e of [-1.2, 1.2]) { lamely(k, ZA, c + e, 3.1, H - 0.45); lamely(k, JV, c + e, 3.1, H - 0.45); } for (const c of [3, 9.4, 15.8, 21.4]) for (const e of [-1.2, 1.2]) lamely(k, JZ, c + e, 0.5, H - 0.45);
  onWall(k, NE, SG.vpark, 20.3, 7.5, 0.04, 5.2, 0.74, 90); onWall(k, NE, SG.vparp, 21.4, 4.7, 0.04, 1.1, 1.3, 90);
  /* prízemie: výklady do ulice, k bytovke a dielne na juhovýchode */ for (const s of [3.4, 9.0, 14.8, 20.6]) onWall(k, NE, LM.gbg, s, 0.15, 0.05, 3.4, 2.45, 150); for (const s of [3.4, 9.4, 15.4]) onWall(k, ZA, LM.gbg, s, 0.15, 0.05, 3.2, 2.45, 90); for (const s of [6, 11, 16, 21]) { slab(k, JV, s, 0, 0.02, 3.3, 2.7, 0.05, L.corrugated, 0x5b626d); slab(k, JV, s, 2.7, 0.02, 3.5, 0.12, 0.1, L.flat, HRANA); }
  /* schodisková veža vystupuje z domu a je o poschodie vyššia */ { const T = rect(vz, 0, vz.l, -11, 0); k.walls(T, -0.1, VEZA_H, L.plasterA, PAN, 235); lid(k, T, VEZA_H, L.concreteStain, 0xaaa593); const E = [vz, V(FP(vz, vz.l, 0), FP(vz, vz.l, -11)), V(FP(vz, vz.l, -11), FP(vz, 0, -11)), V(FP(vz, 0, -11), FP(vz, 0, 0))]; for (const v of E) okraj(k, v, VEZA_H, 0.6, 0.6); for (const s of [1.7, 4.7]) lamely(k, vz, s, 0.5, VEZA_H - 0.5, 1.2); lamely(k, frame(vz, vz.l, 0, vz.l, -2.9), 1.5, 0.5, VEZA_H - 0.5, 1.2); lamely(k, frame(vz, 0, -2.9, 0, 0), 1.5, 3.1, VEZA_H - 0.5, 1.2); for (const y of [3, 6.7, 10.2]) slab(k, vz, vz.l / 2, y, 0.005, vz.l, 0.035, 0.022, L.flat, SKARA); }
  for (const s of [5, 18]) { const p = NE.p(s, 0.4); poiLights.push({ x: p[0], y: 3.4, z: p[1], c: 0xfff0d2, r: 11 }); } { const p = ZA.p(9, 0.4); poiLights.push({ x: p[0], y: 3.4, z: p[1], c: 0xfff0d2, r: 11 }); } /* nad výťahom na strechu */ poiLights.push({ x: 18112.8, y: 2.95, z: 4622.6, c: 0xffe2b0, r: 7 });
  /* po streche sa chodí a lampy na nej svietia */ town.floors.push({ y: PARK_H, h: 5.6, in: naStreche });
}
/** obrys domu: je bod na streche? */
const OBRYS = [18143, 4645.4, 18157.3, 4618.2, 18152, 4615.4, 18153.4, 4612.8, 18147.6, 4609.7, 18146.2, 4612.3, 18125, 4601.2, 18110.8, 4628.2, 18116.1, 4631, 18114.7, 4633.6, 18120.5, 4636.7, 18121.9, 4634.1];
export const naStreche = (x: number, z: number) => { if (x < 18110 || x > 18158 || z < 4601 || z > 4646) return false; let on = false; for (let i = 0, j = OBRYS.length - 2; i < OBRYS.length; j = i, i += 2) { const a = OBRYS[i], b = OBRYS[i + 1], c = OBRYS[j], d = OBRYS[j + 1]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) on = !on; } return on; };
export const parkMarks = (at: (x: number, y: number, f: (k: K) => void) => void) => at(18134, -4623.2, dom);
