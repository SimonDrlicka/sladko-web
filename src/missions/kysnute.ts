import * as THREE from 'three';
import { g } from '../game/ctx';
import type { Human } from '../actors/human';
import type { Car } from '../veh/vehicle';
import type { Run } from './core';
import { PD, PRAC, PRB, PS } from '../world/pracovna';
import { C, H, X, diel, mat } from './galset';
import { bankovka } from './sncset';
import { clamp, hypot2, rng, wrapPi } from '../core/util';

/** Kysnuté cesto: hrudy, ktoré rastú a dýchajú, vankúše plné droždia, vozík, lángoše na čelné sklo a cesto, ktoré zaplaví celú halu. */
type P2 = [number, number]; type P3 = [number, number, number];
const P = () => g.player, R = Math.random, CESTO = new THREE.Color(0xf3e3be), TMA = new THREE.Color(0xd9b985);

/** guľa s hrboľmi; normály sa rátajú z tvaru, aby na nej nebol šev */
export function hrudaG(seed = 1, sg = 26, k = 1) {
  const d = rng(seed), F = [0, 1, 2, 3, 4, 5].map((i) => [d() * 6.28, d() * 6.28, d() * 6.28, (0.085 - i * 0.009) * k, 1.7 + i * 0.75]), G = new THREE.SphereGeometry(1, sg, Math.round(sg * 0.66)), p = G.attributes.position, n = G.attributes.normal, c = new Float32Array(p.count * 3);
  const rr = (v: THREE.Vector3) => { let q = 1; for (const [a, b, e, h, w] of F) q += h * Math.sin(v.x * w * 1.3 + a) * Math.sin(v.y * w + b + v.z * 0.7) * Math.cos(v.z * w * 1.1 + e) * 1.9; return q; };
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); t.set(0, 1, 0); if (Math.abs(v.y) > 0.9) t.set(1, 0, 0); t.cross(v).normalize(); u.crossVectors(v, t); const r0 = rr(v), at = (w: THREE.Vector3, o: THREE.Vector3) => { o.copy(v).addScaledVector(w, 0.03).normalize(); return o.multiplyScalar(rr(o)); }; at(t, a); at(u, b); const X0 = v.x * r0, Y0 = v.y * r0, Z0 = v.z * r0; a.sub(new THREE.Vector3(X0, Y0, Z0)); b.sub(new THREE.Vector3(X0, Y0, Z0)); a.cross(b).normalize(); if (a.dot(v) < 0) a.negate(); p.setXYZ(i, X0, Y0, Z0); n.setXYZ(i, a.x, a.y, a.z); q.copy(CESTO).lerp(TMA, clamp((1.04 - r0) * 3.4) * 0.55); const s = 0.8 + 0.2 * clamp(v.y * 0.7 + 0.6); c[i * 3] = q.r * s; c[i * 3 + 1] = q.g * s; c[i * 3 + 2] = q.b * s; }
  G.setAttribute('color', new THREE.BufferAttribute(c, 3)); return G;
}
/** cesto trochu presvitá: vo dne mu aj v tieni ostane teplá farba, v noci nesvieti */
const cestoM = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, emissive: 0xc9a66a });
interface Hruda { x: number; y: number; z: number; r: number; sy: number; T: number; od: number; k: number; a: number; f: number; m: number }
/** kopa hrúd cesta v súradniciach rodiča; v každej je pár bankoviek */
export class Cesto {
  o = new THREE.Group(); B: Hruda[] = []; t = 0; private im: THREE.InstancedMesh; private bk: THREE.InstancedMesh | null = null; private d: () => number; private N: THREE.Vector3[] = []; private Q = new THREE.Quaternion(); private S = new THREE.Vector3(); private V = new THREE.Vector3(); private M = new THREE.Matrix4(); private E = new THREE.Euler();
  private mt = cestoM(); constructor(par: THREE.Object3D, public max = 60, public bank = 2, seed = 3, hrb = 1) {
    this.d = rng(seed); this.im = new THREE.InstancedMesh(hrudaG(seed, 26, hrb), this.mt, max); this.im.count = 0; this.im.frustumCulled = false; this.im.castShadow = this.im.receiveShadow = true; this.im.layers.enable(1); this.o.add(this.im);
    if (bank) { const b = bankovka(0.26).children[0] as THREE.Mesh, mt = (b.material as THREE.Material).clone(); mt.side = THREE.DoubleSide; this.bk = new THREE.InstancedMesh(b.geometry, mt, max * bank); this.bk.count = 0; this.bk.frustumCulled = false; this.bk.castShadow = true; this.bk.layers.enable(1); this.o.add(this.bk); for (let i = 0; i < max * bank; i++) { const a = this.d() * 6.283, u = 0.05 + this.d() * 0.8, s = Math.sqrt(1 - u * u); this.N.push(new THREE.Vector3(Math.cos(a) * s, u, Math.sin(a) * s)); } }
    par.add(this.o);
  }
  /** nová hruda: narastie na polomer r za T sekúnd, začne o od sekúnd */
  pridaj(x: number, y: number, z: number, r: number, o: { sy?: number; T?: number; od?: number } = {}) { if (this.B.length >= this.max) return this.B[this.B.length - 1]; const b: Hruda = { x, y, z, r, sy: o.sy ?? 0.82, T: o.T ?? 1.4, od: o.od ?? 0, k: 0, a: this.d() * 6.28, f: this.d() * 6.28, m: 1 }; this.B.push(b); return b; }
  tik(dt: number) {
    this.mt.emissiveIntensity = 0.02 + 0.3 * (1 - g.night); this.t += dt; let n = 0; for (const b of this.B) { if (b.od > 0) { b.od -= dt; } else b.k = Math.min(1, b.k + dt / b.T); const e = b.k <= 0 ? 0 : 1 - Math.pow(1 - b.k, 2.4), w = 1 + Math.sin(this.t * 2.1 + b.f) * 0.022 + (b.k < 1 && b.k > 0 ? Math.sin(b.k * 9) * 0.05 : 0), r = Math.max(0.0001, b.r * b.m * e); this.M.compose(this.V.set(b.x, b.y, b.z), this.Q.setFromEuler(this.E.set(0, b.a, 0)), this.S.set(r * w, r * b.sy * (2 - w), r * w)); this.im.setMatrixAt(n, this.M);
      if (this.bk) for (let i = 0; i < this.bank; i++) { const N = this.N[n * this.bank + i], q = n * this.bank + i; this.V.set(b.x + N.x * r * 1.02, b.y + N.y * r * b.sy * 1.02, b.z + N.z * r * 1.02); this.Q.setFromEuler(this.E.set(N.z * 0.9 - 0.6, Math.atan2(N.x, N.z) + Math.sin(q * 3.7) * 0.9, Math.sin(q * 5.1) * 0.9)); const s = clamp((r - 0.18) * 4); this.M.compose(this.V, this.Q, this.S.set(s, s, s)); this.bk.setMatrixAt(q, this.M); } n++; }
    this.im.count = n; this.im.instanceMatrix.needsUpdate = true; if (this.bk) { this.bk.count = n * this.bank; this.bk.instanceMatrix.needsUpdate = true; }
  }
  off() { this.o.removeFromParent(); this.im.geometry.dispose(); this.im.dispose(); this.bk?.dispose(); }
}

/** vankúš s cestom: rast(o, 0–1) ho nafúkne a cesto vylezie von */
/** tvar vankúša: dva vypuklé vrchy spojené v leme, rohy vytiahnuté */
function vankusG(c: number) { const N = 14, p: number[] = [], q: number[] = [], ix: number[] = [], cc = new THREE.Color(c), le = new THREE.Color(0x6a4fb0); for (const e of [1, -1]) { const b = p.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const u = -1 + (2 * i) / N, v = -1 + (2 * j) / N, y = Math.pow((1 - u ** 4) * (1 - v ** 4), 0.62) * (1 + 0.05 * Math.sin(u * 5 + v * 3)), ok = Math.max(Math.abs(u), Math.abs(v)) > 0.99; p.push(u * (1 - 0.1 * (1 - v * v)), e * y, v * (1 - 0.1 * (1 - u * u))); const h = ok ? le : cc, s = 0.9 + 0.1 * y; q.push(h.r * s, h.g * s, h.b * s); } for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const A = b + i * (N + 1) + j, B = A + 1, D = A + N + 1, E = D + 1; if (e > 0) ix.push(A, B, D, B, E, D); else ix.push(A, D, B, B, D, E); } } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); G.setIndex(ix); G.computeVertexNormals(); return G; }
export function vankusC(c = 0xf4f1fa) { const o = new THREE.Group(), b = new THREE.Mesh(vankusG(c), mat(0.95, 0)); b.scale.set(0.32, 0.1, 0.22); b.position.y = 0.1; const h = new THREE.Mesh(hrudaG(11, 14, 0.6), mat(0.58, 0)); h.position.set(0.27, 0.1, 0.02); h.scale.setScalar(0.001); o.add(b, h); o.traverse((q) => { q.castShadow = true; q.layers.enable(1); }); o.userData.b = b; o.userData.h = h; return o; }
export const rast = (o: THREE.Object3D, k: number) => { const { b, h } = o.userData, w = 1 + Math.sin(g.time * 3 + o.id) * 0.03 * k; b.scale.set(0.32 * (1 + k * 0.16), 0.1 * (1 + k * 1.3) * w, 0.22 * (1 + k * 0.4)); b.position.y = b.scale.y * 0.95; h.scale.setScalar(Math.max(0.001, (k - 0.25) * 0.24) * w); h.position.y = b.position.y; };

/** práčovnícky vozík na kolieskach, rukoväť je vzadu */
export function vozikP() { const o = new THREE.Group(); o.add(diel([[X(0.74, 0.05, 1.16), 0x7f8c98, 0, 0.3, 0], [X(0.74, 0.62, 0.04), 0x9aa8b4, 0, 0.62, 0.56], [X(0.74, 0.62, 0.04), 0x9aa8b4, 0, 0.62, -0.56], ...[-1, 1].flatMap((e): any[] => [[X(0.04, 0.62, 1.16), 0x9aa8b4, 0.35 * e, 0.62, 0], [X(0.06, 0.05, 1.2), 0xb7a4e0, 0.35 * e, 0.94, 0], [C(0.02, 0.02, 0.36, 8), 0xc3c9cd, 0.3 * e, 1, -0.68, -0.9, 0, 0], ...[-1, 1].flatMap((q): any[] => [[C(0.075, 0.075, 0.05, 14), 0x22262a, 0.29 * e, 0.08, 0.44 * q, 0, 0, H], [X(0.03, 0.16, 0.06), 0x7f878c, 0.29 * e, 0.19, 0.44 * q]])]), [X(0.8, 0.05, 0.06), 0xb7a4e0, 0, 0.94, 0.58], [X(0.8, 0.05, 0.06), 0xb7a4e0, 0, 0.94, -0.58], [C(0.022, 0.022, 0.66, 10), 0x6a4fb0, 0, 1.12, -0.82, 0, 0, H]], 0.5, 0.15)); return o; }
/** hráč tlačí vozík pred sebou: ten sa za ním natáča a o stenu sa zastaví */
export class Tlaci {
  yaw: number; on = true; k = 0; V: THREE.Object3D[] = []; constructor(m: Run, public o: THREE.Object3D, n: number) { this.yaw = P().h.yaw; const M: P3[] = [[-0.16, 0.74, -0.3], [0.16, 0.8, 0.02], [-0.14, 0.86, 0.3], [0.14, 0.98, -0.2], [-0.05, 1.06, 0.12]]; for (let i = 0; i < n; i++) { const v = vankusC(i % 2 ? 0xc9b6ea : 0xf4f1fa); v.position.set(...M[i]); v.rotation.y = i * 1.3 + 0.4; o.add(v); this.V.push(v); } o.traverse((q) => { q.castShadow = q.receiveShadow = true; q.layers.enable(1); }); g.gfx.scene.add(o); m.clean(() => { o.removeFromParent(); P().brn = 1; P().h.tlaci = false; }); }
  zober() { const v = this.V.pop(); v?.removeFromParent(); return v; }
  tik(dt: number) { const p = P(), h = p.h; for (const [i, v] of this.V.entries()) rast(v, clamp(this.k + i * 0.05)); if (!this.on) { h.tlaci = false; return; } h.tlaci = true; this.yaw = wrapPi(this.yaw + clamp(wrapPi(h.yaw - this.yaw), -dt * 4.2, dt * 4.2)); const s = Math.sin(this.yaw), c = Math.cos(this.yaw), D = 1.22; const d = g.phys.cast(p.pos.x, p.pos.y + 0.55, p.pos.z, s, 0, c, D + 0.72); /* pred vozíkom je prekážka: dopredu sa nedá, otočiť áno */ const hit = d ? d.t : 9, plno = hit < D + 0.62; p.brn = plno && Math.abs(wrapPi(h.yaw - this.yaw)) < 0.6 ? 0.06 : 0.62; const l = plno ? Math.max(0.82, hit - 0.62) : D; this.o.position.set(p.pos.x + s * l, p.pos.y, p.pos.z + c * l); this.o.rotation.y = this.yaw; }
}

/** veľký lángoš so syrom a s cesnakom */
export function placka(r = 0.4) {
  const N = 40, K = 9, p: number[] = [], c: number[] = [], ix: number[] = [], d = rng(9), a1 = d() * 6, a2 = d() * 6, q = new THREE.Color(), z = new THREE.Color(0xe3ab4e), h = new THREE.Color(0xb06a22), s0 = new THREE.Color(0xfaf4e4);
  for (const st of [1, -1]) { const b0 = p.length / 3; for (let i = 0; i <= K; i++) for (let j = 0; j < N; j++) { const t = i / K, a = (j / N) * 6.283, rr = r * t * (1 + 0.07 * Math.sin(a * 3 + a1) + 0.045 * Math.sin(a * 5 + a2)), bub = 0.012 * Math.sin(a * 7 + t * 9) * Math.sin(t * 11 + a1), y = st > 0 ? (0.03 * (1 - Math.pow(t, 5)) + bub * (1 - t * t) + (t > 0.72 && t < 0.98 ? 0.016 : 0)) : -0.02 * (1 - Math.pow(t, 6)); p.push(Math.cos(a) * rr, y, Math.sin(a) * rr); q.copy(z).lerp(h, clamp((t - 0.7) * 2.6) * 0.8 + (st < 0 ? 0.35 : 0)); if (st > 0 && t < 0.72) q.lerp(s0, clamp(0.72 - t * 0.55 + 0.4 * Math.sin(a * 4 + t * 8))); c.push(q.r, q.g, q.b); } for (let i = 0; i < K; i++) for (let j = 0; j < N; j++) { const A = b0 + i * N + j, B = b0 + i * N + ((j + 1) % N), D = A + N, E = B + N; if (st > 0) ix.push(A, B, D, B, E, D); else ix.push(A, D, B, B, D, E); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.setIndex(ix); G.computeVertexNormals(); const o = new THREE.Group(); o.add(new THREE.Mesh(G, mat(0.5, 0))); const S: any[] = []; for (let i = 0; i < 46; i++) { const a = d() * 6.28, e = Math.sqrt(d()) * r * 0.66; S.push([X(0.06 * r / 0.4, 0.012, 0.014), i % 5 ? 0xf8d04a : 0xfdfbf2, Math.cos(a) * e, 0.042, Math.sin(a) * e, d() * 0.4 - 0.2, d() * 3, 0]); } o.add(diel(S, 0.55, 0)); o.traverse((e) => { e.castShadow = true; e.layers.enable(1); }); return o;
}
/** panvica s horákom, bombou a kôpkou lángošov; stojí medzi lavicami */
export function kuchyna() { const o = new THREE.Group(); o.add(diel([[X(0.62, 0.5, 0.42), 0x9aa2a8, 0, 0.27, 0], [X(0.66, 0.03, 0.46), 0xc3c9cd, 0, 0.53, 0], [C(0.26, 0.2, 0.09, 24), 0x24282b, -0.1, 0.61, 0], [C(0.235, 0.235, 0.01, 24), 0xd99a2e, -0.1, 0.645, 0], [C(0.016, 0.016, 0.34, 8), 0x24282b, 0.28, 0.64, 0, 0, 0, H], [C(0.13, 0.13, 0.4, 16), 0xd05a22, 0.44, 0.22, 0], [C(0.05, 0.08, 0.07, 10), 0x8a3a14, 0.44, 0.45, 0]], 0.4, 0.3)); for (let i = 0; i < 4; i++) { const l = placka(0.17); l.position.set(0.19, 0.57 + i * 0.045, 0.1); l.rotation.y = i; o.add(l); } const v = placka(0.2); v.position.set(-0.1, 0.655, 0); o.add(v); o.traverse((q) => { q.castShadow = true; q.layers.enable(1); }); return o; }

/* ------------------------------------------------------------------ hala plná cesta ------------------------------------------------------------------ */
/** miesto v hale: s pozdĺž steny s bránou od juhu, o dovnútra (záporné) */
export const HA = (s: number, o: number): P2 => { const q = PRAC.p(s, o); return [q[0], q[1]]; };
/** natočenie v hale: ds pozdĺž, dn von z haly */
export const HY = (ds: number, dn: number) => Math.atan2(PRAC.ux * ds + PRAC.nx * dn, PRAC.uz * ds + PRAC.nz * dn);
export const vHale = (x: number, z: number): P2 => { const dx = x - PRAC.p(0)[0], dz = z - PRAC.p(0)[1]; return [dx * PRAC.ux + dz * PRAC.uz, dx * PRAC.nx + dz * PRAC.nz]; };
interface Bunka { x: number; z: number; a: number; r: number; h: Hruda; s: number; o: number }
/** cesto sa rozlieva od práčok po celej hale; k = 0–1 */
export class Zaplava {
  C: Cesto; L: Bunka[] = []; k = 0; /** pri zábere zvonka: hrudy pri stenách nesmú trčať cez plech */ dnu = false;
  constructor(m: Run, Z: P2[], o: { von?: boolean } = {}) {
    const d = rng(21), D = 2.35; this.C = new Cesto(g.gfx.scene, 420, 1, 5); let mx = 1; const T: [number, number][] = []; for (let s = 1.5; s < PS - 0.8; s += D) for (let q = -1.3; q > -PD + 0.9; q -= D) { const S = clamp(s + (d() - 0.5) * 1.1, 1, PS - 0.8), O = clamp(q + (d() - 0.5) * 1.1, -PD + 0.9, -0.9); /* v rohu za kanceláriou cesto neprekáža */ const [a, b, c, e] = PRB.kanc; if (S > a - 0.4 && S < b + 0.6 && O > c - 1 && O < e + 0.4) continue; T.push([S, O]); }
    const da = T.map(([s, q]) => Math.min(...Z.map(([a, b]) => Math.hypot(a - s, (b - q) * 1.05)))); mx = Math.max(...da); T.forEach(([s, q], i) => { const p = HA(s, q), r = 1.55 + d() * 0.6, h = this.C.pridaj(p[0], 0.12, p[1], r, { sy: 0.72 + d() * 0.14, T: 0.01 }); h.m = 0; this.L.push({ x: p[0], z: p[1], a: (da[i] / mx) * 0.84 + d() * 0.03, r, h, s, o: q }); });
    if (o.von) this.k = 1; m.on('tick', (dt: number) => this.tik(dt)); m.clean(() => this.C.off()); this.tik(0);
  }
  private plno(b: Bunka) { const f = clamp((this.k - b.a) / 0.11); return f <= 0 ? 0 : (1 - Math.pow(1 - f, 2)) * (0.72 + 0.62 * clamp((this.k - b.a) * 1.5)); }
  tik(dt: number) { for (const b of this.L) { const f = this.dnu ? Math.min(this.plno(b), (Math.min(-b.o, PD + b.o, b.s, PS - b.s) + 0.12) / b.r) : this.plno(b); b.h.m = f; b.h.y = -0.1 + f * 0.2; } this.C.tik(dt); }
  /** výška cesta v bode (m) */
  vyska(x: number, z: number) { let v = 0; for (const b of this.L) { const f = b.h.m; if (f < 0.02) continue; const r = b.r * f, d = hypot2(b.x - x, b.z - z) / r; if (d < 1) v = Math.max(v, b.h.y + r * b.h.sy * Math.sqrt(1 - d * d)); } return v; }
  /** hráč sa v ceste brodí; vráti hĺbku */
  brod(dt: number) { const p = P(), v = this.vyska(p.pos.x, p.pos.z) - p.pos.y; const k = clamp((v - 0.12) / 0.95); p.brn = p.brn + (1 - k * 0.74 - p.brn) * Math.min(1, dt * 7); return v; }
}
/** cesto, ktoré rastie v dodávke: rad = koľko dávok lángošov už dostala (0–6) */
export class VDodavke {
  C: Cesto; n = 0; constructor(m: Run, public c: Car) { this.C = new Cesto(c.mesh, 46, 3, 13, 0.42); m.on('tick', (dt: number) => { if (g.fleet.cars.has(c)) this.C.tik(dt); }); m.clean(() => this.C.off()); }
  /** ďalší stupeň kysnutia */
  viac() {
    /* stredy sú vnútri skrine, von trčí len to, čo sa do nej už nezmestí */ const A: [number, number, number, number, number?][][] = [
      [[0, 1.15, -2.3, 0.74], [0.42, 0.78, -2.45, 0.5], [-0.42, 1.52, -2.4, 0.5]],
      [[0, 1.35, -2.62, 0.96], [0.36, 0.7, -2.95, 0.62], [-0.4, 0.62, -2.82, 0.6]],
      [[0, 1.95, -1.6, 0.86], [0, 1.95, -2.5, 0.92], [0.78, 1.5, 0.85, 0.42], [-0.78, 1.5, 0.85, 0.42]],
      [[0, 1.95, -0.45, 0.95], [0.72, 1.2, -1.6, 0.8], [-0.72, 1.2, -1.6, 0.8], [0, 1.05, -3.25, 1.12]],
      [[0.36, 1.5, 1.4, 0.62], [-0.36, 1.5, 1.4, 0.62], [0, 1.12, 2.1, 0.66], [0.82, 1.1, 0.25, 0.82], [-0.82, 1.1, 0.25, 0.82], [0, 2.3, -1.25, 1.18]],
      [[0, 1.55, -0.7, 1.95], [0, 1.25, -2.7, 1.8], [0, 1.15, 1.2, 1.4], [1.0, 0.75, -1.3, 1.35], [-1.0, 0.75, -1.3, 1.35], [0, 0.72, -4.2, 1.25], [0.75, 0.6, 2.25, 0.92], [-0.75, 0.6, 2.25, 0.92], [1.5, 0.45, 0.4, 0.85], [-1.5, 0.45, 0.2, 0.9]]];
    const S = A[Math.min(this.n, A.length - 1)]; if (this.n < A.length) for (const [i, [x, y, z, r]] of S.entries()) this.C.pridaj(x, y, z, r, { sy: 0.92, T: 1 + R() * 0.6, od: i * 0.13 }); this.n++; const q = this.c.world(0, 1.6, -2.7, new THREE.Vector3()); g.snd.play('bublinky', q.x, q.z, 0.8); g.snd.play('puk', q.x, q.z, 0.7);
  }
}
/** postava zaseknutá v ceste: ruky hore a kýva sa na ňom */
export const zaseknuty = (h: Human, y: number) => { h.ai.kind = 'free'; h.v = 0; h.y = y; if (h.mode !== 'wave') h.set('wave'); };
