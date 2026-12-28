import * as THREE from 'three';
import { HJ, dno, hlbka, jazBox, odBrehu } from '../core/jaz';
import { clamp, damp, hash2, hypot2, rng, wrapPi } from '../core/util';
import { G } from '../gfx/shaders';
import { patched } from '../gfx/mat';
import { podVodou } from './jazero';

/** Život pod hladinou veľkých jazier: vodné rastliny, kamene a húfy rýb okolo kamery. Kreslí sa len pod vodou. */
const DOH = 36, BUN = 2.4, NR = 520, NK = 110, HUF = 3, KUS = 15;
/** plôšky, na ktorých rastú rastliny: hladký šum z mriežky 13 m */
const plosky = (x: number, z: number) => { const a = x / 13, b = z / 13, i = Math.floor(a), j = Math.floor(b), f = a - i, h = b - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), q = (m: number, n: number) => hash2(i + m, j + n); return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; };
/** trs dlhých listov, vysoký 1 m */
function trs() {
  const p: number[] = [], c: number[] = [], ix: number[] = [], n: number[] = [], d = rng(19), K = 5;
  for (let l = 0; l < 7; l++) { const a = d() * 6.28, r = d() * 0.16, x = Math.cos(a) * r, z = Math.sin(a) * r, w = 0.02 + d() * 0.022, h = 0.55 + d() * 0.45, b = 0.12 + d() * 0.2, dx = Math.cos(a), dz = Math.sin(a), q = 0.7 + d() * 0.5, i0 = p.length / 3; for (let i = 0; i <= K; i++) { const t = i / K, y = t * h, o = b * t * t, s = w * (1 - t * 0.85); p.push(x + dx * o - dz * s, y, z + dz * o + dx * s, x + dx * o + dz * s, y, z + dz * o - dx * s); for (let e = 0; e < 2; e++) { c.push((0.045 + 0.1 * t) * q, (0.12 + 0.2 * t) * q, (0.03 + 0.035 * t) * q); n.push(dx * 0.35, 0.9, dz * 0.35); } if (i < K) { const k = i0 + i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
}
/** rybka dlhá 1 m, hlava v smere +z */
function ryba() {
  const p: number[] = [], c: number[] = [], ix: number[] = [], R: [number, number, number][] = [[0.5, 0.004, 0.01], [0.42, 0.035, 0.06], [0.24, 0.06, 0.125], [0.02, 0.055, 0.14], [-0.2, 0.032, 0.085], [-0.34, 0.012, 0.035], [-0.42, 0.006, 0.075], [-0.52, 0.003, 0.15]], M = 8;
  R.forEach(([z, w, h], i) => { for (let j = 0; j < M; j++) { const a = (j / M) * Math.PI * 2, s = Math.sin(a), t = s > 0.5 ? [0.05, 0.075, 0.055] : s < -0.5 ? [0.55, 0.56, 0.5] : [0.34, 0.38, 0.35]; p.push(Math.cos(a) * w, s * h, z); if (i > 5) c.push(0.3, 0.1, 0.06); else c.push(t[0], t[1], t[2]); if (i < R.length - 1) { const q = i * M + j, r = i * M + ((j + 1) % M); ix.push(q, r, q + M, r, r + M, q + M); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
type Huf = { x: number; y: number; z: number; yaw: number; v: number; cx: number; cy: number; cz: number; t: number; plach: number };
export class Podvodou {
  private o = new THREE.Group(); private tr: THREE.InstancedMesh; private ka: THREE.InstancedMesh; private ry: THREE.InstancedMesh; private x = 1e9; private z = 1e9; private t = 0; private H: Huf[] = []; private F: { h: number; x: number; y: number; z: number; f: number; s: number; px: number; py: number; pz: number; yaw: number }[] = []; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(0, 0, 0, 'YXZ'); private V = new THREE.Vector3(); private S = new THREE.Vector3(); /** kto rybám prekáža */ plasi: { x: number; y: number; z: number; r: number }[] = [];
  constructor(scene: THREE.Scene) {
    const kyv = (s: any, kod: string) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${kod}`); };
    const m1 = patched(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 'riasa', (s) => kyv(s, '{ float k = position.y * position.y, a = instanceMatrix[ 3 ][ 0 ] * .37, b = instanceMatrix[ 3 ][ 2 ] * .31; transformed.x += ( sin( uTime * .9 + a + position.y * 1.6 ) * .16 + .08 ) * k; transformed.z += cos( uTime * .73 + b + position.y * 1.3 ) * .15 * k; }')), m2 = patched(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }), 'rybka', (s) => kyv(s, '{ float f = float( gl_InstanceID ) * 1.7; transformed.x += sin( uTime * 9. + f - position.z * 5. ) * .055 * smoothstep( .3, -.5, position.z ); }'));
    const kg = new THREE.DodecahedronGeometry(1, 1); { const P = kg.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.82 + 0.3 * hash2(Math.round(x * 9) + 40, Math.round(y * 9 + z * 23) + 70); P.setXYZ(i, x * k, y * k * 0.62, z * k * 0.86); } kg.computeVertexNormals(); }
    this.tr = new THREE.InstancedMesh(trs(), m1, NR); this.ka = new THREE.InstancedMesh(kg, new THREE.MeshStandardMaterial({ color: 0x4d5a4a, roughness: 0.95 }), NK); this.ry = new THREE.InstancedMesh(ryba(), m2, HUF * KUS); for (const q of [this.tr, this.ka, this.ry]) { q.frustumCulled = false; q.count = 0; this.o.add(q); } this.ka.receiveShadow = this.tr.receiveShadow = true; this.o.visible = false; scene.add(this.o);
    const d = rng(4); for (let h = 0; h < HUF; h++) { this.H.push({ x: 0, y: 1e9, z: 0, yaw: 0, v: 1, cx: 0, cy: 0, cz: 0, t: 0, plach: 0 }); for (let i = 0; i < KUS; i++) this.F.push({ h, x: (d() - 0.5) * 3.4, y: (d() - 0.5) * 1.3, z: (d() - 0.5) * 4.4, f: d() * 9, s: (h === 1 ? 0.42 : 0.25) * (0.75 + d() * 0.5), px: 0, py: 0, pz: 0, yaw: 0 }); }
  }
  /** porast a kamene okolo bodu; z rovnakého miesta sú vždy rovnaké */
  private sad(x: number, z: number) {
    this.x = x; this.z = z; let a = 0, b = 0; const n = Math.ceil(DOH / BUN), I = Math.floor(x / BUN), J = Math.floor(z / BUN); for (let i = I - n; i <= I + n; i++) for (let j = J - n; j <= J + n; j++) { const h = hash2(i, j), h2 = hash2(i + 911, j - 377), X = (i + h) * BUN, Z = (j + h2) * BUN; if (hypot2(X - x, Z - z) > DOH) continue; const hl = hlbka(X, Z); if (hl < 1.5) continue; const p = plosky(X, Z), h3 = hash2(i - 77, j + 501);
      if (h3 < (p - 0.44) * 3.2 * (hl > 8.5 ? 0.35 : 1) && a < NR) { const v = Math.min(hl - 0.7, 0.7 + h * 2.1 + (p - 0.44) * 3.4); this.S.set(0.9 + v * 0.35, v, 0.9 + v * 0.35); this.E.set(0, h2 * 6.28, 0); this.tr.setMatrixAt(a++, this.M.compose(this.V.set(X, dno(X, Z) - 0.03, Z), this.Q.setFromEuler(this.E), this.S)); }
      else if (h3 > 0.965 && b < NK) { const r = 0.16 + h * h * 0.75; this.S.set(r, r, r); this.E.set(0, h2 * 6.28, (h - 0.5) * 0.5); this.ka.setMatrixAt(b++, this.M.compose(this.V.set(X, dno(X, Z) + r * 0.12, Z), this.Q.setFromEuler(this.E), this.S)); } }
    this.tr.count = a; this.ka.count = b; this.tr.instanceMatrix.needsUpdate = this.ka.instanceMatrix.needsUpdate = true;
  }
  private ciel(h: Huf, c: THREE.Vector3, r0: number, r1: number) { for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, r = r0 + Math.random() * (r1 - r0), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (odBrehu(x, z) < 6 || hlbka(x, z) < 2.4) continue; const b = dno(x, z); h.cx = x; h.cz = z; h.cy = b + 0.8 + Math.random() * Math.max(0.2, HJ - 1.4 - b - 0.8); return true; } return false; }
  private ryby(dt: number, c: THREE.Vector3) {
    for (const h of this.H) { if (h.y > 1e8 || Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z) > 40) { if (!this.ciel(h, c, 20, 31)) { h.y = 1e9; continue; } h.x = h.cx; h.y = h.cy; h.z = h.cz; this.ciel(h, c, 5, 18); h.yaw = Math.atan2(h.cx - h.x, h.cz - h.z); h.t = 6; for (const f of this.F) if (this.H[f.h] === h) { f.px = h.x + f.x; f.py = h.y + f.y; f.pz = h.z + f.z; f.yaw = h.yaw; } }
      h.t -= dt; h.plach = Math.max(0, h.plach - dt); if (h.t < 0 || hypot2(h.cx - h.x, h.cz - h.z) < 2) { h.t = 5 + Math.random() * 6; this.ciel(h, c, 6, 24); } const a = Math.atan2(h.cx - h.x, h.cz - h.z), da = wrapPi(a - h.yaw); h.yaw = wrapPi(h.yaw + clamp(da, -1.1 * dt, 1.1 * dt)); h.v = damp(h.v, h.plach > 0 ? 3.6 : 1.1, 2.5, dt); h.x += Math.sin(h.yaw) * h.v * dt; h.z += Math.cos(h.yaw) * h.v * dt; h.y = clamp(damp(h.y, h.cy, 0.5, dt), dno(h.x, h.z) + 0.7, HJ - 0.9); for (const q of this.plasi) if (h.plach <= 0.2 && Math.hypot(q.x - h.x, q.y - h.y, q.z - h.z) < q.r + 1.6) { h.plach = 1.6; h.yaw = Math.atan2(h.x - q.x, h.z - q.z) + (Math.random() - 0.5); this.ciel(h, c, 14, 28); } }
    let n = 0; for (const f of this.F) { const h = this.H[f.h]; if (h.y > 1e8) continue; const s = Math.sin(h.yaw), k = Math.cos(h.yaw), w = this.t * 0.6 + f.f, ox = f.x + Math.sin(w) * 0.35, oz = f.z + Math.cos(w * 0.8) * 0.4; let x = h.x + k * ox + s * oz, y = h.y + f.y + Math.sin(w * 1.3) * 0.18, z = h.z - s * ox + k * oz; for (const q of this.plasi) { const dx = x - q.x, dy = y - q.y, dz = z - q.z, d = Math.hypot(dx, dy, dz) || 1; if (d < q.r) { const e = (q.r - d) / d; x += dx * e; y += dy * e * 0.6; z += dz * e; } } const e = h.plach > 0 ? 6 : 2.6, vx = x - f.px, vz = z - f.pz; f.px = damp(f.px, x, e, dt); f.py = damp(f.py, Math.min(y, HJ - 0.35), e, dt); f.pz = damp(f.pz, z, e, dt); const a = hypot2(vx, vz) > 0.25 ? Math.atan2(vx, vz) : h.yaw; f.yaw = wrapPi(f.yaw + clamp(wrapPi(a - f.yaw), -5 * dt, 5 * dt)); this.E.set(0, f.yaw, 0); this.S.setScalar(f.s); this.ry.setMatrixAt(n++, this.M.compose(this.V.set(f.px, f.py, f.pz), this.Q.setFromEuler(this.E), this.S)); }
    this.ry.count = n; this.ry.instanceMatrix.needsUpdate = true;
  }
  update(c: THREE.Vector3) {
    const on = c.y < HJ - 0.02 && jazBox(c.x, c.z) && podVodou(c.x, c.y, c.z); this.o.visible = on; const T = G.uTime.value as number, dt = clamp(T - this.t, 0, 0.05); this.t = T; if (!on) return; if (hypot2(c.x - this.x, c.z - this.z) > 3) this.sad(c.x, c.z); this.ryby(dt, c);
  }
}
