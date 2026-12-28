import { pixels } from './assets';
import type { GeoBuf } from './geobuf';
import { clamp, hash2, smooth } from './util';

/** Veľké jazerá na kúpanie a člny: Slnečné jazerá a Čiernovodské jazero. Vzdialenosť od brehu a pláže sú v rastri z kroku J (tools/pipeline/galanta/gJ.py), hĺbka sa z nich počíta tu. */
export const HJ = -0.8, JBOX = { x0: -17600, z0: -2300, w: 1300, h: 950, r: 2 };
const { x0, z0, w: W, h: H, r: R } = JBOX, prazd = new Uint8Array(1); let D = prazd, P = prazd, O = prazd;
/** surový raster pre textúru: vzdialenosť od brehu a pláž */
export const JAZ = { rg: null as Uint8Array | null };
export async function loadJaz() { const p = await pixels('data/jazera.webp'), n = W * H; D = new Uint8Array(n); P = new Uint8Array(n); O = new Uint8Array(n); const q = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { D[i] = q[i * 4] = p.data[i * 4]; P[i] = q[i * 4 + 1] = p.data[i * 4 + 1]; O[i] = p.data[i * 4 + 2]; q[i * 4 + 3] = 255; } JAZ.rg = q; }
const bi = (A: Uint8Array, x: number, z: number) => { const u = (x - x0) / R - 0.5, v = (z - z0) / R - 0.5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1 || A.length < 2) return 0; const a = u - i, b = v - j, k = j * W + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + W] * (1 - a) + A[k + W + 1] * a) * b; };
export const jazBox = (x: number, z: number, m = 0) => x > x0 - m && x < x0 + W * R + m && z > z0 - m && z < z0 + H * R + m;
/** vzdialenosť od brehu vo vode v metroch, najviac 63; na súši 0 */
export const odBrehu = (x: number, z: number) => bi(D, x, z) * 0.25;
/** na súši: ako ďaleko je voda (najviac 127 m; mimo oblasti jazier 999) */
export const kVode = (x: number, z: number) => (jazBox(x, z, -4) ? bi(O, x, z) * 0.5 : 999);
/** 1 = pozvoľná pláž, 0 = strmší breh */
export const plaz = (x: number, z: number) => bi(P, x, z) / 255;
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
  const N = 50, Q = 4, X = cx * 200, Z = cz * 200; if (!jazBox(X + 100, Z + 100, 100)) return; const h = new Float32Array((N + 1) * (N + 1)), id = new Int32Array(h.length).fill(-1); let any = false;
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
