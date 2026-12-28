import * as THREE from 'three';
import { g } from '../game/ctx';
import { geo } from '../game/items';
import { canvas } from '../core/assets';
import { town } from '../core/data';
import { layout } from '../world/buildings';
import { FILL, type Look } from '../actors/body';
import type { Human, Mode } from '../actors/human';
import type { Run } from './core';
import { actor } from './ai';
import { C, X } from './galset';
import { osoba } from './ser1';
import { clamp, damp, hypot2, rng } from '../core/util';

/** Panelák číslo šesť zblízka. Pred stenou, ktorú vidno zo strechy parkovacieho domu, stojí počas misie kulisa: skutočné izby so susedmi a presklené schodisko.
 *  Svetlo v izbách je zapečené do farieb vrcholov, preto nezávisí od hodiny a každá izba si svieti po svojom. */
export type P2 = [number, number]; export type V3 = [number, number, number];
/** výška poschodia, spodok prízemia, odstup zadnej steny izieb od domu, hĺbka izieb, číslo poľa so schodiskom */
export const PY = 2.85, PRIZ = 0.9, HL = 1.35, HB = 2.45, SCH = 3, NP = 12;
/** Ďalekohľad stojí bokom, preto sú izby aj schodisko skosené v smere pohľadu: spredu to nevidno a do bytu je dobre vidieť. */
const SK = 0.62; const skos = (a: number) => Math.atan2(Math.sin(a) + SK * Math.cos(a), Math.cos(a));
const SIRKY = [3.55, 3.55, 3.55, 4.4, 3.55, 3.55], XB = SIRKY.map((_, i) => 0.01 + SIRKY.slice(0, i).reduce((a, b) => a + b, 0)), W = 22.17, OK0 = 0.42, OK1 = 2.35;
const FN = '"Avenir Next Condensed","Arial Narrow",Arial,sans-serif';
/** poradie poschodia tak, ako ho povie domová dôverníčka */
export const poschodie = (p: number) => (p ? `${p}. poschodie` : 'prízemie');

export type Lampa = [number, number, number, number, number?];
/** zapečie svetlo lámp do farieb vrcholov */
export function pec(G: THREE.BufferGeometry, L: Lampa[], amb: number) {
  const p = G.attributes.position.array as Float32Array, n = G.attributes.normal.array as Float32Array, c = G.attributes.color.array as Float32Array, T = L.map((l) => new THREE.Color(l[4] ?? 0xffe2b8));
  for (let i = 0; i < p.length; i += 3) { const e = [amb, amb, amb * 1.12]; L.forEach((l, j) => { const x = l[0] - p[i], y = l[1] - p[i + 1], z = l[2] - p[i + 2], d2 = x * x + y * y + z * z, nl = Math.max(0, (x * n[i] + y * n[i + 1] + z * n[i + 2]) / (Math.sqrt(d2) || 1)), k = (l[3] * (0.24 + 0.76 * nl)) / (0.5 + d2 * 0.4); e[0] += k * T[j].r; e[1] += k * T[j].g; e[2] += k * T[j].b; }); for (let j = 0; j < 3; j++) c[i + j] *= e[j]; }
  return G;
}
const PL = (w: number, h: number, a = 8, b = 6) => new THREE.PlaneGeometry(w, h, a, b), H = Math.PI / 2;
/** obrázok na ploche, ktorá svieti rovnako ako izba */
export function obraz(w: number, h: number, draw: (k: CanvasRenderingContext2D, W: number, H: number) => void, px = 220) { const c = canvas(Math.round(w * px), Math.round(h * px)), k = c.getContext('2d')!; draw(k, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); (m as any).prekresli = (f: typeof draw) => { f(k, c.width, c.height); t.needsUpdate = true; }; return m; }
export const pisO = (k: CanvasRenderingContext2D, s: string, x: number, y: number, v: number, c: string, b = 800, al: CanvasTextAlign = 'center', w?: number) => { k.font = `${b} ${v}px ${FN}`; k.textAlign = al; k.textBaseline = 'middle'; k.fillStyle = c; k.fillText(s, x, y, w); };

/** Jedna izba (alebo dve spojené). Miestne osi: x zľava doprava, y od podlahy, z od zadnej steny k oknu. */
export class Izba {
  o = new THREE.Group(); w: number; x0: number; private P: any[] = []; private S: any[] = []; private L: Lampa[] = []; private T: THREE.Mesh[] = []; private M = new THREE.MeshBasicMaterial({ vertexColors: true }); private MS = new THREE.MeshBasicMaterial({ vertexColors: true }); ludia: Human[] = []; /** jas izby: 0 tma, 1 svieti */ k = 1; ciel = 1; /** farba svetla (televízor bliká) */ t: V3 = [1, 1, 1]; amb: number;
  constructor(public dom: Dom, public p: number, public b: number, n = 1, o: { stena?: number; bok?: number; podlaha?: number; strop?: number; amb?: number } = {}) {
    this.x0 = XB[b]; this.w = SIRKY.slice(b, b + n).reduce((q, s) => q + s, 0); this.amb = o.amb ?? 0.2; const w = this.w, h = PY - 0.12, st = o.stena ?? 0xe9dcc0, bk = o.bok ?? st;
    this.P.push([PL(w, h, 12 * n, 8), st, 0, h / 2, 0.01], [PL(HB, h, 8, 8), bk, -w / 2 + 0.06, h / 2, HB / 2, 0, H, 0], [PL(HB, h, 8, 8), bk, w / 2 - 0.06, h / 2, HB / 2, 0, -H, 0], [PL(w, HB, 12 * n, 8), o.podlaha ?? 0xa87a4c, 0, 0.01, HB / 2, -H, 0, 0], [PL(w, HB, 12 * n, 8), o.strop ?? 0xf4f0e6, 0, h, HB / 2, H, 0, 0], [X(w - 0.14, 0.09, 0.025), 0xf2eee4, 0, 0.055, 0.025]);
    dom.izby.push(this);
  }
  /** nábytok */ add(...q: any[]) { this.P.push(...q); return this; }
  /** čo svieti samo */ svieti(...q: any[]) { this.S.push(...q); return this; }
  /** lampa: poloha, sila a farba; bez tienidla je to len svetlo */ lampa(x: number, y: number, z: number, sila = 1, col = 0xffe2b8, vis = true) { this.L.push([x, y, z, sila, col]); if (vis) { this.S.push([new THREE.SphereGeometry(0.085, 10, 8), col, x, y - 0.02, z]); this.P.push([C(0.008, 0.008, Math.max(0.05, PY - 0.14 - y), 5), 0x3a3632, x, (y + PY - 0.12) / 2, z], [new THREE.CylinderGeometry(0.05, 0.2, 0.15, 14, 1, true), 0xe8dcc4, x, y + 0.06, z]); } return this; }
  /** obrázok na stene alebo hocikde */ tab(m: THREE.Mesh, x: number, y: number, z: number, ry = 0, rx = 0) { m.position.set(x, y, z); m.rotation.set(rx, ry, 0); this.T.push(m); this.o.add(m); return m; }
  /** pohyblivá vec v izbe */ vec(parts: any[], x = 0, y = 0, z = 0, ry = 0, svieti = false) { const G = geo(...parts); if (!svieti) pec(G, this.L.map(([a, b, c, s, col]) => [a - x, b - y, c - z, s, col]), this.amb); const q = new THREE.Mesh(G, svieti ? this.MS : this.M); q.position.set(x, y, z); q.rotation.y = ry; this.o.add(q); return q; }
  /** svet izby pre postavu */ bod(x: number, z: number, y = 0): V3 { return this.dom.w(this.x0 + this.w / 2 + x, PRIZ + this.p * PY + y, z); }
  daj(h: Human, x: number, z: number, yaw = 0, mode: Mode = 'idle', y = 0) { const q = this.bod(x, z, y); h.x = q[0]; h.y = q[1]; h.z = q[2]; h.yaw = this.dom.yaw + skos(yaw); h.v = 0; h.ai.kind = 'free'; h.ai.mode = mode; h.lookAt = null; if (h.mode !== mode) h.set(mode); h.visible = true; for (const i of this.dom.izby) i.ludia = i.ludia.filter((e) => e !== h); this.ludia.push(h); return h; }
  /** sused bez vlastnej karty postavy */ sused(meno: string, x: number, z: number, yaw: number, mode: Mode, seed: number, y = 0, look: Partial<Look> = {}, kind = '') { const h = osoba(this.dom.m, meno, 0, 0, 0, mode, kind, seed, look); return this.daj(h, x, z, yaw, mode, y); }
  hrdina(id: string, x: number, z: number, yaw: number, mode: Mode, y = 0) { const h = this.dom.osoby.get(id) ?? actor(this.dom.m, id, 0, 0, 0, mode, { mute: true }); this.dom.osoby.set(id, h); return this.daj(h, x, z, yaw, mode, y); }
  /** hotová izba do sveta */
  postav() { const q = new THREE.Mesh(pec(geo(...this.P), this.L, this.amb), this.M); this.o.add(q); if (this.S.length) this.o.add(new THREE.Mesh(geo(...this.S), this.MS)); this.o.position.set(this.x0 + this.w / 2, PRIZ + this.p * PY, 0); this.dom.vnu.add(this.o); this.P = []; this.S = []; return this; }
  tik(dt: number, e: number) { this.k = damp(this.k, this.ciel, 7, dt); const k = this.k * e, t = this.t; this.M.color.setRGB(k * t[0], k * t[1], k * t[2]); this.MS.color.setRGB(this.k * e * 3.4, this.k * e * 3.4, this.k * e * 3.4); for (const m of this.T) (m.material as THREE.MeshBasicMaterial).color.setRGB(k * 0.92 * t[0], k * 0.92 * t[1], k * 0.92 * t[2]); for (const h of this.ludia) h.look.glow = Math.max(0.06, this.k); }
  /** vodorovný rozsah okien izby na fasáde */ get u(): P2 { return [this.x0 + 0.2, this.x0 + this.w - 0.2]; }
}

/** okná, za ktorými sa nič nedeje: tmavé, so závesom, s kvetmi */
function atlasOkien() {
  const w = 384, h = 240, c = canvas(w * 4, h * 3), k = c.getContext('2d')!, r = rng(614); const zav = (x: number, a: number, col: string, tm: string) => { const G = k.createLinearGradient(x, 0, x + a, 0); for (let i = 0; i <= 8; i++) G.addColorStop(i / 8, i % 2 ? col : tm); k.fillStyle = G; k.fillRect(x, 0, a, h); };
  for (let i = 0; i < 12; i++) {
    k.save(); k.translate((i % 4) * w, Math.floor(i / 4) * h); k.beginPath(); k.rect(0, 0, w, h); k.clip(); const lit = i >= 5, G = k.createLinearGradient(0, 0, 0, h);
    if (!lit) { G.addColorStop(0, '#2c3a4c'); G.addColorStop(0.55, '#141b26'); G.addColorStop(1, '#0d1119'); k.fillStyle = G; k.fillRect(0, 0, w, h); if (i === 0) { zav(0, 70, '#5a6270', '#474e5c'); zav(w - 70, 70, '#5a6270', '#474e5c'); } if (i === 1) zav(0, w, '#4e5560', '#3b424e'); if (i === 2) { zav(0, 150, '#59483c', '#43352c'); k.fillStyle = '#243a2a'; for (let j = 0; j < 9; j++) { k.beginPath(); k.ellipse(270 + r.range(-34, 34), h - 40 - r.range(0, 60), 10, 26, r.range(-0.9, 0.9), 0, 7); k.fill(); } } if (i === 3) for (let j = 0; j < 20; j++) { k.fillStyle = j % 2 ? '#39424f' : '#2c343f'; k.fillRect(0, j * 9, w, 8); } }
    else { const T = ['#ffd694', '#ffc878', '#ffe2b0', '#f7d9a4', '#ffcf9a', '#ffdca2', '#ffe6bd'][i - 5]; G.addColorStop(0, T); G.addColorStop(1, '#c98a48'); k.fillStyle = G; k.fillRect(0, 0, w, h); if (i === 5) zav(0, w, 'rgba(255,244,220,.5)', 'rgba(206,150,90,.45)'); if (i === 6) { zav(0, 118, '#c8643c', '#9c4526'); zav(w - 118, 118, '#c8643c', '#9c4526'); k.fillStyle = 'rgba(110,60,24,.55)'; k.fillRect(150, 120, 90, 120); } if (i === 7) { zav(0, w, 'rgba(240,250,255,.42)', 'rgba(190,160,120,.36)'); k.fillStyle = 'rgba(70,54,34,.62)'; for (let j = 0; j < 12; j++) { k.beginPath(); k.ellipse(100 + r.range(-40, 40), h - 30 - r.range(0, 100), 9, 32, r.range(-1.1, 1.1), 0, 7); k.fill(); } } if (i === 8) { for (let j = 0; j < 13; j++) { k.fillStyle = j % 2 ? '#e9c98e' : '#d3ab6a'; k.fillRect(0, j * 9, w, 8); } } if (i === 9) { zav(0, 84, '#5d8a7c', '#416a5e'); zav(w - 84, 84, '#5d8a7c', '#416a5e'); k.fillStyle = 'rgba(90,60,30,.6)'; k.fillRect(170, 150, 120, 90); k.fillStyle = '#fff2c8'; k.beginPath(); k.arc(200, 60, 20, 0, 7); k.fill(); } if (i === 10) zav(0, w, 'rgba(214,120,130,.5)', 'rgba(170,80,96,.5)'); if (i === 11) { zav(0, w, 'rgba(255,240,200,.4)', 'rgba(220,170,100,.4)'); k.fillStyle = 'rgba(80,52,30,.5)'; k.beginPath(); k.ellipse(w / 2, h, 34, 70, 0, 0, 7); k.fill(); } }
    k.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** lístok na nástenke: petícia, prázdno alebo falošná petícia */
export type List = 'petícia' | 'prázdno' | 'kolóna';
const listok = (s: List) => (k: CanvasRenderingContext2D, w: number, h: number) => {
  k.fillStyle = '#9a6b3c'; k.fillRect(0, 0, w, h); k.fillStyle = '#b98a55'; k.fillRect(6, 6, w - 12, h - 12); if (s === 'prázdno') { k.fillStyle = '#d9b078'; k.fillRect(w * 0.2, h * 0.08, w * 0.6, h * 0.84); for (const x of [0.22, 0.78]) { k.fillStyle = '#c8281e'; k.beginPath(); k.arc(w * x, h * 0.11, 4, 0, 7); k.fill(); } return; }
  k.fillStyle = s === 'kolóna' ? '#fff3c4' : '#ffffff'; k.fillRect(w * 0.14, h * 0.06, w * 0.72, h * 0.88); if (s === 'petícia') { pisO(k, 'PETÍCIA', w / 2, h * 0.17, h * 0.13, '#17406a', 900); pisO(k, 'ZA OBCHVAT', w / 2, h * 0.3, h * 0.1, '#17406a', 900); k.strokeStyle = '#2a5a9a'; k.lineWidth = 1.6; const r = rng(9); for (let i = 0; i < 9; i++) { const y = h * (0.41 + i * 0.058); k.globalAlpha = 0.35; k.beginPath(); k.moveTo(w * 0.19, y + 5); k.lineTo(w * 0.81, y + 5); k.stroke(); k.globalAlpha = 1; for (const x of [0.2, 0.52]) { k.beginPath(); k.moveTo(w * x, y); for (let j = 1; j < 9; j++) k.lineTo(w * (x + j * 0.028), y + r.range(-4, 4)); k.stroke(); } } }
  else { k.fillStyle = '#7a1c26'; k.fillRect(w * 0.14, h * 0.06, w * 0.72, h * 0.14); pisO(k, 'KOLÓNA, s. r. o.', w / 2, h * 0.13, h * 0.09, '#f5c04a', 900); pisO(k, 'PETÍCIA', w / 2, h * 0.32, h * 0.13, '#7a1c26', 900); pisO(k, 'ZA DLHŠIU', w / 2, h * 0.47, h * 0.12, '#1d1a18', 900); pisO(k, 'KOLÓNU', w / 2, h * 0.61, h * 0.15, '#1d1a18', 900); pisO(k, 'Kto stojí, podpisuje.', w / 2, h * 0.79, h * 0.068, '#5a4a3a', 700); }
};

export class Dom {
  o = new THREE.Group(); /** skosené vnútro domu */ vnu = new THREE.Group(); izby: Izba[] = []; osoby = new Map<string, Human>(); O: V3; private d: P2; private n: P2; yaw: number; private okna: THREE.Mesh; private bl: THREE.MeshBasicMaterial; private fas: THREE.MeshStandardMaterial; /** schodisko: svetlo na každom poschodí */ sv: { M: THREE.MeshBasicMaterial; T: THREE.Mesh[]; k: number; ciel: number; /** ako dlho ešte svieti časovač */ drz: number }[] = []; /** tma na schodoch: svetlo sa nezapne samo */ tma = false; nast: THREE.Mesh[] = []; list: List[] = []; /** para na oknách podľa poschodí */ para: { m: THREE.Mesh; k: number; ciel: number }[] = []; /** ľudia na schodoch */ naSch: { h: Human; s: number }[] = []; jas = 1; on = true;
  constructor(public m: Run) {
    let b: any = null; for (const q of town.at(18075.5, 4591.6).b || []) if (!b || hypot2(q.x - 18075.5, q.z - 4591.6) < hypot2(b.x - 18075.5, b.z - 4591.6)) b = q; const e = layout(b).ed.reduce((a, q) => (q.l > a.l ? q : a)), wall = layout(b).wall; this.d = [e.dx, e.dz]; this.n = [e.nx, e.nz]; this.yaw = Math.atan2(e.nx, e.nz); this.O = [e.ax, town.height(e.ax + e.dx * 11 + e.nx * 3, e.az + e.dz * 11 + e.nz * 3), e.az]; this.o.position.set(this.O[0] + e.nx * HL, this.O[1], this.O[2] + e.nz * HL); this.o.rotation.y = this.yaw; this.vnu.matrixAutoUpdate = false; this.vnu.matrix.set(1, 0, SK, -SK * HB, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); this.o.add(this.vnu);
    /* fasáda: pásy medzi oknami, piliere, bočné steny a strecha */ const F: any[] = [], hore = PRIZ + NP * PY, w2 = 0xf1ead8, zl = 0xd9a63a; for (const [a, c] of [[0, XB[SCH]], [XB[SCH + 1], W]]) for (let p = 0; p <= NP; p++) { const y0 = p ? PRIZ + (p - 1) * PY + OK1 : -0.4, y1 = p < NP ? PRIZ + p * PY + OK0 : hore + 0.35; F.push([X(c - a, y1 - y0, 0.16), wall, (a + c) / 2, (y0 + y1) / 2, HB + 0.06], [X(c - a, 0.05, 0.2), 0xd8d5cc, (a + c) / 2, y1 + 0.01, HB + 0.1]); }
    for (const p of [1, 4]) for (let i = 1; i < NP; i++) F.push([X(SIRKY[p] - 0.3, PY - (OK1 - OK0) - 0.1, 0.05), (i * 7 + p) % 5 === 0 ? w2 : zl, XB[p] + SIRKY[p] / 2, PRIZ + (i - 1) * PY + (OK1 + PY + OK0) / 2, HB + 0.16]);
    XB.concat([W]).forEach((x, i) => F.push([X(i === SCH || i === SCH + 1 ? 0.24 : 0.4, hore + 0.7, 0.2), wall, clamp(x, 0.2, W - 0.2), (hore - 0.1) / 2, HB + 0.08])); F.push([X(0.16, hore + 0.75, HB + HL + 0.1), wall, W - 0.08, (hore - 0.05) / 2, (HB - HL) / 2 + 0.02], [PL(HB + HL + 0.1, hore + 0.75, 1, 1), wall, 0, (hore - 0.05) / 2, (HB - HL) / 2 + 0.02, 0, -H, 0]); F.push([X(W, 0.35, HB + HL + 0.4), 0xc9c4b8, W / 2, hore + 0.42, (HB - HL) / 2 + 0.1], [X(4.3, 0.75, 0.16), wall, XB[SCH] + 2.2, hore + 0.05, HB + 0.06]);
    for (let p = 0; p < NP; p++) for (let b0 = 0; b0 < 6; b0++) { if (b0 === SCH) continue; const x = XB[b0] + SIRKY[b0] / 2, y = PRIZ + p * PY, a = SIRKY[b0] / 2 - 0.2; for (const q of [-a / 3, a / 3]) F.push([X(0.045, OK1 - OK0, 0.05), 0xf6f5f0, x + q, y + (OK0 + OK1) / 2, HB - 0.03]); for (const s of [-1, 1]) F.push([X(0.06, OK1 - OK0, 0.06), 0xf6f5f0, x + s * (a - 0.03), y + (OK0 + OK1) / 2, HB - 0.03]); F.push([X(a * 2, 0.06, 0.06), 0xf6f5f0, x, y + OK1 - 0.03, HB - 0.03], [X(a * 2, 0.06, 0.06), 0xf6f5f0, x, y + OK0 + 0.03, HB - 0.03]); }
    /* presklené schodisko zvonka */ const sx = XB[SCH] + 2.2; for (let p = 1; p < NP; p++) F.push([X(4.2, 0.1, 0.07), 0x8f979c, sx, PRIZ + p * PY - 0.05, HB + 0.02]); for (const q of [-0.72, 0.72]) F.push([X(0.05, hore - 2.6, 0.06), 0x8f979c, sx + q, hore / 2 + 1.3, HB + 0.02]); F.push([X(3.2, 0.14, 1.3), 0x6d757b, sx, 3.05, HB + 0.7], [X(0.08, 3, 0.08), 0x6d757b, sx - 1.5, 1.5, HB + 1.25], [X(0.08, 3, 0.08), 0x6d757b, sx + 1.5, 1.5, HB + 1.25], [X(4.2, 1.3, 0.12), wall, sx, 0.2, HB + 0.02]);
    this.fas = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }); const f = new THREE.Mesh(geo(...F), this.fas); f.castShadow = f.receiveShadow = true; f.layers.enable(1); this.o.add(f);
    this.bl = new THREE.MeshBasicMaterial({ map: atlasOkien() }); this.okna = new THREE.Mesh(new THREE.BufferGeometry(), this.bl); this.o.add(this.okna); this.schody(); g.gfx.scene.add(this.o); this.o.updateMatrixWorld(true);
    const t = (dt: number) => this.on && this.tik(dt); m.on('tick', t); m.clean(() => this.off());
  }
  /** miestny bod [pozdĺž steny, výška, od zadnej steny izieb] do sveta */ w(u: number, v: number, z: number): V3 { u += SK * (z - HB); return [this.O[0] + this.d[0] * u + this.n[0] * (HL + z), this.O[1] + v, this.O[2] + this.d[1] * u + this.n[1] * (HL + z)]; }
  /** stred okna na fasáde */ okno(p: number, b: number): P2 { return [XB[b] + SIRKY[b] / 2, PRIZ + p * PY + (OK0 + OK1) / 2]; }
  /** ktoré okno je v bode fasády */ kde(u: number, v: number): [number, number] | null { const p = Math.floor((v - PRIZ) / PY); let b = -1; for (let i = 0; i < 6; i++) if (u >= XB[i] && u < XB[i] + SIRKY[i]) b = i; return p < 0 || p >= NP || b < 0 ? null : [p, b]; }
  izba(p: number, b: number) { return this.izby.find((i) => i.p === p && b >= i.b && XB[b] < i.x0 + i.w - 0.1); }

  /* ------------------------------------------------------------------ schodisko ------------------------------------------------------------------ */
  private schody() {
    const x0 = XB[SCH], hp = PY / 2, uh = Math.atan2(hp, 2.4), dl = Math.hypot(hp, 2.4);
    for (let p = 0; p < NP; p++) {
      const y = PRIZ + p * PY, P: any[] = [[PL(4.4, PY, 10, 8), 0xeee8d8, 2.2, PY / 2, 0], [PL(4.4, 1.3, 10, 4), p % 2 ? 0x8fb39a : 0x9ab7a0, 2.2, 0.65, 0.006], [PL(HB, PY, 6, 8), 0xe4decc, 0.13, PY / 2, HB / 2, 0, H, 0], [PL(HB, PY, 6, 8), 0xe4decc, 4.27, PY / 2, HB / 2, 0, -H, 0], [X(1.0, 0.14, HB), 0xc9c2b2, 0.5, -0.07, HB / 2], [X(0.05, 2.02, 0.9), 0x7a5230, 0.15, 1.01, 0.62], [C(0.03, 0.03, 0.05, 8), 0xe0c060, 0.2, 1.02, 0.95, 0, 0, H]];
      if (p < NP - 1) { P.push([X(1.0, 0.14, HB), 0xc9c2b2, 3.9, hp - 0.07, HB / 2]); for (let i = 0; i < 8; i++) P.push([X(0.32, 0.18, 1.16), i % 2 ? 0xbfb8a8 : 0xcac3b3, 1.15 + i * 0.3, (i + 0.5) * 0.178, 0.6], [X(0.32, 0.18, 1.16), i % 2 ? 0xbfb8a8 : 0xcac3b3, 3.25 - i * 0.3, hp + (i + 0.5) * 0.178, 1.85]); P.push([X(dl, 0.05, 0.05), 0x7a5230, 2.2, hp / 2 + 0.95, 1.2, 0, 0, uh], [X(dl, 0.05, 0.05), 0x7a5230, 2.2, hp * 1.5 + 0.95, 2.42, 0, 0, -uh]); for (let i = 0; i < 6; i++) P.push([X(0.025, 0.92, 0.025), 0x5f666c, 1.2 + i * 0.4, 0.5 + (0.2 + i * 0.4) * (hp / 2.4), 1.2], [X(0.025, 0.92, 0.025), 0x5f666c, 3.2 - i * 0.4, hp + 0.5 + (0.2 + i * 0.4) * (hp / 2.4), 2.42]); }
      const G = pec(geo(...P), [[0.9, PY - 0.3, 1.2, 1.15, 0xfff4dc], [3.6, PY - 0.35, 1.2, 0.8, 0xfff4dc]], 0.26), M = new THREE.MeshBasicMaterial({ vertexColors: true }), q = new THREE.Mesh(G, M); q.position.set(x0, y, 0); this.vnu.add(q); const T: THREE.Mesh[] = [];
      const cis = obraz(0.5, 0.5, (k, w, h) => { k.fillStyle = '#eee8d8'; k.fillRect(0, 0, w, h); pisO(k, p ? String(p) : 'P', w / 2, h * 0.54, h * 0.92, '#b8472e', 900); }, 160); cis.position.set(x0 + 0.52, y + 2.36, 0.02); this.vnu.add(cis); T.push(cis); const na = obraz(0.62, 0.72, listok('petícia'), 300); na.position.set(x0 + 0.52, y + 1.6, 0.025); this.vnu.add(na); T.push(na); this.nast.push(na); this.list.push('petícia'); this.sv.push({ M, T, k: 0.1, ciel: 0.1, drz: 0 });
    }
    for (let p = 0; p < NP; p++) { const t = canvas(256, 32), k = t.getContext('2d')!, r = rng(p + 5); for (let i = 0; i < 90; i++) { const x = r.range(0, 256), y = r.range(0, 32), a = r.range(6, 22), G = k.createRadialGradient(x, y, 0, x, y, a); G.addColorStop(0, 'rgba(255,255,255,.34)'); G.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = G; k.fillRect(0, 0, 256, 32); } const m = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, OK1 - OK0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(t), transparent: true, opacity: 0, depthWrite: false })); m.position.set(W / 2, PRIZ + p * PY + (OK0 + OK1) / 2, HB - 0.07); m.visible = false; m.renderOrder = 4; this.o.add(m); this.para.push({ m, k: 0, ciel: 0 }); }
  }
  nastenka(p: number, s: List) { if (this.list[p] === s) return; this.list[p] = s; (this.nast[p] as any).prekresli(listok(s)); }
  /** poloha na schodoch: s = poschodie a kúsok, vráti miestny bod [x v poli, výška, z] a smer chôdze hore */
  schod(s: number): [V3, number] {
    const f = clamp(Math.floor(s + 1e-6), 0, NP - 1), k = clamp(s - f), y0 = PRIZ + f * PY, hp = PY / 2, B: V3[] = [[0.55, 0, 0.6], [1.0, 0, 0.6], [3.4, hp, 0.6], [3.9, hp, 0.6], [3.9, hp, 1.85], [3.4, hp, 1.85], [1.0, PY, 1.85], [0.55, PY, 1.85], [0.55, PY, 0.6]], D = [0.45, 2.79, 0.5, 1.25, 0.5, 2.79, 0.45, 1.25]; let d = k * 9.98, i = 0; while (i < 7 && d > D[i]) d -= D[i++]; const a = B[i], b = B[i + 1], q = clamp(d / D[i]); return [[XB[SCH] + a[0] + (b[0] - a[0]) * q, y0 + a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q], Math.atan2(b[0] - a[0], b[2] - a[2])];
  }
  /** postaví človeka na schody; hore = ktorým smerom sa díva */
  naSchod(h: Human, s: number, hore = 1, dt = 0) { const [q, y] = this.schod(s), P = this.w(...q); h.x = P[0]; h.y = P[1]; h.z = P[2]; const Y = this.yaw + skos(y) + (hore < 0 ? Math.PI : 0); if (dt) h.turn(Y, dt, 12); else h.yaw = Y; h.ai.kind = 'free'; h.lookAt = null; let e = this.naSch.find((i) => i.h === h); if (!e) { this.naSch.push((e = { h, s })); for (const i of this.izby) i.ludia = i.ludia.filter((l) => l !== h); } e.s = s; }
  /** človek na podeste poschodia, čelom k schodom */ podesta(h: Human, p: number, x = 0.55, z = 1.5, yaw = H) { const P = this.w(XB[SCH] + x, PRIZ + p * PY, z); h.x = P[0]; h.y = P[1]; h.z = P[2]; h.yaw = this.yaw + skos(yaw); h.v = 0; h.ai.kind = 'free'; h.lookAt = null; let e = this.naSch.find((i) => i.h === h); if (!e) { this.naSch.push((e = { h, s: p })); for (const i of this.izby) i.ludia = i.ludia.filter((l) => l !== h); } e.s = p; }
  zoSchodov(h: Human) { this.naSch = this.naSch.filter((e) => e.h !== h); }

  /** po zariadení izieb doplní obyčajné okná; svit = koľko percent z nich svieti */
  dokonci(svit = 0.42, vynechaj: [number, number][] = []) {
    const P: number[] = [], U: number[] = [], I: number[] = [], r = rng(66); for (let p = 0; p < NP; p++) for (let b = 0; b < 6; b++) { if (b === SCH || this.izba(p, b)) { void r(); continue; } const s = r() < svit && !vynechaj.some((q) => q[0] === p && q[1] === b), i = s ? 5 + Math.floor(r() * 7) : Math.floor(r() * 5), x = XB[b] + SIRKY[b] / 2, a = SIRKY[b] / 2 - 0.2, y = PRIZ + p * PY, u = (i % 4) / 4, v = 1 - (Math.floor(i / 4) + 1) / 3, n = P.length / 3; P.push(x - a, y + OK0, HB - 0.06, x + a, y + OK0, HB - 0.06, x + a, y + OK1, HB - 0.06, x - a, y + OK1, HB - 0.06); U.push(u + 0.004, v + 0.006, u + 0.246, v + 0.006, u + 0.246, v + 0.327, u + 0.004, v + 0.327); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeBoundingSphere(); this.okna.geometry = G; for (const i of this.izby) i.postav(); this.o.updateMatrixWorld(true);
  }
  private tik(dt: number) {
    const e = (this.jas = 0.92 / Math.max(0.05, g.gfx.sky.exposure)); this.bl.color.setScalar(e * 0.95); for (const i of this.izby) i.tik(dt, e); const L = this.sv; if (!this.tma) for (const { h, s } of this.naSch) if (h.visible) for (const p of [Math.floor(s + 0.1), Math.round(s)]) if (L[p]) L[p].drz = 1.3; for (const q of L) { q.drz -= dt; q.ciel = q.drz > 0 ? 1 : 0.1; q.k = damp(q.k, q.ciel, q.ciel > q.k ? 16 : 4, dt); q.M.color.setScalar(q.k * e); for (const t of q.T) (t.material as THREE.MeshBasicMaterial).color.setScalar(q.k * e * 0.95); } for (const { h, s } of this.naSch) h.look.glow = Math.max(0.12, L[clamp(Math.round(s), 0, NP - 1)].k); for (const q of this.para) { q.k = damp(q.k, q.ciel, 1.6, dt); q.m.visible = q.k > 0.01; const M = q.m.material as THREE.MeshBasicMaterial; M.opacity = clamp(q.k); M.color.setScalar(e * 0.9); }
  }
  /** osvetlenie ľudí v izbách: zapína ho ďalekohľad a zábery na dom */ static ludia(on: boolean) { (FILL as any).test = on; if (on) FILL.value = 0.74 / Math.max(0.05, g.gfx.sky.exposure); }
  off() { if (!this.on) return; this.on = false; Dom.ludia(false); this.o.removeFromParent(); this.o.traverse((q) => { const m = q as THREE.Mesh; m.geometry?.dispose(); const M = m.material as any; if (M) { M.map?.dispose(); M.dispose?.(); } }); }
}
