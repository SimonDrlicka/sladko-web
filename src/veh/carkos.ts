import { CB, CarGeo, K } from './carmesh';
import type { Spec } from './specs';

/** Vozidlá z Košút: hasičská cisterna, rozvoz piva a zlatý karavan. */
type V3 = [number, number, number];
const RED = 0xb3161b, WHITE = 0xf1f0ea, STEEL = 0x9aa1a5, BLACK = 0x131415, GOLD = 0xd9a424;
/** riadky v signTex */
export const ROW = { hasici: 5, celo: 6, zamok: 7, pivo: 8 };

/** spoločné časti kabíny nákladiaka; w = sklo, dbl = dvojkabína */
function cab(o: CB, w: CB, s: Spec, z0: number, dbl: boolean, y1: number) {
  const zf = s.wb / 2 + s.fo, W = (s.W / 2) * 0.97, y0 = 0.56, yb = 1.55, nose = 0.16, zt = zf - nose - 0.08, P = (x: number, y: number, z: number): V3 => [x, y, z];
  const pane = (a: V3, b: V3, c: V3, d: V3) => { w.mat(K.GLASS); w.quad(a, b, c, d); w.quad(b, a, d, c); };
  const lamp = (x: number, y: number, z: number, r: number) => { o.mat(K.CHROME, 0xc3c9cd, 50); o.tube([x, y, z - 0.03], [x, y, z + 0.03], r * 1.22, r * 1.16, 14); o.mat(K.FLAT, 0xe4e8ea, 30, 1); o.tube([x, y, z], [x, y, z + 0.05], r, r * 0.9, 14); };
  for (const e of [-1, 1]) {
    const X = W * e, T = W * 0.95 * e; o.mat(K.PAINT);
    if (e > 0) o.quad(P(X, y0, zf), P(X, y0, z0), P(X, yb, z0), P(X, yb, zf)); else o.quad(P(X, y0, z0), P(X, y0, zf), P(X, yb, zf), P(X, yb, z0));
    const zs = dbl ? [zf - 0.03, (zf + z0) / 2 + 0.06, z0 + 0.1] : [zf - 0.03, z0 + 0.12]; // okná dverí
    for (let i = 0; i + 1 < zs.length; i++) { const a = zs[i] - (i ? 0.06 : 0), b = zs[i + 1] + 0.06, tl = i ? a : zt - 0.03; pane(P(X, yb, a), P(X, yb, b), P(T, y1 - 0.14, b), P(T, y1 - 0.14, tl)); o.mat(K.PAINT); o.box(W * 0.972 * e, (yb + y1) / 2, zs[i + 1], 0.06, y1 - yb, 0.13); o.mat(K.TRIM, 0x5c0d10); if (i || !dbl) o.box(X + 0.002 * e, (y0 + yb) / 2, a + 0.03, 0.008, yb - y0 - 0.06, 0.012); o.box(X + 0.002 * e, (y0 + yb) / 2, b - 0.04, 0.008, yb - y0 - 0.06, 0.012); o.mat(K.TRIM, BLACK, 90); o.box(X + 0.012 * e, yb - 0.17, b + 0.1, 0.03, 0.035, 0.15); }
    o.mat(K.PAINT); o.tube(P(W * 0.985 * e, yb, zf - 0.01), P(W * 0.94 * e, y1, zt), 0.036, 0.036, 6); o.tube(P(T, y1 - 0.06, zt), P(T, y1 - 0.06, z0), 0.075, 0.075, 6);
    o.mat(K.TRIM, BLACK, 100); o.tube(P(X, yb + 0.55, zf - 0.12), P(X + 0.17 * e, yb + 0.6, zf + 0.02), 0.014, 0.014, 5); o.box(X + 0.2 * e, yb + 0.4, zf + 0.02, 0.05, 0.42, 0.2); o.box(X - 0.02 * e, 0.45, zf - 0.75, 0.26, 0.05, 0.5); // zrkadlá, stupienok
  }
  o.mat(K.PAINT); o.quad(P(-W, y0, zf), P(W, y0, zf), P(W, yb, zf), P(-W, yb, zf)); pane(P(-W * 0.95, yb, zf), P(W * 0.95, yb, zf), P(W * 0.91, y1 - 0.08, zt), P(-W * 0.91, y1 - 0.08, zt)); o.mat(K.TRIM, BLACK, 90); o.box(0, (yb + y1) / 2 - 0.04, (zf + zt) / 2 + 0.005, 0.03, y1 - yb - 0.1, 0.02, 0); for (const x of [-0.42, 0.42]) o.tube(P(x - 0.22, yb + 0.03, zf + 0.012), P(x + 0.2, yb + 0.2, zf - 0.022), 0.009, 0.009, 4);
  o.mat(K.PAINT); o.quad(P(W, y0, z0), P(-W, y0, z0), P(-W * 0.95, y1, z0), P(W * 0.95, y1, z0));
  o.mat(K.TRIM, 0x17181a, 100); o.box(0, 1.17, zf + 0.012, W * 1.36, 0.36, 0.03); for (let i = 0; i < 5; i++) { o.mat(K.CHROME, 0xb4babe, 70); o.box(0, 1.03 + i * 0.07, zf + 0.03, W * 1.3, 0.014, 0.012); } for (const x of [-W * 0.8, W * 0.8]) lamp(x, 0.86, zf, 0.125);
  o.mat(K.FLAT, WHITE, 110); o.box(0, 0.52, zf + 0.06, W * 2.04, 0.3, 0.16); o.mat(K.FLAT, 0xf0a020, 60); for (const e of [-1, 1]) o.box(W * 0.93 * e, 1.08, zf + 0.012, 0.09, 0.15, 0.03); o.mat(K.PLATE); o.quad([-0.26, 0.46, zf + 0.145], [0.26, 0.46, zf + 0.145], [0.26, 0.58, zf + 0.145], [-0.26, 0.58, zf + 0.145], [0, 1, 1, 0]);
  o.mat(K.INT, 0x1c1d1f); for (const z of dbl ? [z0 + 0.35, zf - 0.95] : [z0 + 0.42]) { o.box(0, 1.2, z, W * 1.75, 0.16, 0.5); o.box(0, 1.55, z - 0.26, W * 1.75, 0.62, 0.12); } o.box(0, 1.43, zf - 0.28, W * 1.8, 0.24, 0.34); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, b = ((i + 1) / 12) * 6.283, q = (t: number): V3 => [W * 0.5 + Math.cos(t) * 0.22, 1.62 + Math.sin(t) * 0.11, zf - 0.52 + Math.sin(t) * 0.19]; o.tube(q(a), q(b), 0.015, 0.015, 5, false); }
}
/** tmavý podbeh a lem okolo kolesa */
function arch(o: CB, x: number, y: number, z: number, r: number, lip: number) { const e = Math.sign(x), A: V3[][] = []; for (let i = 0; i <= 12; i++) { const a = -0.25 + (i / 12) * (Math.PI + 0.5); A.push([[x, y + Math.sin(a) * r, z + Math.cos(a) * r], [x, y, z]]); } o.mat(K.WELL, 0x101010); o.patch(A, undefined, e < 0); o.mat(K.FLAT, lip, 110); for (let i = 0; i < 12; i++) o.tube(A[i][0], A[i + 1][0], 0.028, 0.028, 5, false); }
const frame = (o: CB, zr: number, zf: number, rw: number) => { o.mat(K.WELL, 0x151515); for (const x of [-0.42, 0.42]) o.box(x, rw + 0.16, (zr + zf) / 2, 0.1, 0.2, zf - zr - 0.3); };
const tail = (o: CB, x: number, y: number, z: number) => { o.mat(K.FLAT, 0xb01818, 30, 2); o.box(x, y, z - 0.01, 0.12, 0.2, 0.03); o.mat(K.FLAT, 0xf0a020, 60); o.box(x, y + 0.16, z - 0.01, 0.12, 0.09, 0.03); };
const plate = (o: CB, y: number, z: number) => { o.mat(K.PLATE); o.quad([0.26, y, z], [-0.26, y, z], [-0.26, y + 0.12, z], [0.26, y + 0.12, z], [0, 1, 1, 0]); };
/** tabuľka na boku (e = 1 vľavo) od z0 (vzadu) po z1 (vpredu) */
const sign = (o: CB, row: number, e: number, x: number, y: number, h: number, z0: number, z1: number) => { o.mat(K.SIGN, 0xffffff, 100, row); const a = e > 0 ? z1 : z0, b = e > 0 ? z0 : z1; o.quad([x * e, y, a], [x * e, y, b], [x * e, y + h, b], [x * e, y + h, a], [0.004, 1, 0.995, 0]); };

/** Stará červená cisterna CAS: dvojkabína, rolety, rebrík, hliníkové savice a prúdnica na streche. */
function hasic(s: Spec): CarGeo {
  const o = new CB(), w = new CB(), hW = s.W / 2, zf = s.wb / 2 + s.fo, zr = -s.wb / 2 - s.ro, zc = zf - 2.02, zb = zc - 0.07, y1 = 2.62, yt = 2.5, wx = hW - s.tw / 2, za = s.wb / 2;
  cab(o, w, s, zc, true, y1); o.mat(K.FLAT, WHITE, 100); o.box(0, y1, (zc + zf - 0.24) / 2, hW * 1.86, 0.1, zf - 0.24 - zc + 0.05);
  for (const e of [-1, 1]) arch(o, hW * 0.972 * e, s.rw, za, 0.62, WHITE); frame(o, zr, zf, s.rw);
  // nadstavba: nad kolesami vyššie, medzi nápravami skrinky až dolu
  o.mat(K.PAINT); o.box(0, (1.06 + yt) / 2, (zr + zb) / 2, s.W, yt - 1.06, zb - zr); for (const [a, b] of [[-za + 0.6, zb], [zr, -za - 0.6]]) o.box(0, 0.8, (a + b) / 2, s.W * 0.992, 0.54, b - a); for (const e of [-1, 1]) arch(o, (hW - 0.002) * e, s.rw, -za, 0.64, WHITE); o.mat(K.FLAT, WHITE, 100); o.box(0, yt + 0.02, (zr + zb) / 2, s.W + 0.02, 0.05, zb - zr + 0.02);
  for (const e of [-1, 1]) { // biely pás, rolety, madlá
    const x = hW + 0.004; o.mat(K.FLAT, WHITE, 110); o.box(x * e, 1.16, (zr + zb) / 2, 0.012, 0.16, zb - zr - 0.02); o.box((hW * 0.97 + 0.004) * e, 1.16, (zc + zf) / 2, 0.012, 0.16, zf - zc - 0.02);
    const n = 3, a = zr + 0.16, l = (zb - zr - 0.32) / n; for (let i = 0; i < n; i++) { const z = a + l * (i + 0.5), L = l - 0.12; o.mat(K.CHROME, STEEL, 120); o.box(x * e, 1.66, z, 0.014, 0.76, L); o.mat(K.TRIM, 0x5d6468, 110); for (let k = 0; k < 9; k++) o.box((x + 0.008) * e, 1.33 + k * 0.083, z, 0.006, 0.012, L); o.mat(K.TRIM, BLACK, 90); o.box((x + 0.014) * e, 1.33, z, 0.03, 0.035, L * 0.4); }
    sign(o, ROW.hasici, e, x + 0.006, 2.1, 0.32, zr + 0.35, zb - 0.35); o.mat(K.FLAT, 0xf0a020, 60); for (const z of [zr + 0.2, -0.3, zb - 0.2]) o.box(x * e, 0.95, z, 0.014, 0.05, 0.12);
    o.mat(K.CHROME, 0xc3c9cd, 60); o.tube([(hW - 0.06) * e, yt + 0.16, zr + 0.1], [(hW - 0.06) * e, yt + 0.16, zb - 0.1], 0.018, 0.018, 6); for (let i = 0; i <= 4; i++) { const z = zr + 0.1 + (i / 4) * (zb - zr - 0.2); o.tube([(hW - 0.06) * e, yt, z], [(hW - 0.06) * e, yt + 0.16, z], 0.014, 0.014, 5); }
  }
  // strecha: rebrík, savice, podstavec prúdnice, majáky, húkačka
  o.mat(K.CHROME, 0xc7ccd0, 70); for (const x of [0.36, 0.74]) o.tube([x, yt + 0.2, zr - 0.18], [x, yt + 0.2, zb - 0.15], 0.026, 0.026, 6); for (let i = 0; i < 14; i++) { const z = zr - 0.05 + i * ((zb - zr - 0.2) / 13); o.tube([0.36, yt + 0.2, z], [0.74, yt + 0.2, z], 0.014, 0.014, 5, false); } o.mat(K.TRIM, 0x202326, 130); for (const [x, y] of [[-0.5, 0.12], [-0.74, 0.12], [-0.62, 0.32]]) { o.tube([x, yt + y, zr + 0.15], [x, yt + y, 0.1], 0.1, 0.1, 10); o.mat(K.CHROME, 0xb9bec2, 70); for (const z of [zr + 0.13, 0.12]) o.tube([x, yt + y, z - 0.05], [x, yt + y, z + 0.05], 0.115, 0.115, 10); o.mat(K.TRIM, 0x202326, 130); }
  o.mat(K.FLAT, RED, 90); o.tube([0, yt, 0.75], [0, yt + 0.3, 0.75], 0.17, 0.12, 14); o.mat(K.CHROME, 0xc7ccd0, 60); o.tube([0, yt + 0.28, 0.75], [0, yt + 0.4, 0.75], 0.09, 0.09, 12);
  const zs = zf - 0.62; o.mat(K.FLAT, WHITE, 90); o.box(0, y1 + 0.1, zs, 1.5, 0.1, 0.24); for (const e of [-1, 1]) { o.mat(K.SIREN, 0xffffff, 60, e > 0 ? 1 : 0); o.tube([0.62 * e, y1 + 0.15, zs], [0.62 * e, y1 + 0.36, zs], 0.12, 0.1, 14); o.mat(K.SIREN, 0xffffff, 60, e > 0 ? 0 : 1); o.box(0.66 * e, 1.34, zf + 0.03, 0.14, 0.07, 0.05); } o.mat(K.CHROME, 0xc7ccd0, 60); for (const x of [-0.13, 0.13]) o.tube([x, y1 + 0.24, zs - 0.12], [x, y1 + 0.24, zs + 0.22], 0.035, 0.08, 12);
  o.mat(K.SIGN, 0xffffff, 100, ROW.celo); o.quad([-0.5, 1.385, zf + 0.012], [0.5, 1.385, zf + 0.012], [0.5, 1.53, zf + 0.012], [-0.5, 1.53, zf + 0.012], [0, 1, 1, 0]);
  // zadok: roleta čerpadla, rebrík, svetlá
  o.mat(K.CHROME, STEEL, 120); o.box(-0.32, 1.72, zr - 0.006, 1.2, 1.1, 0.014); o.mat(K.TRIM, 0x5d6468, 110); for (let k = 0; k < 13; k++) o.box(-0.32, 1.22 + k * 0.084, zr - 0.015, 1.2, 0.012, 0.006); o.mat(K.CHROME, 0xc7ccd0, 70); for (const x of [0.52, 0.86]) o.tube([x, 0.75, zr - 0.07], [x, yt + 0.18, zr - 0.07], 0.02, 0.02, 6); for (let k = 0; k < 6; k++) o.tube([0.52, 0.85 + k * 0.32, zr - 0.07], [0.86, 0.85 + k * 0.32, zr - 0.07], 0.016, 0.016, 5, false); o.mat(K.FLAT, WHITE, 110); o.box(0, 0.5, zr - 0.02, s.W, 0.16, 0.1); for (const x of [-1.05, 1.05]) tail(o, x, 0.8, zr); plate(o, 0.62, zr - 0.012);
  const W: V3[] = [[wx, s.rw, za], [-wx, s.rw, za], [wx, s.rw, -za], [-wx, s.rw, -za]]; return { body: o.geometry(), glass: w.geometry(), wheels: W, seat: [hW * 0.485, 1.12, zf - 0.92], half: [hW, (s.H - s.gc) / 2, (zf - zr) / 2], cy: s.gc + (s.H - s.gc) / 2 };
}

/** Rozvoz piva: valník plný sudov a prepraviek. */
function pivo(s: Spec): CarGeo {
  const o = new CB(), w = new CB(), hW = s.W / 2, zf = s.wb / 2 + s.fo, zr = -s.wb / 2 - s.ro, zc = zf - 1.55, zb = zc - 0.1, y1 = 2.5, wx = hW - s.tw / 2, za = s.wb / 2, yy = 1.12;
  cab(o, w, s, zc, false, y1); o.mat(K.PAINT); o.box(0, y1, (zc + zf - 0.24) / 2, hW * 1.86, 0.1, zf - 0.24 - zc + 0.05); for (const e of [-1, 1]) arch(o, hW * 0.972 * e, s.rw, za, 0.58, 0x2a2c2e); frame(o, zr, zf, s.rw);
  o.mat(K.FLAT, 0x8a6a45, 190); o.box(0, yy, (zr + zb) / 2, s.W, 0.1, zb - zr); o.mat(K.TRIM, 0x23262a, 100); for (const e of [-1, 1]) for (let i = 0; i <= 5; i++) o.box((hW - 0.03) * e, yy + 0.36, zr + 0.05 + (i / 5) * (zb - zr - 0.1), 0.06, 0.72, 0.06); o.mat(K.PAINT); for (const e of [-1, 1]) for (const y of [0.2, 0.44, 0.68]) o.box((hW - 0.01) * e, yy + y, (zr + zb) / 2, 0.035, 0.15, zb - zr); for (const y of [0.2, 0.44, 0.68]) o.box(0, yy + y, zr + 0.01, s.W, 0.15, 0.035);
  o.mat(K.FLAT, 0x8a6a45, 190); o.box(0, yy + 0.72, zb - 0.05, s.W, 1.42, 0.06); // čelo s tabuľou nad kabínou
  o.mat(K.FLAT, 0x5b2f16, 150); o.box(0, y1 + 0.42, zb - 0.02, s.W, 0.52, 0.08); o.mat(K.SIGN, 0xffffff, 100, ROW.pivo); o.quad([-hW * 0.97, y1 + 0.19, zb + 0.024], [hW * 0.97, y1 + 0.19, zb + 0.024], [hW * 0.97, y1 + 0.65, zb + 0.024], [-hW * 0.97, y1 + 0.65, zb + 0.024], [0, 1, 1, 0]); o.quad([hW * 0.97, y1 + 0.19, zb - 0.064], [-hW * 0.97, y1 + 0.19, zb - 0.064], [-hW * 0.97, y1 + 0.65, zb - 0.064], [hW * 0.97, y1 + 0.65, zb - 0.064], [0, 1, 1, 0]); for (const e of [-1, 1]) sign(o, ROW.pivo, e, hW * 0.97 + 0.006, 1.2, 0.27, zc + 0.14, zf - 0.14);
  const keg = (x: number, y: number, z: number) => { o.mat(K.CHROME, 0xb7bdc1, 95); o.tube([x, y, z], [x, y + 0.56, z], 0.2, 0.2, 14); o.mat(K.TRIM, 0x7c8488, 110); for (const q of [0.04, 0.27, 0.52]) o.tube([x, y + q - 0.016, z], [x, y + q + 0.016, z], 0.212, 0.212, 14, false); o.mat(K.TRIM, 0x2b2e31, 120); o.tube([x, y + 0.555, z], [x, y + 0.6, z], 0.05, 0.05, 8); };
  const L = zb - zr - 0.5; for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) keg(-0.72 + j * 0.48, yy + 0.05, zr + 0.32 + (i / 6) * (L - 0.9)); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) keg(-0.48 + j * 0.48, yy + 0.66, zr + 0.5 + (i / 6) * (L - 0.9));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = -0.78 + j * 0.52, y = yy + 0.18 + i * 0.29; o.mat(K.FLAT, (i + j) % 3 ? 0x9c2f28 : 0x2f6a3c, 130); o.box(x, y, zb - 0.32, 0.42, 0.27, 0.36); o.mat(K.FLAT, 0x3a2410, 60); for (let k = 0; k < 3; k++) o.tube([x - 0.13 + k * 0.13, y + 0.12, zb - 0.32], [x - 0.13 + k * 0.13, y + 0.19, zb - 0.32], 0.03, 0.016, 6); }
  for (const x of [-0.95, 0.95]) tail(o, x, 0.86, zr); o.mat(K.TRIM, 0x1b1c1e, 110); o.box(0, 0.86, zr + 0.02, s.W * 0.96, 0.24, 0.05); plate(o, 0.8, zr - 0.012);
  const W: V3[] = [[wx, s.rw, za], [-wx, s.rw, za], [wx, s.rw, -za], [-wx, s.rw, -za]]; return { body: o.geometry(), glass: w.geometry(), wheels: W, seat: [hW * 0.485, 1.12, zc + 0.42], half: [hW, (s.H - s.gc) / 2, (zf - zr) / 2], cy: s.gc + (s.H - s.gc) / 2 };
}

/** Zámok v rekonštrukcii: zlatý karavan s korunou na streche. */
function karavan(s: Spec): CarGeo {
  const o = new CB(), w = new CB(), hW = s.W / 2, zf = s.wb / 2 + s.fo, zr = -s.wb / 2 - s.ro, wx = hW - s.tw / 2 - 0.02, P = (x: number, y: number, z: number): V3 => [x, y, z];
  // bočný obrys spredu cez strechu dozadu
  const O: [number, number][] = [[zf - 0.22, 0.44], [zf - 0.05, 0.62], [zf, 0.95], [zf - 0.05, 1.45], [zf - 0.3, 2.02], [zf - 0.52, 2.27], [zf - 0.85, 2.4], [0, 2.46], [zr + 0.8, 2.4], [zr + 0.45, 2.26], [zr + 0.22, 2.0], [zr + 0.02, 1.45], [zr, 0.9], [zr + 0.06, 0.6], [zr + 0.2, 0.44]];
  const cx = [-1, -0.965, -0.88, 0.88, 0.965, 1], ins = [0.07, 0.022, 0, 0, 0.022, 0.07], mid = 1.4; o.mat(K.CHROME, GOLD, 88);
  o.patch(O.map(([z, y]) => cx.map((q, i) => { const l = Math.hypot(z, y - mid) || 1; return P(q * hW, y - ((y - mid) / l) * ins[i], z - (z / l) * ins[i]); })), undefined, false); o.mat(K.TRIM, BLACK, 100); o.box(0, 0.42, 0, s.W * 0.9, 0.06, zf - zr - 0.5);
  for (const e of [-1, 1]) {
    o.mat(K.CHROME, GOLD, 88); o.patch([...O, O[0]].map(([z, y]) => { const l = Math.hypot(z, y - mid) || 1; return [P(hW * e, y - ((y - mid) / l) * 0.07, z - (z / l) * 0.07), P(hW * e, mid, 0)]; }), undefined, e < 0);
    const x = (hW + 0.006) * e, band = (y: number, h: number, c: number) => { o.mat(K.FLAT, c, 80); o.box(x, y, 0, 0.012, h, zf - zr - 0.16); }; band(0.84, 0.14, 0x4b1d6e); band(0.94, 0.025, WHITE); band(0.74, 0.025, WHITE); for (const q of [-1, 1]) arch(o, (hW + 0.008) * e, s.rw, (s.wb / 2) * q, 0.38, 0x4b1d6e);
    const win = (z: number, l: number, y = 1.32, h = 0.62) => { o.mat(K.FLAT, WHITE, 100); o.box(x, y + h / 2, z, 0.02, h + 0.1, l + 0.1); o.mat(K.INT, 0x17120c); o.box(x + 0.006 * e, y + h / 2, z, 0.02, h, l); o.mat(K.FLAT, 0x6b2f94, 190); for (const q of [-1, 1]) o.box(x + 0.012 * e, y + h / 2, z + q * l * 0.36, 0.012, h * 0.98, l * 0.24); w.mat(K.GLASS); const X = x + 0.026 * e, a = z + l / 2, b = z - l / 2; w.quad(P(X, y, a), P(X, y, b), P(X, y + h, b), P(X, y + h, a)); w.quad(P(X, y, b), P(X, y, a), P(X, y + h, a), P(X, y + h, b)); };
    if (e > 0) { win(1.25, 1.1); win(-1.35, 1.2); } else { win(0.25, 0.8); win(-1.45, 1.2); /* dvere na pravej strane */ o.mat(K.FLAT, 0x3b1657, 90); o.box(x, 1.37, 1.32, 0.03, 1.66, 0.74); o.mat(K.CHROME, 0xf0cf70, 60); o.box(x - 0.02, 1.37, 1.32, 0.012, 1.5, 0.6); o.mat(K.FLAT, 0x3b1657, 90); o.box(x - 0.026, 1.37, 1.32, 0.012, 1.42, 0.52); o.mat(K.CHROME, 0xf0cf70, 60); o.tube(P(x - 0.05, 1.28, 1.06), P(x - 0.05, 1.42, 1.06), 0.02, 0.02, 6); o.mat(K.TRIM, 0x3a3d40, 110); o.box(x - 0.16, 0.36, 1.32, 0.34, 0.05, 0.6); }
    sign(o, ROW.zamok, e, hW + 0.014, 2.0, 0.27, e > 0 ? -1.35 : -1.8, e > 0 ? 1.35 : 0.8);
  }
  // predné a zadné okno
  for (const [a, b] of [[3, 4], [11, 10]]) { const [z0, y0] = O[a], [z1, y1] = O[b], f = Math.sign(z0), g = 0.02 * f, X = hW * 0.72; o.mat(K.INT, 0x17120c); const q: V3[] = [P(-X * f, y0 + 0.03, z0 + g), P(X * f, y0 + 0.03, z0 + g), P(X * f, y1 - 0.03, z1 + g), P(-X * f, y1 - 0.03, z1 + g)]; o.quad(q[0], q[1], q[2], q[3]); w.mat(K.GLASS); const p = q.map(([x, y, z]) => P(x, y, z + g)); w.quad(p[0], p[1], p[2], p[3]); w.quad(p[1], p[0], p[3], p[2]); o.mat(K.FLAT, 0x6b2f94, 190); for (const e of [-1, 1]) { const c = X * 0.72 * e * f; o.quad(P(c - 0.16 * f, y0 + 0.03, z0 + g * 1.4), P(c + 0.16 * f, y0 + 0.03, z0 + g * 1.4), P(c + 0.16 * f, y1 - 0.03, z1 + g * 1.4), P(c - 0.16 * f, y1 - 0.03, z1 + g * 1.4)); } }
  // oje, oporné koliesko, plynové bomby
  o.mat(K.TRIM, 0x34373a, 110); for (const x of [-0.55, 0.55]) o.tube([x, 0.46, zf - 0.3], [0, 0.55, zf + 1.05], 0.045, 0.04, 8); o.tube([0, 0.55, zf + 1.0], [0, 0.6, zf + 1.3], 0.05, 0.06, 8); o.tube([0.14, 0.12, zf + 0.9], [0.14, 0.95, zf + 0.9], 0.03, 0.03, 8); o.mat(K.WELL, 0x1b1b1b); o.tube([0.09, 0.1, zf + 0.9], [0.19, 0.1, zf + 0.9], 0.1, 0.1, 12); o.mat(K.FLAT, 0xc8c2b0, 110); for (const x of [-0.17, 0.17]) { o.tube([x, 0.5, zf + 0.3], [x, 1.0, zf + 0.3], 0.14, 0.13, 12); o.tube([x, 1.0, zf + 0.3], [x, 1.1, zf + 0.3], 0.05, 0.05, 8); }
  // koruna, komín, satelit
  const yk = 2.44, R = 0.42; o.mat(K.CHROME, 0xf0c040, 45); for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832, b = ((i + 1) / 20) * 6.2832, C = (t: number, y: number, r = R): V3 => [Math.cos(t) * r, y, Math.sin(t) * r + 0.7]; o.quad(C(b, yk), C(a, yk), C(a, yk + 0.16), C(b, yk + 0.16)); o.quad(C(a, yk, R - 0.02), C(b, yk, R - 0.02), C(b, yk + 0.16, R - 0.02), C(a, yk + 0.16, R - 0.02)); if (i % 4 === 0) { const m = (a + b) / 2; o.tube(C(m, yk + 0.12), C(m, yk + 0.46, R * 1.12), 0.1, 0.015, 6); o.tube(C(m, yk + 0.44, R * 1.12), C(m, yk + 0.52, R * 1.12), 0.045, 0.045, 8); } } o.mat(K.FLAT, 0xb01838, 40); for (let i = 0; i < 5; i++) { const a = ((i + 0.62) / 5) * 6.2832; o.tube([Math.cos(a) * R, yk + 0.08, Math.sin(a) * R + 0.7], [Math.cos(a) * (R + 0.02), yk + 0.08, Math.sin(a) * (R + 0.02) + 0.7], 0.045, 0.035, 8); }
  o.mat(K.TRIM, 0x5b6064, 120); o.tube([-0.6, 2.4, -1.5], [-0.6, 2.78, -1.5], 0.06, 0.06, 10); o.tube([-0.6, 2.76, -1.5], [-0.6, 2.82, -1.5], 0.1, 0.03, 10); o.tube([0.6, 2.4, -1.5], [0.6, 2.7, -1.5], 0.02, 0.02, 6); o.mat(K.FLAT, 0xd9dbdc, 100); o.tube([0.6, 2.74, -1.5], [0.66, 2.78, -1.42], 0.05, 0.27, 16);
  for (const x of [-0.9, 0.9]) tail(o, x, 0.72, zr + 0.02); plate(o, 0.62, zr - 0.02); o.mat(K.TRIM, BLACK, 110); o.box(0, 0.6, zr + 0.03, s.W * 0.94, 0.12, 0.08);
  const za = s.wb / 2; return { body: o.geometry(), glass: w.geometry(), wheels: [[wx, s.rw, za], [-wx, s.rw, za], [wx, s.rw, -za], [-wx, s.rw, -za]], seat: [0, 0.9, 0], half: [hW, (s.H - s.gc) / 2, (zf - zr) / 2], cy: s.gc + (s.H - s.gc) / 2 };
}
export const kosutyGeo: Record<string, (s: Spec) => CarGeo> = { hasic, pivo, karavan };

/** nápisy do signTex: riadok má výšku 102 px */
export function kosutySigns(g: CanvasRenderingContext2D) {
  const row = (i: number, bg: string, f: (y: number) => void) => { g.fillStyle = bg; g.fillRect(0, i * 102, 512, 102); g.textAlign = 'center'; g.textBaseline = 'middle'; f(i * 102 + 52); }, T = (t: string, x: number, y: number, c: string, f: string, w = 490) => { g.fillStyle = c; g.font = f; g.fillText(t, x, y, w); };
  row(ROW.hasici, '#b3161b', (y) => T('HASIČI KOŠÚTY', 256, y, '#ffffff', '800 62px Arial')); row(ROW.celo, '#b3161b', (y) => T('HASIČI', 256, y, '#ffffff', '900 84px Arial'));
  row(ROW.zamok, '#4b1d6e', (y) => { T('♛ ZÁMOK KOSOUD ♛', 256, y - 14, '#f3d27a', '700 45px Georgia, serif'); T('momentálne v rekonštrukcii', 256, y + 27, '#e9dcf5', 'italic 25px Georgia, serif'); });
  row(ROW.pivo, '#5b2f16', (y) => { T('PIVO U KOŠÚTA', 256, y - 13, '#f6d27a', '900 52px "Arial Black", Arial'); T('tečie aj do kopca', 256, y + 30, '#fff4dc', '700 24px Arial'); });
}
