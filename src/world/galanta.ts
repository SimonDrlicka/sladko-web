import { L } from '../core/assets';
import { sever } from '../core/area';
import { town } from '../core/data';
import { SG } from './facade';
import { type Fr, even, flat, onWall, rect, roof, slab, toward } from './kosuty';
import { type K, SPOT, bat, fence, poiLights, rails } from './landmarks';
import { LM } from './lmatlas';
import { bench } from './props';
import { krajMarks, krajStyles } from './galkraj';
import { gympelMarks, gympelStyles } from './gympel';
import { mestoMarks, mestoStyles } from './galmesto';
import { poldomMarks, poldomStyles } from './poldom';
import { V } from './works';

/** Galanta podľa skutočnosti: stanica, oba kaštiele, kostol s dvomi vežami, námestie s radnicou a bankou, vežiak, termál, čistička. Súradnice [x, sever]; nápisy sú vymyslené. */
type Q = [number, number];
export const FP = (v: Fr, s: number, o: number): Q => { const p = v.p(s, o); return [p[0], -p[1]]; };
/** krídlo pre kolíziu a strechu: stred, smer, dĺžka, šírka */
export const wing = (v: Fr, s0: number, s1: number, o0: number, o1: number) => { const p = v.p((s0 + s1) / 2, (o0 + o1) / 2); return [p[0], p[1], v.ux, v.uz, s1 - s0, Math.abs(o1 - o0)]; };
export const own = (x: number, y: number, R = 9) => { const b = bat(x, y, R); if (!b) { console.warn('Galanta: budova chýba', x, y); return null; } (b as any).custom = true; (b as any).nf = true; return b; };
export const gone = (x: number, y: number, R = 6) => { const b = bat(x, y, R); if (b) { b.gone = true; (b as any).nf = true; } };
/** rovná plocha v miestnej sústave stavby */
export const lid = (k: K, R: number[], y: number, l: number, c: number, up = true) => { k.u.mat(l, c, 128); k.u.poly(R.map((q, i) => q - (i % 2 ? k.oz : k.ox)), y, [], up); };
/** hranol s plochou strechou a atikou */
export const blok = (k: K, R: number[], y0: number, y1: number, l: number, c: number, par = 0.4, top = 0x8c8a85, trim = -1) => { k.walls(R, y0, y1 + par, l, c, 230); if (par) { k.walls(R, y1 + par - 0.12, y1 + par, L.flat, trim < 0 ? 0xb9bcbc : trim, 240, 0.06); k.u.mat(l, c, 128); } lid(k, R, y1 + (par ? 0.02 : 0), L.concreteStain, top); if (par) { const r = R.slice(); const back: number[] = []; for (let i = r.length - 2; i >= 0; i -= 2) back.push(r[i], r[i + 1]); k.walls(back, y1, y1 + par, l, c, 200); } };
/** cimburie po obvode */
export const crenel = (k: K, R: number[], y: number, l: number, c: number, w = 0.62, h = 0.72) => { const n = R.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = R[j * 2] - R[i * 2], dz = R[j * 2 + 1] - R[i * 2 + 1], q = Math.hypot(dx, dz); if (q < 0.5) continue; const ux = dx / q, uz = dz / q, m = Math.max(2, Math.round(q / (w * 1.9))); for (let a = 0; a <= m; a++) { const s = (a * q) / m; k.box(R[i * 2] + ux * s + uz * 0.14, y, R[i * 2 + 1] + uz * s - ux * 0.14, w, h, 0.32, l, c, ux, uz); } } };
/** osemhranná vežička s cimburím */
const turret = (k: K, x: number, z: number, r: number, y0: number, y1: number, l: number, c: number, c2 = c) => { k.lathe(x, z, [[r, y0], [r, y1]], 8, l, c, Math.PI / 8); k.lathe(x, z, [[r, y1], [r * 1.32, y1 + 0.35], [r * 1.32, y1 + 0.75], [0.02, y1 + 0.76]], 8, l, c2, Math.PI / 8); for (let i = 0; i < 8; i += 2) { const a = (i / 8) * 6.283; k.box(x + Math.cos(a) * r * 1.1, y1 + 0.75, z + Math.sin(a) * r * 1.1, r * 0.42, 0.5, r * 0.85, l, c2, Math.cos(a), Math.sin(a)); } };
/** kvádrované nárožie */
const quoin = (k: K, v: Fr, s: number, y0: number, y1: number, o: number, c: number) => { for (let y = y0, i = 0; y < y1 - 0.1; y += 0.52, i++) slab(k, v, s, y, o, i % 2 ? 0.62 : 0.88, 0.47, 0.07, L.plasterA, c); };
/** sústava medzi dvomi bodmi inej sústavy */
export const frame = (v: Fr, s0: number, o0: number, s1: number, o1: number) => V(FP(v, s0, o0), FP(v, s1, o1));

/* ------------------------------------------------------------------ štýly domov ------------------------------------------------------------------ */
export function galantaStyles() {
  // verejné stavby, obchody a sklady na východe nemajú domové ploty
  for (const b of town.b) if ((b.x > 3400 || b.x < -4000 || sever(b.x, b.z)) && (b.type === 4 || b.type === 5 || b.type === 3)) (b as any).nf = true;
  mestoStyles(); krajStyles(); gympelStyles(); poldomStyles();
}

/* ------------------------------------------------------------------ železničná stanica ------------------------------------------------------------------ */
const STA: Q = [6028.5, -1969.8];
function sta(k: K) {
  const b = own(...STA); if (!b) return; gone(6027.6, -1980.3, 4); const u = k.u, v = V([6050.4, -1970.2], [5996, -1962.1]), w = frame(v, 55, -11.6, -13, -11.6), CR = 0xe6d29c, BL = 0x5f97c4, DK = 0x2f5f8c, RO = 0x7fb4de, SO = 0xb9b3a2;
  b.wallH = 7.8; b.top = 11; b.wings = [wing(v, 0.3, 28.8, -10.7, 0.3), wing(v, 28.8, 55, -11.6, 0.9), wing(v, -13, 0.3, -10.6, -3.4)] as any;
  const blk = (s0: number, s1: number, o0: number, o1: number, h: number) => { const R = rect(v, s0, s1, o0, o1); k.walls(R, -0.1, h, L.plasterA, CR, 235); k.walls(R, -0.1, 0.75, L.plasterA, SO, 205, 0.05); k.walls(R, h - 0.5, h - 0.2, L.plasterA, BL, 255, 0.05); };
  blk(0.3, 28.8, -10.7, 0.3, 4.7); blk(-13, 0.3, -10.6, -3.4, 4.1); blk(28.8, 55, -11.6, 0.9, 7.8); blk(37, 48, 0.9, 1.7, 8.2); blk(37, 48, -12.3, -11.6, 8.2);
  roof(k, v, 0.3, 28.9, -10.7, 0.3, 4.7, 2.5, 0, 0, 0.55, RO, L.corrugated, [L.plasterA, CR], DK); roof(k, v, -13, 0.4, -10.6, -3.4, 4.1, 1.6, 0, 0, 0.4, RO, L.corrugated, [L.plasterA, CR], DK); roof(k, v, 28.8, 55, -11.6, 0.9, 7.8, 3.1, 0, 0, 0.6, RO, L.corrugated, [L.plasterA, CR], DK);
  { const c = frame(v, 42.5, 2.4, 42.5, -13); roof(k, c, 0.6, 14.9, -5.5, 5.5, 8.1, 3.1, 0, 0, 0.6, RO, L.corrugated, [L.plasterA, CR], DK); }
  // priečelie do ulice: modré šambrány, tabule, okrúhle okno v štíte
  for (const s of [2.6, 6.2, 16.8, 20.4]) onWall(k, v, LM.gstw, s, 0.85, 0.3, 1.45, 2.6, 120); onWall(k, v, LM.gstd, 11.5, 0.05, 0.3, 2.7, 3.1, 170); onWall(k, v, LM.gstd, 25, 0.05, 0.3, 2.3, 2.9, 150);
  for (const s of [30.7, 34.3, 50, 53]) { onWall(k, v, LM.gstw, s, 4.75, 0.9, 1.3, 2.15, 60); onWall(k, v, LM.gstw, s, 0.85, 0.9, 1.45, 2.6, 120); } for (const s of [39.2, 42.5, 45.8]) { onWall(k, v, LM.gstw, s, 4.85, 1.7, 1.35, 2.25, 70); onWall(k, v, LM.gstd, s, 0.05, 1.7, 2.8, 3.05, 190); }
  onWall(k, v, LM.gsto, 42.5, 9.2, 1.72, 1.35, 1.35, 60); onWall(k, v, SG.gsta, 42.5, 7.42, 1.72, 6, 0.74, 200);
  for (const [s, o] of [[0.75, 0.3], [28.4, 0.32], [29.3, 0.9], [36.5, 0.92], [37.5, 1.7], [47.5, 1.7], [54.5, 0.9]]) quoin(k, v, s, 0.75, s < 28.5 ? 4.1 : 7.2, o, BL);
  // strieška pozdĺž priečelia a oblúková nad hlavným vchodom
  { const P = (s: number, o: number) => FP(v, s, o), cap = (r: Q[], y: number, t: number) => { const R = flat(r); k.walls(R, y, y + t, L.flat, DK, 210); lid(k, R, y + t, L.corrugated, RO); lid(k, R, y, L.flat, 0xe9e6da, false); };
    cap([P(36.3, 0.4), P(-0.4, 0.4), P(-0.4, 3.1), P(36.3, 3.1)].reverse() as Q[], 3.55, 0.3); cap([P(36.3, 1), P(36.3, 4.5), P(38.8, 5.2), P(42, 6.4), P(45, 6.8), P(48.4, 6.4), P(51.5, 5.2), P(54.6, 2.6), P(54.6, 1)], 3.75, 0.34);
    for (const s of [1, 7, 13, 19, 25, 31]) { const [x, y] = P(s, 2.85); k.lathe(x, -y, [[0.075, 0], [0.075, 3.55]], 8, L.flat, BL, 0, 80); rails.push([x, -y, 1, 0, 0.09, 1.6, 0.09]); } for (const [s, o] of [[37.2, 4.4], [42.2, 6.1], [47.8, 6.1], [53, 3.6]]) { const [x, y] = P(s, o); k.lathe(x, -y, [[0.09, 0], [0.09, 3.75]], 8, L.flat, BL, 0, 80); rails.push([x, -y, 1, 0, 0.1, 1.7, 0.1]); }
    onWall(k, v, SG.gstan, 19, 3.9, 3.1, 9.4, 0.72, 90); onWall(k, v, SG.gbuf, 11.5, 4.02, 0.42, 2.7, 0.55, 200); for (const s of [6, 19, 31, 45]) { const p = v.p(s, 2.2); poiLights.push({ x: p[0], y: 3.3, z: p[1], c: 0xffe8c4, r: 14 }); } }
  // strana k perónom: široká strieška na modrých stĺpoch
  for (const s of [4, 9, 14, 24, 32, 37, 42, 50, 58, 64]) onWall(k, w, s === 14 || s === 32 || s === 50 ? LM.gstd : LM.gstw, s, s === 14 || s === 32 || s === 50 ? 0.4 : 1.2, s > 26 ? -0.9 : s > 7 && s < 18 ? 0.7 : 0, s === 14 || s === 32 || s === 50 ? 2.4 : 1.4, s === 14 || s === 32 || s === 50 ? 2.8 : 2.3, 130);
  for (const s of [3.5, 21, 24.5]) onWall(k, w, LM.gstw, s, 4.9, 0, 1.3, 2.15, 60); for (const s of [9.3, 12.5, 15.7]) onWall(k, w, LM.gstw, s, 4.9, 0.7, 1.3, 2.15, 60); onWall(k, w, LM.gsto, 12.5, 9.2, 0.72, 1.35, 1.35, 60);
  { const R = rect(w, -1.4, 67.4, -0.2, 7.2); k.walls(R, 3.9, 4.25, L.flat, DK, 210); lid(k, R, 4.26, L.corrugated, RO); lid(k, R, 3.9, L.flat, 0xe6e4da, false); for (let s = 1; s < 67; s += 6.5) { const p = w.p(s, 6.1); k.lathe(p[0], p[1], [[0.16, 0.3], [0.09, 0.9], [0.09, 3.3], [0.2, 3.9]], 8, L.flat, BL, 0, 80); rails.push([p[0], p[1], 1, 0, 0.1, 1.9, 0.1]); const q = w.p(s + 3.2, 3.4); poiLights.push({ x: q[0], y: 3.6, z: q[1], c: 0xfff0d2, r: 12 }); } for (const s of [13, 47]) onWall(k, w, SG.gsta, s, 4.4, 7.05, 5, 0.62, 220); }
  k.walls(rect(w, -1.4, 67.4, 0, 7.3), -0.1, 0.36, L.concrete, 0xb1ada2, 200); lid(k, rect(w, -1.4, 67.4, 0, 7.3), 0.36, L.pavers, 0xa7a298); rails.push([...w.p(33, 3.65), w.ux, w.uz, 34.4, 0.18, 3.65, 1]);
  for (const s of [6.5, 20, 38, 56]) { const p = w.p(s, 1.1); bench(u, p[0] - k.ox, p[1] - k.oz, w.ux, w.uz); }
  SPOT.gsta = v.p(43, 10); SPOT.gper = w.p(33, 5);
}

/* ------------------------------------------------------------------ neogotický kaštieľ ------------------------------------------------------------------ */
const KAS: Q = [6997.2, -1206.2];
function neogotic(k: K) {
  const b = own(...KAS); if (!b) return; const v = V([6964.5, -1184.4], [7000.7, -1231.7]), u = k.u, C = 0xeedcae, SOC = 0xb09a7c, RF = 0xc9683c, pl = L.plasterOld, H = 10.5;
  b.wallH = H; b.top = 26; const low = frame(v, 63.4, -14.6, 58.6, -50.5);
  b.wings = [wing(v, 0, 59.6, -15.4, 0), wing(v, -10, 0, -14.4, 5), wing(v, 59.6, 68.7, -6.4, 3), wing(v, 51.2, 63.4, -14.6, -5), wing(low, 0, 36.2, -11.6, 0)] as any;
  const blk = (s0: number, s1: number, o0: number, o1: number, h: number, sk = 0.95) => { const R = rect(v, s0, s1, o0, o1); k.walls(R, -0.1, h, pl, C, 225); k.walls(R, -0.1, sk, L.stone, SOC, 195, 0.07); return R; };
  const M = blk(0, 59.6, -15.4, 0, H); blk(-10, 0, -8.5, 4.9, H - 0.6); blk(-5, 0.2, -14.5, -8.4, H - 0.6); blk(59.5, 63.4, -14.7, -6.2, H); k.walls(M, 5.05, 5.3, pl, 0xe6dab8, 240, 0.08);
  roof(k, v, 0, 63, -15.4, 0, H, 6.1, 0, 5.2, 0.35, RF, L.tile, [pl, C]); roof(k, frame(v, -10, 4.9, 0, 4.9), 0, 10, -13.4, 0, H - 0.6, 4.7, 3.6, 0, 0.35, RF, L.tile, [pl, C]); roof(k, v, -5, 1, -14.5, -8.4, H - 0.6, 3.2, 2, 0, 0.3, RF, L.tile, [pl, C]);
  const nv = frame(v, 59.6, -15.4, 0, -15.4); // zadná strana, zľava doprava
  // rizality s vežičkami, trojdielne okná hore, malé dole, vlys pod strechou
  const riz = (f: Fr, s0: number, s1: number, d: number, back = false) => { const m = (s0 + s1) / 2, h = 13.2, w = s1 - s0, R = rect(f, s0, s1, -0.4, d); k.walls(R, -0.1, H + 1, pl, C, 230); k.walls(R, -0.1, 0.95, L.stone, SOC, 195, 0.06); k.walls(R, 5.05, 5.3, pl, 0xe6dab8, 240, 0.08);
    for (const [s, r] of [[s0, 0.52], [s1, 0.52], [m - w * 0.24, 0.36], [m + w * 0.24, 0.36]]) { const p = f.p(s, d); turret(k, p[0], p[1], r, r > 0.5 ? 0 : H - 0.4, r > 0.5 ? h : h + 0.5, pl, C, 0xe3d6b2); }
    { const P = (s: number, y: number) => { const p = f.p(s, d + 0.02); return [p[0] - k.ox, y, p[1] - k.oz]; }; u.mat(pl, C, 128); toward(u, [P(s0, H + 0.9), P(s1, H + 0.9), P(s1, H + 1.3), P(m + w * 0.24, H + 1.9), P(m, H + 3.1), P(m - w * 0.24, H + 1.9), P(s0, H + 1.3)], [[0, 0], [w, 0], [w, 0.4], [w * 0.74, 1], [w / 2, 2.2], [w * 0.26, 1], [0, 0.4]], [f.nx, 0, f.nz]); const c = f.p(m, d - 0.2); k.box(c[0], H + 0.4, c[1], w * 0.5, 1.5, 0.34, pl, C, f.ux, f.uz); }
    onWall(k, f, LM.gwin, m, 5.55, d, 2.7, 3.7, 40); onWall(k, f, LM.gquat, m, H + 0.75, d + 0.03, 1.1, 1.1, 0); if (!back) for (const q of [-0.21, 0.21]) onWall(k, f, LM.gwinS, m + w * q, 1.35, d, 1.2, 2.3, 30); const fr = frame(f, m, 0.4, m, -7.8); roof(k, fr, 0.2, 7.6, -w * 0.36, w * 0.36, H + 0.4, 2.2, 0, 0, 0.2, RF, L.tile, [pl, C]); };
  riz(v, 12.9, 19.4, 0.55); riz(v, 25.3, 32.5, 0.6, true); riz(v, 37.4, 45, 0.6); riz(nv, 59.6 - 44.3, 59.6 - 36.8, 0.45, true); riz(nv, 59.6 - 20.1, 59.6 - 12.6, 0.45, true);
  for (const s of [2.4, 6, 9.6, 21.2, 34.8, 47.6, 51.2, 54.8, 58]) onWall(k, v, LM.gwinS, s, 1.35, 0, 1.2, 2.3, 25); for (const s of [6, 22.4, 34.9, 49.5, 55]) onWall(k, v, LM.gwin, s, 5.55, 0, s === 22.4 || s === 34.9 ? 2.1 : 2.7, s === 22.4 || s === 34.9 ? 2.9 : 3.7, 40);
  for (const s of [3, 7.5, 12, 24.2, 27, 48, 52, 56]) onWall(k, nv, LM.gwinS, s, 1.35, 0, 1.2, 2.3, 25); for (const s of [7.5, 27.4, 50, 55]) onWall(k, nv, LM.gwin, s, 5.55, 0, 2.7, 3.7, 40);
  for (const [a, c] of [[0.2, 12.7], [19.6, 25.2], [32.7, 37.2], [45.2, 59.4]]) { const n = Math.max(1, Math.round((c - a) / 3.2)), q = (c - a) / n; for (let i = 0; i < n; i++) { onWall(k, v, LM.gfriz, a + (i + 0.5) * q, H - 1.05, 0, q, 0.95, 0); onWall(k, nv, LM.gfriz, 59.6 - a - (i + 0.5) * q, H - 1.05, 0, q, 0.95, 0); } }
  // terasa nad vchodom do parku: brána, cimburie
  { const R = rect(v, 26.2, 31.7, 0.55, 3.6); k.walls(R, -0.1, 5.1, pl, C, 230); k.walls(R, -0.1, 0.95, L.stone, SOC, 195, 0.06); k.walls(R, 4.7, 4.95, pl, 0xe6dab8, 240, 0.1); lid(k, R, 5.1, L.pavers, 0xa59c88); crenel(k, R, 5.1, pl, C, 0.5, 0.62); onWall(k, v, LM.gdoor, 28.95, 0.15, 3.6, 2.7, 3.7, 40); rails.push([...v.p(28.95, 2.1), v.ux, v.uz, 2.75, 2.6, 1.55]); slab(k, v, 28.95, 0, 3.6, 4.2, 0.16, 1.7, L.stone, 0xa59b88); slab(k, v, 28.95, 0.16, 3.6, 3.6, 0.14, 1, L.stone, 0xaea491); for (const s of [26.2, 31.7]) { const p = v.p(s, 3.6); turret(k, p[0], p[1], 0.34, 0, 5.4, pl, C, 0xe3d6b2); } }
  // zadný podjazd s oblúkmi a miestnosťou nad ním
  { const f = frame(v, 31.4, -20.8, 25.3, -20.8), L0 = 6.1, D = 5.6, R = rect(v, 25.3, 31.4, -20.8, -15.2); for (const [s, o] of [[0.6, -0.6], [5.5, -0.6]]) slab(k, f, s, -0.1, o - 0.45, 1.2, 4.4, 1.1, pl, C); k.walls(R, 4.2, H - 0.4, pl, C, 230); lid(k, R, 4.2, pl, 0xcbbd97, false); k.walls(R, 4.95, 5.2, pl, 0xe6dab8, 240, 0.08); onWall(k, f, LM.gwin, L0 / 2, 5.55, 0, 2.7, 3.7, 40); roof(k, frame(f, L0 / 2, 0.1, L0 / 2, -D - 2), 0, D + 1.6, -L0 / 2, L0 / 2, H - 0.4, 2.7, 0, 0, 0.3, RF, L.tile, [pl, C]); crenel(k, R, H - 0.4, pl, C, 0.5, 0.55); onWall(k, nv, LM.gdoor, 31.2, 0.1, 0, 2.5, 3.4, 40); for (const s of [0.6, 5.5]) rails.push([...f.p(s, -0.6), f.ux, f.uz, 0.6, 2.1, 0.55]); }
  for (const s of [-5, -1.6]) { onWall(k, frame(v, -10, 4.9, 0, 4.9), LM.gwinS, s + 10, 1.35, 0, 1.2, 2.3, 25); onWall(k, frame(v, -10, 4.9, 0, 4.9), LM.gwinS, s + 10, 5.9, 0, 1.2, 2.3, 25); } { const g = frame(v, -10, -8.5, -10, 4.9); for (const s of [3, 6.7, 10.4]) onWall(k, g, LM.gwinS, s, 5.9, 0, 1.2, 2.3, 25); onWall(k, g, LM.gdoor, 6.7, 0.1, 0, 2.5, 3.4, 40); for (const s of [0, 13.4]) { const p = g.p(s, 0); turret(k, p[0], p[1], 0.5, 0, H + 1.6, pl, C, 0xe3d6b2); } }
  // veža: sedem okien s okenicami, okrúhle okná, cimburie a nárožné vežičky
  { const T0 = 59.6, T1 = 68.7, O0 = -6.3, O1 = 3, R = rect(v, T0, T1, O0, O1), Y = 22.4; k.walls(R, -0.1, Y, pl, C, 240); k.walls(R, -0.1, 1.1, L.stone, SOC, 195, 0.08); for (const y of [5.05, H - 0.1, 15.7]) k.walls(R, y, y + 0.28, pl, 0xe6dab8, 245, 0.1); k.walls(R, Y - 0.35, Y + 0.05, pl, 0xe6dab8, 250, 0.32); k.walls(R, Y, Y + 0.95, pl, C, 245, 0.3); lid(k, R, Y + 0.3, L.concreteStain, 0x8c857a);
    const c = v.p((T0 + T1) / 2, (O0 + O1) / 2), RR = k.ringOf(c[0], c[1], T1 - T0 + 0.6, O1 - O0 + 0.6, v.ux, v.uz); crenel(k, RR, Y + 0.95, pl, C, 0.66, 0.8); k.lathe(c[0], c[1], [[5.4, Y + 0.6], [1.5, Y + 2.7]], 4, L.tile, RF, Math.atan2(v.uz, v.ux) + Math.PI / 4); k.lathe(c[0], c[1], [[1.5, Y + 2.7], [1.5, Y + 3.3], [0.05, Y + 4.2]], 4, L.flat, 0x9fc0cc, Math.atan2(v.uz, v.ux) + Math.PI / 4, 40);
    for (const [s, o] of [[T0, O0], [T1, O0], [T0, O1], [T1, O1]]) { const p = v.p(s, o); turret(k, p[0], p[1], 0.82, 16.6, Y + 3, pl, C, 0xe3d6b2); k.lathe(p[0], p[1], [[0.1, 15.4], [0.82, 16.6]], 8, pl, 0xe3d6b2, Math.PI / 8); }
    const F: [Fr, number][] = [[frame(v, T0, O1, T1, O1), 9.1], [frame(v, T1, O1, T1, O0), 9.3], [frame(v, T1, O0, T0, O0), 9.1], [frame(v, T0, O0, T0, O1), 9.3]]; F.forEach(([f, l], i) => { for (let q = 0; q < 7; q++) onWall(k, f, LM.gwinT, l / 2 + (q - 3) * 1.02, 17.6, 0, 0.92, 2.55, 0); for (const q of [-2.6, 2.6]) onWall(k, f, LM.gquat, l / 2 + q, 14, 0, 1.15, 1.15, 0); for (let q = 0; q < 3; q++) onWall(k, f, LM.gfriz, l / 2 + (q - 1) * (l / 3), 20.95, 0, l / 3, 0.95, 0); if (i < 2) { onWall(k, f, LM.gwin, l / 2 - (i ? 2.6 : 0), 5.6, 0, 2.7, 3.7, 40); for (const q of i ? [-3] : [-2.4, 2.4]) onWall(k, f, LM.gwinS, l / 2 + q, 1.5, 0, 1.2, 2.3, 25); onWall(k, f, LM.gwinS, l / 2 - (i ? 2.6 : 0), 11, 0, 1.3, 2.5, 25); } });
    // okrúhle schodisko na nároží
    const p = v.p(69.1, -1.9); k.lathe(p[0], p[1], [[2.15, 0], [2.15, 1.1], [2, 1.15], [2, 15.2], [2.3, 15.6], [2.3, 16.1], [0.05, 18.6]], 12, pl, C, 0); for (const [y, a] of [[3, 0.2], [6.5, 0.9], [10, 0.2], [13, 0.9]]) { const A = Math.atan2(v.uz, v.ux) + a - 0.5; k.box(p[0] + Math.cos(A) * 2.0, y, p[1] + Math.sin(A) * 2.0, 0.08, 1.5, 0.5, L.flat, 0x2b302f, Math.cos(A), Math.sin(A)); } rails.push([p[0], p[1], 1, 0, 1.7, 6, 1.7]); SPOT.gveza = [c[0], c[1]]; }
  // nízke krídlo so stupňovitým štítom
  { const R = rect(low, 0, 36.2, -11.6, 0); k.walls(R, -0.1, 5.2, pl, C, 225); k.walls(R, -0.1, 0.8, L.stone, SOC, 195, 0.06); roof(k, low, 0, 36.2, -11.6, 0, 5.2, 5.4, 0, 0, 0.35, RF, L.tile, [pl, C]); for (const s of even(36, 7, 1)) onWall(k, low, LM.gwinS, s, 1.5, 0, 1.2, 2.3, 25); const q = frame(low, 36.2, -11.6, 0, -11.6); for (const s of even(36, 7, 1)) onWall(k, q, s > 16 && s < 21 ? LM.gdoor : LM.gwinS, s, s > 16 && s < 21 ? 0.1 : 1.5, 0, s > 16 && s < 21 ? 2.3 : 1.2, s > 16 && s < 21 ? 3.1 : 2.3, 25); const e = frame(low, 36.2, 0, 36.2, -11.6); for (let i = 0; i < 5; i++) for (const m of [-1, 1]) slab(k, e, 5.8 + m * (5.3 - i * 1.1), 5, -0.2, 1.15, 1.3 + i * 1.12, 0.42, pl, C); slab(k, e, 5.8, 5, -0.2, 1.4, 7, 0.42, pl, C); onWall(k, e, LM.gwin, 5.8, 5.3, 0.23, 2.2, 3, 30); for (const s of [2.6, 9]) onWall(k, e, LM.gwinS, s, 1.5, 0, 1.2, 2.3, 25); }
  // komíny, kríž a delá pred terasou
  for (const [s, o] of [[8, -4.5], [15, -11], [23, -5], [34, -10.5], [41, -4.5], [50, -10.5]]) { const p = v.p(s, o); k.box(p[0], H + 1.5, p[1], 0.75, 4.6, 0.75, L.brick, 0xa8674a, v.ux, v.uz); k.box(p[0], H + 6.05, p[1], 0.92, 0.16, 0.92, L.concrete, 0xa39c8d, v.ux, v.uz); }
  { const p = v.p(24.4, 6); k.box(p[0], 0, p[1], 0.8, 0.5, 0.8, L.stone, 0xb4a98f, v.ux, v.uz); k.box(p[0], 0.5, p[1], 0.24, 1.7, 0.2, L.stone, 0xc2b79c, v.ux, v.uz); k.box(p[0], 1.45, p[1], 0.95, 0.24, 0.2, L.stone, 0xc2b79c, v.ux, v.uz); }
  for (const s of [35.5, 39.5]) { const p = v.p(s, 6.5), W = (a: number, y: number, o: number) => { const q = v.p(s + a, 6.5 + o); return [q[0] - k.ox, y, q[1] - k.oz]; }; void p; u.mat(L.flat, 0x3c4238, 70); u.tube(W(0, 0.75, -0.8), W(0, 1.1, 1.5), 0.13, 0.08, 9, true); u.tube(W(-0.6, 0.55, 0), W(0.6, 0.55, 0), 0.05, 0.05, 6, true); for (const a of [-0.6, 0.6]) { u.mat(L.planksH, 0x5b4431); u.tube(W(a - 0.04, 0.55, 0), W(a + 0.04, 0.55, 0), 0.55, 0.55, 14, true); u.mat(L.flat, 0x8a7a5c); u.tube(W(a - 0.05, 0.55, 0), W(a + 0.05, 0.55, 0), 0.38, 0.38, 14, true); } }
  // plot parku: biely múrik a kované kopije
  { const p: Q[] = [[6930.5, -1200.5], [6944.5, -1218.7], [6960.5, -1239.7], [6997.5, -1284.7], [7041, -1341]]; for (let i = 0; i + 1 < p.length; i++) { const e = V(p[i], p[i + 1]); fence(k, flat([p[i], p[i + 1]]), 'orn', 0x2c3236, 1.75, 0.55); k.box(e.x, 0, e.z, e.l, 0.55, 0.42, L.plasterA, 0xe6e2d6, e.ux, e.uz); rails.push([e.x, e.z, e.ux, e.uz, e.l / 2, 1.1, 0.16, 1]); for (let s = 0; s <= e.l; s += 6.4) { const q = e.p(s, 0); k.box(q[0], 0, q[1], 0.16, 2.6, 0.16, L.flat, 0x23282c, e.ux, e.uz); k.lathe(q[0], q[1], [[0.02, 2.95], [0.12, 2.72], [0.08, 2.6]], 6, L.flat, 0x23282c); } } }
  SPOT.gkas = v.p(29, 12); SPOT.gkasz = v.p(28.4, -27);
}

/* ------------------------------------------------------------------ kostol s dvomi vežami ------------------------------------------------------------------ */
const KOS: Q = [6710.2, -1276.1];
function twin(k: K) {
  const b = own(...KOS); if (!b) return; b.type = 5; const ax = 0.525, ay = -0.851, F: Q = [6702.2, -1264.5], P = (r: number, d: number): Q => [F[0] + ay * r + ax * d, F[1] - ax * r + ay * d], v = V(P(-8.6, 0), P(8.6, 0)), C = 0xead9a0, W = 0xf7f0da, GR = 0xb1aca0, RF = 0xb5603e, u = k.u, M = 8.6;
  b.wallH = 9.4; b.top = 30; b.wings = [wing(v, 0.1, 17.1, -18.6, 0), wing(v, 2.6, 14.6, -31, -18.6), wing(v, 0.4, 5.7, -3.1, 2.3), wing(v, 11.5, 16.8, -3.1, 2.3), wing(v, -1.6, 2.6, -26.8, -19.5), wing(v, 14.6, 17.4, -27.7, -20.8)] as any;
  const blk = (R: number[], h: number) => { k.walls(R, -0.1, h, L.plasterA, C, 235); k.walls(R, -0.1, 1, L.stone, GR, 200, 0.07); k.walls(R, h - 0.75, h - 0.5, L.plasterB, W, 250, 0.1); k.walls(R, h - 0.42, h, L.plasterB, W, 255, 0.28); };
  // loď, svätyňa s mnohouholníkovým záverom, sakristie
  const nave = rect(v, 0.1, 17.1, -18.6, 0); blk(nave, 9.4); roof(k, frame(v, M, 0.2, M, -18.6), 0, 18.8, -8.5, 8.5, 9.4, 7.4, 0, 0, 0.4, RF, L.tile, [L.plasterA, C]);
  { const f = frame(v, M, -18.6, M, -33.4), ch = flat([FP(v, 2.6, -18.6), FP(v, 2.6, -28.6), FP(v, 5.6, -33), FP(v, 11.6, -33), FP(v, 14.6, -28.6), FP(v, 14.6, -18.6)]); blk(ch, 9); roof(k, f, -0.4, 11, -6, 6, 9, 5.4, 0, 0, 0.35, RF, L.tile, [L.plasterA, C]); const T = (s: number, o: number, y: number) => { const p = v.p(s, o); return [p[0] - k.ox, y, p[1] - k.oz]; }, top = T(M, -28.4, 14.4), e: Q[] = [[2.2, -28.4], [5.4, -33.4], [11.8, -33.4], [15, -28.4]]; u.mat(L.tile, RF, 128); for (let i = 0; i < 3; i++) toward(u, [T(e[i][0], e[i][1], 8.7), T(e[i + 1][0], e[i + 1][1], 8.7), top], [[0, 0], [6, 0], [3, 7]], [(v.nx * -1 + v.ux * (i - 1)) * 1, 1, v.nz * -1 + v.uz * (i - 1)]); for (const [a, c] of [[2.6, 5.6], [11.6, 14.6]] as Q[]) { const g = a < 5 ? V(FP(v, 5.6, -33), FP(v, 2.6, -28.6)) : V(FP(v, 14.6, -28.6), FP(v, 11.6, -33)); void c; onWall(k, g, LM.gkw, g.l / 2, 3.6, 0, 1.4, 3.3, 90); } }
  for (const [s0, s1, o0, o1] of [[-1.6, 2.7, -26.8, -19.5], [14.5, 17.4, -27.7, -20.8]]) { const R = rect(v, s0, s1, o0, o1), l = s0 < 0; blk(R, 5.4); const f = l ? frame(v, s1, -23.1, s0, -23.1) : frame(v, s0, -24.2, s1, -24.2); roof(k, f, -0.3, s1 - s0, -3.6, 3.6, 5.4, 2.3, 0, 2, 0.3, RF, L.tile, [L.plasterA, C]); const g = l ? frame(v, s0, o0, s0, o1) : frame(v, s1, o1, s1, o0); onWall(k, g, LM.gkw, 2.2, 2, 0, 0.9, 2.1, 60); slab(k, g, 5, 0.05, 0, 1, 2.2, 0.06, L.woodV, 0x5a3a24); }
  const Lf = frame(v, 0.1, -18.6, 0.1, 0), Rt = frame(v, 17.1, 0, 17.1, -18.6); for (const [f, m] of [[Lf, 0], [Rt, 1]] as [Fr, number][]) { for (const s of [3.4, 8.6, 13.4]) onWall(k, f, LM.gkw, m ? 18.6 - s : s, 3.5, 0, 1.5, 3.6, 90); for (const s of [1, 6, 11, 16]) slab(k, f, m ? 18.6 - s : s, 1, 0, 0.7, 7.6, 0.14, L.plasterB, W); } for (const [s0, m] of [[2.6, 0], [14.6, 1]] as Q[]) { const f = m ? frame(v, s0, -18.6, s0, -28.6) : frame(v, s0, -28.6, s0, -18.6); onWall(k, f, LM.gkw, m ? 1.1 : 8.9, 6, 0, 1.1, 2.4, 60); }
  // stred priečelia: portál, socha, hodiny a štít s vázami
  { const R = rect(v, 5.6, 11.6, -0.6, 1.1); blk(R, 9.6); slab(k, v, M, 0, 1.1, 3.6, 0.18, 1.8, L.stone, GR); slab(k, v, M, 0.18, 1.1, 3, 0.16, 1, L.stone, GR); onWall(k, v, LM.cdoor, M, 0.3, 1.1, 2.3, 3.3, 30); slab(k, v, M, 3.65, 1.1, 3.2, 0.28, 0.35, L.plasterB, W); for (const s of [-1.45, 1.45]) slab(k, v, M + s, 0.3, 1.1, 0.4, 3.35, 0.2, L.plasterB, W); onWall(k, v, LM.gkw, M, 5.1, 1.1, 1.5, 3.2, 70); for (const s of [-2.35, 2.35]) { onWall(k, v, LM.gkst, M + s, 5.3, 1.1, 1, 2.1, 0); slab(k, v, M + s, 1, 1.1, 0.7, 7.8, 0.12, L.plasterB, W); }
    const P3 = (s: number, y: number, o: number) => { const p = v.p(s, o); return [p[0] - k.ox, y, p[1] - k.oz]; }, G: Q[] = [[5.6, 9.6], [11.6, 9.6], [11.6, 10.6], [10.7, 11.2], [10.1, 12.6], [M, 13.9], [7.1, 12.6], [6.5, 11.2], [5.6, 10.6]]; u.mat(L.plasterA, C, 128); toward(u, G.map(([s, y]) => P3(s, y, 0.9)), G, [v.nx, 0, v.nz]); toward(u, G.map(([s, y]) => P3(s, y, 0.5)), G, [-v.nx, 0, -v.nz]); u.mat(L.plasterB, W, 128); for (let i = 2; i < 8; i++) u.tube(P3(G[i][0], G[i][1], 0.72), P3(G[i + 1][0], G[i + 1][1], 0.72), 0.14, 0.14, 5, true); onWall(k, v, LM.gkclk, M, 10.3, 0.92, 1.75, 1.75, 180); { const p = v.p(M, 0.72); k.cross(p[0], 13.9, p[1], 1.1, v.ux, v.uz); } for (const s of [5.9, 11.3]) { const p = v.p(s, 0.72); k.lathe(p[0], p[1], [[0.3, 10.6], [0.34, 10.9], [0.16, 11.1], [0.36, 11.6], [0.3, 12], [0.05, 12.4]], 10, L.stone, 0xd8d0bc); } }
  // veže: nárožné lizény, okno, zvukové okno, hodiny a tmavá cibuľa
  for (const s0 of [0.4, 11.5]) { const c = v.p(s0 + 2.65, -0.4), sq = (d: number) => k.ringOf(c[0], c[1], d, d, v.ux, v.uz), A = Math.atan2(v.uz, v.ux); k.walls(sq(5.3), -0.1, 17.4, L.plasterA, C, 245); k.walls(sq(5.3), -0.1, 1.1, L.stone, GR, 200, 0.09); for (const y of [9.2, 13.1]) { k.walls(sq(5.3), y - 0.25, y, L.plasterB, W, 250, 0.12); k.walls(sq(5.3), y, y + 0.3, L.plasterB, W, 255, 0.3); } k.walls(sq(5.3), 16.9, 17.2, L.plasterB, W, 250, 0.18); k.walls(sq(5.3), 17.2, 17.65, L.plasterB, W, 255, 0.45); lid(k, sq(5.3), 17.6, L.flat, 0x3b4644);
    for (const [q, z, l] of [[v.ux, v.uz, 0], [-v.ux, -v.uz, 0], [v.nx, v.nz, 1], [-v.nx, -v.nz, 0]]) { const X = c[0] + q * 2.65, Z = c[1] + z * 2.65; for (const s of [-1, 1]) k.box(X + z * s * 2.2 + q * 0.05, 1, Z - q * s * 2.2 + z * 0.05, 0.72, 15.9, 0.12, L.plasterB, W, z, -q); k.cell(LM.belfry, X, 9.9, Z, q, z, 1.45, 2.75, 0); k.cell(LM.gkclk, X, 14.2, Z, q, z, 1.8, 1.8, 180); if (l) { k.cell(LM.gkw, X, 4.4, Z, q, z, 1.25, 3, 60); k.cell(LM.gkst, X, 1.35, Z, q, z, 1, 2.1, 0); } }
    k.lathe(c[0], c[1], [[2.95, 17.6], [2.75, 18.3], [2.95, 19.4], [2.7, 20.6], [1.75, 21.9], [1.1, 22.7], [0.95, 23.1], [1.05, 23.3], [1.05, 24.8], [1.25, 25], [1.15, 25.7], [0.55, 26.6], [0.2, 27.3], [0.06, 28.6]], 12, L.flat, 0x3f4d49, A + Math.PI / 12, 70); for (let i = 0; i < 6; i++) { const a = A + (i / 6) * 6.283; k.box(c[0] + Math.cos(a) * 1.02, 23.45, c[1] + Math.sin(a) * 1.02, 0.06, 1.15, 0.42, L.flat, 0x1b1f1e, Math.cos(a), Math.sin(a)); } k.lathe(c[0], c[1], [[0.05, 28.4], [0.2, 28.65], [0.05, 28.9]], 8, L.flat, 0xc9a23e, 0, 40); k.cross(c[0], 28.8, c[1], 1.15, v.ux, v.uz); }
  SPOT.gkos = v.p(M, 12); poiLights.push({ x: v.p(M, 5)[0], y: 4.5, z: v.p(M, 5)[1], c: 0xffe0b0, r: 16 });
}

export function galantaMarks(at: (x: number, y: number, f: (k: K) => void) => void) { at(...STA, sta); at(...KAS, neogotic); at(...KOS, twin); mestoMarks(at); krajMarks(at); gympelMarks(at); poldomMarks(at); }
