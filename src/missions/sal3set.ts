import * as THREE from 'three';
import { g } from '../game/ctx';
import { C, H, X, diel } from './galset';
import { sign, text } from './set';

/** Kulisy misie Kolíky: teodolit, terč, výtyčka, kolíky s páskou, kríky, spacák a to, čo po nich zostalo v hline. */
type P2 = [number, number];
const S = (r: number, a = 14, b = 9) => new THREE.SphereGeometry(r, a, b), T = (r: number, q: number, a = 8, b = 22) => new THREE.TorusGeometry(r, q, a, b);
const ZL = 0xf0b429, CV = 0xd0302a, BI = 0xf4f2ea, DR = 0xc49a62, CI = 0x25282d;
const nohy = (r: number, h: number, q: number, c: number, w = 0.016): any[] => [0, 1, 2].map((i) => { const a = Math.atan2(q - r, h), l = Math.hypot(q - r, h); return [C(w * 0.8, w, l, 8).rotateX(-a).translate(0, h / 2, (q + r) / 2).rotateY(i * 2.094 + 0.52), c, 0, 0, 0]; });

/** teodolit na žltej trojnožke; userData.d je ďalekohľad, ktorý sa sklápa */
export function teodolit() {
  const o = new THREE.Group(), d = new THREE.Group(); o.add(diel([...nohy(0.07, 1.16, 0.5, ZL, 0.02), ...[0, 1, 2].map((i): any => [X(0.05, 0.02, 0.05), CI, Math.sin(i * 2.094 + 0.52) * 0.5, 0.01, Math.cos(i * 2.094 + 0.52) * 0.5]), [C(0.1, 0.1, 0.026, 20), CI, 0, 1.17, 0], [C(0.052, 0.066, 0.06, 18), 0x3f6f4a, 0, 1.212, 0], ...[0, 1, 2].map((i): any => [C(0.016, 0.016, 0.03, 10), 0xd9d6cc, Math.sin(i * 2.094) * 0.07, 1.2, Math.cos(i * 2.094) * 0.07]), [C(0.07, 0.07, 0.03, 20), 0x4a7f56, 0, 1.255, 0], [X(0.028, 0.2, 0.09), 0x4a7f56, 0.075, 1.365, 0], [X(0.028, 0.2, 0.09), 0x4a7f56, -0.075, 1.365, 0], [C(0.024, 0.024, 0.02, 14), 0x9fd06a, 0.03, 1.275, 0.045], [C(0.018, 0.018, 0.03, 12), CI, 0.1, 1.4, 0, 0, 0, H]], 0.45, 0.15));
  d.add(diel([[C(0.034, 0.034, 0.2, 18), 0x4a7f56, 0, 0, 0, H], [C(0.043, 0.036, 0.07, 18), CI, 0, 0, 0.12, H], [C(0.036, 0.036, 0.004, 18), 0x8fb6d8, 0, 0, 0.156, H], [C(0.02, 0.028, 0.06, 14), CI, 0, 0, -0.13, H], [C(0.03, 0.024, 0.02, 14), CI, 0, 0, -0.165, H], [X(0.01, 0.02, 0.1), CI, 0, 0.042, 0]], 0.4, 0.2)); d.position.y = 1.41; o.add(d); o.userData.d = d; return o;
}
/** červeno-biely terč, na ktorý sa teodolit zamkne */
export function terc() {
  const o = new THREE.Group(); o.add(diel([...nohy(0.03, 1.1, 0.42, ZL, 0.016), [C(0.018, 0.018, 0.7, 10), CI, 0, 1.4, 0]], 0.6)); const f = (k: CanvasRenderingContext2D, W: number) => { const r = W * 0.49, c = W / 2; k.clearRect(0, 0, W, W); for (let i = 0; i < 4; i++) { k.fillStyle = i % 2 ? '#d0302a' : '#f6f4ee'; k.beginPath(); k.moveTo(c, c); k.arc(c, c, r, i * H, (i + 1) * H); k.fill(); } k.strokeStyle = '#17191b'; k.lineWidth = W * 0.03; k.beginPath(); k.arc(c, c, r - W * 0.015, 0, 7); k.stroke(); }; for (const e of [0, 1]) { const s = sign(0.52, 0.52, f, 420, 0.28); s.position.set(0, 1.62, e ? -0.026 : 0.026); s.rotation.y = e * Math.PI; const q = s.material as THREE.MeshStandardMaterial; q.transparent = true; q.alphaTest = 0.4; o.add(s); } return o;
}
/** drevený kolík s červenou hlavou, číslom, odrazkou a rolničkou */
export function kolik(n: number) {
  const o = new THREE.Group(); o.add(diel([[X(0.05, 0.7, 0.05), DR, 0, 0.27, 0], [X(0.054, 0.13, 0.054), CV, 0, 0.6, 0], [S(0.028, 12, 8), 0xe0b03a, 0.05, 0.5, 0], [T(0.02, 0.004, 5, 12), 0x8a8f94, 0.04, 0.53, 0]], 0.75)); const p = new THREE.Mesh(X(0.056, 0.035, 0.056), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.12, roughness: 0.3 })); p.position.y = 0.46; o.add(p);
  for (const e of [0, 1]) { const s = sign(0.15, 0.11, (k, W, Q) => { k.fillStyle = '#fbf8ec'; k.fillRect(0, 0, W, Q); k.strokeStyle = '#17191b'; k.lineWidth = Q * 0.07; k.strokeRect(0, 0, W, Q); text(k, String(n), W / 2, Q * 0.54, Q * 0.8, '#c8281e', { b: 900 }); }, 500); s.position.set(0, 0.32, e ? -0.028 : 0.028); s.rotation.y = e * Math.PI; o.add(s); } return o;
}
/** dvojmetrová výtyčka s červeno-bielymi pruhmi; stojí na päte */
export const vytycka = () => diel([...Array.from({ length: 7 }, (_, i): any => [C(0.017, 0.017, 0.3, 12), i % 2 ? BI : CV, 0, 0.15 + i * 0.3, 0]), [C(0.017, 0.004, 0.05, 10), CI, 0, -0.02, 0]], 0.45);
export const palica = () => diel([[C(0.017, 0.02, 0.5, 10), 0xa67c4a, 0, 0, 0], [C(0.06, 0.06, 0.17, 16), 0x8a5f32, 0, 0.26, 0, 0, 0, H]], 0.8);

/** krík: rovnaký model a listy ako kríky v celej hre, aby ho nebolo spoznať od pravého */
export function krik(s = 1, t = 1) { const W = g.world.trees, n = W.near.find((q: any) => q.sp === 7 && q.lod === 0)!, o = new THREE.Mesh(n.m.geometry, W.mat); o.customDepthMaterial = W.dep; o.castShadow = o.receiveShadow = true; o.layers.set(1); o.scale.set(s, s * t, s); return o; }

/** pásky medzi kolíkmi: kto nimi pohne, toho prezradí zlom */
export class Paska {
  im: THREE.InstancedMesh; private M = new THREE.Matrix4(); private q = new THREE.Quaternion(); private E = new THREE.Euler();
  constructor(private max = 260) { this.im = new THREE.InstancedMesh(X(1, 0.045, 0.004), new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide }), max); this.im.frustumCulled = false; this.im.castShadow = true; this.im.layers.enable(1); const r = new THREE.Color(CV), b = new THREE.Color(BI); for (let i = 0; i < max; i++) this.im.setColorAt(i, i % 2 ? b : r); g.gfx.scene.add(this.im); }
  /** B = body kolíkov, ktoré už stoja */ kresli(B: P2[], y = 0) { let n = 0; for (let i = 0; i + 1 < B.length; i++) { const [a, b] = [B[i], B[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(2, Math.round(L / 0.55)), yw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); for (let j = 0; j < k && n < this.max; j++) { const f = (j + 0.5) / k, pr = (u: number) => 0.4 - 0.13 * 4 * u * (1 - u), sk = Math.atan2(pr((j + 1) / k) - pr(j / k), L / k); this.q.setFromEuler(this.E.set(0, yw, sk, 'YXZ')); this.M.compose(new THREE.Vector3(a[0] + (b[0] - a[0]) * f, y + pr(f), a[1] + (b[1] - a[1]) * f), this.q, new THREE.Vector3(L / k + 0.004, 1, 1)); this.im.setMatrixAt(n++, this.M); } } this.im.count = n; this.im.instanceMatrix.needsUpdate = true; if (this.im.instanceColor) this.im.instanceColor.needsUpdate = true; }
  off() { this.im.removeFromParent(); this.im.geometry.dispose(); (this.im.material as THREE.Material).dispose(); }
}
/** stopy v oranici; najstaršie sa prepíšu */
export class Stopy {
  im: THREE.InstancedMesh; private n = 0; private M = new THREE.Matrix4(); private q = new THREE.Quaternion();
  constructor(private max = 260) { const m = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }); this.im = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-H), m, max); this.im.count = 0; this.im.frustumCulled = false; this.im.receiveShadow = true; g.gfx.scene.add(this.im); }
  daj(x: number, z: number, y: number, yaw: number) { const i = this.n++ % this.max; this.M.compose(new THREE.Vector3(x, y + 0.012 + (i % 5) * 0.0008, z), this.q.setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(0.062, 1, 0.15)); this.im.setMatrixAt(i, this.M); this.im.count = Math.min(this.n, this.max); this.im.instanceMatrix.needsUpdate = true; }
  off() { this.im.removeFromParent(); this.im.geometry.dispose(); (this.im.material as THREE.Material).dispose(); }
}

/** spacák: leží pozdĺž osi z, hlava je pri −z */
export function spacak(c = 0x2f6b9c) { const o = new THREE.Group(); o.add(diel([[new THREE.CapsuleGeometry(0.34, 1.12, 6, 20).rotateX(H).scale(1.06, 0.64, 1), c, 0, 0.19, 0.38], [X(0.02, 0.012, 1.4), 0xe8e4d8, 0.2, 0.37, 0.4, 0, 0, -0.5], ...[-0.15, 0.2, 0.55, 0.9].map((z): any => [T(0.34, 0.012, 5, 20).scale(1.06, 0.64, 1), 0x24557e, 0, 0.19, z]), [X(0.7, 0.05, 0.5), 0x24557e, 0, 0.03, -0.72], [new THREE.CapsuleGeometry(0.1, 0.34, 4, 12).rotateZ(H).scale(1, 0.55, 1), 0xe9e2d0, 0, 0.08, -0.8]], 0.9)); return o; }
const placka = (w: number, h: number, f: (k: CanvasRenderingContext2D, W: number, Q: number) => void, px = 200) => { const s = sign(w, h, (k, W, Q) => { k.clearRect(0, 0, W, Q); f(k, W, Q); }, px), q = s.material as THREE.MeshStandardMaterial; q.transparent = true; q.depthWrite = false; q.roughness = 1; q.polygonOffset = true; q.polygonOffsetFactor = -3; s.rotation.x = -H; s.castShadow = false; const o = new THREE.Group(); s.position.y = 0.018; o.add(s); return o; };
/** odtlačok spacáka v oranici */
export const odtlacok = () => placka(0.86, 2.1, (k, W, Q) => { const a = (r: number, c: string) => { k.fillStyle = c; k.beginPath(); k.roundRect(W * r, Q * r * 0.6, W * (1 - 2 * r), Q * (1 - 1.2 * r), W * 0.34); k.fill(); }; a(0.02, 'rgba(62,40,20,.35)'); a(0.07, 'rgba(62,40,20,.6)'); a(0.12, 'rgba(92,62,34,.95)'); k.strokeStyle = 'rgba(52,32,16,.55)'; k.lineWidth = W * 0.03; for (let i = 0; i < 6; i++) { k.beginPath(); k.moveTo(W * 0.2, Q * (0.2 + i * 0.12)); k.quadraticCurveTo(W * 0.5, Q * (0.215 + i * 0.12), W * 0.8, Q * (0.2 + i * 0.12)); k.stroke(); } });
/** odtlačok psa, ktorý ležal na boku; aj s chvostom */
export const odtlacokPsa = () => placka(0.9, 0.9, (k, W) => { k.fillStyle = 'rgba(74,48,26,.92)'; const e = (x: number, y: number, a: number, b: number, r = 0) => { k.beginPath(); k.ellipse(x * W, y * W, a * W, b * W, r, 0, 7); k.fill(); }; e(0.5, 0.5, 0.27, 0.14); e(0.8, 0.42, 0.1, 0.085); e(0.9, 0.44, 0.06, 0.04); e(0.76, 0.32, 0.03, 0.055, 0.4); e(0.62, 0.68, 0.035, 0.11, 0.2); e(0.7, 0.66, 0.03, 0.1, -0.2); e(0.33, 0.68, 0.035, 0.11, 0.25); e(0.4, 0.69, 0.03, 0.1, -0.1); e(0.18, 0.4, 0.1, 0.022, 0.6); });
/** dierka po kolíku */
export const diera = () => placka(0.26, 0.26, (k, W) => { k.fillStyle = 'rgba(82,54,30,.6)'; k.beginPath(); k.arc(W / 2, W / 2, W * 0.46, 0, 7); k.fill(); k.fillStyle = '#1a100a'; k.fillRect(W * 0.32, W * 0.32, W * 0.36, W * 0.36); }, 400);
/** meter salámy; leží pozdĺž osi x, aby sa zmestila psovi do papule naprieč */
export const salama = (l = 1) => diel([[new THREE.CapsuleGeometry(0.03, l - 0.06, 6, 16).rotateZ(H), 0x9a3b2a, 0, 0, 0], ...Array.from({ length: Math.round(l / 0.09) }, (_, i): any => [T(0.0305, 0.0022, 5, 16), 0xe9ddc4, -l / 2 + 0.06 + i * 0.09, 0, 0, 0, H]), [C(0.006, 0.014, 0.04, 8), 0xe9ddc4, l / 2 + 0.015, 0, 0, 0, 0, -H], [C(0.006, 0.014, 0.04, 8), 0xe9ddc4, -l / 2 - 0.015, 0, 0, 0, 0, H]], 0.42);
/** drevený meter, rozložený na zemi */
export const metro = () => { const o = new THREE.Group(), s = sign(1, 0.045, (k, W, Q) => { k.fillStyle = '#f0c94a'; k.fillRect(0, 0, W, Q); k.fillStyle = '#17191b'; for (let i = 0; i <= 100; i++) k.fillRect((i / 100) * W - 0.5, 0, 1.4, Q * (i % 10 ? 0.28 : 0.55)); for (let i = 1; i < 10; i++) text(k, String(i * 10), (i / 10) * W, Q * 0.76, Q * 0.42, '#17191b', { b: 800 }); }, 1000); s.rotation.x = -H; s.position.y = 0.012; o.add(diel([[X(1, 0.01, 0.045), 0xc9a23a, 0, 0.006, 0]], 0.7), s); return o; };
