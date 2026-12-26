import { L } from '../core/assets';
import { town, type Bld } from '../core/data';
import { hash2, pointInRing, rng } from '../core/util';
import type { Style } from './buildings';
import { FA, SG } from './facade';
import type { FStyle } from './fences';
import { apron } from './fuel';
import { type K, bat, poiLights, rails } from './landmarks';
import { bays } from './lots';
import { V, plant, thin } from './works';

/** Drobnosti jednotlivých ulíc podľa pohľadu z ulice: farby domov, ploty, živé ploty, smreky v predzáhradkách. Súradnice [x, sever]. */
type Q = [number, number];
const look = (x: number, y: number, s: Style, ty?: number, R = 14): Bld | null => { const b = bat(x, y, R); if (!b) return null; (b as any).style = { ...((b as any).style || {}), ...s }; if (ty !== undefined) b.type = ty; return b; };
const tall = (x: number, y: number, r: number, h: number, sp: number) => { plant(x, y, r, h, sp); const l = town.at(x, -y).trees; (l[l.length - 1] as any).hh = h; };
const wall = (p: Q[], fs: Partial<FStyle>) => town.at(p[0][0], -p[0][1]).walls.push({ kind: 'wall', h: '', p: Float32Array.from(p.flatMap(([x, y]) => [x, -y])), fs: { k: 'wall', h: 1.7, base: 0.2, col: 0x6b7a70, pc: 0xefece4, pl: L.plasterA, bc: 0x9a958c, gate: 'sheet', gh: 1.7, ...fs } } as any);
const hedge = (p: Q[], h: number, w: number) => town.at(p[0][0], -p[0][1]).hedges.push({ p: Float32Array.from(p.flatMap(([x, y]) => [x, -y])), h, w });
/** kraj vozovky pri bode (x, sever) na tej istej strane, na akej bod leží */
const edgeAt = (x: number, y: number, name?: RegExp, max = 30) => { const q = town.nearest(x, -y, max, (e) => e.cls <= 3 && !(e.flags & 4) && (!name || name.test(town.names[e.name]))); if (!q) return null; const s = Math.sign((x - q.x) * q.tz - (-y - q.z) * q.tx) || 1, nx = q.tz * s, nz = -q.tx * s; return { x: q.x + (nx * q.e.w) / 2, y: -(q.z + (nz * q.e.w) / 2), ux: q.tx, uy: -q.tz, nx, ny: -nz }; };

export function streetStyles() {
  look(349, 360, { st: 1, H: 3.3, rt: 2, wall: 0xe4cf9c, wl: L.plasterA, roofC: 0x8f5a41, roofL: L.tile, pitch: 34 }, 0, 20); // dlhý dom vedľa kaštieľa
  look(67.8, -40.4, { wall: 0xb9b09f, wl: L.plasterOld, roofC: 0xa2694c, roofL: L.tile, pitch: 36 }); look(-547.1, -800.8, { wall: 0xebe8df, wl: L.plasterA, roofC: 0xd4d3cd });
  look(-411.6, -608.4, { st: 1, H: 4.3, rt: 0, wall: 0xcac7be, wl: L.plasterOld, sets: [], roofC: 0xb9bbae, trimOn: false }, 4, 20); look(-429.4, -587, { st: 1, H: 2.5, rt: 1, wall: 0xf0eee8, wl: L.plasterB, soc: 0x6f4038, socH: 0.55, roofC: 0x6b4c42, roofL: L.tile }, 1);
  for (const [x, y, c] of [[-103.3, -350.2, 0xe5dcae], [-100.5, -357.3, 0xe2b3a4]]) look(x, y, { rt: 1, wall: c, wl: L.plasterA, roofC: 0xcf6b38, roofL: L.tile, pitch: 38 }, undefined, 5);
  look(750.7, 495.6, { st: 1, H: 3.1, rt: 0, wall: 0xf1f1ec, wl: L.plasterA, sets: ['w1a'], gap: 4, roofC: 0xc9cbc6 }); look(-500.1, -543.8, { st: 1, H: 3.5, rt: 2, wall: 0xcdb57c, roofC: 0x5a3639, roofL: L.tile, pitch: 36 }); look(391.4, 166.4, { wall: 0xcbbfa8, wl: L.plasterOld, roofC: 0xa9694d, roofL: L.tile });
  look(-341.8, -95.1, { rt: 2, wall: 0xb3a996, wl: L.plasterOld, roofC: 0xa0653f, roofL: L.tile, pitch: 35 }); look(-566.7, 176, { roofC: 0x8a4f45, roofL: L.tile });
  { const b = bat(-1214.8, -87.6, 6); if (b) (b as any).fs = { k: 'wall', h: 1.3, base: 0.3, col: 0x8a4a3c, pc: 0xa9604a, pl: L.brick, bc: 0xd9d5cb, gate: 'bars', gh: 1.35 } as FStyle; }
  for (const c of town.chunks.values()) for (const w of c.walls as any[]) if (w.kind === 'wall' && w.p[0] > -557 && w.p[0] < -505 && w.p[1] < -165 && w.p[1] > -298) w.st = true; // panelový plot ihriska pozdĺž Pionierskej
}
/** zelený ostrovček s obrubníkom vyrezaný zo spevnenej plochy */
function island(I: Q[]) { const c = town.at(I[0][0], -I[0][1]), ring = Float32Array.from(I.flatMap(([x, y]) => [x, -y])); let ok = false; for (const s of c.surf) if (I.every(([x, y]) => pointInRing(x, -y, s.ring))) { s.holes.push(ring); ok = true; } if (ok) c.kerb.push({ left: 0, p: Float32Array.from([...ring, ring[0], ring[1]]) }); }
/** železničné priecestia: vozovka v úrovni koľajníc */
export const xings: { x: number; z: number; tx: number; tz: number; hw: number }[] = [];
function crossings() {
  for (const [x, z] of town.lc as [number, number][]) { const q = town.nearest(x, z, 15, (e) => e.cls <= 3 && !e.most); if (!q || xings.some((k) => Math.hypot(k.x - q.x, k.z - q.z) < 14)) continue; let t0 = 1e9, t1 = -1e9; for (const r of town.rails) { if (r.kind > 1) continue; const p = r.p as Float32Array; for (let i = 0; i + 3 < p.length; i += 2) { const a = (p[i] - q.x) * q.tz - (p[i + 1] - q.z) * q.tx, b = (p[i + 2] - q.x) * q.tz - (p[i + 3] - q.z) * q.tx; if (a * b > 0) continue; const k = a / (a - b || 1), t = (p[i] + (p[i + 2] - p[i]) * k - q.x) * q.tx + (p[i + 1] + (p[i + 3] - p[i + 1]) * k - q.z) * q.tz; if (Math.abs(t) < 14) { t0 = Math.min(t0, t); t1 = Math.max(t1, t); } } } if (t0 > t1) continue; const hw = q.e.w / 2 + 0.35, P = (t: number, s: number): Q => [q.x + q.tx * t + q.tz * s, -(q.z + q.tz * t - q.tx * s)]; xings.push({ x: q.x, z: q.z, tx: q.tx, tz: q.tz, hw }); t0 -= 2.2; t1 += 2.2; apron([P(t0, -hw), P(t0, hw), P(t1, hw), P(t1, -hw)], 0, 0x7c7a76, 0.064); for (const t of [t0 + 0.05, t1 - 0.05]) apron([P(t - 0.12, -hw), P(t - 0.12, hw), P(t + 0.12, hw), P(t + 0.12, -hw)], 0, 0x4b4a48, 0.066); }
}
/** parkovisko pri obchodnom centre podľa leteckej snímky: tmavý asfalt, ostrovčeky s kríkmi, mladé stromčeky, chodníček so zebrami a lampy */
const OCL: Q[] = [[-958.9, -543.2], [-948.4, -555.6], [-917.6, -554.6], [-932.6, -566.4], [-937.6, -526.9], [-926.6, -522.4]];
function ocGround() {
  for (const [x, z] of [[-930, 550], [-960, 575]]) for (const s of town.at(x, z).surf) if (s.m === 3 && pointInRing(x, z, s.ring)) s.c = 0x6d6c6b;
  for (const [x0, y0, x1, y1] of [[-960.2, -548.4, -955.2, -555.5], [-950.4, -562.2, -944.9, -569.2], [-924.6, -541.8, -918.9, -548.9], [-936.4, -528.2, -929.8, -536.4]]) { const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, R: Q[] = []; for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI; R.push([x1 + (ux * Math.sin(a) - uy * Math.cos(a)) * 1.1, y1 + (uy * Math.sin(a) + ux * Math.cos(a)) * 1.1]); } for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI; R.push([x0 - (ux * Math.sin(a) - uy * Math.cos(a)) * 1.1, y0 - (uy * Math.sin(a) + ux * Math.cos(a)) * 1.1]); } island(R); const ring = R.flatMap(([x, y]) => [x, -y]), inI = (x: number, z: number) => pointInRing(x, z, ring), c = town.at(x0, -y0); c.marks = c.marks.filter((m: any) => { let n = 0; for (let i = 0; i <= 8; i++) if (inI(m.p[0] + (m.p[m.p.length - 2] - m.p[0]) * i / 8, m.p[1] + (m.p[m.p.length - 1] - m.p[1]) * i / 8)) n++; return n < 2; }); for (let i = bays.length - 1; i >= 0; i--) { const b = bays[i], sx = Math.sin(b.yaw), sz = Math.cos(b.yaw); if (Math.hypot(b.x - x0, b.z + y0) < 14 && [-2.3, -1.2, 0, 1.2, 2.3].some((s) => [-0.9, 0.9].some((d) => inI(b.x + sx * s + sz * d, b.z + sz * s - sx * d)))) bays.splice(i, 1); } for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, h = hash2(i, Math.round(x0)); plant(x0 + (x1 - x0) * t + (h - 0.5) * 0.5, y0 + (y1 - y0) * t, 0.55 + h * 0.2, 0.75 + h * 0.4, 7); } }
  for (const [x, y] of [[-945.2, -542.6], [-940.4, -537.8], [-953.8, -549.2], [-942.6, -557.2], [-934.8, -556], [-930.4, -552.7], [-926.2, -549.2], [-904.4, -532.2]]) { plant(x, y, 0.9 + hash2(Math.round(x), 3) * 0.35, 3.1 + hash2(Math.round(y), 5), 0); for (let i = bays.length - 1; i >= 0; i--) { const b = bays[i], dx = x - b.x, dz = -y - b.z, sx = Math.sin(b.yaw), sz = Math.cos(b.yaw); if (Math.abs(dx * sx + dz * sz) < 2.45 && Math.abs(dx * sz - dz * sx) < 1.15) bays.splice(i, 1); } }
  apron([[-944.6, -573.6], [-938.6, -579.6], [-930.2, -575.6], [-921, -569.2], [-911.6, -561.4], [-911.2, -558.4], [-914.6, -555.2], [-920.4, -553], [-931, -560], [-938, -566]], 3, 0x6d6c6b, 0.03); town.at(-925, 570).kerb.push({ left: 1, p: Float32Array.from([-911.4, 561.2, -921, 569.2, -930.2, 575.6, -936.4, 578.8]) }); // okraj parkoviska pri ceste
  { const e = V([-957, -530.6], [-935.7, -561.8]), P = (s: number, d: number): Q => { const p = e.p(s, d); return [p[0], -p[1]]; }; for (const [a, b] of [[0, 6.2], [10.8, 22.8], [28.2, e.l]]) apron([P(a, -0.85), P(b, -0.85), P(b, 0.85), P(a, 0.85)], 4, 0xc2beb4, 0.036); for (const s of [8.5, 25.5]) { const [x, z] = e.p(s, 0); town.at(x, z).cross.push({ x, z, dx: e.nx, dz: e.nz, w: 5, zebra: 1, cls: 3 } as any); } }
}
export function ocPark(k: K) {
  for (const [x, y] of OCL) { const Z = -y, C = 0x8b9196; k.lathe(x, Z, [[0.2, 0], [0.2, 0.35], [0.085, 0.4], [0.05, 7.6]], 8, L.flat, C, 0, 80); for (const s of [-1, 1]) { k.box(x + 0.822 * s * 0.55, 7.55, Z - 0.569 * s * 0.55, 1.1, 0.06, 0.06, L.flat, C, 0.822, -0.569); k.box(x + 0.822 * s * 1.25, 7.5, Z - 0.569 * s * 1.25, 0.62, 0.09, 0.26, L.flat, 0x3a3e42, 0.822, -0.569); } poiLights.push({ x, y: 7.4, z: Z, c: 0xffe6c8, r: 19 }); rails.push([x, Z, 1, 0, 0.12, 4, 0.12, 0]); }
}
export function streetGround() {
  crossings(); ocGround();
  island([[-320.2, -93.9], [-318.1, -96.1], [-314.3, -92.6], [-316.9, -90.5]]); // Papierníctvo: ostrovček s trafostožiarom
  wall([[594.4, 1914.8], [593.75, 1916.05]], { h: 1.95, pl: L.brickOld, pc: 0xb58a78 }); wall([[592.45, 1918.55], [591.8, 1919.8]], { h: 1.95, pl: L.brickOld, pc: 0xb58a78 }); // múr kostola v Malej Mači pri bráne
  // hlavná ulica: fialový javor a smreky pri parku, strom pri bielom dome na rohu
  thin(-81, 91.8, 2.2); tall(-83.4, 75, 2.5, 7, 3); tall(-96.4, 91.4, 2.8, 12, 4); tall(-95, 85.6, 2.2, 10, 4); tall(-81, 95.7, 1.5, 5.5, 5); plant(56.8, 168.6, 2.5, 6.8, 0);
  // Pionierska: veľké smreky pri chodníku
  thin(-561, 182.6, 2.5); thin(-551.8, 191.3, 3); thin(-561.5, 198, 3); { const o = edgeAt(-556, 187.5, /Pionier/); if (o) tall(o.x + o.nx * 1.5, o.y + o.ny * 1.5, 3.4, 17, 4); } tall(-564, 197.4, 2.9, 14, 4); plant(-548.1, 181.9, 2.3, 6, 1);
  // Školská: živý plot pozdĺž chodníka
  hedge([[53, -32.4], [66.6, -24]], 1, 0.95);
  // Mlynská: biely múr so stenou tují oproti krčme
  thin(-428.6, -595.4, 1.6); plant(-428.4, -597.4, 1.3, 2.2, 7); { const a: Q = [-429, -593.4], b: Q = [-441.6, -601.2], e = V(a, b); wall([a, b], { h: 1.95, base: 0.45, pc: 0xf2f0ea, pl: L.plasterB, bc: 0x6f4038 }); for (let i = 0; i < 12; i++) { const p = e.p(0.7 + i * 1.25, 0), h = hash2(i, 41), s = Math.sign((p[0] + 420) * e.nx + (p[1] - 594) * e.nz); tall(p[0] + e.nx * s * 1.7, -(p[1] + e.nz * s * 1.7), 0.95 + h * 0.2, 6.6 + h * 1.8, 5); } }
  // Cukrovarská, Košútska
  thin(623, 102.2, 2); tall(599.3, 122.3, 2.6, 9, 4);
  thin(-114.2, -361, 2.5); for (const [x, y, r, h] of [[-114.9, -359.8, 1.5, 2.3], [-114.2, -357.6, 1.3, 1.9], [-116.6, -354.6, 1.5, 2.6]]) plant(x, y, r, h, 7); hedge([[-117.9, -351.6], [-121.4, -342.4]], 0.8, 0.8);
  thin(-134.2, -355.8, 4); thin(-139, -353.4, 4); { const g = rng(912); for (let i = 0; i < 26; i++) { const t = i / 25, x = -129.8 - t * 6.4 - g.range(0, 7) * (i % 3), y = -361 + t * 17 + g.range(-1, 1); plant(x, y, g.range(1.7, 2.5), g.range(3.4, 5.6), 11); } }
  // J. Kráľa: státia kolmo pred bytovkou
  { const o = edgeAt(-1231, -56, /Kráľa/); if (o) { const s0 = Math.sign(o.uy) > 0 ? -1 : 1, P = (s: number, d: number): Q => [o.x + o.ux * s * s0 + o.nx * d, o.y + o.uy * s * s0 + o.ny * d]; apron([P(-9, 0), P(34, 0), P(34, 5.4), P(-9, 5.4)], 2, 0xb6b1a6, 0.027, [], L.concrete); thin(-1220.6, -66.6, 3); for (const s of [-6.4, -3.7, 4.4, 12.2, 14.9, 23, 30.4]) { const [x, y] = P(s, 2.75); bays.push({ x, z: -y, yaw: Math.atan2(o.nx, -o.ny), f: 0.98 }); } } }
  // I/75 za kruhovým objazdom: orgován, smrek a ploty pred domami
  tall(741.1, 465.8, 2.6, 11, 4); { const t = [1.2, 0.62, 2.05], n = [0.95, 1, 0.9]; for (const [x, y, r, h, c] of [[728.7, 472.2, 1.9, 3.5, n], [726.3, 473.5, 1.6, 3.1, n], [728.1, 472.9, 1.1, 3.7, t], [726.6, 473.7, 0.8, 3.3, t]] as [number, number, number, number, number[]][]) { plant(x, y, r, h, 7, c); const l = town.at(x, -y).trees; l[l.length - 1].hh = h; } } wall([[721.6, 478.4], [733.2, 472.4]], { h: 1.2, pl: L.stone, pc: 0xa69a86, base: 0.3 }); wall([[733.4, 472.3], [746.2, 465.8]], { h: 1.55, pc: 0xc99a55, base: 0.35 }); { const [x, y] = [737.4, 486.2]; bays.push({ x, z: -y, yaw: Math.atan2(0.9, 0.44), f: 0.98 }); }
  // Dernianska a Záhradnícka: smreky, múrik so škridlou
  tall(-502.3, -537.2, 2.7, 9, 4); tall(-506.8, -539.6, 2.2, 8, 4); wall([[-1212.6, -518.8], [-1215.8, -525.6]], { h: 1.75, pc: 0xf3f1ec, pl: L.plasterB, base: 0.5, bc: 0x4c3a36 }); thin(-1218, -522, 3); tall(-1218.6, -521.4, 3, 14, 4); tall(-1221.4, -536.6, 2.1, 11, 4);
  for (const c of [town.at(-66, 510), town.at(-55, 515), town.at(-75, 500)]) c.surf = c.surf.filter((s) => { if (!s.q) return true; const n = s.ring.length / 2; let x = 0, z = 0; for (let i = 0; i < n; i++) { x += s.ring[i * 2] / n; z += s.ring[i * 2 + 1] / n; } return !(x > -72 && x < -50 && z > 494 && z < 528); }); // tieň stromu na tráve pri mlyne nie je asfalt
  { const o = edgeAt(-541, -806); if (o) { const P = (s: number, d: number): Q => [o.x + o.ux * s + o.nx * d, o.y + o.uy * s + o.ny * d]; apron([P(-5, 0), P(7, 0), P(7, 3), P(-5, 3)], 2, 0xb4ada0, 0.026, [], L.concrete); } } // vjazd ku garážam
  // Fučíkova pri Pionierskej: tmavší novší asfalt
  for (const cx of [-2]) for (const cz of [0]) for (const s of town.chunk(cx, cz).surf) if (s.m === 0 && s.c === undefined) s.c = 0x787570;
}

export function mlynska(k: K) { // krčma s výkladmi: rímsa, tehlové stĺpy, vysoké okná
  const e = V([-399.9, -589], [-432.9, -615.5]), n = 7, w = e.l / n, o = e.nx * (-420 + 411.6) + e.nz * (594 - 608.4) > 0 ? 1 : -1, P = (s: number, d: number) => e.p(s, d * o), W = 0xe9e7df, BR = 0x5a3a33;
  k.box(...at(P(e.l / 2, 0.75), 3.35), e.l + 0.6, 1.05, 1.9, L.plasterOld, 0xcfccc3, e.ux, e.uz); k.box(...at(P(e.l / 2, 0.03), 0), e.l, 0.75, 0.12, L.brick, 0x6b463c, e.ux, e.uz);
  for (let i = 0; i <= n; i++) { const p = P(Math.min(e.l - 0.3, Math.max(0.3, i * w)), 1.45); k.box(...at(p, 0), 0.5, 1.75, 0.5, L.brick, BR, e.ux, e.uz); k.box(...at(p, 1.75), 0.46, 1.62, 0.46, L.plasterOld, 0xd9d6cc, e.ux, e.uz); rails.push([p[0], p[1], e.ux, e.uz, 0.25, 1.7, 0.25, 0]); }
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * w; k.box(...at(P(c, 0.05), 0.75), w - 0.6, 2.55, 0.1, L.flat, W, e.ux, e.uz, 63, 90); const m = 3, q = (w - 0.75) / m, pub = i < 3; // stĺpy a priečky rámov
    for (let j = 0; j < m; j++) for (const [y, h] of [[0.85, 1.35], [2.28, 0.92]]) { const p = P(c + (j - 1) * q, 0.11); k.box(...at(p, y), q - 0.14, h, 0.03, L.flat, pub ? 0x1f4a39 : 0x46565d, e.ux, e.uz, 63, 30); if (!pub && y > 2) continue; if (pub && y < 2 && j === 1) { const g = P(c, 0.14); k.box(...at(g, y + 0.42), 0.5, 0.2, 0.02, L.flat, 0xc8321e, e.ux, e.uz, 63, 90); k.box(...at(P(c + 0.3, 0.14), y + 0.58), 0.14, 0.1, 0.02, L.flat, 0x4f9a3a, e.ux, e.uz, 63, 90); } }
    if (pub) { const t = P(c, 1.75); k.box(...at(t, 0.68), 1.9, 0.05, 0.6, L.woodV, 0x6b4a34, e.ux, e.uz); for (const s of [-0.42, 0.42]) { const b = P(c, 1.75 + s * 1.35); k.box(...at(b, 0.4), 1.9, 0.045, 0.26, L.woodV, 0x6b4a34, e.ux, e.uz); } for (const s of [-0.75, 0.75]) k.box(...at(P(c + s, 1.75), 0), 0.07, 0.68, 1.2, L.woodV, 0x543a29, e.ux, e.uz); }
  }
  { const p = P(w * 1.5, 1.72); k.cell(SG.paprika, p[0], 3.55, p[1], e.nx * o, e.nz * o, 3.1, 0.62, 110); const q = P(w * 5.5, 1.72); k.cell(SG.potraviny, q[0], 3.52, q[1], e.nx * o, e.nz * o, 2.9, 0.65, 60); }
}
const at = (p: [number, number], y: number): [number, number, number] => [p[0], y, p[1]];
/** potraviny na Školskej */
export function potraviny(k: K) {
    const e = V([67, -29], [58.5, -33.5]), o = e.nx * (50 - 62.7) + e.nz * (28 - 31.2) > 0 ? 1 : -1, p = e.p(e.l * 0.42, 0.06 * o); k.cell(SG.potraviny, p[0], 2.45, p[1], e.nx * o, e.nz * o, 2.3, 0.52, 40);
}
/** prevádzka so žltozelenou rímsou pri I/75 */
export function limetka(k: K) {
    const R: Q[] = [[756.7, 502.6], [742.1, 491.9], [744.5, 488.6], [759.3, 499.1]], c = [750.65, 495.55]; for (let i = 0; i < 4; i++) { const a = R[i], b = R[(i + 1) % 4], e = V(a, b), o = e.nx * (e.x - c[0]) + e.nz * (e.z + c[1]) > 0 ? 1 : -1, d = i === 2 ? 1.7 : 0.35, p = e.p(e.l / 2, (d / 2) * o); k.box(...at(p, 2.85), e.l + 0.7, 0.5, d, L.flat, 0xc9c94a, e.ux, e.uz, 63, 110); if (i === 2) for (const s of [0.4, e.l / 2, e.l - 0.4]) { const q = e.p(s, 1.5 * o); k.box(...at(q, 0), 0.26, 2.86, 0.26, L.flat, 0xd8cf3f, e.ux, e.uz, 63, 110); rails.push([q[0], q[1], e.ux, e.uz, 0.13, 1.4, 0.13, 0]); } }
}
/** balkóny bytovky na J. Kráľa */
export function balkony(k: K) {
    const e = V([-1246, -65.3], [-1257.9, -81]), o = e.nx * (-1232 + 1256) + e.nz * (60 - 70) > 0 ? 1 : -1, M = 0xd5d9da; for (const s of [3.1, 9.8, 16.4]) for (const y of [2.95, 5.75]) { const p = e.p(s, 0.95 * o); k.box(...at(p, y), 3.3, 0.16, 1.5, L.plasterA, 0xf0eee6, e.ux, e.uz); for (const h of [0.35, 0.68, 1.02]) k.box(...at(e.p(s, 1.66 * o), y + h), 3.3, 0.035, 0.035, L.flat, M, e.ux, e.uz, 63, 70); for (const d of [-1.62, 1.62]) { for (const h of [0.35, 0.68, 1.02]) k.box(...at(e.p(s + d, 0.95 * o), y + h), 0.035, 0.035, 1.42, L.flat, M, e.ux, e.uz, 63, 70); k.box(...at(e.p(s + d, 1.66 * o), y), 0.045, 1.05, 0.045, L.flat, M, e.ux, e.uz, 63, 70); } k.cell(FA.db, ...at(e.p(s, 0.22 * o), y + 0.16), e.nx * o, e.nz * o); } k.box(...at(e.p(16.4 + 1.55, 1.6 * o), 0), 0.18, 5.8, 0.18, L.flat, 0xb9bec0, e.ux, e.uz, 63, 80);
}
/** biela veža s anténami na dome pri hlavnej ulici: predný blok 18,6 m, zadný 14,6 m (výška podľa tieňa na leteckej snímke) */
export function veza(k: K) {
  const ux = 0.809, uz = -0.587, nx = 0.587, nz = 0.809, C = [5.05, -142.95], W = 0xf4f2ec, P = (a: number, d: number): [number, number] => [C[0] + ux * a + nx * d, C[1] + uz * a + nz * d];
  const block = (d0: number, d1: number, w: number, y0: number, y1: number) => { const [x, z] = P(0, (d0 + d1) / 2); k.box(x, y0, z, w, y1 - y0, d1 - d0, L.plasterA, W, ux, uz, 63 - 8, 150); k.box(x, y1, z, w + 0.16, 0.16, d1 - d0 + 0.16, L.flat, 0xb9bdbb, ux, uz, 63, 100); };
  block(-3.7, 0.85, 5, -0.1, 18.6); block(-6.8, -3.7, 5, 6, 14.6); block(-6.8, -4.9, 2.1, 14.7, 16.4);
  const slit = (a: number, d: number, y: number, side: number, h = 0.95) => { const [x, z] = P(a, d); if (side) k.box(x, y, z, 0.05, h, 0.42, L.flat, 0x30363b, ux, uz, 63, 40); else k.box(x, y, z, 0.5, h, 0.05, L.flat, 0x30363b, ux, uz, 63, 40); };
  for (const y of [9.6, 12.6, 15.6]) { slit(0, 0.87, y, 0, 1.1); for (const s of [-2.51, 2.51]) { slit(s, -1.4, y, 1); slit(s, -5.2, y - 2.6, 1, 0.8); } }
  { const [x, z] = P(0, 0.9); k.cell(FA.d2, x, 0.1, z, nx, nz); k.box(P(0, 1.35)[0], 2.6, P(0, 1.35)[1], 2.2, 0.12, 1.1, L.plasterA, 0xdedbd2, ux, uz); for (const y of [4, 6.7]) slit(0, 0.87, y, 0, 1.2); }
  { const [x, z] = P(-1, -5.8), u = k.u, X = x - k.ox, Z = z - k.oz, G = 0x9aa0a3; u.mat(L.flat, G, 90); u.tube([X, 16.4, Z], [X, 23.2, Z], 0.09, 0.05, 6, true); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, c = Math.cos(a), s = Math.sin(a); k.box(x + c * 0.42, 20.1, z + s * 0.42, 0.13, 2.1, 0.3, L.plasterB, 0xf1f1ee, c, s); k.box(x + c * 0.4, 17.9, z + s * 0.4, 0.12, 1.5, 0.26, L.plasterB, 0xeceeed, c, s); for (const y of [18.4, 20.6, 21.7]) k.box(x + c * 0.2, y, z + s * 0.2, 0.42, 0.05, 0.05, L.flat, G, c, s); } k.lathe(x + 0.5, z + 0.2, [[0.02, 19.3], [0.3, 19.36], [0.3, 19.5], [0.02, 19.56]], 10, L.flat, 0xe8e9e8); }
  { const [x, z] = P(0, -1.4); rails.push([x, z, ux, uz, 2.5, 9, 2.25, 0]); }
}
/** brána v múre kostola v Malej Mači a kamenný kríž pred ňou */
export function macaBrana(k: K) {
  const e = V([594.4, 1914.8], [591.8, 1919.8]), B = 0xa88474; for (const s of [e.l / 2 - 1.15, e.l / 2 + 1.15]) { const p = e.p(s, 0); k.box(...at(p, -0.1), 0.62, 2.45, 0.62, L.brickOld, B, e.ux, e.uz); k.box(...at(p, 2.35), 0.8, 0.14, 0.8, L.concreteOld, 0xc9bfae, e.ux, e.uz); rails.push([p[0], p[1], e.ux, e.uz, 0.31, 1.2, 0.31, 0]); }
  const [x, z] = [589.9, -1918.6], c = 0xbdb5a6; k.box(x, -0.1, z, 1.15, 0.45, 1.15, L.stone, 0xa9a294, e.ux, e.uz); k.box(x, 0.35, z, 0.72, 1.25, 0.72, L.stone, c, e.ux, e.uz); k.box(x, 1.6, z, 0.86, 0.12, 0.86, L.stone, c, e.ux, e.uz); k.box(x, 1.72, z, 0.2, 2.3, 0.2, L.stone, c, e.ux, e.uz); k.box(x, 3.15, z, 1.15, 0.2, 0.2, L.stone, c, e.ux, e.uz); rails.push([x, z, e.ux, e.uz, 0.5, 1.6, 0.5, 0]);
}
/** priehradový trafostožiar pri Papierníctve */
export function trafo(k: K) {
  const x = -318.4, z = 94.5, H = 8.6, C = 0x8a5a44, u = k.u, w = (t: number) => 0.55 - 0.25 * t, X = x - k.ox, Z = z - k.oz, P = (t: number, i: number) => { const a = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i & 3], q = w(t); return [X + a[0] * q, t * H, Z + a[1] * q]; }; u.mat(L.flat, C, 115);
  for (let i = 0; i < 4; i++) { u.tube(P(0, i), P(1, i), 0.05, 0.04, 4); for (let j = 0; j < 7; j++) { u.tube(P(j / 7, i), P((j + 1) / 7, i + 1), 0.022, 0.022, 4); u.tube(P((j + 1) / 7, i), P((j + 1) / 7, i + 1), 0.022, 0.022, 4); } }
  k.box(x, 4.6, z, 1.15, 1.25, 0.8, L.flat, 0x8f9694, 0.8, 0.6, 63, 90); k.box(x, H - 0.3, z, 2.2, 0.1, 0.1, L.flat, C, 0.8, 0.6); k.box(x, H - 1.4, z, 1.7, 0.1, 0.1, L.flat, C, 0.8, 0.6); k.box(x, -0.1, z, 1.35, 0.4, 1.35, L.concreteOld, 0xa9a59a, 0.8, 0.6); rails.push([x, z, 0.8, 0.6, 0.6, 4, 0.6, 0]);
  k.box(-316.9, 0, 92.9, 0.8, 1.2, 0.45, L.flat, 0xe4e4de, 0.8, 0.6, 63, 90); rails.push([-316.9, 92.9, 0.8, 0.6, 0.4, 0.6, 0.23, 1]);
}
