import * as THREE from 'three';
import { g } from '../game/ctx';
import { sign, text } from './set';
import { diel, X, C, H } from './galset';
import { type Car } from '../veh/vehicle';
import { type Run } from './core';
import { pohar } from './sal2set';
type D = Parameters<typeof diel>[0][number]; const S = (r: number, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
/** rekvizity na kruhový objazd: transparenty, prestrojené reklamné autá, značky nad ramenami a výsek, ktorý ukazuje, kam Dano mieri */

/** transparent na palici, z oboch strán rovnaký */
export function transparent(r1: string, r2 = '', f = '#fbf7ec', p = '#23201c') { const o = new THREE.Group(), kr = (k: CanvasRenderingContext2D, W: number, Q: number) => { k.fillStyle = f; k.fillRect(0, 0, W, Q); k.strokeStyle = p; k.lineWidth = Q * 0.035; k.strokeRect(Q * 0.03, Q * 0.03, W - Q * 0.06, Q * 0.94); text(k, r1, W / 2, Q * (r2 ? 0.33 : 0.52), Q * (r2 ? 0.31 : 0.4), p, { b: 900, w: W * 0.9 }); if (r2) text(k, r2, W / 2, Q * 0.69, Q * 0.31, '#b3202c', { b: 900, w: W * 0.9 }); }, a = sign(1.3, 0.72, kr, 240), b = sign(1.3, 0.72, kr, 240); a.position.set(0, 1.3, 0.014); b.position.set(0, 1.3, -0.014); b.rotation.y = Math.PI; o.add(a, b, diel([[C(0.016, 0.016, 1.5, 8), 0xb08a54, 0, 0.6, 0]], 0.8)); return o; }
/** kelímok od Rampu: podľa neho sa spozná každé prestrojené auto */
const kelimok = (x: number, y: number, z: number) => { const o = pohar(); o.scale.setScalar(0.17); o.position.set(x, y, z); return o; };
const stitok = (a: string, w: number, f: string, p: string) => { const o = new THREE.Group(), kr = (k: CanvasRenderingContext2D, W: number, Q: number) => { k.fillStyle = f; k.fillRect(0, 0, W, Q); text(k, a, W / 2, Q * 0.54, Q * 0.62, p, { b: 900, w: W * 0.92 }); }, q = sign(w, 0.3, kr, 260), z = sign(w, 0.3, kr, 260); q.position.set(0, 0.2, 0.05); z.position.set(0, 0.2, -0.05); z.rotation.y = Math.PI; o.add(q, z, diel([[X(w + 0.04, 0.34, 0.08), 0x2a2c30, 0, 0.2, 0], [X(0.05, 0.08, 0.05), 0x2a2c30, -w * 0.3, 0.02, 0], [X(0.05, 0.08, 0.05), 0x2a2c30, w * 0.3, 0.02, 0]], 0.6)); return o; };
/** prestrojenie reklamného auta: 0 priznaná dodávka, 1 svadobné auto, 2 autoškola, 3 rozvoz pizze, 4 obyčajné auto s kelímkom */
export function prestroj(c: Car, k: number) {
  const o = new THREE.Group(), [W, Hh, L] = c.geo.half, y = Hh * 2 + 0.02, zs = -L * 0.12;
  if (k === 0) { for (const s of [-1, 1]) { const q = sign(L * 1.05, Hh * 1.0, (kk, w, h) => { kk.fillStyle = '#7a1c26'; kk.fillRect(0, 0, w, h); text(kk, 'KOLÓNA', w / 2, h * 0.36, h * 0.4, '#f0b429', { b: 900, w: w * 0.9 }); text(kk, 'krúžime pre vás', w / 2, h * 0.76, h * 0.22, '#fff', { b: 800, w: w * 0.9 }); }, 200); q.position.set(s * (W + 0.025), Hh * 1.15, zs - 0.35); q.rotation.y = s * H; o.add(q); } const p = pohar(); p.scale.setScalar(0.42); p.position.set(0, y - 0.03, zs); o.add(p); }
  else if (k === 1) { const hy = c.s.hood + 0.05, hz = L - 0.55; o.add(diel([...[-1, 1].flatMap((s): D[] => [[X(0.07, 0.012, 1.25), 0xffffff, s * 0.32, hy + 0.02, hz - 0.25, -0.12, s * 0.42, 0], [S(0.13, 12, 9).scale(1.5, 0.7, 0.6), 0xffffff, s * 0.17, hy + 0.13, hz, 0, s * 0.3, s * 0.35]]), [S(0.08, 10, 8), 0xffffff, 0, hy + 0.12, hz + 0.02], ...[0, 1, 2, 3, 4].map((i): D => [S(0.055, 9, 7), [0xe88aa0, 0xf6f2ea, 0xd9486a, 0xf3b8c4, 0xe88aa0][i], Math.cos(i * 1.257) * 0.12, hy + 0.2, hz - 0.14 + Math.sin(i * 1.257) * 0.12])], 0.5), kelimok(0.42, hy + 0.02, hz - 0.5)); const t = stitok('PRÁVE SA BERIEME', 1.15, '#fff8ee', '#b8436a'); t.position.set(0, y - 0.04, zs - 0.4); o.add(t); }
  else if (k === 2) { const t = stitok('AUTOŠKOLA', 0.95, '#ffffff', '#1d4f9c'); t.position.set(0, y - 0.05, zs); o.add(t, kelimok(0.48, y - 0.05, zs - 0.35)); }
  else if (k === 3) { const t = stitok('PIZZA DO RUKY', 1.05, '#d8262b', '#fff6d8'); t.position.set(0, y - 0.05, zs); o.add(t, kelimok(-0.48, y - 0.05, zs - 0.35)); }
  else o.add(kelimok(0, y - 0.05, zs));
  o.traverse((q) => { q.castShadow = true; }); c.mesh.add(o); return o;
}
/** nápis, ktorý visí vo vzduchu a otáča sa ku kamere */
export class Napis { s: THREE.Sprite; private k: CanvasRenderingContext2D; private t: THREE.CanvasTexture; private bol = ''; constructor(m: Run, private w: number, private h: number, vel: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; this.k = c.getContext('2d')!; this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.t, transparent: true, depthTest: false, fog: false, toneMapped: false })); this.s.scale.set(vel, (vel * h) / w, 1); this.s.renderOrder = 6; g.gfx.scene.add(this.s); m.clean(() => { g.gfx.scene.remove(this.s); this.t.dispose(); }); } kresli(kluc: string, f: (k: CanvasRenderingContext2D, w: number, h: number) => void) { if (kluc === this.bol) return; this.bol = kluc; this.k.clearRect(0, 0, this.w, this.h); f(this.k, this.w, this.h); this.t.needsUpdate = true; } }
/** plochý tvar položený na ceste */
export const naZemi = (m: Run, q: THREE.BufferGeometry, c: number, a: number) => { const o = new THREE.Mesh(q.rotateX(-H), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false })); o.renderOrder = 3; g.gfx.scene.add(o); m.clean(() => g.gfx.scene.remove(o)); return o; };
