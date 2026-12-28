import { L } from '../core/assets';
import { type ChunkData, type Edge, type Tree, ckey, cof, town } from '../core/data';
import { hash2, pointInRing } from '../core/util';
import { outside } from '../core/area';
import type { Out } from './buildings';
import { apron } from './fuel';
import { rails } from './landmarks';
import { naNadjazde } from './nadjazd';
import { nadY, podMostom } from '../core/nad';

/** Zvodidlá pri I/62 a I/75. Úseky podľa pohľadu z ulice, medzery pri križovatkách, odbočkách a parkoviskách sa hľadajú samy. */
const items = new Map<number, number[][]>(), posts = new Map<number, number[][]>(); const add = (m: Map<number, number[][]>, x: number, z: number, v: number[]) => { const k = ckey(cof(x), cof(z)); let q = m.get(k); if (!q) m.set(k, (q = [])); q.push(v); };
const wanted = (n: string, x: number, y: number, side: number, tx: number) => { // side: 1 vľavo v smere hrany; y = sever
  if (n === 'Rýchlostná cesta R1' || n === 'Diaľnica D1') return true; if (n === 'Cesta I/62') return x < 1190 && x > -4000; if (n === 'Cesta I/35') return true; if (n !== 'Cesta I/75') return false; if (x > 9200) return x > 14418 && x < 14455; /* do Šale a za ňu sú len krátke kusy pri priepuste pred Kráľovou */ const north = side * tx > 0;
  if (y > 780) return true; if (x > 830 && x < 1345) return !north || x < 930; return x > 1700;
};
type Q = [number, number];
/** chodník z dlažby tesne vedľa vozovky: os cesty (x, sever), strana 1 vľavo, −1 vpravo, vnútorný a vonkajší odstup */
function strip(p: Q[], side: number, a: number, b: number, c: number, m = 4, y = 0.066, l?: number) { const off = (d: number) => p.map(([x, y], i) => { const u = p[Math.max(0, i - 1)], v = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [x - ((v[1] - u[1]) / l) * d * side, y + ((v[0] - u[0]) / l) * d * side] as Q; }); apron([...off(a), ...off(b).reverse()], m, c, y, [], l); }
/** farba a šírka vozoviek, topole, smerové stĺpiky a stĺpy podľa pohľadu z ulice */
function roads() {
  for (const c of town.chunks.values()) for (const s of c.surf) if (s.m < 2 && s.c === undefined) { // I/75 má tmavý asfalt, I/62 stredný, Sereďská je zo starých betónových panelov
    let x = 0, z = 0; const n = s.ring.length / 2; for (let i = 0; i < n; i++) { x += s.ring[i * 2] / n; z += s.ring[i * 2 + 1] / n; } const q = town.nearest(x, z, 40, (e) => e.cls < 3); if (!q) continue; const N = town.names[q.e.name];
    if (s.m === 0 && N === 'Cesta I/75') s.c = 0x615f60; else if (s.m === 0 && N === 'Cesta I/35') s.c = 0x5d5c5e; else if (s.m === 0 && N === 'Diaľnica D1') s.c = 0x7b7976; else if (s.m === 0 && N === 'Cesta I/62') s.c = 0x716f6d; else if (s.m === 1 && (q.e.i === 59 || q.e.i === 164)) { s.l = L.concreteRoad; s.c = 0xaaa396; }
  }
  const near = (x: number, z: number, d: number) => { const o: Tree[] = []; for (let i = cof(x - d); i <= cof(x + d); i++) for (let j = cof(z - d); j <= cof(z + d); j++) for (const t of town.chunks.get(ckey(i, j))?.trees || []) if (Math.hypot(t.x - x, t.z - z) < d) o.push(t); return o; };
  const poplar = (t: Tree, h: number) => { t.sp = 6; t.r = 1.5 + h * 0.6; t.h = 13 + h * 5; t.L = Math.min(t.L, 74); };
  for (const c of town.chunks.values()) if (c.edges.size) for (const t of c.trees) { if (t.r < 1.5 || t.sp !== undefined) continue; const q = town.nearest(t.x, t.z, 19, (e) => e.cls === 0); if (!q || town.names[q.e.name] !== 'Cesta I/62' || q.d < 7.5) continue; const h = hash2(Math.round(t.x), Math.round(t.z)); if (h < (t.x > -100 ? 0.45 : t.x > -4000 ? 0.28 : 0.06)) poplar(t, hash2(Math.round(t.z), 3)); }
  for (let i = 0; i < 34; i++) { const x = 654 + i * 6.9, y = 1348.5 + i * 4.22, X = x + 6.4, Z = -(y - 10.4); if (hash2(i, 77) < 0.1) continue; for (const t of near(X, Z, 5)) { const l = town.at(t.x, t.z).trees, k = l.indexOf(t); if (k >= 0) l.splice(k, 1); } const t: Tree = { x: X + hash2(i, 1) - 0.5, z: Z, r: 1.6, h: 14, L: 70, ex: 0.1, br: 0.95, rg: 0.85 }; poplar(t, hash2(i, 5)); town.at(t.x, t.z).trees.push(t); } // rad topoľov pri I/62 smerom na Sereď
  const P = { x: 0, z: 0, tx: 1, tz: 0 };
  for (const e of town.edges) { const n = town.names[e.name], main = /^Cesta I\/|^Rýchl|^Diaľnica/.test(n), out = e.cls === 1 && (n === 'Dánoš' || (!n && e.w > 6.5 && e.i !== 59)); if (!(main || out) || (e.flags & 3 && !/^Rýchl|^Diaľnica/.test(n)) || e.len < 40) continue;
    for (let s = 25; s < e.len - 8; s += 50) for (const sd of [1, -1]) { if (sd > 0 && /^Rýchl|^Diaľnica/.test(n)) continue; town.point(e, s, P); const o = (e.w / 2 + (main ? 1.35 : 0.75)) * sd, x = P.x + P.tz * o, z = P.z - P.tx * o; if (outside(x, z) > -10 || town.at(x, z).b.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + 6)) continue; if (e.nad && naNadjazde(P.x, P.z)) continue; const q = town.nearest(x, z, 9, (k) => k !== e && k.cls < 4 && !k.most && k.name !== e.name); if (q && q.d < q.e.w / 2 + 2) continue; add(posts, x, z, [x, z, P.tx, P.tz]); } }
  // Dánoš: vedenie a lampy na strane poľa
  { const e = town.edges[434]; if (e && town.names[e.name] === 'Dánoš') { const p: number[][] = []; for (let s = 6; s < e.len - 20; s += 37) { town.point(e, s, P); const k = P.tz > 0 ? 1 : -1, nx = P.tz * k, nz = -P.tx * k, o = e.w / 2 + 2.3; p.push([P.x + nx * o, P.z + nz * o, -nx, -nz]); } town.poles.push({ street: 'Dánoš', cls: 1, p, con: true } as any); } }
  // hlavná ulica: stĺpy s lampami na južnej strane medzi Pionierskou a kostolom, polohy podľa tieňov na leteckej snímke [x, sever, smer k ceste]
  { const M = [[-272.9, -96.9, -0.625, 0.78], [-238.1, -68.4, -0.627, 0.779], [-202.3, -39.7, -0.614, 0.789], [-180, -19.9, -0.602, 0.798], [-155.5, -0.8, -0.602, 0.798], [-129.9, 16.6, -0.594, 0.804], [-81.4, 53.3, -0.561, 0.828], [-60.4, 67.6, -0.576, 0.818], [-31.7, 88.3, -0.566, 0.824], [-4, 108, -0.566, 0.824], [26.9, 130.2, -0.574, 0.819], [57.2, 151.5, -0.574, 0.819], [87, 172.8, -0.589, 0.808], [113.8, 192.1, -0.591, 0.806], [136, 211.4, -0.683, 0.73], [155.7, 230.9, -0.706, 0.708], [177, 251.4, -0.706, 0.708], [198.6, 271.5, -0.706, 0.708]].map(([x, y, a, b]) => [x, -y, a, -b]);
    const F = (town.poles as any[]).filter((R) => R.street === 'Fučíkova' && R.p.length), A = F.find((R) => { const q = R.p[R.p.length - 1]; return Math.hypot(q[0] + 308, q[1] - 129) < 12; }), B = F.find((R) => Math.hypot(R.p[0][0] - 223, R.p[0][1] + 297) < 12);
    if (A && B && A !== B) { A.p.push(...M, ...B.p); town.poles = town.poles.filter((R) => R !== B); } else town.poles.push({ street: 'Fučíkova', cls: 1, p: M } as any); town.poles.push({ street: 'Fučíkova', cls: 1, steel: true, p: [[-47.6, -100.8, -0.82, -0.57]] } as any); }
  // Štvrť Marína a Zátišie: káble sú v zemi, svietia len nízke oceľové lampy
  for (const R of town.poles as any[]) { const q = R.p[R.p.length >> 1], e = town.nearest(q[0], q[1], 12, (k) => k.cls < 3); if (e && /Marína|tišie/.test(town.names[e.e.name])) R.steel = true; }
}
export function guardrails() {
  { // nová betónová ulica v Štvrti Marína so záhonmi z kôry
    const M: Q[] = [[-139.4, 279.8], [-107, 234.2], [-51.6, 272.6]]; strip(M.slice(1), 1, -2.75, 2.75, 0xd2cfc7, 2, 0.0235, L.concrete); strip(M.slice(1), -1, 2.75, 4.5, 0xaaa79f); strip(M.slice(1), -1, 4.5, 6.3, 0x5e4433, 5, 0.03, L.dirt); strip(M.slice(1), 1, 2.75, 4.4, 0xaaa79f);
    const [ax, ay] = M[1], [bx, by] = M[2], l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l; for (let s = 5; s < l - 4; s += 3.1) { const h = hash2(Math.round(s * 7), 3), X = ax + ux * s + uy * 5.4, Y = ay + uy * s - ux * 5.4, tr = Math.round(s / 3.1) % 5 === 2; town.at(X, -Y).trees.push({ x: X, z: -Y, r: tr ? 1.45 + h * 0.4 : 0.62 + h * 0.25, h: tr ? 4.4 + h : 1, L: 84, ex: 0.12, br: 1, rg: 0.8, sp: tr ? 0 : 7, tint: tr ? [1.12, 1.2, 0.8] : h < 0.6 ? [1.35, 0.2, 0.6] : [0.95, 1, 0.9] }); }
  }
  // Zátišie: širšia betónová vozovka a chodník z červenej dlažby
  { const e = town.edges.filter((q) => /tišie/.test(town.names[q.name])); for (const q of e) { const p: Q[] = []; for (let i = 0; i < q.p.length; i += 2) p.push([q.p[i], -q.p[i + 1]]); strip(p, 1, -2.55, 2.55, 0xb3aea3, 2, 0.0235); } }
  const RED = 0x84544a, Z: Q[] = [[643, 388], [635.5, 388.6], [621.6, 392.6], [611.3, 396.5], [600.5, 396.9], [590.6, 393.8], [578.6, 389], [559.5, 379.4], [555.1, 373.1], [552.8, 365.5], [553.6, 360]]; strip(Z, -1, 2.6, 4.05, RED);
  strip([[566.7, 345.7], [577, 341.7], [584.6, 338.1], [598.1, 334.6], [609.7, 331.4], [623.2, 329.8], [628.6, 329]], 1, 2.6, 4.05, RED); strip([[634.4, 329], [637.5, 329.4], [651.5, 329.8], [663, 331], [676.1, 333.8], [690.9, 336.9], [702.8, 339.7], [709.6, 345.3], [712, 357.6], [710.4, 366.7], [704.8, 373.5], [700, 378.6], [694.5, 381.4], [685.3, 383.8], [675.8, 384.6], [665, 385], [655.9, 385.8]], 1, 2.6, 4.05, RED); strip([[632.9, 384.5], [631, 333.5]], 1, -0.75, 0.75, RED); roads();
  const free = (x: number, z: number, e: Edge, tx: number, tz: number) => { const q = town.nearest(x, z, 11, (o) => o.cls < 4 && !o.most && o !== e && !(o.name === e.name && !(o.flags & 1) && !(e.flags & 1))); if (q && q.d < q.e.w / 2 + 1.5) return false; /* križovanie dvoch vetiev tej istej cesty v jednej rovine: zvodidlo nesmie zatarasiť druhú vetvu */ const k = town.nearest(x, z, 11, (o) => o.cls < 4 && !o.most && o !== e && o.name === e.name && o.a !== e.a && o.a !== e.b && o.b !== e.a && o.b !== e.b); if (k && k.d < k.e.w / 2 + 1.5 && Math.abs(k.tx * tz - k.tz * tx) > 0.3) return false; for (const s of town.at(x, z).surf) if (!(s.m === 5 && podMostom(x, z)) && pointInRing(x, z, s.ring) && !s.holes.some((h) => pointInRing(x, z, h))) return false; for (const b of town.at(x, z).b) if (Math.hypot(b.x - x, b.z - z) < b.r + 1) return false; return true; };
  for (const e of town.edges) {
    const n = town.names[e.name]; if (e.cls || e.flags & 2 || !/^Cesta I\/|^Rýchl|^Diaľnica/.test(n)) continue; const N = Math.max(1, Math.round(e.len / 8)), P = { x: 0, z: 0, tx: 1, tz: 0 };
    for (const sd of [1, -1]) { let run: number[][] = []; const flush = () => { if (run.length > 2) for (let i = 0; i + 1 < run.length; i++) { const [ax, az] = run[i], [bx, bz] = run[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.5) continue; add(items, (ax + bx) / 2, (az + bz) / 2, [ax, az, bx, bz, i === 0 ? 1 : i + 2 === run.length ? 2 : 0]); rails.push([(ax + bx) / 2, (az + bz) / 2, (bx - ax) / l, (bz - az) / l, l / 2, 0.42, 0.08, 1]); } run = []; };
      for (let i = 0; i <= N; i++) { town.point(e, Math.min(e.len - 0.01, (i * e.len) / N), P); const o = (e.w / 2 + 0.95) * sd, x = P.x + P.tz * o, z = P.z - P.tx * o; if (outside(x, z) < -5 && !(e.nad && naNadjazde(P.x, P.z)) && wanted(n, x, -z, sd, P.tx) && free(x, z, e, P.tx, P.tz)) run.push([x, z]); else flush(); } flush(); }
  }
}
/** stredový pás rýchlostnej cesty: obojstranné zvodidlo, v širšom páse aj kry */
export function stredovyPas() {
  const P = { x: 0, z: 0, tx: 1, tz: 0 }, oproti = (e: Edge) => (k: Edge) => k !== e && k.cls === 0 && k.name === e.name && !!(k.flags & 1) && (k.p[k.p.length - 2] - k.p[0]) * P.tx + (k.p[k.p.length - 1] - k.p[1]) * P.tz < 0, H = 10.6, /* prídavný pruh je vpravo, k stredu sa neráta */
    proti = (e: Edge) => { const q = town.nearest(P.x, P.z, 24, oproti(e)); if (!q || q.e.i < e.i || q.tx * P.tx + q.tz * P.tz > -0.8 || q.d < 1) return null; const a = Math.min(H, e.w) / 2, b = Math.min(H, q.e.w) / 2; return { q, m: (a + q.d - b) / 2 / q.d, w: q.d - a - b }; };
  for (const e of town.edges) { if (e.cls || !(e.flags & 1) || !/^Rýchl|^Diaľnica/.test(town.names[e.name])) continue; const N = Math.max(1, Math.round(e.len / 8)); let run: number[][] = []; const flush = () => { for (let i = 0; i + 1 < run.length; i++) { const [ax, az, ya] = run[i], [bx, bz, yb] = run[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.5 || l > 12) continue; const nx = (-(bz - az) / l) * 0.13, nz = ((bx - ax) / l) * 0.13, k = i === 0 ? 1 : i + 2 === run.length ? 2 : 0; add(items, (ax + bx) / 2, (az + bz) / 2, [ax + nx, az + nz, bx + nx, bz + nz, k, ya, yb]); add(items, (ax + bx) / 2, (az + bz) / 2, [bx - nx, bz - nz, ax - nx, az - nz, k ? 3 - k : 0, yb, ya]); rails.push([(ax + bx) / 2, (az + bz) / 2, (bx - ax) / l, (bz - az) / l, l / 2, 0.42, 0.16, 1, (ya + yb) / 2]); } run = []; },
      /* na nadjazde stojí zvodidlo na mostovke, ak sa obe polovice cesty dotýkajú */ hore = (e: Edge, r: ReturnType<typeof proti>) => { if (!e.nad || !r?.q.e.nad || r.q.d > (e.w + r.q.e.w) / 2 + 0.4) return null; const a = nadY(P.x, P.z, 40), b = nadY(r.q.x, r.q.z, 40); return a < -1 || b < -1 || Math.abs(a - b) > 0.45 ? null : Math.max(0, (a + b) / 2); };
    for (let i = 0; i <= N; i++) { town.point(e, Math.min(e.len - 0.01, (i * e.len) / N), P); const r = proti(e), y = naNadjazde(P.x, P.z) ? hore(e, r) : 0; if (r && r.w > 0.3 && y !== null) run.push([P.x + (r.q.x - P.x) * r.m, P.z + (r.q.z - P.z) * r.m, y]); else flush(); } flush(); }
  for (const e of town.edges) { if (e.cls || !(e.flags & 1) || !/^Rýchl|^Diaľnica/.test(town.names[e.name])) continue; for (let s = 4 + hash2(e.i, 5) * 6; s < e.len - 3; s += 6.5) { town.point(e, s, P); if (hash2(Math.round(s * 3), e.i) < 0.22 || naNadjazde(P.x, P.z)) continue; const q = town.nearest(P.x, P.z, 24, oproti(e)); if (!q || q.e.i < e.i || q.tx * P.tx + q.tz * P.tz > -0.8 || q.d - (e.w + q.e.w) / 2 < 2.4) continue; const h = hash2(Math.round(P.x), Math.round(P.z)), x = (P.x + q.x) / 2 + h - 0.5, z = (P.z + q.z) / 2 + 0.5 - h; town.at(x, z).trees.push({ x, z, r: 0.75 + h * 0.6, h: 1.2 + h * 0.9, L: 62 + h * 14, ex: 0.12, br: 0.95, rg: 0.85, sp: 7 }); } }
}
const PR = [[0.42, 0], [0.47, 0.055], [0.53, 0.055], [0.57, 0], [0.62, 0.055], [0.68, 0.055], [0.73, 0]];
export function chunkRoadside(c: ChunkData, O: Out, ox: number, oz: number) {
  const u = O.u; for (const [x0, z0, x1, z1, end, ya0 = 0, yb0 = 0] of items.get(ckey(c.cx, c.cz)) || []) {
    const ax = x0 - ox, az = z0 - oz, bx = x1 - ox, bz = z1 - oz, l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, nx = -dz, nz = dx; u.mat(L.flat, 0xb4babd, 92, 0); u.a = 235;
    const y0 = ya0 - (end === 1 ? 0.42 : 0), y1 = yb0 - (end === 2 ? 0.42 : 0); /* konce klesajú do zeme */ for (const s of [1, -1]) for (let i = 0; i + 1 < PR.length; i++) { const [ya, oa] = PR[i], [yb, ob] = PR[i + 1], f = (x: number, z: number, y: number, o: number) => [x + nx * o * s, y, z + nz * o * s], A = f(ax, az, ya + y0, oa), B = f(bx, bz, ya + y1, oa), C = f(bx, bz, yb + y1, ob), E = f(ax, az, yb + y0, ob), k = 1 / Math.hypot(yb - ya, ob - oa), N = [nx * s * (yb - ya) * k, (oa - ob) * k, nz * s * (yb - ya) * k]; if (s > 0) u.quad(A, B, C, E, 0, 0, l, 0.1, N); else u.quad(B, A, E, C, 0, 0, l, 0.1, N); }
    u.mat(L.flat, 0x8d9599, 110, 0); const n = Math.max(1, Math.round(l / 4)); for (let i = 0; i < n; i++) { const s = ((i + 0.5) * l) / n; u.box(ax + dx * s, ya0 + (yb0 - ya0) * (s / l) - 0.05, az + dz * s, 0.12, 0.72, 0.07, dx, dz, 63 - 8); }
  }
  for (const [px, pz, tx, tz] of posts.get(ckey(c.cx, c.cz)) || []) { // smerový stĺpik
    const x = px - ox, z = pz - oz; u.mat(L.flat, 0xeceeec, 110, 0); u.box(x, 0, z, 0.1, 0.98, 0.14, tx, tz, 63 - 8); u.mat(L.flat, 0x1b1c1e, 110); u.box(x, 0.66, z, 0.106, 0.2, 0.146, tx, tz, 51); u.mat(L.flat, 0xe8772a, 60); u.box(x, 0.7, z, 0.112, 0.12, 0.05, tx, tz, 3);
  }
}
