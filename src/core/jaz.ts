import { pixels } from './assets';
import type { GeoBuf } from './geobuf';
import { clamp, hash2, smooth } from './util';

/** Veľké vody na kúpanie a člny: Slnečné jazerá s Čiernovodským jazerom a Váh od priehrady po železničný most v Šali. Vzdialenosť od brehu a pláže sú v rastri z kroku J (tools/pipeline/galanta/gJ.py), hĺbka sa z nich počíta tu. */
export const HJ = -0.8;
export interface Voda { x0: number; z0: number; w: number; h: number; /** metrov na bod */ r: number; subor: string; D: Uint8Array; P: Uint8Array; O: Uint8Array; /** surový raster pre textúru: vzdialenosť od brehu a pláž */ rg: Uint8Array | null; /** os rieky po prúde: x, z, x, z… */ os?: number[] }
const prazd = new Uint8Array(1), voda = (x0: number, z0: number, w: number, h: number, r: number, subor: string, os?: number[]): Voda => ({ x0, z0, w, h, r, subor, D: prazd, P: prazd, O: prazd, rg: null, os });
export const VODY: Voda[] = [voda(-17600, -2300, 1300, 950, 2, 'jazera'), voda(13800, 1000, 1550, 1475, 4, 'vah', [13907, 1303, 14088, 1507, 14203, 1675, 14291, 1989, 14427, 2253, 14600, 2432, 14940, 2740, 15127, 2964, 15363, 3553, 15528, 3803, 15680, 3960, 15997, 4077, 16263, 4068, 16576, 4086, 16828, 4199, 16990, 4363, 17642, 4704, 18100, 5035, 18537, 5188, 18871, 5258, 19212, 5558, 19382, 5841, 19774, 6594, 20191, 7500])];
/** ktorá voda je bližšie: 0 jazerá v Senci, 1 Váh v Šali */
export const ktoraVoda = (x: number) => (x < 0 ? 0 : 1);
const V = (x: number) => VODY[x < 0 ? 0 : 1];
export async function loadJaz() { await Promise.all(VODY.map(async (v) => { const p = await pixels('data/' + v.subor + '.webp'), n = v.w * v.h; v.D = new Uint8Array(n); v.P = new Uint8Array(n); v.O = new Uint8Array(n); const q = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { v.D[i] = q[i * 4] = p.data[i * 4]; v.P[i] = q[i * 4 + 1] = p.data[i * 4 + 1]; v.O[i] = p.data[i * 4 + 2]; q[i * 4 + 3] = 255; } v.rg = q; })); }
const bi = (v: Voda, A: Uint8Array, x: number, z: number) => { const W = v.w, u = (x - v.x0) / v.r - 0.5, t = (z - v.z0) / v.r - 0.5, i = Math.floor(u), j = Math.floor(t); if (i < 0 || j < 0 || i >= W - 1 || j >= v.h - 1 || A.length < 2) return 0; const a = u - i, b = t - j, k = j * W + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + W] * (1 - a) + A[k + W + 1] * a) * b; };
const vBoxe = (v: Voda, x: number, z: number, m: number) => x > v.x0 - m && x < v.x0 + v.w * v.r + m && z > v.z0 - m && z < v.z0 + v.h * v.r + m;
/** vzdialenosť bodu od osi rieky, smer prúdu v najbližšom mieste */
export function kPrudu(x: number, z: number): { d: number; ux: number; uz: number } { const o = VODY[1].os!, r = { d: 1e9, ux: 0, uz: 0 }; for (let i = 0; i + 3 < o.length; i += 2) { const ax = o[i], az = o[i + 1], dx = o[i + 2] - ax, dz = o[i + 3] - az, l = Math.hypot(dx, dz), t = clamp(((x - ax) * dx + (z - az) * dz) / (l * l)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < r.d) { r.d = d; r.ux = dx / l; r.uz = dz / l; } } return r; }
/** je bod v oblasti veľkej vody (alebo do m metrov od nej)? Váh preteká mestom, preto sa pri ňom počíta breh, nie celý obdĺžnik. */
export const jazBox = (x: number, z: number, m = 0) => { const v = V(x); if (!vBoxe(v, x, z, m)) return false; if (!v.os) return true; return m > 60 ? kPrudu(x, z).d < m + 110 || (x < 14500 && z < 2000 && Math.hypot(x - 14050, z - 1450) < m + 420) : bi(v, v.O, x, z) * 0.5 < 55 + m && vBoxe(v, x, z, -8); };
/** kde sa chodí v plavkách aj po brehu: celé okolie jazier v Senci, v Šali iba Veľká pláž a lodenica */
export const vPlavkach = (x: number, z: number) => (x < 0 ? jazBox(x, z, 120) : Math.hypot(x - 17900, z - 4990) < 110 || Math.hypot(x - 18800, z - 5100) < 110);
/** vzdialenosť od brehu vo vode v metroch, najviac 63; na súši 0 */
export const odBrehu = (x: number, z: number) => { const v = V(x); return bi(v, v.D, x, z) * 0.25; };
/** na súši: ako ďaleko je voda (najviac 127 m; mimo veľkých vôd 999) */
export const kVode = (x: number, z: number) => { const v = V(x); return vBoxe(v, x, z, -2 * v.r) ? bi(v, v.O, x, z) * 0.5 : 999; };
/** 1 = pozvoľná pláž, 0 = strmší breh */
export const plaz = (x: number, z: number) => { const v = V(x); return bi(v, v.P, x, z) / 255; };
/** hlbšie jamy po ťažbe štrku: x, z, polomer, o koľko sú hlbšie */
export const JAMY: [number, number, number, number][] = [[-15560, -1790, 75, 5], [-16610, -1690, 70, 4.5], [-15790, -900, 120, 6], [-16160, -1530, 55, 3.5]];
const vlna = (x: number, z: number) => Math.sin(x * 0.071 + 1.3) * Math.sin(z * 0.083) * 0.5 + Math.sin(x * 0.19 + z * 0.13) * 0.22;
/** hĺbka vody v metroch; mimo jazera 0 */
export function hlbka(x: number, z: number) {
  const d = odBrehu(x, z); if (d <= 0) return 0; const p = plaz(x, z), a = 0.04 + Math.min(d, 13) * 0.085 + smooth(13, 62, d) * 5, b = 0.22 + Math.min(d, 6) * 0.27 + smooth(6, 58, d) * 5.2; let h = b + (a - b) * p; if (d <= 10) return h; if (d > 12) h += vlna(x, z) * smooth(12, 34, d) * 0.7;
  for (let i = 0; i < JAMY.length; i++) { const J = JAMY[i], dx = x - J[0], dz = z - J[1], r = J[2]; if (dx * dx + dz * dz >= r * r) continue; h += J[3] * smooth(r, r * 0.35, Math.hypot(dx, dz)) * smooth(10, 40, d); } return h;
}
/** výška dna */
export const dno = (x: number, z: number) => HJ - hlbka(x, z);
/** smer do hlbšej vody (na odrážanie člnov od brehu) */
export function odKraja(x: number, z: number): [number, number] { const e = 3, a = odBrehu(x + e, z) - odBrehu(x - e, z), b = odBrehu(x, z + e) - odBrehu(x, z - e), l = Math.hypot(a, b); return l < 0.02 ? [0, 0] : [a / l, b / l]; }
/** sieť dna jedného bloku po 4 m; susedné bloky majú na hrane tie isté body. ox, oz = počiatok bufferu; f dostane bod a hĺbku a môže nastaviť farbu */
export function dnoSiet(cx: number, cz: number, b: GeoBuf, ox = 0, oz = 0, f?: (x: number, z: number, h: number) => void) {
  const N = 50, Q = 4, X = cx * 200, Z = cz * 200; if (!vBoxe(VODY[ktoraVoda(X)], X + 100, Z + 100, 100)) return; const h = new Float32Array((N + 1) * (N + 1)), id = new Int32Array(h.length).fill(-1); let any = false;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const v = hlbka(X + i * Q, Z + j * Q); h[j * (N + 1) + i] = v; if (v > 0) any = true; } if (!any) return;
  const V = (i: number, j: number) => { const k = j * (N + 1) + i; if (id[k] < 0) { const x = X + i * Q, z = Z + j * Q, g = (a: number, c: number) => Math.max(0.12, hlbka(a, c)), nx = g(x + 2, z) - g(x - 2, z), nz = g(x, z + 2) - g(x, z - 2), l = Math.hypot(nx, 4, nz); f?.(x, z, h[k]); id[k] = b.v(x - ox, HJ - Math.max(0.12, h[k]), z - oz, nx / l, 4 / l, nz / l, x * 0.25, z * 0.25); } return id[k]; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; if (h[k] <= 0 && h[k + 1] <= 0 && h[k + N + 1] <= 0 && h[k + N + 2] <= 0) continue; const a = V(i, j), c = V(i + 1, j), d = V(i + 1, j + 1), e = V(i, j + 1); if (hash2(i, j) < 0.5) { b.t(a, e, d); b.t(a, d, c); } else { b.t(a, e, c); b.t(c, e, d); } }
}
export const vJazere = (x: number, z: number) => odBrehu(x, z) > 0;

/** móla (úsečky x0, z0, x1, z1, polovica šírky) a stĺpy [x, z, polomer], do ktorých čln narazí; misie môžu pridať bóje */
export const MOLA: number[][] = [], STLPY: [number, number, number][] = [];
/** skokanské mostíky: začiatok pri hladine, smer, dĺžka, polovica šírky a výška konca */
export const MOSTIKY: { x: number; z: number; yaw: number; l: number; w: number; h: number }[] = [];
/** miesta, kde čakajú člny */
export interface Kotvisko { id: string; x: number; z: number; yaw: number; farba: number }
export const KOTVY: Kotvisko[] = [];
