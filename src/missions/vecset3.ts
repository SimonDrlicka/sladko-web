import * as THREE from 'three';
import { g } from '../game/ctx';
import type { Run } from './core';
import { canvas } from '../core/assets';
import { C, H, X, diel } from './galset';
import { sign, text } from './set';
import { sachovnica, skup } from './vecset';
import { rng } from '../core/util';
import type { Fig } from './vecasach';

/** Kulisy živého šachu: kartónové klobúky, namaľovaná doska, nožnicová plošina, zapisovateľský stolík a kolobežka slušného pána. */
type D = any[];
const S = (r: number, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b), T = (r: number, t: number, a = 6, b = 22, u = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, u), K = (r: number, h: number, n = 10) => new THREE.ConeGeometry(r, h, n), PI = Math.PI;

/* ------------------------------------------------------------------ klobúky ------------------------------------------------------------------ */
const BIE = [0xf7f2e4, 0xd9a63a, 0xe4dcc6], CIE = [0x23262d, 0xa9b3bd, 0x343944];
/** kartónová figúrka na hlavu; počiatok je v kĺbe hlavy, čelo v +z */
export function klobuk(f: Fig, biely: boolean, m = 1.28): THREE.Object3D {
  const [a, z, t] = biely ? BIE : CIE, P: D[] = [[C(0.15, 0.142, 0.05, 20), z, 0, 0.225, 0], [C(0.146, 0.146, 0.03, 20), a, 0, 0.262, 0]], y = 0.28;
  if (f === 'P') P.push([C(0.075, 0.125, 0.09, 16), a, 0, y + 0.045, 0], [C(0.105, 0.105, 0.018, 18), z, 0, y + 0.095, 0], [S(0.098, 16, 12), a, 0, y + 0.18, 0]);
  if (f === 'R') { P.push([C(0.125, 0.135, 0.2, 18), a, 0, y + 0.1, 0], [C(0.155, 0.13, 0.05, 18), z, 0, y + 0.215, 0], [C(0.155, 0.155, 0.05, 18), a, 0, y + 0.26, 0]); for (let i = 0; i < 6; i++) { const u = (i / 6) * PI * 2; P.push([X(0.075, 0.075, 0.05), a, Math.sin(u) * 0.128, y + 0.315, Math.cos(u) * 0.128, 0, u, 0]); } P.push([X(0.05, 0.08, 0.012), t, 0, y + 0.1, 0.134]); }
  if (f === 'B') P.push([S(0.12, 16, 12).scale(1, 1.75, 1), a, 0, y + 0.17, 0], [C(0.108, 0.108, 0.022, 18), z, 0, y + 0.03, 0], [S(0.034, 10, 8), z, 0, y + 0.395, 0], [X(0.018, 0.17, 0.05), z, 0.036, y + 0.26, 0.09, 0.35, 0, -0.5]);
  if (f === 'Q') { P.push([C(0.17, 0.115, 0.19, 20), a, 0, y + 0.095, 0], [S(0.085, 14, 10), t, 0, y + 0.19, 0], [S(0.04, 10, 8), z, 0, y + 0.3, 0]); for (let i = 0; i < 8; i++) { const u = ((i + 0.5) / 8) * PI * 2; P.push([K(0.042, 0.12, 6), a, Math.sin(u) * 0.156, y + 0.235, Math.cos(u) * 0.156], [S(0.024, 8, 6), z, Math.sin(u) * 0.156, y + 0.3, Math.cos(u) * 0.156]); } }
  if (f === 'K') { P.push([C(0.165, 0.12, 0.2, 20), a, 0, y + 0.1, 0], [C(0.17, 0.17, 0.026, 20), z, 0, y + 0.205, 0], [S(0.13, 14, 10).scale(1, 0.62, 1), t, 0, y + 0.21, 0], [X(0.04, 0.2, 0.04), z, 0, y + 0.38, 0], [X(0.13, 0.04, 0.04), z, 0, y + 0.4, 0]); for (let i = 0; i < 6; i++) { const u = (i / 6) * PI * 2; P.push([S(0.02, 8, 6), z, Math.sin(u) * 0.15, y + 0.1, Math.cos(u) * 0.15]); } }
  if (f === 'N') { P.push([X(0.15, 0.3, 0.17), a, 0, y + 0.13, -0.02, 0.22, 0, 0], [X(0.13, 0.14, 0.32), a, 0, y + 0.265, 0.11, 0.5, 0, 0], [X(0.135, 0.03, 0.1), z, 0, y + 0.2, 0.2, 0.5, 0, 0]); for (const s of [-1, 1]) P.push([K(0.03, 0.09, 4), a, 0.045 * s, y + 0.385, -0.02, -0.15, 0, 0], [S(0.018, 8, 6), z, 0.07 * s, y + 0.315, 0.08]); for (let i = 0; i < 5; i++) P.push([X(0.035, 0.075, 0.07), z, 0, y + 0.345 - i * 0.07, -0.075 - i * 0.014, 0.22, 0, 0]); }
  const o = diel(P, 0.85); o.scale.setScalar(m); /* o kúsok vyššie a dozadu, aby okraj nezakrýval oči */ o.position.set(0, 0.04 - 0.225 * (m - 1), -0.022); o.rotation.x = -0.15; const q = new THREE.Group(); q.add(o); return q;
}

/* ------------------------------------------------------------------ doska ------------------------------------------------------------------ */
/** strana poľa v metroch */
export const POLE = 1.6;
/** doska namaľovaná na asfalte: stĺpec a je v −x pri pohľade od bieleho (biely hrá v smere +z, jeho ľavá ruka je +x) */
export function doskaZem() {
  const W = 1024, c = canvas(W, W), k = c.getContext('2d')!, r = rng(17), O = 72, q = (W - 2 * O) / 8; k.clearRect(0, 0, W, W);
  k.fillStyle = 'rgba(236,229,209,.94)'; k.fillRect(O - 14, O - 14, W - 2 * O + 28, W - 2 * O + 28); k.fillStyle = '#28454e'; k.fillRect(O - 5, O - 5, W - 2 * O + 10, W - 2 * O + 10);
  for (let s = 0; s < 8; s++) for (let y = 0; y < 8; y++) { const l = (s + y) % 2; k.fillStyle = l ? '#e6decb' : '#2f5560'; k.fillRect(O + s * q, W - O - (y + 1) * q, q + 0.5, q + 0.5); /* ťahy valčekom */ for (let i = 0; i < 7; i++) { k.fillStyle = l ? `rgba(120,110,90,${0.03 + r() * 0.05})` : `rgba(210,225,225,${0.02 + r() * 0.05})`; k.fillRect(O + s * q + r() * q * 0.8, W - O - (y + 1) * q, q * (0.06 + r() * 0.14), q); } }
  k.font = '900 44px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = 'rgba(240,234,216,.95)'; for (let i = 0; i < 8; i++) { k.fillText('abcdefgh'[i], O + (i + 0.5) * q, W - 32); k.fillText('abcdefgh'[i], O + (i + 0.5) * q, 30); k.fillText(String(i + 1), 30, W - O - (i + 0.5) * q); k.fillText(String(i + 1), W - 30, W - O - (i + 0.5) * q); }
  /* ošúchaná farba: presvitá asfalt */ k.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { k.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.35})`; const a = 1 + r() * 4; k.beginPath(); k.ellipse(r() * W, r() * W, a, a * (0.4 + r()), r() * 3, 0, 7); k.fill(); } for (let i = 0; i < 26; i++) { k.strokeStyle = `rgba(0,0,0,${0.08 + r() * 0.12})`; k.lineWidth = 1 + r() * 5; k.beginPath(); const x = r() * W, y = r() * W; k.moveTo(x, y); k.lineTo(x + (r() - 0.5) * 300, y + (r() - 0.5) * 300); k.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const L = (POLE * W) / q, M = new THREE.Mesh(new THREE.PlaneGeometry(L, L).rotateX(-H).rotateY(PI), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false })); M.renderOrder = 2; return M;
}

/* ------------------------------------------------------------------ nožnicová plošina ------------------------------------------------------------------ */
/** plošina s košom; vyska(y) nastaví podlahu koša. Zábradlie má dvierka vzadu, ovládač je vpredu vpravo (+z je dopredu). */
export class Plosina {
  o = new THREE.Group(); kos: THREE.Object3D; y = 1.2; private r: THREE.Mesh[] = [];
  constructor() {
    const o = this.o, Z = 0xf0a81c, C1 = 0x2b2f35; o.add(diel([[X(1.05, 0.34, 2.3), Z, 0, 0.44, 0], [X(1.07, 0.08, 2.32), C1, 0, 0.64, 0], ...[-1, 1].flatMap((a) => [-0.82, 0.82].map((z) => [C(0.23, 0.23, 0.2, 18), 0x1c1d20, a * 0.53, 0.23, z, 0, 0, H] as D)), ...[-1, 1].flatMap((a) => [-0.82, 0.82].map((z) => [C(0.1, 0.1, 0.21, 12), 0xc9ccd0, a * 0.53, 0.23, z, 0, 0, H] as D)), ...[-1, 1].flatMap((a) => [-1.28, 1.28].map((z) => [X(0.34, 0.05, 0.34), C1, a * 0.62, 0.05, z] as D))], 0.6, 0.15));
    const s = sign(0.95, 0.2, (k, w, h) => { k.fillStyle = '#2b2f35'; k.fillRect(0, 0, w, h); text(k, 'NOSNOSŤ 230 KG ALEBO JEDEN ROZHODCA', w / 2, h / 2, h * 0.36, '#f0a81c', { w: w * 0.94, b: 900 }); }, 420); s.position.set(-0.534, 0.44, 0); s.rotation.y = -H; o.add(s); const s2 = s.clone(); s2.position.x = 0.534; s2.rotation.y = H; o.add(s2);
    for (let i = 0; i < 4; i++) for (const e of [-1, 1]) for (const a of [-1, 1]) { const q = diel([[X(0.05, 0.1, 1), i % 2 ? 0xd9951a : Z, 0, 0, 0]], 0.55, 0.2); q.userData = { i, e, a }; this.r.push(q); o.add(q); }
    const P: D[] = [[X(1.05, 0.09, 2.2), C1, 0, -0.045, 0], [X(0.98, 0.012, 2.12), 0x59636b, 0, 0.006, 0]]; for (const a of [-1, 1]) { for (const z of [-1.06, -0.36, 0.36, 1.06]) P.push([C(0.018, 0.018, 1.06, 8), Z, a * 0.5, 0.53, z]); for (const y of [0.55, 1.06]) P.push([C(0.018, 0.018, 2.14, 8), Z, a * 0.5, y, 0, H, 0, 0]); } for (const z of [-1.07, 1.07]) for (const y of [0.55, 1.06]) P.push([C(0.018, 0.018, 1.0, 8), Z, 0, y, z, 0, 0, H]);
    P.push([X(0.26, 0.2, 0.14), 0xd8262b, -0.32, 0.98, 0.99, -0.3, 0, 0], [C(0.012, 0.012, 0.12, 8), 0x1c1d20, -0.36, 1.12, 0.96, -0.2, 0, 0], [S(0.022, 8, 6), 0x1c1d20, -0.362, 1.185, 0.95], [C(0.028, 0.028, 0.02, 10), 0xf0b92a, -0.27, 1.085, 0.96]); this.kos = diel(P, 0.6, 0.12); o.add(this.kos); this.vyska(1.2);
  }
  /** podlaha koša vo výške y metrov nad zemou */
  vyska(y: number) { this.y = y; this.kos.position.y = y; const y0 = 0.7, h = (y - 0.1 - y0) / 4, L = Math.sqrt(Math.max(0.1, 2.0 * 2.0 - h * h)); for (const q of this.r) { const { i, e, a } = q.userData; q.position.set(a * (e > 0 ? 0.4 : 0.34), y0 + (i + 0.5) * h, 0); q.rotation.x = -e * Math.atan2(h, L); q.scale.z = 2.0; } this.o.updateMatrixWorld(true); }
}

/* ------------------------------------------------------------------ okolo dosky ------------------------------------------------------------------ */
/** stolík zapisovateľky: zošit, termoska, lampa, kôpka farbičiek; sedí sa v −z a pozerá do +z */
export function stolikZ() { return diel([[X(1.1, 0.04, 0.62), 0xd9c39a, 0, 0.74, 0], ...[-0.48, 0.48].flatMap((x) => [-0.26, 0.26].map((z) => [C(0.018, 0.018, 0.74, 8), 0x9aa3a8, x, 0.37, z] as D)), [X(0.62, 0.014, 0.4), 0x7a3f62, 0.02, 0.767, -0.02], [X(0.29, 0.016, 0.38), 0xfbf7ea, -0.135, 0.778, -0.02, 0, 0, 0.03], [X(0.29, 0.016, 0.38), 0xfbf7ea, 0.175, 0.778, -0.02, 0, 0, -0.03], [C(0.045, 0.045, 0.27, 14), 0x3f7a5a, -0.45, 0.895, 0.1], [C(0.035, 0.04, 0.06, 14), 0xc9ccd0, -0.45, 1.05, 0.1], [C(0.03, 0.026, 0.055, 12), 0xf4f0e6, 0.42, 0.79, 0.14], [C(0.005, 0.005, 0.15, 6), 0xc8322c, 0.25, 0.79, 0.12, H, 0.6, 0], [C(0.005, 0.005, 0.15, 6), 0x2f5fc0, 0.3, 0.79, 0.16, H, 0.2, 0]], 0.75); }
/** drevená stolička; sedí sa čelom k +z */
export const stolickaD = (c = 0x9a6b3e): D[] => [[X(0.42, 0.04, 0.42), c, 0, 0.45, 0], ...[-0.18, 0.18].flatMap((x) => [-0.18, 0.18].map((z) => [X(0.04, 0.45, 0.04), c, x, 0.225, z] as D)), [X(0.04, 0.5, 0.04), c, -0.18, 0.7, -0.19], [X(0.04, 0.5, 0.04), c, 0.18, 0.7, -0.19], [X(0.4, 0.12, 0.025), c, 0, 0.86, -0.19], [X(0.4, 0.06, 0.025), c, 0, 0.68, -0.19]];
/** stolička s korunkou: zastupuje dámu, ktorá mešká */
export function stolickaDamy() { const o = new THREE.Group(), k = klobuk('Q', true, 1.2); o.add(diel([...stolickaD(0xf0e8d8), [X(0.34, 0.012, 0.24), 0xfffdf4, 0, 0.476, 0.03]], 0.8)); k.position.set(0, 0.25, -0.02); o.add(k); const s = sign(0.34, 0.14, (c, w, h) => { c.fillStyle = '#fffdf4'; c.fillRect(0, 0, w, h); text(c, 'DÁMA PRÍDE HNEĎ', w / 2, h / 2, h * 0.42, '#7a1c26', { w: w * 0.92, b: 900 }); }, 500); s.position.set(0, 0.86, -0.204); s.rotation.y = PI; o.add(s); return o; }
/** dopravný kužeľ s mitrou: poctivejší strelec */
export function kuzelStrelec() { const o = new THREE.Group(), k = klobuk('B', false, 1.25); o.add(diel([[X(0.5, 0.04, 0.5), 0x1c1d20, 0, 0.02, 0], [C(0.05, 0.19, 0.86, 18), 0xf0641e, 0, 0.47, 0], [C(0.112, 0.143, 0.16, 18), 0xf4f1ea, 0, 0.45, 0], [C(0.07, 0.094, 0.12, 18), 0xf4f1ea, 0, 0.7, 0]], 0.6)); k.position.y = 0.64; o.add(k); return o; }
/** Benjamín: fikus v kvetináči s pešiackou guľou */
export function benjamin() { const o = new THREE.Group(), r = rng(5), P: D[] = [[C(0.2, 0.15, 0.32, 18), 0xb8623a, 0, 0.16, 0], [C(0.215, 0.215, 0.05, 18), 0xc87048, 0, 0.32, 0], [C(0.185, 0.185, 0.01, 16), 0x3a2a1e, 0, 0.342, 0], [C(0.018, 0.026, 0.72, 8), 0x7a5a3a, 0.012, 0.68, 0, 0.04, 0, -0.05], [C(0.01, 0.014, 0.4, 6), 0x7a5a3a, 0.09, 0.95, 0.02, 0, 0, -0.6], [C(0.01, 0.014, 0.36, 6), 0x7a5a3a, -0.07, 0.98, -0.03, 0.2, 0, 0.6]]; for (let i = 0; i < 74; i++) { const u = r() * 6.28, v = r() * 2 - 1, q = 0.12 + r() * 0.2, s = Math.sqrt(1 - v * v); P.push([S(0.055, 6, 4).scale(1, 0.14, 0.62), [0x3f7a3a, 0x4f8f42, 0x2f6a34, 0x6aa04a][i % 4], Math.cos(u) * s * q, 1.12 + v * q * 1.05, Math.sin(u) * s * q, r.range(-0.9, 0.9), r() * 6, r.range(-0.9, 0.9)]); } o.add(diel(P, 0.7)); const k = klobuk('P', true, 1.1); k.position.y = 1.14; o.add(k); return o; }
/** kolobežka slušného pána; stúpadlo je 0,1 m nad zemou */
export const kolobezka = () => diel([[X(0.14, 0.03, 0.74), 0x2a2d31, 0, 0.11, 0], [X(0.13, 0.006, 0.5), 0x5a636b, 0, 0.128, -0.04], [C(0.09, 0.09, 0.045, 16), 0x17181a, 0, 0.09, 0.43, 0, 0, H], [C(0.09, 0.09, 0.045, 16), 0x17181a, 0, 0.09, -0.39, 0, 0, H], [C(0.018, 0.018, 0.98, 8), 0xc9ccd0, 0, 0.58, 0.41, -0.12, 0, 0], [C(0.014, 0.014, 0.44, 8), 0x2a2d31, 0, 1.06, 0.355, 0, 0, H], [S(0.03, 8, 6), 0xc9ccd0, 0.13, 1.09, 0.355], [X(0.05, 0.035, 0.03), 0xd8262b, 0, 0.15, -0.39], [X(0.24, 0.17, 0.02), 0xf4f1ea, 0, 0.82, 0.43, -0.12, 0, 0]], 0.5, 0.2);
/** zošit Susedia v ruke */
export const zositS = () => { const o = new THREE.Group(); o.add(diel([[X(0.21, 0.29, 0.022), 0x7a3f62, 0, 0, 0], [X(0.2, 0.28, 0.014), 0xfbf7ea, 0.008, 0, 0]], 0.8)); const s = sign(0.17, 0.1, (k, w, h) => { k.fillStyle = '#fffdf4'; k.fillRect(0, 0, w, h); text(k, 'SUSEDIA', w / 2, h * 0.42, h * 0.4, '#7a3f62', { b: 900 }); text(k, 'zväzok 1', w / 2, h * 0.8, h * 0.22, '#5a4636', { b: 700 }); }, 700); s.position.set(0, 0.05, 0.0125); o.add(s); return o; };
/** tabuľa so skóre; čelo je v +z. skore(b, c) ju prepíše. */
export function tabulaS() {
  const o = new THREE.Group(), c = canvas(640, 400), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; o.add(diel([[X(1.72, 1.12, 0.05), 0x6a4a2c, 0, 1.45, 0], [X(0.06, 1.2, 0.06), 0x6a4a2c, -0.72, 0.6, -0.02], [X(0.06, 1.2, 0.06), 0x6a4a2c, 0.72, 0.6, -0.02], [X(0.06, 0.05, 0.7), 0x6a4a2c, -0.72, 0.03, 0], [X(0.06, 0.05, 0.7), 0x6a4a2c, 0.72, 0.03, 0]], 0.8)); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); p.position.set(0, 1.45, 0.028); o.add(p);
  const skore = (b: number, cc: number, dole = 'KTO PREHRÁ, ROK CHVÁLI DRUHÝ BREH') => { const k = c.getContext('2d')!; k.fillStyle = '#23352c'; k.fillRect(0, 0, 640, 400); k.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 9; i++) k.fillRect(0, i * 47 + ((i * 31) % 17), 640, 12); const F = '"Marker Felt","Segoe Print","Bradley Hand","Comic Sans MS",cursive', w = (s: string, x: number, y: number, v: number, f = '#f4f1e6') => { k.font = `700 ${v}px ${F}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = f; k.fillText(s, x, y, 600); }; w('ZÁPAS BREHOV', 320, 48, 42, '#f0d070'); w('VEČA', 160, 132, 62); w('ŠAĽA', 480, 132, 62); w(String(b), 160, 238, 128, '#ffffff'); w(':', 320, 228, 110); w(String(cc), 480, 238, 128, '#ffffff'); w(dole, 320, 352, 28, '#bfe0c8'); t.needsUpdate = true; };
  skore(0, 0); return { o, skore };
}
/** transparent medzi dvoma tyčami */
export function transparent(t: string, w = 7) { const o = new THREE.Group(); o.add(diel([-1, 1].map((e) => [C(0.03, 0.035, 3.4, 10), 0xe6dcc8, (e * w) / 2, 1.7, 0] as D), 0.7)); const q = sign(w - 0.1, 0.78, (k, W, h) => { k.fillStyle = '#fbf7ea'; k.fillRect(0, 0, W, h); for (let i = 0; i < 40; i++) for (const y of [0, 1]) { k.fillStyle = (i + y) % 2 ? '#2f5560' : '#fbf7ea'; k.fillRect((i * W) / 40, y ? h * 0.86 : 0, W / 40, h * 0.14); } text(k, t, W / 2, h * 0.5, h * 0.42, '#7a1c26', { w: W * 0.94, b: 900 }); }, 200); q.position.set(0, 2.95, 0.02); o.add(q); const z = q.clone(); z.rotation.y = PI; z.position.z = -0.02; o.add(z); return o; }
/** stojan s dvoma reflektormi; svietia do +z */
export function reflektor() { const o = new THREE.Group(); o.add(diel([[C(0.03, 0.04, 3.9, 10), 0x4a5058, 0, 1.95, 0], ...[0, 2.1, 4.2].map((a) => [C(0.018, 0.018, 1.1, 6), 0x4a5058, Math.sin(a) * 0.3, 0.42, Math.cos(a) * 0.3, Math.cos(a) * 0.62, 0, -Math.sin(a) * 0.62] as D), [C(0.02, 0.02, 1.0, 8), 0x4a5058, 0, 3.85, 0, 0, 0, H], ...[-0.34, 0.34].map((x) => [X(0.42, 0.32, 0.16), 0x23262b, x, 3.95, 0.05, 0.5, 0, 0] as D)], 0.5, 0.3)); const z = diel([-0.34, 0.34].map((x) => [X(0.36, 0.26, 0.02), 0xffffff, x, 3.915, 0.13, 0.5, 0, 0] as D)); (z as THREE.Mesh).material = new THREE.MeshBasicMaterial({ color: 0xfff0d0 }); z.userData.ziar = [new THREE.Color(0xfff0d0), 3.2]; o.add(z); return o; }
/** tlačivo, ktoré letí vzduchom */
export const tlacivo = () => { const o = sign(0.21, 0.3, (k, w, h) => { k.fillStyle = '#fbfaf4'; k.fillRect(0, 0, w, h); k.fillStyle = '#23262b'; for (let i = 0; i < 9; i++) k.fillRect(w * 0.1, h * (0.3 + i * 0.07), w * (0.5 + ((i * 7) % 4) * 0.1), h * 0.012); text(k, 'ŽIADOSŤ', w / 2, h * 0.12, h * 0.09, '#23262b', { b: 900 }); }, 500); (o.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; return o; };
/** kufor na kolieskach s nafukovacím kolesom: pán Mokrý ide k moru */
export const kuforM = () => diel([[X(0.34, 0.56, 0.22), 0x2f7fc0, 0, 0.36, 0], [X(0.35, 0.03, 0.23), 0x23618f, 0, 0.36, 0], ...[-0.13, 0.13].flatMap((x) => [-0.08, 0.08].map((z) => [C(0.03, 0.03, 0.025, 10), 0x1c1d20, x, 0.03, z, 0, 0, H] as D)), ...[-0.1, 0.1].map((x) => [C(0.008, 0.008, 0.5, 6), 0xc9ccd0, x, 0.88, -0.09] as D), [C(0.014, 0.014, 0.23, 8), 0x1c1d20, 0, 1.13, -0.09, 0, 0, H], [T(0.2, 0.075, 8, 22), 0xf0641e, 0, 0.42, 0.18], ...[0, 1.57, 3.14, 4.71].map((a) => [T(0.2, 0.078, 8, 5, 0.42), 0xffffff, 0, 0.42, 0.18, 0, 0, a] as D)], 0.6);
/** stolík s občerstvením: melón, šálky a nôž pána Sekeru */
export function obcerstvenie() { const P: D[] = [[X(1.5, 0.04, 0.66), 0xf6f3ec, 0, 0.76, 0], ...[-0.68, 0.68].flatMap((x) => [-0.27, 0.27].map((z) => [X(0.05, 0.75, 0.05), 0x9a6b3e, x, 0.375, z] as D)), [S(0.17, 18, 12).scale(1.25, 1, 1), 0x2f6a34, -0.42, 0.94, 0.02]]; for (let i = 0; i < 5; i++) { const x = -0.06 + i * 0.13; P.push([C(0.13, 0.13, 0.025, 18, ).rotateX(H), 0x3f8a42, x, 0.865, 0.02 + (i % 2) * 0.05, 0, 0.5, 0], [C(0.112, 0.112, 0.028, 18).rotateX(H), 0xd8323c, x, 0.865, 0.02 + (i % 2) * 0.05, 0, 0.5, 0]); } for (let i = 0; i < 4; i++) P.push([C(0.032, 0.026, 0.06, 10), 0xf4f0e6, 0.66 - (i % 2) * 0.1, 0.81, -0.2 + Math.floor(i / 2) * 0.12]); return diel(P, 0.7); }
export { skup };

/** partia rozohraná na Ondrejovom stolíku; keď sa rieši úloha, vystrieda ju iná doska */
export const STOLIK = { sada: null as THREE.Object3D | null };
/** Ondrejov stolík: betónový, aký stojí v každom parku, s rozohranou partiou, dvoma taburetkami a hrnčekom */
export function stolikSach() {
  const B = 0x9aa0a4, B2 = 0x858b90, P: D[] = [[C(0.24, 0.3, 0.06, 18), B2, 0, 0.03, 0], [C(0.1, 0.13, 0.66, 14), B, 0, 0.38, 0], [X(0.8, 0.06, 0.8), B, 0, 0.73, 0], [X(0.82, 0.02, 0.82), B2, 0, 0.75, 0]]; for (const s of [-1, 1]) P.push([C(0.17, 0.2, 0.42, 16), B, 0, 0.21, 0.78 * s], [C(0.19, 0.19, 0.04, 18), 0x7a5230, 0, 0.44, 0.78 * s]); P.push([C(0.035, 0.03, 0.08, 12), 0xe8e2d4, 0.33, 0.8, 0.28], [C(0.03, 0.03, 0.01, 12), 0x3a2a1e, 0.33, 0.836, 0.28]); const o = new THREE.Group(); STOLIK.sada = diel(skup(sachovnica(5, 0.56), 0, 0.76, 0), 0.85); o.add(diel(P, 0.85), STOLIK.sada); return o;
}

/* ------------------------------------------------------------------ tlačivo na tvári ------------------------------------------------------------------ */
const TLAC: [string, string[]][] = [
  ['ŽIADOSŤ O PREDBEHNUTIE', ['Meno a smer jazdy', 'Dôvod: náhlivosť / zvedavosť / zošit', 'Podpis predbiehaného']],
  ['SÚHLAS S PRENASLEDOVANÍM', ['Prenasledovaný súhlasí / nesúhlasí', 'Nehodiace sa prečiarknite za jazdy', 'Druhá kópia pre rodinu']],
  ['POTVRDENIE O NEDOBEHNUTÍ', ['Dnes som nedobehol koho', 'Čestne vyhlasujem, že som sa snažil', 'Miesto na kolok']],
  ['HLÁSENIE O ZVONENÍ', ['Počet zazvonení', 'Komu to vadilo', 'Pečiatka zvončeka']],
];
let naTvari: { e: HTMLElement; t: number } | null = null;
/** prilepí hráčovi na obrazovku tlačivo; strasie ho [E], inak ho o chvíľu odfúkne vietor; n = -1 upratuje */
export function formular(m: Run, n: number) {
  const prec = () => { const q = naTvari; naTvari = null; if (!q) return; q.e.classList.add('prec'); setTimeout(() => q.e.remove(), 420); }; if (n < 0) { prec(); return; } prec(); const [t, L] = TLAC[n % TLAC.length], e = document.createElement('div'); e.className = 'tlacS'; e.style.setProperty('--u', `${n % 2 ? 7 : -8}deg`); e.innerHTML = `<b>${t}</b><small>Tlačivo č. ${27 + n * 4}/B</small>${L.map((x) => `<p>${x}<i></i></p>`).join('')}<u>KOLÓNA, a. s.</u>`; document.getElementById('ui')!.before(e); const q = { e, t: 0 }; naTvari = q; g.snd.play('swing', g.cam.position.x, g.cam.position.z, 0.9);
  m.on('tick', (dt: number) => { if (naTvari !== q) return; q.t += dt; if (g.freeze || q.t > 4.2 || (q.t > 0.15 && g.input.hit('KeyE', 'P2'))) { if (q.t <= 4.2) g.snd.play('swing', g.cam.position.x, g.cam.position.z, 0.6); prec(); } }); m.clean(() => { if (naTvari === q) naTvari = null; e.remove(); });
}
/** hárky, ktoré slušný pán hádže za seba */
export class Harky { private L: { o: THREE.Object3D; v: [number, number, number]; t: number }[] = []; private i = 0;
  constructor(m: Run, n = 10) { const a = tlacivo(); for (let i = 0; i < n; i++) { const o = i ? a.clone() : a; o.visible = false; g.gfx.scene.add(o); this.L.push({ o, v: [0, 0, 0], t: 9 }); } m.clean(() => this.L.forEach((q) => q.o.removeFromParent())); m.on('tick', (dt: number) => { for (const q of this.L) { if (q.t > 3.4) { q.o.visible = false; continue; } q.t += dt; const y0 = 0.03, w = q.o.position.y > y0; if (w) { q.v[1] = Math.max(-1.1, q.v[1] - dt * 3.2); q.o.position.x += (q.v[0] + Math.sin(q.t * 7) * 0.7) * dt; q.o.position.y = Math.max(y0, q.o.position.y + q.v[1] * dt); q.o.position.z += (q.v[2] + Math.cos(q.t * 6) * 0.7) * dt; q.o.rotation.x += dt * 5; q.o.rotation.z += dt * 3.4; q.v[0] *= 1 - dt * 0.8; q.v[2] *= 1 - dt * 0.8; } else { q.o.rotation.x = -Math.PI / 2; } } }); }
  hod(x: number, y: number, z: number, tx: number, tz: number, n = 4) { for (let k = 0; k < n; k++) { const q = this.L[this.i++ % this.L.length]; q.t = 0; q.o.visible = true; q.o.position.set(x, y, z); q.v = [-tx * 2.2 + (Math.random() - 0.5) * 3, 1.4 + Math.random() * 1.2, -tz * 2.2 + (Math.random() - 0.5) * 3]; } }
}
