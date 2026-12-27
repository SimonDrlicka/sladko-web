import * as THREE from 'three';
import { clamp, hypot2, wrapPi } from '../core/util';
import { town } from '../core/data';
import { geo } from '../game/items';
import { g } from '../game/ctx';

/** Holuby na zemi: prechádzajú sa okolo zrna, zobú a pred autom alebo klaksónom odletia. */
type P3 = [number, number, number];
const R = Math.random, S = (r: number, a: number, b: number, c: number) => new THREE.SphereGeometry(r, 12, 8).scale(a, b, c), X = (a: number, b: number, c: number) => new THREE.BoxGeometry(a, b, c);
interface Holub { x: number; y: number; z: number; yaw: number; /** 0 na zemi, 1 letí, 2 krúži okolo človeka a ďobe */ st: number; t: number; T: number; a: P3; b: P3; vys: number; bok: number; f: number; cx: number; cz: number; r: number; ch: number; ux: number; uz: number; on: boolean; k: number }
const telo = () => geo([S(0.085, 0.86, 0.9, 1.6).rotateX(-0.22), 0xffffff, 0, 0.135, 0], [S(0.052, 0.9, 1.25, 0.9), 0x5f8f7a, 0, 0.205, 0.095], [S(0.037, 0.95, 1, 1.1), 0x6f7a86, 0, 0.262, 0.125], [new THREE.ConeGeometry(0.011, 0.042, 6).rotateX(Math.PI / 2), 0xe0a878, 0, 0.255, 0.18], [X(0.075, 0.012, 0.14), 0x4a5058, 0, 0.112, -0.185], ...[-1, 1].flatMap((e) => [[S(0.07, 0.36, 0.72, 1.75).rotateX(-0.2), 0xdfe4ea, 0.062 * e, 0.142, -0.03], [X(0.012, 0.05, 0.018), 0x3a4048, 0.088 * e, 0.135, -0.075, -0.3], [X(0.012, 0.045, 0.018), 0x3a4048, 0.082 * e, 0.128, -0.115, -0.3], [new THREE.CylinderGeometry(0.0055, 0.0055, 0.085, 5), 0xd8604a, 0.03 * e, 0.042, 0.005], [X(0.022, 0.006, 0.05), 0xd8604a, 0.03 * e, 0.004, 0.014]] as any[]));
const kridlo = () => geo([X(0.2, 0.012, 0.15), 0xffffff, 0.1, 0, 0], [X(0.13, 0.01, 0.11), 0xb8c0c8, 0.25, 0, -0.012], [X(0.05, 0.011, 0.09), 0x3a4048, 0.33, 0, -0.02]);
const FARBY = [0x8f99a4, 0x7b8692, 0xa7b0b8, 0xe9e6de, 0x8a7568, 0x6a747f];
export class Holuby {
  H: Holub[] = []; private T: THREE.InstancedMesh; private K: THREE.InstancedMesh; private o = new THREE.Object3D(); private w = new THREE.Object3D(); private M = new THREE.Matrix4(); private snd = 0;
  constructor(n: number) {
    const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), c = new THREE.Color(); this.T = new THREE.InstancedMesh(telo(), mt, n); this.K = new THREE.InstancedMesh(kridlo(), mt, n * 2); this.o.rotation.order = 'YXZ'; this.w.rotation.order = 'YXZ';
    for (const m of [this.T, this.K]) { m.frustumCulled = false; m.castShadow = true; m.layers.enable(1); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.gfx.scene.add(m); } for (let i = 0; i < n; i++) { c.set(FARBY[(i * 5) % 6]); this.T.setColorAt(i, c); this.K.setColorAt(i * 2, c); this.K.setColorAt(i * 2 + 1, c); this.H.push({ x: 0, y: 0, z: 0, yaw: R() * 6.28, st: 0, t: 0, T: 1, a: [0, 0, 0], b: [0, 0, 0], vys: 0, bok: 0, f: R() * 9, cx: 0, cz: 0, r: 1, ch: R() * 3, ux: 0, uz: 0, on: false, k: 1.12 + R() * 0.16 }); } (g as any).holuby = this;
  }
  /** posadí holuby okolo miesta */
  usad(od: number, n: number, x: number, z: number, r = 1.3) { for (let i = od; i < od + n; i++) { const h = this.H[i], a = R() * 6.28, d = 0.3 + R() * (r - 0.3); h.x = h.ux = x + Math.sin(a) * d; h.z = h.uz = z + Math.cos(a) * d; h.y = town.height(h.x, h.z); h.cx = x; h.cz = z; h.r = r; h.st = 0; h.on = true; h.yaw = a + Math.PI; } }
  /** preletia na iné miesto; vys = výška oblúka, y = cieľová výška nad zemou */
  let(od: number, n: number, x: number, z: number, r = 1.3, o: { vys?: number; y?: number; v?: number } = {}) {
    let max = 0; for (let i = od; i < od + n; i++) { const h = this.H[i]; if (!h.on) continue; const a = R() * 6.28, d = 0.3 + R() * (r - 0.3); h.a = [h.x, h.y, h.z]; h.b = [x + Math.sin(a) * d, 0, z + Math.cos(a) * d]; h.b[1] = town.height(h.b[0], h.b[2]) + (o.y ?? 0) * (0.8 + R() * 0.4); h.cx = x; h.cz = z; h.r = r; h.st = 1; h.t = -R() * 0.35; h.T = Math.max(1.1, hypot2(h.b[0] - h.x, h.b[2] - h.z) / ((o.v ?? 11) * (0.85 + R() * 0.3))); h.vys = (o.vys ?? clamp(h.T * 1.3, 1.6, 7)) * (0.7 + R() * 0.6); h.bok = (R() - 0.5) * 7; max = Math.max(max, h.T); } const h = this.H[od]; if (hypot2(h.x - g.player.pos.x, h.z - g.player.pos.z) < 60) { this.snd = 0.75; } return max;
  }
  /** kde práve stojí ten, na koho dobiedzajú */ obet: (() => P3) | null = null;
  naMna(od: number, n: number) { for (let i = od; i < od + n; i++) { const h = this.H[i]; if (!h.on) continue; h.st = 2; h.bok = i * 2.4; h.vys = 0.45 + ((i * 7) % 5) * 0.3; h.r = 0.42 + ((i * 3) % 4) * 0.13; h.t = 0; } }
  skry(od: number, n: number) { for (let i = od; i < od + n; i++) this.H[i].on = false; }
  tik(dt: number) {
    if (this.snd > 0) { const k = Math.floor(this.snd * 11); this.snd -= dt; if (Math.floor(this.snd * 11) !== k) { const h = this.H.find((q) => q.on && q.st === 1); if (h) g.snd.play('grass', h.x, h.z, 0.7); } }
    const o = this.o, w = this.w; let n = 0, i = -1; for (const h of this.H) {
      i++; if (!h.on) continue; h.f += dt; let pit = 0, kl = 0, mah = 0;
      if (h.st === 2 && this.obet) { const c = this.obet(), a = h.bok + h.f * (1.7 + (i % 3) * 0.5), dob = Math.max(0, Math.sin(h.f * 5 + i)); const x = c[0] + Math.sin(a) * h.r * (1 - dob * 0.35), z = c[2] + Math.cos(a) * h.r * (1 - dob * 0.35), y = c[1] + h.vys + Math.sin(h.f * 3.1 + i) * 0.1, k = Math.min(1, dt * 6); h.t += dt; h.x += (x - h.x) * k; h.y += (y - h.y) * k; h.z += (z - h.z) * k; h.yaw += wrapPi(Math.atan2(c[0] - h.x, c[2] - h.z) - h.yaw) * Math.min(1, dt * 9); pit = -0.35 + dob * 0.8; mah = 1; }
      else if (h.st) { h.t += dt; const f = clamp(h.t / h.T), e = f * f * (3 - 2 * f), l = Math.sin(f * Math.PI), dx = h.b[0] - h.a[0], dz = h.b[2] - h.a[2], L = Math.hypot(dx, dz) || 1, x0 = h.x, z0 = h.z; h.x = h.a[0] + dx * e + (dz / L) * h.bok * l; h.z = h.a[2] + dz * e - (dx / L) * h.bok * l; h.y = h.a[1] + (h.b[1] - h.a[1]) * e + h.vys * Math.sin(Math.min(1, f * 1.15) * Math.PI * 0.87); if (f >= 1) { h.st = 0; h.y = h.b[1]; h.ux = h.x; h.uz = h.z; } const v = Math.hypot(h.x - x0, h.z - z0); if (v > 0.002) h.yaw += wrapPi(Math.atan2(h.x - x0, h.z - z0) - h.yaw) * Math.min(1, dt * 10); pit = f < 0.2 ? -0.5 : f > 0.86 ? -0.45 : -0.05; mah = f > 0.6 && f < 0.85 ? 0.25 : 1; if (h.t < 0) { mah = 1; } }
      else { h.ch -= dt; const dx = h.ux - h.x, dz = h.uz - h.z, d = hypot2(dx, dz); if (d > 0.04) { h.yaw += wrapPi(Math.atan2(dx, dz) - h.yaw) * Math.min(1, dt * 7); const v = Math.min(d, 0.42 * dt); h.x += (dx / d) * v; h.z += (dz / d) * v; kl = Math.sin(h.f * 16) * 0.05; } else { const q = Math.sin(h.f * 7.5) * 0.7 + Math.sin(h.f * 2.1) * 0.6; pit = Math.max(0, q) * 0.75; } if (h.ch < 0) { h.ch = 0.8 + R() * 2.6; const a = R() * 6.28, r = 0.15 + R() * h.r * 0.8; h.ux = h.cx + Math.sin(a) * r; h.uz = h.cz + Math.cos(a) * r; } }
      o.position.set(h.x, h.y, h.z); o.rotation.set(pit, h.yaw, kl); o.scale.setScalar(h.k); o.updateMatrix(); this.T.setMatrixAt(n, o.matrix); const fl = Math.sin(h.f * 34) * 0.95 * mah + 0.12; for (const e of [0, 1]) { if (h.st) { w.position.set(e ? 0.05 : -0.05, 0.17, 0); w.rotation.set(0, e ? 0 : Math.PI, fl); w.scale.setScalar(1); } else { w.position.set(0, 0.1, 0); w.scale.setScalar(0.0001); } w.updateMatrix(); this.K.setMatrixAt(n * 2 + e, this.M.multiplyMatrices(o.matrix, w.matrix)); } n++;
    }
    this.T.count = n; this.K.count = n * 2; this.T.instanceMatrix.needsUpdate = this.K.instanceMatrix.needsUpdate = true;
  }
  off() { if ((g as any).holuby === this) delete (g as any).holuby; for (const m of [this.T, this.K]) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } (this.T.material as THREE.Material).dispose(); }
}
