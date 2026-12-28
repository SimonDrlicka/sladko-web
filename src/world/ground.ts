import * as THREE from 'three';
import { CH, ChunkData, town } from '../core/data';
import { GeoBuf } from '../core/geobuf';
import { L, loadTex } from '../core/assets';
import { Region, decalMaterial, groundMaterial, patched, roadMaterial, uberMaterial } from '../gfx/mat';
import { DEC, decalAtlas } from './decals';
import { hash2, rng } from '../core/util';
import type { Gfx } from '../gfx/renderer';
import { EAST, type Mapa, chunksOf, mapa, outside } from '../core/area';
import { fieldG, fieldN, fieldS, fieldV } from './fields';
import { nadGround } from './nadjazd';
import { dnoMat, hladinaMat } from './jazero';
import { HJ, VODY, dnoSiet, ktoraVoda } from '../core/jaz';

export const SURF: { l: number; c: number; y: number; r: number; k: number }[] = [
  { l: L.asphalt, c: 0x817f7a, y: 0.022, r: 112, k: 180 }, { l: L.asphalt, c: 0x817f7a, y: 0.022, r: 112, k: 180 }, { l: L.concreteRoad, c: 0x97938a, y: 0.022, r: 118, k: 190 }, { l: L.asphalt, c: 0x85827d, y: 0.016, r: 115, k: 200 },
  { l: L.pavers, c: 0x97938b, y: 0.06, r: 120, k: 90 }, { l: L.dirt, c: 0x8b7f6a, y: 0.007, r: 128, k: 230 }, { l: L.concreteRoad, c: 0x918c83, y: 0.012, r: 120, k: 160 }, { l: L.pavers, c: 0x9f9890, y: 0.06, r: 118, k: 60 }, { l: L.ballast, c: 0x7d746a, y: 0.05, r: 128, k: 120 },
];
const REG: Record<string, [number, number, number, number]> = { town: [-1800, -1000, 3000, 2200], vincov: [1800, -1000, 1000, 1000], maca: [-800, -2600, 1600, 1000], dvor: [-4000, -1800, 1000, 1000], kosuty: [400, 2600, 1800, 1900], world: [-4000, -2800, 7400, 5600], juh: [-4000, 2600, 7400, 2600], gal: [EAST, -4000, 5800, 7000], g1: [4400, 800, 2000, 2000], g2: [6400, 800, 2000, 2000], g3: [4400, -1200, 2000, 2000], g4: [6400, -1200, 2000, 2000], g5: [8400, -600, 800, 1600], gan: [5000, -4000, 1800, 2800], ser: [2600, -11800, 6400, 10400], s1: [5000, -9800, 2000, 2000], s2: [7000, -9800, 2000, 2000], s3: [6000, -11800, 2000, 2000], s4: [6400, -7800, 2600, 1800], s5: [2600, -5400, 2200, 2000],
  sen: [-21200, -5600, 17200, 7000], n1: [-19800, -3600, 1800, 2400], n2: [-18000, -3600, 1800, 2400], n3: [-19800, -1200, 1800, 2400], n4: [-18000, -1200, 1800, 2400], n5: [-16200, -2400, 1800, 2400], n6: [-16200, 0, 3400, 1200], n7: [-14400, -2400, 1600, 2400], n8: [-21200, -5600, 2400, 3200], n9: [-18800, -5600, 2400, 2000], p1: [-12800, -2000, 2400, 2600], p2: [-10400, -1600, 2400, 2600], p3: [-8000, -1200, 2000, 2400], p4: [-6000, -800, 2000, 2200],
  sal: [9200, 600, 14000, 6800], v1: [15600, 5400, 2000, 1800], v2: [17600, 5400, 1800, 1800], v3: [15600, 3600, 2000, 1800], v4: [17600, 3600, 2000, 1800], v5: [15600, 1800, 2000, 1800], v6: [13800, 3200, 1800, 2000], v7: [9200, 1200, 2600, 1800], v8: [10400, 3000, 1600, 2000], v9: [12800, 600, 2800, 2600], w1: [20600, 1200, 2600, 2600] };
/** podrobné snímky Galanty, Gáne, Serede, Senca a Šale: načítajú sa pri hráčovi a v diaľke sa uvoľnia; obrázok presahuje územie o PAD metrov, aby medzi nimi nebol šev */
const LG = ['g1', 'g2', 'g3', 'g4', 'g5', 'gan'], LS = ['s1', 's2', 's3', 's4', 's5'], LN = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'p1', 'p2', 'p3', 'p4'], LV = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'w1'], LAZY = [...LG, ...LS, ...LN, ...LV], PAD = 64, HRUBA = ['world', 'juh', 'gal', 'ser', 'sen', 'sal'];
/** hrubá snímka mapy a mapa, do ktorej podrobná snímka patrí */
const ZAKL = ['world', 'gal', 'ser', 'sen', 'sal'], PODR = [[], LG, LS, LN, LV], mapOf = (k: string) => (k === 'gal' || LG.includes(k) ? 1 : k === 'ser' || LS.includes(k) ? 2 : k === 'sen' || LN.includes(k) ? 3 : k === 'sal' || LV.includes(k) ? 4 : 0);
const regOf = (x: number, z: number) => { const M = mapa(x, z); if (M) { for (const k of PODR[M]) { const r = REG[k]; if (x >= r[0] && z >= r[1] && x < r[0] + r[2] && z < r[1] + r[3]) return k; } return ZAKL[M]; } for (const k of ['town', 'vincov', 'maca', 'dvor', 'kosuty']) { const r = REG[k]; if (x >= r[0] && z >= r[1] && x < r[0] + r[2] && z < r[1] + r[3]) return k; } return z >= 2800 ? 'juh' : 'world'; };
export interface TriData { v: Float32Array; i: Uint32Array }

export class Ground {
  group = new THREE.Group(); mats: any = {}; uber = uberMaterial(); decal: THREE.Material; mark: THREE.Material; regions: Record<string, Region> = {}; waterMat: THREE.Material; jazMat: THREE.Material[]; dnoMat: THREE.Material[];
  async load() { await Promise.all(Object.keys(REG).map(async (k) => { if (LAZY.includes(k)) return; const r = REG[k]; this.regions[k] = { tex: await loadTex(`data/ground_${k}.webp`), x0: r[0], z0: r[1], w: r[2], h: r[3] }; })); for (const k of LAZY) this.regions[k] = { ...this.regions[ZAKL[mapOf(k)]] }; }
  private lz: Record<string, { on: boolean; tex: THREE.Texture | null }> = {}; private meshes: { m: THREE.Mesh; x: number; z: number; r: number; far: number }[] = [];
  /** dočíta podrobnú snímku okolia; čiary, obrubníky a cesty v diaľke skryje */
  update(p: THREE.Vector3) {
    for (const k of LAZY) {
      const r = REG[k], d = Math.hypot(Math.max(r[0] - p.x, 0, p.x - r[0] - r[2]), Math.max(r[1] - p.z, 0, p.z - r[1] - r[3])), o = (this.lz[k] ??= { on: false, tex: null }); const put = (t: THREE.Texture, a: number, b: number, w: number, h: number) => { for (const q of ['g', 'r']) { const U = this.mats[q + k]?.userData.reg; if (U) { U.uMapR.value = t; U.uXfR.value.set(a, b, 1 / w, 1 / h); } } };
      if (!o.on && d < 900) { o.on = true; void loadTex(`data/ground_${k}.webp`).then((t) => { if (!o.on) return t.dispose(); o.tex = t; put(t, r[0] - PAD, r[1] - PAD, r[2] + PAD * 2, r[3] + PAD * 2); }).catch(() => (o.on = false)); }
      else if (o.on && d > 1800) { o.on = false; const G = ZAKL[mapOf(k)], g = REG[G]; put(this.regions[G].tex, g[0], g[1], g[2], g[3]); o.tex?.dispose(); o.tex = null; }
    }
    for (const q of this.meshes) q.m.visible = Math.hypot(q.x - p.x, q.z - p.z) - q.r < q.far * (p.y > 60 ? 2.5 : 1);
  }
  /** celý terén naraz (málo vrcholov), zlúčený po 400 m blokoch */
  *build(scene: THREE.Scene, gfx: Gfx, map: Mapa = 0) {
    const S = new Map<string, { b: GeoBuf; m: THREE.Material; ox: number; oz: number; sh: boolean; ord: number; k: string }>(); if (!this.decal) { const at = decalAtlas(); this.decal = decalMaterial(at, 0); this.mark = decalMaterial(at, 1); this.waterMat = waterMaterial(); this.jazMat = VODY.map((_, i) => hladinaMat(i)); this.dnoMat = VODY.map((_, i) => dnoMat(i)); } const mark = this.mark;
    const buf = (kind: string, reg: string, x: number, z: number, B = 400) => { const bx = Math.floor(x / B), bz = Math.floor(z / B), k = `${kind}|${reg}|${bx}|${bz}`; let o = S.get(k); if (!o) { const R = this.regions, mk = kind + reg, M = mapOf(reg), far = M ? R[ZAKL[M]] : reg === 'kosuty' || reg === 'juh' ? R.juh : R.world, det = HRUBA.includes(reg) ? undefined : R[reg]; const m = kind === 'g' || kind === 'G' ? (this.mats['g' + reg] ??= groundMaterial(far, det, [undefined, fieldG, fieldS, fieldN, fieldV][M])) : kind === 'r' ? (this.mats[mk] ??= roadMaterial(far, det)) : kind === 'd' ? this.decal : kind === 'm' ? mark : kind === 'w' ? this.waterMat : kind === 'j' ? this.jazMat[ktoraVoda(x)] : kind === 'b' ? this.dnoMat[ktoraVoda(x)] : this.uber; S.set(k, (o = { b: new GeoBuf(512), m, ox: bx * B, oz: bz * B, sh: true, ord: kind === 'd' ? 2 : kind === 'm' ? 3 : kind === 'j' ? 1 : 0, k: kind })); } return o; };
    const rel = (r: Float32Array, ox: number, oz: number) => { const o = new Float32Array(r.length); for (let i = 0; i < r.length; i += 2) { o[i] = r[i] - ox; o[i + 1] = r[i + 1] - oz; } return o; };
    // základ: všetky bloky mapy
    const list: [number, number][] = map ? chunksOf(map) : []; if (!map) for (let cx = -20; cx < 17; cx++) for (let cz = -14; cz < 26; cz++) list.push([cx, cz]); let ni = 0;
    for (const [cx, cz] of list) {
      const x = cx * CH, z = cz * CH, c = town.chunk(cx, cz), rg = regOf(x + 1, z + 1), G = buf('g', rg, x, z, HRUBA.includes(rg) ? 800 : 400);
      if (c.gnd) for (const p of c.gnd) G.b.poly(rel(p.ring, G.ox, G.oz), 0, p.holes.map((h) => rel(h, G.ox, G.oz))); else G.b.poly([x - G.ox, z - G.oz, x + CH - G.ox, z - G.oz, x + CH - G.ox, z + CH - G.oz, x - G.ox, z + CH - G.oz], 0);
      for (const s of c.slope) this.slope(G.b, s, G.ox, G.oz);
      if (c.wat.some((w) => w.k === 2)) { const B = buf('b', '', x, z); dnoSiet(cx, cz, B.b, B.ox, B.oz); }
      for (const w of c.wat) { if (w.k === 2) { const J = buf('j', '', x, z, 800); J.b.poly(rel(w.ring, J.ox, J.oz), HJ, w.holes.map((h) => rel(h, J.ox, J.oz))); continue; } const W = buf('w', '', x, z); W.b.poly(rel(w.ring, W.ox, W.oz), w.k ? -0.55 : -1.05, w.holes.map((h) => rel(h, W.ox, W.oz))); }
      if (c.surf.length) {
        const R = buf('r', rg, x, z);
        for (const s of c.surf) { const f = SURF[s.m], ring = rel(s.ring, R.ox, R.oz), hs = s.holes.map((h) => rel(h, R.ox, R.oz)); const v = hash2(s.ring[0] * 7, s.ring[1] * 7); R.b.mat(s.l ?? f.l, s.c ?? f.c, f.r, s.q && s.m === 2 ? 201 : f.k).shade(0.97 + v * 0.06); R.b.poly(ring, s.y ?? f.y, hs); if ((s.y ?? f.y) > 0.04) { R.b.ao = 190; for (const q of [ring, ...hs]) for (let i = 0; i < q.length; i += 2) { const j = (i + 2) % q.length; R.b.wall(q[i], q[i + 1], q[j], q[j + 1], -0.05, f.y); } R.b.ao = 255; } }
      }
      for (const d of c.deck) { const U = buf('u', '', x, z); U.b.mat(L.concreteOld, 0x9a958c); const ring = rel(d.ring, U.ox, U.oz); U.b.poly(ring, -0.45, d.holes.map((h) => rel(h, U.ox, U.oz)), false); for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length; U.b.wall(ring[i], ring[i + 1], ring[j], ring[j + 1], -0.45, 0.02); } }
      for (const k of c.kerb) this.kerb(buf('u', '', x, z), k); for (const k of c.verge) this.verge(buf('d', '', x, z), k);
      for (const m of c.marks) this.marks(buf('m', '', x, z), m); for (const q of c.cross) if (q.zebra) this.zebra(buf('m', '', x, z), q);
      if (++ni % (map ? 24 : 120) === 0) yield;
    }
    this.okolie(buf, map);
    this.scatter(buf, map); if (map) nadGround((k, x, z) => buf(k, k === 'r' || k === 'G' ? regOf(x, z) : '', x, z), map); yield; let nm = 0;
    for (const o of S.values()) { const g = o.b.geometry(); if (!g) continue; const m = new THREE.Mesh(g, o.m); m.position.set(o.ox, 0, o.oz); m.receiveShadow = true; m.castShadow = o.k === 'G' || o.k === 'U'; m.renderOrder = o.ord; m.matrixAutoUpdate = false; m.updateMatrix(); this.group.add(m); if (o.k !== 'g' && o.k !== 'w' && o.k !== 'j') { g.computeBoundingSphere(); const s = g.boundingSphere!; this.meshes.push({ m, x: o.ox + s.center.x, z: o.oz + s.center.z, r: s.radius, far: o.k === 'r' || o.k === 'G' ? 3400 : 1150 }); } if (map > 1 && ++nm % 12 === 0) yield; }
    scene.add(this.group);
  }
  /** za okrajom mapy pokračujú polia: krajné body textúry sa roztiahnu do diaľky. Pásy po 200 m vedľa územia, každý patrí najbližšej mape. */
  private okolie(buf: any, map: number) {
    const Q = 200, KTO: [string, number][] = [['world', 0], ['juh', 0], ['gal', 1], ['ser', 2], ['sen', 3], ['sal', 4]], von = (cx: number, cz: number) => outside(cx * Q + 100, cz * Q + 100) > 0, reg = (x: number, z: number) => { let b = '', d = 1e9; for (const [k, m] of KTO) { const r = REG[k], q = Math.hypot(Math.max(r[0] - x, 0, x - r[0] - r[2]), Math.max(r[1] - z, 0, z - r[1] - r[3])); if (q < d - 1) { d = q; b = k + m; } } return b; };
    for (let cz = -72; cz < 51; cz++) for (let cx = -119; cx < 130; ) { const X = cx * Q + 100, Z = cz * Q + 100; if (!von(cx, cz) || outside(X, Z) > 2600) { cx++; continue; } const k = reg(X, Z); let e = cx + 1; while (e < 130 && e - cx < 12 && von(e, cz) && outside(e * Q + 100, Z) <= 2600 && reg(e * Q + 100, Z) === k) e++; if (+k.slice(-1) === map) { const o = 0.6, a = cx * Q - (von(cx - 1, cz) ? 0 : o), b = e * Q + (von(e, cz) ? 0 : o), c = cz * Q - o, d = (cz + 1) * Q + o, G = buf('g', k.slice(0, -1), cx * Q, cz * Q, 800); G.b.poly([a - G.ox, c - G.oz, b - G.ox, c - G.oz, b - G.ox, d - G.oz, a - G.ox, d - G.oz], -0.03); } cx = e; }
  }
  slope(b: GeoBuf, s: { ring: Float32Array; holes: Float32Array[]; h: Float32Array[] }, ox: number, oz: number) { // svah s normálou po trojuholníkoch
    const t = new GeoBuf(64), hs = s.h.flatMap((h) => [...h]); let k = 0; const R = (r: Float32Array) => { const o = new Float32Array(r.length); for (let i = 0; i < r.length; i += 2) { o[i] = r[i] - ox; o[i + 1] = r[i + 1] - oz; } return o; }; t.poly(R(s.ring), () => hs[k++], s.holes.map(R));
    for (let i = 0; i < t.i; i += 3) { const P = (n: number) => [t.p[n * 3], t.p[n * 3 + 1], t.p[n * 3 + 2]]; b.tri(P(t.ix[i]), P(t.ix[i + 1]), P(t.ix[i + 2]), [0, 0], [0, 0], [0, 0]); }
  }
  kerb(o: any, k: any) { const b: GeoBuf = o.b, p = k.p as Float32Array; b.mat(L.concrete, 0x9c9992, 128); for (let i = 0; i + 3 < p.length; i += 2) { let ax = p[i] - o.ox, az = p[i + 1] - o.oz, bx = p[i + 2] - o.ox, bz = p[i + 3] - o.oz; if (!k.left) { [ax, bx] = [bx, ax]; [az, bz] = [bz, az]; } const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < 0.05) continue; const nx = -dz / l, nz = dx / l, w = 0.13, y = 0.1; /* cesta vľavo, obrubník vpravo */ b.wall(bx, bz, ax, az, 0, y); b.quad([ax, y, az], [ax + nx * w, y, az + nz * w], [bx + nx * w, y, bz + nz * w], [bx, y, bz], 0, 0, w, l, [0, 1, 0]); b.wall(ax + nx * w, az + nz * w, bx + nx * w, bz + nz * w, 0, y); } }
  verge(o: any, k: any) {
    const b: GeoBuf = o.b, p = k.p as Float32Array, n = p.length / 2; b.mat(0, 0x938a78, 128, 2); let base = -1, d = 0;
    for (let i = 0; i < n; i++) {
      const x = p[i * 2], z = p[i * 2 + 1], x0 = p[Math.max(0, i - 1) * 2], z0 = p[Math.max(0, i - 1) * 2 + 1], x1 = p[Math.min(n - 1, i + 1) * 2], z1 = p[Math.min(n - 1, i + 1) * 2 + 1]; let tx = x1 - x0, tz = z1 - z0; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const s = k.left ? 1 : -1, nx = -tz * s, nz = tx * s; if (i) d += Math.hypot(x - x0, z - z0); const wO = 0.55 + 0.65 * hash2(x * 3, z * 3), wI = 0.3 + 0.35 * hash2(z * 5, x * 5), [u, v, w, h] = DEC.white, X = x - o.ox, Z = z - o.oz;
      const row = (q: number, e: number, y: number) => { b.ao = e; return b.v(X + nx * q, y, Z + nz * q, 0, 1, 0, u + w / 2, v + h / 2); }; const a = row(-wI, 0, 0.026); row(0, 225, 0.026); row(wO, 0, 0.01); if (base >= 0) for (const q of [0, 1]) { const A = base + q, B = A + 1, C = a + q, D = C + 1; if (k.left) { b.t(A, B, D); b.t(A, D, C); } else { b.t(A, D, B); b.t(A, C, D); } } base = a;
    } b.ao = 255;
  }
  strip(o: any, p: ArrayLike<number>, s0: number, s1: number, w: number, y: number, uv = DEC.white, off = 0) { // pás po lomenej čiare od s0 do s1
    const b: GeoBuf = o.b; let s = 0; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz) || 1e-6, a = Math.max(s0, s), e = Math.min(s1, s + l); if (e > a) { const tx = dx / l, tz = dz / l, nx = -tz, nz = tx, ax = p[i] + tx * (a - s) - o.ox + nx * off, az = p[i + 1] + tz * (a - s) - o.oz + nz * off, bx = p[i] + tx * (e - s) - o.ox + nx * off, bz = p[i + 1] + tz * (e - s) - o.oz + nz * off, h = w / 2; b.quad([ax + nx * h, y, az + nz * h], [bx + nx * h, y, bz + nz * h], [bx - nx * h, y, bz - nz * h], [ax - nx * h, y, az - nz * h], uv[0] + 0.004, uv[1] + 0.004, uv[0] + uv[2] - 0.004, uv[1] + uv[3] - 0.004, [0, 1, 0]); } s += l; if (s > s1) break; }
  }
  marks(o: any, m: any) { o.b.mat(0, 0xe6e4de, 128, 1); let len = 0; const p = m.p; for (let i = 0; i + 3 < p.length; i += 2) len += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (!m.dash) this.strip(o, p, 0, len, m.w, m.y ?? 0.03); else for (let s = 0; s < len; s += m.dash + m.gap) this.strip(o, p, s, Math.min(len, s + m.dash), m.w, m.y ?? 0.03); }
  zebra(o: any, q: any) { o.b.mat(0, 0xf0eee8, 128, 1); const n = Math.max(3, Math.floor((q.w - 0.3) / 1)), nx = -q.dz, nz = q.dx; for (let i = 0; i < n; i++) { const f = (i - (n - 1) / 2) * 1.0, x = q.x + nx * f, z = q.z + nz * f; this.strip(o, [x - q.dx * 1.8, z - q.dz * 1.8, x + q.dx * 1.8, z + q.dz * 1.8], 0, 3.6, 0.5, 0.031); } }
  /** poklopy, záplaty, praskliny, olej */
  scatter(buf: any, map = 0) {
    const one = (x: number, z: number, tx: number, tz: number, l: number, w: number, uv: any, col: number, a: number, y = 0.027) => { const o = buf('d', '', x, z); o.b.mat(0, col, 128, 0); o.b.a = a; const hx = tx * l / 2, hz = tz * l / 2, nx = -tz * w / 2, nz = tx * w / 2, X = x - o.ox, Z = z - o.oz; o.b.quad([X - hx + nx, y, Z - hz + nz], [X + hx + nx, y, Z + hz + nz], [X + hx - nx, y, Z + hz - nz], [X - hx - nx, y, Z - hz - nz], uv[0], uv[1], uv[0] + uv[2], uv[1] + uv[3], [0, 1, 0]); };
    for (const e of town.edges) {
      if (e.cls > 3 || e.flags & 4 || mapa(e.p[0], e.p[1]) !== map || e.nad) continue; const r = rng(e.i * 91 + 5), P = { x: 0, z: 0, tx: 1, tz: 0 }; const old = e.cls >= 1;
      for (let s = r.range(4, 20); s < e.len - 3; s += r.range(5, 17)) {
        town.point(e, s, P); const o = r.range(-0.36, 0.36) * e.w, x = P.x - P.tz * o, z = P.z + P.tx * o, k = r();
        if (k < 0.16) one(x, z, P.tx, P.tz, 0.82, 0.82, DEC.manhole, 0xffffff, 255); else if (k < 0.24 && e.cls < 3) { const q = (e.w / 2 - 0.35) * (r.chance(0.5) ? 1 : -1); one(P.x - P.tz * q, P.z + P.tx * q, P.tx, P.tz, 0.62, 0.42, DEC.drain, 0xffffff, 255); } else if (k < 0.5 && old) one(x, z, P.tx, P.tz, r.range(1.2, 5), r.range(0.8, 2.4), r.chance(0.5) ? DEC.patch : DEC.patch2, 0xffffff, r.int(60, 170)); else if (k < 0.62) one(x, z, P.tx, P.tz, r.range(4, 9), r.range(1.4, 3), DEC.crack, 0xffffff, r.int(70, 150)); else if (k < 0.86) one(x, z, P.tx, P.tz, r.range(3, 6), r.range(2, 4), DEC.net, 0xffffff, r.int(80, 160)); else one(x, z, P.tx, P.tz, r.range(0.8, 2), r.range(0.8, 2), DEC.oil, 0xffffff, r.int(90, 180));
      }
      // vyjazdené pásy
      if (e.cls <= 2 && e.len > 12) for (const q of e.w > 4.8 ? [-e.w * 0.37, -e.w * 0.14, e.w * 0.14, e.w * 0.37] : [-e.w * 0.2, e.w * 0.2]) { const o = buf('d', '', e.p[0], e.p[1]); o.b.mat(0, 0xffffff, 128, 0); o.b.a = e.cls < 2 ? 34 : 24; const st = 24; for (let s = 1; s < e.len - 1; s += st) this.strip(o, e.p, s, Math.min(s + st, e.len - 1), 0.75, 0.025, DEC.skid, q); }
    }
  }
}
export function waterMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x2a3420, roughness: 0.06, metalness: 0.12 });
  return patched(m, 'water', (s) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; uniform float uTime;').replace('#include <normal_fragment_maps>', `{ vec2 p = vWPos.xz; float t = uTime, d = length( vViewPosition ); vec2 a = ( texture2D( uNoise, p * .06 + vec2( t * .006, t * .004 ) ).rg - .5 ) * .8 + ( texture2D( uNoise, p * .21 - vec2( t * .013, - t * .009 ) ).ba - .5 ) + ( texture2D( uNoise, p * .67 + vec2( - t * .03, t * .022 ) ).rg - .5 ) * .7 * exp( - d * .03 ); float f = .17 / ( 1. + d * .022 ); normal = normalize( mat3( viewMatrix ) * normalize( vec3( a.x * f, 1., a.y * f ) ) ); }`)
    // v odraze nie je len obloha, ale aj brehy a stromy
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
  { vec3 Rw = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix ); float h = texture2D( uNoise, vWPos.xz * .017 ).r, k = 1. - smoothstep( .09 + h * .16, .26 + h * .24, Rw.y ); 
  #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
    // silueta mesta v oblohe je pre laky áut; na hladine by z nej bol obdĺžnik, preto odraz mieri nad ňu
    radiance = textureLod( envMap, envMapRotation * normalize( vec3( Rw.x, Rw.y + .21 * exp( - max( Rw.y, 0. ) * 3.5 ), Rw.z ) ), roughnessToMip( material.roughness ) ).rgb * envMapIntensity;
  #endif
  radiance = mix( radiance, vec3( .15, .19, .075 ) * irradiance * .42, k * .86 ); }`); });
}

/** bazénová voda: priezračná, so svetelnými vlnkami na dne */
export function poolMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x2f9cc0, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false });
  return patched(m, 'pool', (s) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; uniform float uTime;')
    .replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 p = vWPos.xz; float t = uTime, a = texture2D( uNoise, p * .13 + vec2( t * .016, t * .011 ) ).r, b = texture2D( uNoise, p * .17 - vec2( t * .013, - t * .017 ) ).g; float c = pow( clamp( 1. - abs( a - b ) * 5., 0., 1. ), 3. ); diffuseColor.rgb += c * .55; diffuseColor.a = clamp( diffuseColor.a + c * .16, 0., 1. ); }`)
    .replace('#include <normal_fragment_maps>', `{ vec2 p = vWPos.xz; float t = uTime, d = length( vViewPosition ); vec2 a = ( texture2D( uNoise, p * .23 + vec2( t * .03, t * .02 ) ).rg - .5 ) + ( texture2D( uNoise, p * .61 - vec2( t * .04, - t * .03 ) ).ba - .5 ) * .6; float f = .16 / ( 1. + d * .03 ); normal = normalize( mat3( viewMatrix ) * normalize( vec3( a.x * f, 1., a.y * f ) ) ); }`)
    .replace('#include <opaque_fragment>', `{ float fr = pow( 1. - clamp( dot( normal, normalize( vViewPosition ) ), 0., 1. ), 4. ); diffuseColor.a = mix( diffuseColor.a, .92, fr ); }\n#include <opaque_fragment>`); }) as THREE.MeshStandardMaterial;
}
