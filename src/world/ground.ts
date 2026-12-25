import * as THREE from 'three';
import { CH, ChunkData, town } from '../core/data';
import { GeoBuf } from '../core/geobuf';
import { L, loadTex } from '../core/assets';
import { Region, decalMaterial, groundMaterial, patched, roadMaterial, uberMaterial } from '../gfx/mat';
import { DEC, decalAtlas } from './decals';
import { hash2, rng } from '../core/util';
import type { Gfx } from '../gfx/renderer';
import { EDGE } from '../game/edge';

export const SURF: { l: number; c: number; y: number; r: number; k: number }[] = [
  { l: L.asphalt, c: 0x817f7a, y: 0.022, r: 112, k: 180 }, { l: L.asphalt, c: 0x817f7a, y: 0.022, r: 112, k: 180 }, { l: L.concreteRoad, c: 0x97938a, y: 0.022, r: 118, k: 190 }, { l: L.asphalt, c: 0x85827d, y: 0.016, r: 115, k: 200 },
  { l: L.pavers, c: 0x97938b, y: 0.06, r: 120, k: 90 }, { l: L.dirt, c: 0x8b7f6a, y: 0.007, r: 128, k: 230 }, { l: L.concreteRoad, c: 0x918c83, y: 0.012, r: 120, k: 160 }, { l: L.pavers, c: 0x9f9890, y: 0.06, r: 118, k: 60 }, { l: L.ballast, c: 0x7d746a, y: 0.05, r: 128, k: 120 },
];
const REG: Record<string, [number, number, number, number]> = { town: [-1800, -1000, 3000, 2200], vincov: [1800, -1000, 1000, 1000], maca: [-800, -2600, 1600, 1000], dvor: [-4000, -1800, 1000, 1000], kosuty: [400, 2600, 1800, 1900], world: [-4000, -2800, 7400, 5600], juh: [-4000, 2600, 7400, 2600] };
const regOf = (x: number, z: number) => { for (const k of ['town', 'vincov', 'maca', 'dvor', 'kosuty']) { const r = REG[k]; if (x >= r[0] && z >= r[1] && x < r[0] + r[2] && z < r[1] + r[3]) return k; } return z >= 2800 ? 'juh' : 'world'; };
export interface TriData { v: Float32Array; i: Uint32Array }

export class Ground {
  group = new THREE.Group(); mats: any = {}; uber = uberMaterial(); decal: THREE.Material; regions: Record<string, Region> = {}; waterMat: THREE.Material;
  async load() { await Promise.all(Object.keys(REG).map(async (k) => { const r = REG[k]; this.regions[k] = { tex: await loadTex(`data/ground_${k}.webp`), x0: r[0], z0: r[1], w: r[2], h: r[3] }; })); }
  /** celý terén naraz (málo vrcholov), zlúčený po 400 m blokoch */
  *build(scene: THREE.Scene, gfx: Gfx) {
    const S = new Map<string, { b: GeoBuf; m: THREE.Material; ox: number; oz: number; sh: boolean; ord: number }>(); const at = decalAtlas(); this.decal = decalMaterial(at, 0); const mark = decalMaterial(at, 1); this.waterMat = waterMaterial();
    const buf = (kind: string, reg: string, x: number, z: number, B = 400) => { const bx = Math.floor(x / B), bz = Math.floor(z / B), k = `${kind}|${reg}|${bx}|${bz}`; let o = S.get(k); if (!o) { const R = this.regions, mk = kind + reg, far = reg === 'kosuty' || reg === 'juh' ? R.juh : R.world, det = reg === 'world' || reg === 'juh' ? undefined : R[reg]; const m = kind === 'g' ? (this.mats[mk] ??= groundMaterial(far, det)) : kind === 'r' ? (this.mats[mk] ??= roadMaterial(far, det)) : kind === 'd' ? this.decal : kind === 'm' ? mark : kind === 'w' ? this.waterMat : this.uber; S.set(k, (o = { b: new GeoBuf(512), m, ox: bx * B, oz: bz * B, sh: true, ord: kind === 'd' ? 2 : kind === 'm' ? 3 : 0 })); } return o; };
    const rel = (r: Float32Array, ox: number, oz: number) => { const o = new Float32Array(r.length); for (let i = 0; i < r.length; i += 2) { o[i] = r[i] - ox; o[i + 1] = r[i + 1] - oz; } return o; };
    // základ: všetky bloky mapy
    for (let cx = -20; cx < 17; cx++) for (let cz = -14; cz < 26; cz++) {
      const x = cx * CH, z = cz * CH, c = town.chunk(cx, cz), rg = regOf(x + 1, z + 1), G = buf('g', rg, x, z, rg === 'world' || rg === 'juh' ? 800 : 400);
      if (c.gnd) for (const p of c.gnd) G.b.poly(rel(p.ring, G.ox, G.oz), 0, p.holes.map((h) => rel(h, G.ox, G.oz))); else G.b.poly([x - G.ox, z - G.oz, x + CH - G.ox, z - G.oz, x + CH - G.ox, z + CH - G.oz, x - G.ox, z + CH - G.oz], 0);
      for (const s of c.slope) this.slope(G.b, s, G.ox, G.oz);
      for (const w of c.wat) { const W = buf('w', '', x, z); W.b.poly(rel(w.ring, W.ox, W.oz), w.k ? -0.55 : -1.05, w.holes.map((h) => rel(h, W.ox, W.oz))); }
      if (c.surf.length) {
        const R = buf('r', rg, x, z);
        for (const s of c.surf) { const f = SURF[s.m], ring = rel(s.ring, R.ox, R.oz), hs = s.holes.map((h) => rel(h, R.ox, R.oz)); const v = hash2(s.ring[0] * 7, s.ring[1] * 7); R.b.mat(s.l ?? f.l, s.c ?? f.c, f.r, s.q && s.m === 2 ? 201 : f.k).shade(0.97 + v * 0.06); R.b.poly(ring, s.y ?? f.y, hs); if ((s.y ?? f.y) > 0.04) { R.b.ao = 190; for (const q of [ring, ...hs]) for (let i = 0; i < q.length; i += 2) { const j = (i + 2) % q.length; R.b.wall(q[i], q[i + 1], q[j], q[j + 1], -0.05, f.y); } R.b.ao = 255; } }
      }
      for (const d of c.deck) { const U = buf('u', '', x, z); U.b.mat(L.concreteOld, 0x9a958c); const ring = rel(d.ring, U.ox, U.oz); U.b.poly(ring, -0.45, d.holes.map((h) => rel(h, U.ox, U.oz)), false); for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length; U.b.wall(ring[i], ring[i + 1], ring[j], ring[j + 1], -0.45, 0.02); } }
      for (const k of c.kerb) this.kerb(buf('u', '', x, z), k); for (const k of c.verge) this.verge(buf('d', '', x, z), k);
      for (const m of c.marks) this.marks(buf('m', '', x, z), m); for (const q of c.cross) if (q.zebra) this.zebra(buf('m', '', x, z), q);
      if (cz === 25 && cx % 3 === 0) yield;
    }
    { /* za okrajom mapy pokračujú polia: krajné body textúry sa roztiahnu do diaľky */ const M = 2600, { x0, z0, x1, z1 } = EDGE, o = 0.6, far = (a: number, b: number, c: number, d: number) => { const G = buf('g', b >= 2800 - o ? 'juh' : 'world', a, b, 800); G.b.poly([a - G.ox, b - G.oz, c - G.ox, b - G.oz, c - G.ox, d - G.oz, a - G.ox, d - G.oz], -0.03); }; far(x0 - M, z0 - M, x1 + M, z0 + o); far(x0 - M, z1 - o, x1 + M, z1 + M); for (const [a, c] of [[x0 - M, x0 + o], [x1 - o, x1 + M]]) { far(a, z0, c, 2800); far(a, 2800, c, z1); } }
    this.scatter(buf); yield;
    for (const o of S.values()) { const g = o.b.geometry(); if (!g) continue; const m = new THREE.Mesh(g, o.m); m.position.set(o.ox, 0, o.oz); m.receiveShadow = true; m.renderOrder = o.ord; m.matrixAutoUpdate = false; m.updateMatrix(); this.group.add(m); }
    scene.add(this.group);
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
  scatter(buf: any) {
    const one = (x: number, z: number, tx: number, tz: number, l: number, w: number, uv: any, col: number, a: number, y = 0.027) => { const o = buf('d', '', x, z); o.b.mat(0, col, 128, 0); o.b.a = a; const hx = tx * l / 2, hz = tz * l / 2, nx = -tz * w / 2, nz = tx * w / 2, X = x - o.ox, Z = z - o.oz; o.b.quad([X - hx + nx, y, Z - hz + nz], [X + hx + nx, y, Z + hz + nz], [X + hx - nx, y, Z + hz - nz], [X - hx - nx, y, Z - hz - nz], uv[0], uv[1], uv[0] + uv[2], uv[1] + uv[3], [0, 1, 0]); };
    for (const e of town.edges) {
      if (e.cls > 3 || e.flags & 4) continue; const r = rng(e.i * 91 + 5), P = { x: 0, z: 0, tx: 1, tz: 0 }; const old = e.cls >= 1;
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
  { vec3 Rw = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix ); float h = texture2D( uNoise, vWPos.xz * .017 ).r, k = 1. - smoothstep( .09 + h * .16, .26 + h * .24, Rw.y ); radiance = mix( radiance, vec3( .15, .19, .075 ) * irradiance * .42, k * .86 ); }`); });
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
