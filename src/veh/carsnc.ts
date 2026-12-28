import { CB, CarGeo, K } from './carmesh';
import type { Spec } from './specs';

/** Vozidlá zo Senca: výletný vláčik okolo jazier a jeho vagóny. */
type V3 = [number, number, number];
const ZEL = 0x2c7a4b, ZLT = 0xf0c02e, CRV = 0xc0392b, CIE = 0x17191b, DRE = 0x9a6a3a;
const volant = (o: CB, x: number, y: number, z: number) => { o.mat(K.INT, 0x17181a, 90); for (let i = 0; i < 14; i++) { const q = (t: number): V3 => [x + Math.cos(t) * 0.19, y + Math.sin(t) * 0.12, z + Math.sin(t) * 0.14]; o.tube(q((i / 14) * 6.283), q(((i + 1) / 14) * 6.283), 0.014, 0.014, 5, false); } o.tube([x, y, z], [x, y - 0.2, z + 0.24], 0.022, 0.03, 6); };
/** zubatý okraj striešky, striedavo dve farby */
const cipky = (o: CB, x0: number, z0: number, x1: number, z1: number, y: number, n: number) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, c = (i + 0.5) / n; o.mat(K.FLAT, i % 2 ? 0xf6f2e6 : CRV, 150); const p = (t: number, yy: number): V3 => [x0 + (x1 - x0) * t, yy, z0 + (z1 - z0) * t]; const A = p(a, y), B = p(b, y), C = p(c, y - 0.17); o.quad(A, B, C, C); o.quad(B, A, C, C); } };

/** lokomotíva: kotol, komín, zvonček a vzadu otvorená kabína */
function loko(s: Spec): CarGeo {
  const o = new CB(), hW = s.W / 2, zf = s.wb / 2 + s.fo, zr = -s.wb / 2 - s.ro, zk = -0.35, wx = hW - s.tw / 2 - 0.02;
  o.mat(K.WELL, 0x17191b); o.box(0, 0.46, (zf + zr) / 2, 0.86, 0.22, zf - zr - 0.3); o.mat(K.FLAT, CRV, 90); o.box(0, 0.62, (zf + zr) / 2, s.W, 0.09, zf - zr - 0.1); o.mat(K.FLAT, ZLT, 80); for (const e of [-1, 1]) o.box(e * (hW + 0.005), 0.62, (zf + zr) / 2, 0.02, 0.035, zf - zr - 0.12);
  // blatníky a ojnice, aby to vyzeralo ako parná mašinka
  for (const e of [-1, 1]) for (const z of [s.wb / 2, -s.wb / 2]) { o.mat(K.FLAT, CRV, 90); const A: V3[][] = []; for (let i = 0; i <= 10; i++) { const t = (i / 10) * Math.PI; A.push([[e * (hW - 0.34), s.rw + Math.sin(t) * 0.5, z + Math.cos(t) * 0.5], [e * (hW + 0.02), s.rw + Math.sin(t) * 0.5, z + Math.cos(t) * 0.5]]); } o.patch(A, undefined, e > 0); o.patch(A.map((r) => r.map((p) => [p[0], p[1] - 0.02, p[2]] as V3)), undefined, e < 0); }
  o.mat(K.CHROME, 0xc3c9cd, 60); for (const e of [-1, 1]) o.tube([e * (hW + 0.03), s.rw + 0.06, s.wb / 2], [e * (hW + 0.03), s.rw + 0.06, -s.wb / 2], 0.028, 0.028, 8);
  // kotol s obručami
  const r = 0.46, y = 1.16, z1 = zf - 0.22; o.mat(K.PAINT); o.tube([0, y, zk], [0, y, z1], r, r, 28); for (const z of [zk + 0.12, (zk + z1) / 2, z1 - 0.14]) { o.mat(K.FLAT, ZLT, 60); o.tube([0, y, z - 0.025], [0, y, z + 0.025], r + 0.012, r + 0.012, 28); } o.mat(K.FLAT, CIE, 110); o.tube([0, y, z1 - 0.02], [0, y, z1 + 0.09], r + 0.02, r - 0.04, 28); o.mat(K.FLAT, 0x2a2d30, 90); o.tube([0, y, z1 + 0.08], [0, y, z1 + 0.12], 0.3, 0.27, 24); o.mat(K.FLAT, 0xe4e8ea, 30, 1); o.tube([0, y + 0.02, z1 + 0.1], [0, y + 0.02, z1 + 0.18], 0.13, 0.12, 16);
  // tvár: dve oči a úsmev, nech sa deti neboja
  for (const e of [-1, 1]) { o.mat(K.FLAT, 0xfafaf6, 60); o.tube([e * 0.17, y + 0.2, z1 + 0.08], [e * 0.17, y + 0.2, z1 + 0.125], 0.085, 0.08, 16); o.mat(K.FLAT, CIE, 40); o.tube([e * 0.155, y + 0.19, z1 + 0.12], [e * 0.155, y + 0.19, z1 + 0.135], 0.036, 0.034, 12); } o.mat(K.FLAT, 0xf6f2e6, 80); for (let i = 0; i < 9; i++) { const q = (t: number): V3 => [Math.sin(t) * 0.24, y - 0.02 - Math.cos(t) * 0.2, z1 + 0.128]; o.tube(q(-1 + (i / 9) * 2), q(-1 + ((i + 1) / 9) * 2), 0.018, 0.018, 6); }
  o.mat(K.FLAT, CIE, 100); o.tube([0, y + r - 0.05, z1 - 0.3], [0, y + 0.95, z1 - 0.3], 0.12, 0.13, 18); o.tube([0, y + 0.95, z1 - 0.3], [0, y + 1.22, z1 - 0.3], 0.13, 0.25, 18); o.mat(K.FLAT, CRV, 80); o.tube([0, y + 1.2, z1 - 0.3], [0, y + 1.26, z1 - 0.3], 0.265, 0.265, 18); o.mat(K.FLAT, ZLT, 40); o.tube([0, y + r - 0.04, zk + 0.45], [0, y + r + 0.2, zk + 0.45], 0.17, 0.11, 16); o.tube([0, y + r + 0.2, zk + 0.45], [0, y + r + 0.26, zk + 0.45], 0.11, 0.02, 14);
  // nárazník a pluh
  o.mat(K.FLAT, CRV, 90); o.box(0, 0.66, zf - 0.02, s.W, 0.2, 0.09); for (const e of [-1, 1]) { o.mat(K.FLAT, CIE, 90); o.tube([e * 0.52, 0.66, zf], [e * 0.52, 0.66, zf + 0.12], 0.05, 0.05, 10); o.tube([e * 0.52, 0.66, zf + 0.12], [e * 0.52, 0.66, zf + 0.15], 0.11, 0.11, 14); o.mat(K.FLAT, 0xe4e8ea, 30, 1); o.tube([e * 0.72, 0.86, zf - 0.1], [e * 0.72, 0.86, zf - 0.03], 0.085, 0.08, 14); } o.mat(K.FLAT, CIE, 110); for (let i = -4; i <= 4; i++) o.tube([i * 0.17, 0.5, zf + 0.02], [i * 0.15, 0.2, zf + 0.2 - Math.abs(i) * 0.03], 0.016, 0.016, 5); o.mat(K.PLATE); o.quad([-0.26, 0.6, zf + 0.03], [0.26, 0.6, zf + 0.03], [0.26, 0.72, zf + 0.03], [-0.26, 0.72, zf + 0.03], [0, 1, 1, 0]);
  // kabína: bočnice po pás, stĺpiky, strecha
  const zc = zr + 0.04, W = hW - 0.03; o.mat(K.PAINT); for (const e of [-1, 1]) { o.box(e * W, 0.98, (zc + zk) / 2 - 0.05, 0.05, 0.64, zk - zc - 0.4); for (const z of [zc + 0.05, zk - 0.02]) o.box(e * W, 1.45, z, 0.07, 1.62, 0.07); } o.box(0, 1.1, zk - 0.02, s.W - 0.08, 0.88, 0.06); o.mat(K.FLAT, ZLT, 80); for (const e of [-1, 1]) o.box(e * (W + 0.004), 1.31, (zc + zk) / 2 - 0.05, 0.055, 0.04, zk - zc - 0.38);
  o.mat(K.FLAT, CRV, 90); const N = 8, S: V3[][] = []; for (let i = 0; i <= N; i++) { const t = -1 + (2 * i) / N, x = t * (hW + 0.12), yy = 2.24 + 0.2 * (1 - t * t); S.push([[x, yy, zc - 0.14], [x, yy, zk + 0.2]]); } o.patch(S, undefined, false); o.patch(S.map((q) => q.map((p) => [p[0], p[1] - 0.03, p[2]] as V3)), undefined, true); cipky(o, -hW - 0.12, zk + 0.2, hW + 0.12, zk + 0.2, 2.25, 10); for (const e of [-1, 1]) cipky(o, e * (hW + 0.12), zc - 0.14, e * (hW + 0.12), zk + 0.2, 2.24, 7);
  o.mat(K.INT, 0x6e4a2a, 130); o.box(0, 0.92, zc + 0.36, 0.95, 0.12, 0.42); o.box(0, 1.22, zc + 0.13, 0.95, 0.5, 0.08, 0.1); volant(o, 0, 1.36, zk - 0.33); o.mat(K.FLAT, 0xd9a424, 40); o.tube([0.42, 2.08, zk - 0.2], [0.42, 2.2, zk - 0.2], 0.075, 0.04, 14);
  o.mat(K.FLAT, 0xb01818, 30, 2); for (const e of [-1, 1]) o.box(e * (hW - 0.12), 0.74, zr - 0.01, 0.12, 0.1, 0.03); o.mat(K.WELL, 0x202224); o.tube([0, 0.5, zr + 0.1], [0, 0.5, zr - 0.3], 0.04, 0.04, 8);
  if (s.id === 'expres') expres(o, hW, y, r, z1, zk, zr, zf);
  return { body: o.geometry(), glass: null, wheels: [[wx, s.rw, s.wb / 2], [-wx, s.rw, s.wb / 2], [wx, s.rw, -s.wb / 2], [-wx, s.rw, -s.wb / 2]], seat: [0, 0.98, zc + 0.42], half: [hW, 0.8, (zf - zr) / 2], cy: 1.1 };
}
/** čo z vláčika urobil Zoli: plamene na kotle, kompresor, výfuky z kombajnu, krídlo a prísne obočie */
function expres(o: CB, hW: number, y: number, r: number, z1: number, zk: number, zr: number, zf: number) {
  // plamene na oboch bokoch kotla: jazyky od tváre dozadu
  for (const [c, k, d] of [[0xf08a1c, 1, 0.006], [0xffd23a, 0.62, 0.012]] as [number, number, number][]) { o.mat(K.FLAT, c, 70); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const a0 = -0.62 + i * 0.3, h = 0.15 * k + 0.02, l = (0.74 + (i % 2) * 0.32) * k, R = r + d, q = (a: number, z: number): V3 => [e * Math.cos(a) * R, y + Math.sin(a) * R, z], N = 6; for (let j = 0; j < N; j++) { const t0 = j / N, t1 = (j + 1) / N, b = (t: number) => h * (1 - t) * (1 - t * 0.25), m = (t: number) => a0 + 0.17 * t * t, A = q(m(t0) - b(t0), z1 - 0.03 - l * t0), B = q(m(t0) + b(t0), z1 - 0.03 - l * t0), C = q(m(t1) + b(t1), z1 - 0.03 - l * t1), D = q(m(t1) - b(t1), z1 - 0.03 - l * t1); if (e > 0) o.quad(A, D, C, B); else o.quad(B, C, D, A); } } }
  // obočie a zuby
  o.mat(K.FLAT, CIE, 60); for (const e of [-1, 1]) o.tube([e * 0.07, y + 0.23, z1 + 0.13], [e * 0.28, y + 0.35, z1 + 0.13], 0.026, 0.02, 8); o.mat(K.FLAT, 0xfafaf6, 50); for (let i = -2; i <= 2; i++) o.box(i * 0.068, y - 0.2 + Math.abs(i) * 0.012, z1 + 0.13, 0.052, 0.07, 0.02);
  // kompresor na kotle
  o.mat(K.CHROME, 0xd3d8dc, 40); o.box(0, y + r + 0.1, (zk + z1) / 2 - 0.02, 0.34, 0.2, 0.42); o.box(0, y + r + 0.26, (zk + z1) / 2 + 0.02, 0.24, 0.13, 0.3); o.mat(K.FLAT, 0xb3221c, 60); o.box(0, y + r + 0.27, (zk + z1) / 2 + 0.18, 0.2, 0.08, 0.03); o.mat(K.FLAT, CIE, 100); for (let i = -1; i <= 1; i++) o.tube([-0.2, y + r + 0.1, (zk + z1) / 2 - 0.02 + i * 0.13], [0.2, y + r + 0.1, (zk + z1) / 2 - 0.02 + i * 0.13], 0.03, 0.03, 8);
  // výfuky z kombajnu po bokoch kabíny
  for (const e of [-1, 1]) { const x = e * (hW + 0.1); o.mat(K.CHROME, 0xcfd5d9, 50); o.tube([x, 0.86, zk + 0.12], [x, 2.42, zk + 0.12], 0.07, 0.07, 14); o.tube([x, 2.42, zk + 0.12], [x + e * 0.03, 2.6, zk - 0.05], 0.07, 0.075, 14); o.mat(K.FLAT, 0x2a2d30, 110); o.tube([x, 1.25, zk + 0.12], [x, 1.95, zk + 0.12], 0.092, 0.092, 14); o.tube([x, 0.86, zk + 0.12], [e * 0.3, 0.8, zk + 0.35], 0.06, 0.06, 10); }
  // zadné krídlo
  o.mat(K.FLAT, CIE, 60); for (const e of [-1, 1]) { o.box(e * 0.55, 2.52, zr - 0.02, 0.04, 0.34, 0.16); o.box(e * (hW + 0.1), 2.74, zr - 0.06, 0.03, 0.24, 0.44); } o.mat(K.PAINT); o.box(0, 2.72, zr - 0.06, s2(hW), 0.045, 0.36, -0.16); o.mat(K.FLAT, ZLT, 60); o.box(0, 2.735, zr - 0.21, s2(hW), 0.03, 0.05, -0.16);
  // predný spojler a ťahacie svetlá
  o.mat(K.FLAT, CIE, 70); o.box(0, 0.24, zf + 0.14, s2(hW), 0.05, 0.3); o.mat(K.FLAT, 0xfff2c8, 20, 1); for (const e of [-1, 1]) o.tube([e * 0.42, y + r + 0.12, z1 - 0.02], [e * 0.42, y + r + 0.12, z1 + 0.06], 0.1, 0.1, 16);
}
const s2 = (h: number) => h * 2 + 0.16;
/** rady lavíc vo vagóne (z) a výška sedadla */
export const LAV = { z: [0.95, 0.12, -0.71], y: 0.93, x: 0.45 };
/** vagón: tri lavice, zábradlie a pásikavá strieška */
function vagon(s: Spec): CarGeo {
  const o = new CB(), hW = s.W / 2, zf = s.wb / 2 + s.fo, zr = -s.wb / 2 - s.ro, L = zf - zr, zm = (zf + zr) / 2, wx = hW - s.tw / 2 - 0.02;
  o.mat(K.WELL, 0x17191b); o.box(0, 0.4, zm, 0.8, 0.14, L - 0.5); o.mat(K.FLAT, DRE, 160); o.box(0, 0.52, zm, s.W, 0.08, L); o.mat(K.FLAT, CRV, 90); for (const e of [-1, 1]) o.box(e * hW, 0.52, zm, 0.03, 0.12, L); o.tube([0, 0.5, zf - 0.1], [0, 0.5, zf + 0.42], 0.035, 0.035, 8);
  for (const [z, d] of [[zf - 0.03, 1], [zr + 0.03, -1]]) { o.mat(K.PAINT); o.box(0, 0.88, z, s.W, 0.66, 0.05); o.mat(K.FLAT, ZLT, 80); o.box(0, 1.22, z, s.W + 0.02, 0.05, 0.07); if (d < 0) { o.mat(K.FLAT, 0xb01818, 30, 2); for (const e of [-1, 1]) o.box(e * (hW - 0.12), 0.7, z - 0.03, 0.12, 0.1, 0.03); } }
  for (const z of LAV.z) { o.mat(K.FLAT, DRE, 150); for (const q of [-0.17, 0, 0.17]) o.box(0, LAV.y - 0.03, z + q, s.W - 0.12, 0.035, 0.14); for (let i = 0; i < 3; i++) o.box(0, LAV.y + 0.16 + i * 0.14, z - 0.28 - i * 0.03, s.W - 0.12, 0.1, 0.03); o.mat(K.FLAT, CIE, 110); for (const e of [-1, 1]) { o.box(e * (hW - 0.09), 0.73, z, 0.04, 0.36, 0.34); o.box(e * (hW - 0.09), 1.16, z - 0.29, 0.04, 0.56, 0.05); } }
  o.mat(K.FLAT, 0xf6f2e6, 90); for (const e of [-1, 1]) for (const z of [zf - 0.05, zm, zr + 0.05]) o.tube([e * (hW - 0.04), 0.54, z], [e * (hW - 0.04), 2.16, z], 0.026, 0.026, 8); o.mat(K.FLAT, ZLT, 60); o.tube([-hW + 0.04, 1.3, zf - 0.05], [-hW + 0.04, 1.3, zr + 0.05], 0.018, 0.018, 6);
  const N = 8, P = 7; for (let j = 0; j < P; j++) { o.mat(K.FLAT, j % 2 ? 0xf6f2e6 : ZEL, 150); const a = zr - 0.12 + ((L + 0.24) * j) / P, b = zr - 0.12 + ((L + 0.24) * (j + 1)) / P, S: V3[][] = []; for (let i = 0; i <= N; i++) { const t = -1 + (2 * i) / N, x = t * (hW + 0.1), yy = 2.17 + 0.2 * (1 - t * t); S.push([[x, yy, a], [x, yy, b]]); } o.patch(S, undefined, false); o.patch(S.map((q) => q.map((p) => [p[0], p[1] - 0.025, p[2]] as V3)), undefined, true); }
  for (const e of [-1, 1]) cipky(o, e * (hW + 0.1), zr - 0.12, e * (hW + 0.1), zf + 0.12, 2.18, 14); for (const z of [zr - 0.12, zf + 0.12]) cipky(o, -hW - 0.1, z, hW + 0.1, z, 2.18, 8);
  return { body: o.geometry(), glass: null, wheels: [[wx, s.rw, s.wb / 2], [-wx, s.rw, s.wb / 2], [wx, s.rw, -s.wb / 2], [-wx, s.rw, -s.wb / 2]], seat: [0, LAV.y, LAV.z[0]], half: [hW, 0.6, L / 2], cy: 1.1 };
}
export const senecGeo: Record<string, (s: Spec) => CarGeo> = { vlacik: loko, expres: loko, vagonik: vagon };
