import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { g } from '../game/ctx';

const R = Math.random, D = new THREE.Vector3();
let utT: THREE.Texture | null = null;
const karo = () => { if (utT) return utT; const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d')!; k.fillStyle = '#fbf8f2'; k.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i += 2) { k.fillStyle = '#c8281e80'; k.fillRect(i * 32, 0, 32, 256); k.fillRect(0, i * 32, 256, 32); } k.fillStyle = '#c8281e'; k.fillRect(0, 0, 256, 7); k.fillRect(0, 249, 256, 7); k.fillRect(0, 0, 7, 256); k.fillRect(249, 0, 7, 256); utT = new THREE.CanvasTexture(c); utT.colorSpace = THREE.SRGBColorSpace; utT.anisotropy = 8; return utT; };
/** Kysnúce cesto: hrboľatá hruda, na ktorej sa nafukujú a praskajú bubliny. Rastie cez polosi rx, ry, rz. */
export class Cesto {
  o = new THREE.Group(); rx = 1; ry = 1; rz = 1; /** ako rýchlo bublá; 0 = stojí */ zije = 1; private s = new THREE.Group(); private B: { m: THREE.Mesh; d: THREE.Vector3; t: number; T: number; r: number }[] = []; private t = R() * 9;
  constructor(n = 12, /** 0 guľa, 1 takmer kváder */ private hran = 0, utierka = false) {
    const q = new THREE.SphereGeometry(1, 46, 30); q.deleteAttribute('uv'); q.deleteAttribute('normal'); const G = mergeVertices(q, 1e-4), a = G.attributes.position; for (let i = 0; i < a.count; i++) { this.tvar(D.fromBufferAttribute(a as any, i).normalize()); a.setXYZ(i, D.x, D.y, D.z); } G.computeVertexNormals();
    const M = new THREE.MeshStandardMaterial({ color: 0xead6a8, roughness: 0.58, emissive: 0x3a2f1a, emissiveIntensity: 0.35 }), te = new THREE.Mesh(G, M); this.s.add(te); this.o.add(this.s);
    if (utierka) { const U = new THREE.PlaneGeometry(1.36, 1.36, 20, 20).rotateX(-Math.PI / 2), b = U.attributes.position; for (let i = 0; i < b.count; i++) { const x = b.getX(i), z = b.getZ(i); D.set(x, Math.sqrt(Math.max(0.05, 1 - (x * x + z * z) * 0.8)), z).normalize(); this.tvar(D); const w = Math.max(0, Math.hypot(x, z) - 0.6); b.setXYZ(i, D.x * 1.012, D.y * 1.012 - w * 0.12, D.z * 1.012); } U.computeVertexNormals(); this.s.add(new THREE.Mesh(U, new THREE.MeshStandardMaterial({ map: karo(), roughness: 0.9, side: THREE.DoubleSide }))); }
    const S = new THREE.SphereGeometry(1, 12, 9); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(S, M), d = new THREE.Vector3(); this.o.add(m); const b = { m, d, t: R() * 2, T: 1.4 + R() * 2.4, r: 0.1 + R() * 0.16 }; this.miesto(b); this.B.push(b); }
    this.o.traverse((e) => { e.castShadow = e.receiveShadow = true; e.layers.enable(1); });
  }
  private miesto(b: { d: THREE.Vector3 }) { const a = R() * 6.283, y = 0.15 + R() * 0.8, c = Math.sqrt(1 - y * y); b.d.set(Math.sin(a) * c, y, Math.cos(a) * c); this.tvar(b.d); }
  /** jednotkový smer → bod na povrchu hrudy */
  private tvar(d: THREE.Vector3) { const { x, y, z } = d, e = 1 - this.hran * 0.62, f = (v: number) => Math.sign(v) * Math.abs(v) ** e, k = 1 + 0.05 * Math.sin(x * 5.1 + 1.3) * Math.cos(z * 4.3) + 0.035 * Math.sin(y * 6.2 + z * 3.1) + 0.028 * Math.sin(x * 9 + z * 7 + 2); return d.set(f(x) * k, f(y) * k, f(z) * k); }
  set(rx: number, ry: number, rz: number) { this.rx = rx; this.ry = ry; this.rz = rz; return this; }
  /** výška povrchu nad stredom hrudy v bode dx, dz */
  vyska(dx: number, dz: number) { const q = 1 - (dx / this.rx) ** 2 - (dz / this.rz) ** 2; return q > 0 ? Math.sqrt(q) * this.ry : 0; }
  tik(dt: number) {
    this.t += dt * this.zije; const t = this.t, w = 0.016 * Math.min(1, this.zije); this.s.scale.set(this.rx * (1 + w * Math.sin(t * 2.3)), this.ry * (1 + w * 1.6 * Math.sin(t * 2.3 + 2)), this.rz * (1 + w * Math.sin(t * 2.3 + 1)));
    for (const b of this.B) { b.t += dt * this.zije; const k = b.t / b.T; if (k >= 1) { if (R() < 0.35) { const v = b.m.getWorldPosition(D); if (Math.hypot(v.x - g.cam.position.x, v.z - g.cam.position.z) < 30) g.snd.play('kvap', v.x, v.z, 0.5); } b.t = 0; b.T = 1.4 + R() * 2.4; b.r = (0.08 + R() * 0.15) * (0.7 + 0.3 * Math.min(4, this.ry)); this.miesto(b); continue; } const r = b.r * Math.sin(k * 1.9) * (k > 0.92 ? (1 - k) / 0.08 : 1); b.m.scale.setScalar(Math.max(0.001, r)); b.m.position.set(b.d.x * this.s.scale.x, b.d.y * this.s.scale.y - r * 0.35, b.d.z * this.s.scale.z); }
  }
  off() { this.o.removeFromParent(); }
}
