import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { canvas } from '../core/assets';
import type { Human, Mode } from '../actors/human';
import { P as CIAP } from '../actors/body';
import type { Run } from './core';
import { TCH } from '../ui/touch';
import { naHlavu } from './vecbyty';
import { Vrstva } from './vecdal';
import { par } from './gymhry';
import { vMiest } from './veca';
import { POLE, klobuk } from './vecset3';
import { type Dos, type Fig, type Tah, type Vola, kral, tahy, urob, vSachu } from './vecasach';
import { clamp, hypot2 } from '../core/util';

/** Živý šach: doska na parkovisku, susedia ako figúrky, ukazovateľ, kamera z plošiny a stránka zo zošita, do ktorej Kukátková kreslí partiu. */
export type Veta = [string, string]; type P2 = [number, number];
const PI = Math.PI, RUKA = '"Noteworthy","Segoe Print","Bradley Hand","Comic Sans MS","Dancing Script",cursive';
/** stred dosky pred kultúrnym domom a smer, ktorým hrá biely */
export const DO: [number, number, number, number] = [18609.8, 3954.7, 2.408, 0];
/** bod v osiach dosky: +z je smer bieleho, +x jeho ľavá ruka (stĺpec a) */
export const vDoske = (x: number, z: number): P2 => vMiest(DO, x, z);
const naLok = (x: number, z: number): P2 => { const a = x - DO[0], b = z - DO[1], s = Math.sin(DO[2]), c = Math.cos(DO[2]); return [a * c - b * s, a * s + b * c]; };
const uzol = (s: number, r: number): P2 => vDoske((3.5 - s) * POLE, (r - 3.5) * POLE);
/** stred poľa vo svete */
export const stred = (i: number): P2 => uzol(i % 8, i >> 3);
const poleV = (x: number, z: number) => { const [a, b] = naLok(x, z), s = Math.floor(4 - a / POLE), r = Math.floor(b / POLE + 4); return s < 0 || s > 7 || r < 0 || r > 7 ? -1 : r * 8 + s; };
/** plošina stojí za prvým radom bieleho */
export const PLO = -11.2;
export const DRUH: Record<Fig, string> = { K: 'kráľ', Q: 'dáma', R: 'veža', B: 'strelec', N: 'jazdec', P: 'pešiak' };
/** kadiaľ sa ide: jazdec chodí po čiarach medzi poľami, aby do nikoho nevrazil */
function cesta(f: Fig, z: number, na: number): P2[] { const s = z % 8, r = z >> 3, x = (na % 8) - s, y = (na >> 3) - r; if (f !== 'N' || Math.abs(x) + Math.abs(y) !== 3) return [stred(na)]; return Math.abs(y) === 2 ? [uzol(s + x / 2, r), uzol(s + x / 2, r + y), stred(na)] : [uzol(s, r + y / 2), uzol(s + x, r + y / 2), stred(na)]; }

/* ------------------------------------------------------------------ zápis partie ------------------------------------------------------------------ */
/** figúrka perom: s je strana poľa, stred poľa je v bode x, y */
export function perom(k: CanvasRenderingContext2D, f: Fig, b: boolean, x: number, y: number, s: number) {
  const L = (P: number[][], z = true) => { k.beginPath(); P.forEach(([a, c], i) => (i ? k.lineTo(a, c) : k.moveTo(a, c))); if (z) k.closePath(); k.fill(); k.stroke(); }, O = (a: number, c: number, r: number, q = r) => { k.beginPath(); k.ellipse(a, c, r, q, 0, 0, 7); k.fill(); k.stroke(); };
  k.save(); k.translate(x, y); k.scale(s, s); k.lineJoin = k.lineCap = 'round'; k.lineWidth = b ? 0.055 : 0.04; k.fillStyle = b ? '#fffdf6' : '#2c3342'; k.strokeStyle = b ? '#24427c' : '#1b202b';
  if (f === 'P') { L([[-0.09, -0.02], [0.09, -0.02], [0.2, 0.28], [-0.2, 0.28]]); O(0, -0.13, 0.135); }
  if (f === 'R') { L([[-0.17, -0.12], [0.17, -0.12], [0.2, 0.28], [-0.2, 0.28]]); L([[-0.24, -0.34], [-0.12, -0.34], [-0.12, -0.25], [-0.06, -0.25], [-0.06, -0.34], [0.06, -0.34], [0.06, -0.25], [0.12, -0.25], [0.12, -0.34], [0.24, -0.34], [0.22, -0.12], [-0.22, -0.12]]); }
  if (f === 'B') { L([[-0.1, 0.1], [0.1, 0.1], [0.2, 0.28], [-0.2, 0.28]]); O(0, -0.07, 0.15, 0.22); O(0, -0.33, 0.045); k.beginPath(); k.moveTo(0.02, -0.16); k.lineTo(0.12, -0.04); if (!b) k.strokeStyle = '#e8e4d6'; k.stroke(); }
  if (f === 'N') { L([[-0.2, 0.28], [-0.14, 0.06], [-0.02, -0.07], [-0.2, -0.01], [-0.29, 0.02], [-0.33, -0.08], [-0.14, -0.27], [-0.08, -0.39], [0.01, -0.29], [0.16, -0.16], [0.22, 0.06], [0.22, 0.28]]); k.fillStyle = b ? '#24427c' : '#e8e4d6'; k.beginPath(); k.arc(-0.1, -0.16, 0.026, 0, 7); k.fill(); }
  if (f === 'Q') { L([[-0.3, -0.2], [-0.15, 0.0], [-0.13, -0.29], [0, -0.03], [0.13, -0.29], [0.15, 0.0], [0.3, -0.2], [0.2, 0.28], [-0.2, 0.28]]); for (const [a, c] of [[-0.3, -0.23], [-0.13, -0.33], [0.13, -0.33], [0.3, -0.23]]) O(a, c, 0.042); }
  if (f === 'K') { L([[-0.27, -0.13], [-0.1, -0.2], [0, -0.1], [0.1, -0.2], [0.27, -0.13], [0.19, 0.28], [-0.19, 0.28]]); k.lineWidth = 0.07; k.strokeStyle = b ? '#24427c' : '#1b202b'; k.beginPath(); k.moveTo(0, -0.12); k.lineTo(0, -0.41); k.moveTo(-0.08, -0.32); k.lineTo(0.08, -0.32); k.stroke(); }
  if (!b) k.strokeStyle = '#e8e4d6'; k.lineWidth = 0.035; k.beginPath(); k.moveTo(-0.16, 0.2); k.lineTo(0.16, 0.2); k.stroke(); k.restore();
}
const srdce = (k: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => { k.save(); k.translate(x, y); k.scale(r, r); k.beginPath(); k.moveTo(0, 0.85); k.bezierCurveTo(-1.35, -0.1, -0.8, -1.05, 0, -0.42); k.bezierCurveTo(0.8, -1.05, 1.35, -0.1, 0, 0.85); k.closePath(); k.fillStyle = c; k.fill(); k.lineWidth = 0.14; k.strokeStyle = '#fff'; k.stroke(); k.restore(); };
const sipka = (k: CanvasRenderingContext2D, a: P2, b: P2, w: number, c: string) => { const u = Math.atan2(b[1] - a[1], b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.save(); k.translate(a[0], a[1]); k.rotate(u); k.fillStyle = c; k.beginPath(); k.moveTo(w, -w * 0.5); k.lineTo(l - w * 1.9, -w * 0.5); k.lineTo(l - w * 1.9, -w * 1.25); k.lineTo(l, 0); k.lineTo(l - w * 1.9, w * 1.25); k.lineTo(l - w * 1.9, w * 0.5); k.lineTo(w, w * 0.5); k.closePath(); k.fill(); k.restore(); };
/** čo je na doske práve vyznačené; kreslí sa na zem aj do zošita */
export interface Znak { sel: number; nad: number; ide: number[]; nie: number[]; posl: number[]; sip: number[]; srd: number; sach: number }
/** stránka zo zošita Susedia: hore obrázok partie, dolu zápis ťahov */
export class Zapis {
  d: Dos = Array(64).fill(null); titul = ''; pod = ''; L: string[] = []; /** posledný riadok sa práve gumuje */ guma = 0; on = false; /** ľavý horný roh obrázka a strana poľa na obrazovke */ R: [number, number, number] = [0, 0, 1]; private v: Vrstva; private kl = '';
  private vid = false; constructor(m: Run) { this.v = new Vrstva(m, 'zapisS'); this.v.c.style.visibility = 'hidden'; }
  zavri() { this.on = false; this.v.off(); }
  ukaz(on: boolean) { this.on = on; }
  /** pole pod bodom obrazovky */ pole(x: number, y: number) { const s = Math.floor((x - this.R[0]) / this.R[2]), r = 7 - Math.floor((y - this.R[1]) / this.R[2]); return this.on && s >= 0 && s < 8 && r >= 0 && r < 8 ? r * 8 + s : -1; }
  tik(dt: number, Z: Znak) {
    const uk = this.on && !g.freeze; if (uk !== this.vid) { this.vid = uk; this.v.c.style.visibility = uk ? 'visible' : 'hidden'; } if (!uk) return; const A = innerWidth / innerHeight, W = 720 * A, vys = A < 1, mal = vys || TCH, w = vys ? Math.min(150, W * 0.45) : TCH ? 246 : 272, h = mal ? w + 24 : w + 118, x = vys ? 7 : TCH ? 14 : W - w - 24, y = vys ? 720 - h - 22 : TCH ? 720 - h - 16 : 132;
    if (this.guma > 0 && (this.guma -= dt * 0.9) <= 0) { this.guma = 0; this.L.pop(); this.kl = ''; } const n = [this.d.map((k) => (k ? k.f + (k.b ? 1 : 0) : '.')).join(''), Object.values(Z).join('|'), this.titul, this.pod, this.L.join(), Math.ceil(this.guma * 20)].join(), zm = this.v.na(x, y, w, h, `transform:rotate(${mal ? 0 : 1.2}deg);filter:drop-shadow(0 6px 12px #0009);`); if (!zm && n === this.kl) return; this.kl = n; this.kresli(Z, mal, y, x);
  }
  private kresli(Z: Znak, mal: boolean, y0: number, x0: number) {
    const k = this.v.k, w = this.v.w, h = this.v.h, o = mal ? 6 : 16, B = w - 2 * o, q = B / 8, t = mal ? 21 : 34, v = innerHeight / 720; this.v.cist(); this.R = [(x0 + o) * v, (y0 + t) * v, q * v];
    k.fillStyle = '#7a3f62'; k.beginPath(); k.roundRect(0, 0, w, h, 7); k.fill(); k.fillStyle = '#fbf7ea'; k.beginPath(); k.roundRect(3, 3, w - 6, h - 6, 5); k.fill(); k.strokeStyle = 'rgba(90,120,180,.2)'; k.lineWidth = 1; for (let y = t + B + 26; y < h - 8; y += 20) { k.beginPath(); k.moveTo(8, y); k.lineTo(w - 8, y); k.stroke(); }
    const T = (s: string, x: number, y: number, p: number, c: string, al: CanvasTextAlign = 'left', mx = w - 2 * o) => { k.font = `700 ${p}px ${RUKA}`; k.textAlign = al; k.textBaseline = 'middle'; k.fillStyle = c; k.fillText(s, x, y, mx); }; T(this.titul, o + 1, t * 0.52, mal ? 13 : 18, '#7a2f4a', 'left', w - 2 * o - (this.pod ? 74 : 0)); if (this.pod) T(this.pod, w - o - 1, t * 0.52, mal ? 12 : 15, '#24427c', 'right', 72);
    const X = (i: number) => o + (i % 8) * q, Y = (i: number) => t + (7 - (i >> 3)) * q, S = (i: number): P2 => [X(i) + q / 2, Y(i) + q / 2];
    k.save(); k.beginPath(); k.rect(o, t, B, B); k.clip(); k.fillStyle = '#fffdf4'; k.fillRect(o, t, B, B); for (let i = 0; i < 64; i++) if (((i >> 3) + i) % 2 === 0) { k.fillStyle = 'rgba(70,104,150,.2)'; k.fillRect(X(i), Y(i), q, q); } k.strokeStyle = 'rgba(60,90,140,.28)'; k.lineWidth = 0.8; for (let i = 0; i < 64; i++) if (((i >> 3) + i) % 2 === 0) for (let j = 1; j < 4; j++) { k.beginPath(); k.moveTo(X(i), Y(i) + (q * j) / 2); k.lineTo(X(i) + (q * j) / 2, Y(i)); k.stroke(); } k.restore();
    for (const i of Z.posl) { k.fillStyle = 'rgba(245,197,24,.3)'; k.fillRect(X(i), Y(i), q, q); } if (Z.sach >= 0) { k.fillStyle = 'rgba(216,38,43,.4)'; k.fillRect(X(Z.sach), Y(Z.sach), q, q); } if (Z.sel >= 0) { k.fillStyle = 'rgba(245,197,24,.7)'; k.fillRect(X(Z.sel), Y(Z.sel), q, q); }
    k.strokeStyle = '#24427c'; k.lineWidth = 1.6; k.strokeRect(o, t, B, B); for (let i = 0; i < 64; i++) { const e = this.d[i]; if (e) perom(k, e.f, e.b, ...S(i), q); }
    for (const i of Z.ide) { const [a, b] = S(i); k.beginPath(); k.arc(a, b, this.d[i] ? q * 0.44 : q * 0.15, 0, 7); if (this.d[i]) { k.strokeStyle = '#2f9a4a'; k.lineWidth = 2; k.stroke(); } else { k.fillStyle = '#2f9a4a'; k.fill(); } } for (const i of Z.nie) { const [a, b] = S(i), e = q * 0.15; k.strokeStyle = '#d8262b'; k.lineWidth = 2; k.beginPath(); k.moveTo(a - e, b - e); k.lineTo(a + e, b + e); k.moveTo(a + e, b - e); k.lineTo(a - e, b + e); k.stroke(); }
    if (Z.nad >= 0) { k.strokeStyle = '#f08a1c'; k.lineWidth = 2; k.strokeRect(X(Z.nad) + 1, Y(Z.nad) + 1, q - 2, q - 2); } if (Z.sip.length) sipka(k, S(Z.sip[0]), S(Z.sip[1]), q * 0.24, 'rgba(240,120,20,.85)'); if (Z.srd >= 0) srdce(k, ...S(Z.srd), q * 0.36, '#e8478a');
    if (!mal) { for (let i = 0; i < 8; i++) { T('abcdefgh'[i], o + (i + 0.5) * q, t + B + 8, 10, '#7a8aa8', 'center'); T(String(i + 1), o - 7, t + (7.5 - i) * q, 10, '#7a8aa8', 'center'); } const R = this.L.slice(-4); R.forEach((s, i) => { const y = t + B + 27 + i * 20, z = this.guma > 0 && i === R.length - 1; T(s, o, y, 15, '#24427c'); if (z) { k.fillStyle = 'rgba(251,247,234,.86)'; k.fillRect(o - 3, y - 10, (w - 2 * o + 6) * clamp((1 - this.guma) * 1.3), 20); } }); }
  }
}

/* ------------------------------------------------------------------ figúrky ------------------------------------------------------------------ */
/** človek alebo vec v úlohe figúrky */
export interface Postava {
  id: string; /** kto za ňu hovorí */ kto: string; /** menovka */ meno: string; h: Human | null; o: THREE.Object3D | null; f: Fig; b: boolean; /** pole, −1 = stojí bokom */ p: number; x: number; z: number; L: P2[]; v: number; r: number; /** ako stojí, keď nič nerobí */ mod: Mode; kl: { o: THREE.Object3D; off: () => void } | null; /** čo si nesie vedľa seba */ pri: THREE.Object3D | null; /** čo povie, keď naňho hráč ukáže; veta je zároveň nápoveda */ rec: Veta[][]; n: number; /** kam sa pozerá; null = podľa farby */ yaw: number | null; /** kde stojí, keď nehrá */ bok: P2 | null; /** má na hlave klobúk */ ma: boolean; /** do ďalšieho klopnutia kopýt */ n2?: number; /** koľký stojí v rade bokom; −1 = nestojí */ rad: number; /** práve si robí, čo chce scéna; doska ňou nehýbe */ mimo: boolean;
}
const VP = new THREE.Vector3(), LUC = new THREE.Raycaster(), NDC = new THREE.Vector2(), ZEM = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), BOD = new THREE.Vector3();

export class Doska {
  d: Dos = Array(64).fill(null); L = new Map<string, Postava>(); zap: Zapis; /** pole pod ukazovateľom a vybratá figúrka */ nad = -1; sel = -1; /** hráč je na ťahu */ hra = false; /** poradie nápovedy: volá sa tlačidlom H */ rada: (() => void) | null = null; /** kam skočí zaľúbený jazdec po uvažovanom ťahu */ private srdF: ((d: Dos) => Tah | null) | null = null; sip: number[] = []; posl: number[] = []; /** ukazovateľ na obrazovke */ mx = innerWidth / 2; my = innerHeight / 2; private klav = false; private kur = 12; private os = ''; private opak = 0; private klik = false; private vs: Tah[] = []; private ok: Tah[] = []; private z: { c: HTMLCanvasElement; t: THREE.CanvasTexture; M: THREE.Mesh; k: string }; private ruka: HTMLElement; private men: HTMLElement; private C = new THREE.Vector3(); private T = new THREE.Vector3(); private fov = 40; private kl = ''; /** výška podlahy plošiny, aby Dana bolo vidieť pri spodnom okraji */ vyskaD = 5; private cineF = (dt: number) => this.snimka(dt); zije = true; private hov = 0; /** práve niekto hovorí */ hovori = false; tanec: ReturnType<typeof par> | null = null; /** tí dvaja, ktorí tancujú, len čo stoja vedľa seba */ dvojica: [string, string] | null = null; /** figúrka, ktorú si hráč na dotyku iba obzerá */ private skus = -1; ticho = 0; /** ide sa rýchlejšie, keď hráč nechce čakať */ private krat = 1;
  constructor(private m: Run) {
    this.zap = new Zapis(m); const c = canvas(1024, 1024), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const M = new THREE.Mesh(new THREE.PlaneGeometry(POLE * 8, POLE * 8).rotateX(-PI / 2).rotateY(PI), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); M.renderOrder = 4; M.position.set(DO[0], town.height(DO[0], DO[1]) + 0.03, DO[1]); M.rotation.y = DO[2]; M.layers.enable(1); g.gfx.scene.add(M); this.z = { c, t, M, k: '' };
    const div = (k: string, h = '') => { const e = document.createElement('div'); e.className = k; e.innerHTML = h; document.getElementById('ui')!.before(e); return e; }; this.ruka = div('srukaS', '<svg viewBox="0 0 24 24"><path d="M4 2l15 11.2-6.6.9 3.8 6.9-3 1.6-3.8-7L4.6 20z" fill="#fffdf4" stroke="#1d2433" stroke-width="1.7" stroke-linejoin="round"/></svg>'); this.men = div('smenoS');
    const mys = (e: MouseEvent) => { if (!g.input.locked && !TCH && this.hra) { this.mx = e.clientX; this.my = e.clientY; this.klav = false; } }; addEventListener('mousemove', mys); g.input.touch.tuk = null; (g as any).doska = this; this.umiestni();
    m.clean(() => { this.zije = false; removeEventListener('mousemove', mys); this.ruka.remove(); this.men.remove(); g.gfx.scene.remove(M); M.geometry.dispose(); t.dispose(); (M.material as THREE.Material).dispose(); this.ovladanie(false); if ((g as any).doska === this) (g as any).doska = null; }); m.on('tick', (dt: number) => this.tik(dt));
  }
  /** zapne pohľad z plošiny a dotykové tlačidlá */
  pohlad(on = true) { const p = g.player; if (on) { p.lock = true; p.cine = this.cineF; this.umiestni(); } else if (p.cine === this.cineF) p.cine = null; this.ovladanie(on); this.zap.ukaz(on); }
  private ovladanie(on: boolean) { document.body.classList.toggle('sach', on); if (on) (g as any).kryt = 'sach'; else if ((g as any).kryt === 'sach') (g as any).kryt = null; if (!on) { this.ruka.style.display = this.men.style.display = 'none'; } }

  /* ---------- kamera ---------- */
  /** vzdialenosť a cieľ kamery, aby bola na každej obrazovke vidieť celá doska */
  private umiestni() {
    const A = innerWidth / innerHeight, n = innerWidth + 'x' + innerHeight; if (n === this.kl) return; this.kl = n; const vys = A < 1, u = vys ? 0.9 : 0.66, /* vpravo je na počítači zošit, na telefóne vľavo */ stredX = vys ? 0 : TCH ? 0.02 : -0.17, xm = vys ? 0.985 : TCH ? 0.62 : 0.72, y0 = vys ? -0.1 : -0.6, y1 = vys ? 0.72 : 0.8; this.fov = vys ? 48 : 40; const c = new THREE.PerspectiveCamera(this.fov, A, 0.1, 400), tg = Math.tan((this.fov * PI) / 360), Q: number[][] = [[7.0, 0, -7.0], [-7.0, 0, -7.0], [7.0, 0, 7.0], [-7.0, 0, 7.0], [5.6, 2.3, 5.6], [-5.6, 2.3, 5.6], [5.6, 2.3, -5.6], [-5.6, 2.3, -5.6]]; let lo = 6, hi = 70, tz = 0, D = 20;
    for (let i = 0; i < 20; i++) { D = (lo + hi) / 2; let a = 0, b = 0, e = 0; for (let j = 0; j < 7; j++) { c.position.set(0, D * Math.sin(u), tz - D * Math.cos(u)); c.lookAt(0, 0, tz); c.updateMatrixWorld(); a = 0; b = 9; e = -9; for (const q of Q) { VP.set(q[0], q[1], q[2]).project(c); a = Math.max(a, Math.abs(VP.x)); b = Math.min(b, VP.y); e = Math.max(e, VP.y); } tz -= (((y0 + y1) / 2 - (b + e) / 2) * D * tg) / Math.sin(u); } if (a < xm && e - b < y1 - y0) hi = D; else lo = D; }
    const cz = tz - D * Math.cos(u), cy = D * Math.sin(u), sx = stredX * D * tg * A, p = vDoske(sx, cz), l = vDoske(sx, tz), y = town.height(DO[0], DO[1]); this.C.set(p[0], y + cy, p[1]); this.T.set(l[0], y, l[1]); this.vyskaD = clamp(cy - (PLO - cz) * Math.tan(u + Math.atan((0.04 - y0) * tg)) - 1.85, 1.25, 5.4);
  }
  private snimka(dt: number) { this.umiestni(); const c = g.cam, a = (this.mx / innerWidth - 0.5) * (TCH ? 0 : 0.5); c.position.set(this.C.x + Math.cos(DO[2]) * -a, this.C.y, this.C.z + Math.sin(DO[2]) * a); c.fov = this.fov; c.up.set(0, 1, 0); c.updateProjectionMatrix(); c.lookAt(this.T); c.updateMatrixWorld(); g.gfx.fx.blur = 0; this.pohybR(dt); }

  /* ---------- ukazovateľ ---------- */
  private naObr(x: number, y: number, z: number): P2 { VP.set(x, y, z).project(g.cam); return [(VP.x * 0.5 + 0.5) * innerWidth, (0.5 - VP.y * 0.5) * innerHeight]; }
  private pohybR(dt: number) {
    const I = g.input, [lx, ly] = I.look(dt), q = I.touch.tuk; I.touch.tuk = null; const zap = this.hra && !g.freeze && !g.busy; this.ruka.style.display = zap && !TCH && !this.klav ? '' : 'none'; if (!zap) { this.men.style.display = 'none'; this.nad = -1; return; }
    if (!TCH && I.locked && Math.abs(lx) + Math.abs(ly) > 1e-4) { this.mx = clamp(this.mx + lx / 0.0023, 3, innerWidth - 6); this.my = clamp(this.my + (I.invY ? -ly : ly) / 0.0023, 3, innerHeight - 6); this.klav = false; } if (q) { this.mx = q.x; this.my = q.y; this.klav = false; this.klik = true; }
    const x = I.moveX(), y = I.moveY(), s = Math.max(Math.abs(x), Math.abs(y)) < 0.5 ? '' : Math.abs(x) >= Math.abs(y) ? (x > 0 ? 'p' : 'l') : y > 0 ? 'h' : 'd'; if (!s) this.os = ''; else if (s !== this.os || (this.opak -= dt) <= 0) { this.opak = s !== this.os ? 0.34 : 0.13; this.os = s; const f = this.klav ? this.kur : this.nad >= 0 ? this.nad : this.kur; this.kur = clamp((f % 8) + (s === 'p' ? 1 : s === 'l' ? -1 : 0), 0, 7) + clamp((f >> 3) + (s === 'h' ? 1 : s === 'd' ? -1 : 0), 0, 7) * 8; this.klav = true; g.snd.ui('tick'); }
    if (this.klav) { const b = stred(this.kur); [this.mx, this.my] = this.naObr(b[0], town.height(...b), b[1]); } this.ruka.style.transform = `translate(${this.mx}px,${this.my}px)`; const n = this.najdi(); this.nad = TCH && !this.klav ? this.skus : n; if (this.klik) this.nad = n;
    const k = this.nad >= 0 ? this.d[this.nad] : null, v = k ? this.L.get(k.id) : TCH && this.sel >= 0 && this.d[this.sel] ? this.L.get(this.d[this.sel]!.id) : null; if (!v) this.men.style.display = 'none'; else { const [a, b] = this.naObr(v.x, (v.h?.y ?? 0) + 2.75, v.z); this.men.style.display = ''; const t = `${v.meno} · ${DRUH[v.f]}`; if (this.men.textContent !== t) this.men.textContent = t; this.men.style.transform = `translate(${clamp(a, 80, innerWidth - 80)}px,${Math.max(20, b)}px) translate(-50%,-50%)`; }
  }
  /** pole, na ktoré sa ukazuje: raz podľa postavy, raz podľa zeme */
  private najdi() {
    if (this.klav) return this.kur; const z0 = this.zap.pole(this.mx, this.my); if (z0 >= 0) return z0; NDC.set((this.mx / innerWidth) * 2 - 1, 1 - (this.my / innerHeight) * 2); LUC.setFromCamera(NDC, g.cam); ZEM.constant = -town.height(DO[0], DO[1]) - 0.03; const z = LUC.ray.intersectPlane(ZEM, BOD) ? poleV(BOD.x, BOD.z) : -1; let t = -1, bd = 1;
    for (const q of this.L.values()) { if (q.p < 0) continue; const y = q.h?.y ?? town.height(q.x, q.z), a = this.naObr(q.x, y + 0.15, q.z), b = this.naObr(q.x, y + (q.h ? 2.25 * q.h.h : 1.5), q.z), r = Math.max(TCH ? 17 : 11, Math.abs(b[1] - a[1]) * 0.17), dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((this.mx - a[0]) * dx + (this.my - a[1]) * dy) / (dx * dx + dy * dy || 1)), e = Math.hypot(this.mx - a[0] - dx * u, this.my - a[1] - dy * u) / r; if (e < bd) { bd = e; t = q.p; } }
    if (this.sel >= 0) { const L = this.vs.filter((q) => q.z === this.sel); if (t >= 0 && L.some((q) => q.na === t)) return t; if (z >= 0 && L.some((q) => q.na === z)) return z; return t >= 0 ? t : z; } return t >= 0 && this.d[t]?.b ? t : z >= 0 && this.d[z]?.b ? z : t >= 0 ? t : z;
  }
  private klikol() { const I = g.input, k = this.klik; this.klik = false; return k || I.hit('KeyE', 'P0', 'P2', 'Space', 'Enter') || (!TCH && I.click(0)); }

  /* ---------- reči ---------- */
  /** hovorí vždy len jeden: novší blok preruší starší; vráti sa, keď blok dohovorí */
  async rec(L: Veta[], skok = false) { const n = ++this.hov; this.hovori = true; g.snd.hush(); for (const [w, s] of L) { const h = this.m.who(w).h, l = g.snd.len(s, h, w), t = l ? l + 0.3 : 1.5 + s.length * 0.062; void this.m.say(w, s, { tu: true, nowait: true }); let e = 0; await this.m.until((dt) => { e += dt; this.ticho = 0; if (n !== this.hov) return true; if (skok && e > 0.35 && !g.busy && (this.klikol() || g.input.raw('Enter', 'NumpadEnter'))) { g.snd.hush(); return true; } return e >= t + 0.1; }); if (n !== this.hov) return; } this.hovori = false; }
  /** čo povie figúrka, na ktorú hráč ukázal */
  prianie(id: string) { const q = this.L.get(id); if (!q || !q.rec.length) return; this.rec(q.rec[q.n++ % q.rec.length]).catch(() => {}); }

  /* ---------- postavy ---------- */
  pridaj(id: string, o: Partial<Postava> & { f: Fig; b: boolean }): Postava { this.L.get(id)?.kl?.off(); const q: Postava = { id, kto: id, meno: id, h: null, o: null, p: -1, x: 0, z: 0, L: [], v: 2.6, r: 0, mod: 'idle', kl: null, pri: null, rec: [], n: 0, yaw: null, bok: null, ma: true, rad: -1, mimo: false, ...o }; if (q.h) { q.x = q.h.x; q.z = q.h.z; q.h.ai.kind = 'free'; q.h.ai.mute = true; q.h.lookAt = null; } this.L.set(id, q); if (q.h && q.ma) this.klobuk(q, q.f); return q; }
  /** nasadí klobúk; false = holá hlava */
  klobuk(q: Postava, f: Fig, on = true) { q.kl?.off(); q.kl = null; q.f = f; q.ma = on; if (q.h && on) { const o = klobuk(f, q.b); o.traverse((e) => { e.castShadow = true; }); q.kl = naHlavu(this.m, q.h, o); /* čiapka by z klobúka trčala */ const h = q.h, M = h.look.mask; if (M & (CIAP.CAP | CIAP.HAT)) { h.look.mask = (M & ~(CIAP.CAP | CIAP.HAT)) | CIAP.HAIR; this.m.clean(() => { h.look.mask = M; }); } } }
  private bokom(q: Postava): P2 { if (q.bok) return q.bok; if (q.rad < 0) { let i = 0; while ([...this.L.values()].some((e) => e !== q && e.b === q.b && e.rad === i)) i++; q.rad = i; } return vDoske(q.b ? 7.6 : -7.6, q.b ? -0.9 - q.rad * 1.0 : -6.4 + q.rad * 1.1); }
  /** postaví všetkých podľa pozície; hned = bez chôdze */
  async rozloz(d: Dos, hned = false) {
    this.tanecStop(); this.d = d.slice(); this.posl = []; this.sip = []; this.sel = -1; for (const q of this.L.values()) { const i = d.findIndex((k) => k?.id === q.id); if (q.mimo && i < 0) { q.p = -1; continue; } if (q.mimo) this.vrat(q); if (i >= 0 && d[i]!.f !== q.f) this.klobuk(q, d[i]!.f, q.ma); if (i >= 0) q.rad = -1; const c = i >= 0 ? stred(i) : this.bokom(q), od = q.p; q.p = i; q.yaw = null; if (hned) { q.L = []; [q.x, q.z] = c; if (q.h) { q.h.yaw = this.smer(q); q.h.set(q.mod); q.h.v = 0; } } else if (hypot2(q.x - c[0], q.z - c[1]) > 0.05) { q.L = od >= 0 && i >= 0 ? cesta(q.f, od, i) : [c]; q.v = clamp(hypot2(q.x - c[0], q.z - c[1]) / 2.2, 2.2, 5.5); } }
    if (!hned) await this.dosli(); this.skusTanec(); this.zap.d = this.d.slice();
  }
  /** každý hľadí na druhú stranu dosky, vybratý sa otočí k Danovi */
  private smer(q: Postava) { if (q.yaw !== null) return q.yaw; if (q.p < 0) { const [a, b] = naLok(q.x, q.z); return DO[2] + Math.atan2(-a, -b * 0.35); } if (q.p === this.sel) return DO[2] + PI; return DO[2] + (q.b ? 0 : PI); }
  dosli() { this.krat = 1; let t = 0; return this.m.until((dt) => { t += dt; if (t > 0.3 && !g.busy && this.klikol()) this.krat = 2.6; return ![...this.L.values()].some((q) => q.L.length); }); }
  /** postava sa po scéne vracia do hry z miesta, kde práve stojí */
  vrat(q: Postava) { if (!q.mimo) return; q.mimo = false; if (q.h) { q.x = q.h.x; q.z = q.h.z; q.h.ai.kind = 'free'; q.h.ai.mute = true; } }
  /** doska pustí postavu; hýbe ňou scéna */
  pusti(...ids: string[]) { for (const i of ids) { const q = this.L.get(i); if (q) { q.mimo = true; q.L = []; q.r = 0; if (q.h) q.h.lookAt = null; } } }
  private krok(q: Postava, dt: number) {
    if (q.mimo) { if (q.h && q.pri) this.kufor(q, q.h.x, q.h.z, q.h.yaw); return; } const h = q.h, tan = !!this.tanec && this.dvojica!.includes(q.id); if (q.L.length) { q.r = Math.min(q.v, q.r + dt * 9); let s = q.r * dt * this.krat, u = NaN; while (q.L.length && s > 1e-6) { const [x, z] = q.L[0], dx = x - q.x, dz = z - q.z, e = Math.hypot(dx, dz); if (e > 1e-3) u = Math.atan2(dx, dz); if (e <= s) { q.x = x; q.z = z; s -= e; q.L.shift(); } else { q.x += (dx / e) * s; q.z += (dz / e) * s; s = 0; } } if (h) { if (h.mode !== 'idle' && h.mode !== 'ride') h.set('idle'); if (!isNaN(u)) h.turn(u, dt, 13); h.v = q.r * this.krat; if (q.f === 'N' && q.ma && (q.n2 = (q.n2 ?? 0) - dt * this.krat) <= 0) { q.n2 = 0.27; g.snd.play('cvak', q.x, q.z, 0.35); } } if (!q.L.length) { q.r = 0; if (h) { h.v = 0; h.set(q.mod); } g.snd.play('step', q.x, q.z, 0.5); } } else if (h && !tan) { h.v = 0; h.turn(this.smer(q), dt, 6); }
    if (tan) { q.x = h!.x; q.z = h!.z; return; } const y = town.height(q.x, q.z); if (h) { h.x = q.x; h.z = q.z; h.y = y; } else if (q.o) q.o.position.set(q.x, y, q.z); if (q.pri) this.kufor(q, q.x, q.z, h ? h.yaw : DO[2]);
  }
  private kufor(q: Postava, x: number, z: number, c: number) { q.pri!.position.set(x - Math.cos(c) * 0.42 - Math.sin(c) * 0.18, town.height(x, z), z + Math.sin(c) * 0.42 - Math.cos(c) * 0.18); q.pri!.rotation.y = c; }
  /** kto stojí vedľa svojho tanečníka, ten tancuje */
  skusTanec() { if (!this.dvojica || this.tanec) return; const [a, b] = this.dvojica.map((i) => this.L.get(i)!), x = Math.abs((a.p % 8) - (b.p % 8)) + Math.abs((a.p >> 3) - (b.p >> 3)); if (a.p < 0 || b.p < 0 || x !== 1 || !a.h || !b.h) return; const A = stred(a.p), B = stred(b.p), C: P2 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; this.tanec = par(this.m, a.h, b.h, C, town.height(...C), { r: 0.3, v: 1.35 }); }
  tanecStop() { if (!this.tanec) return; this.tanec.on = false; this.tanec = null; for (const i of this.dvojica!) { const q = this.L.get(i)!; q.x = q.h!.x; q.z = q.h!.z; q.h!.set('idle'); if (q.p >= 0 && !q.L.length) { q.L = [stred(q.p)]; q.v = 1.6; } } }

  /* ---------- ťahy ---------- */
  /** hráč vyberie ťah bieleho; vola = kto čo odmietne, srdce = kam z lásky skočí súperov jazdec */
  async tah(o: { vola?: Vola; srdce?: (d: Dos) => Tah | null; odmietne?: (t: Tah, q: Postava) => void } = {}): Promise<Tah> {
    this.vs = tahy(this.d, true); this.ok = o.vola ? this.vs.filter((t) => o.vola!(this.d, t, this.d[t.z]!)) : this.vs; this.srdF = o.srdce ?? null; this.sel = this.skus = -1; this.klik = false; this.hra = true; this.ticho = 0; let V: Tah | null = null; if (!this.klav) this.kur = this.d.findIndex((k) => k?.b) ?? 12;
    try { await this.m.until((dt) => {
      if (g.freeze || g.busy) return false; this.ticho += dt; if (g.input.hit('KeyH', 'P1')) { this.rada?.(); return false; } if (!this.klikol()) return false; const i = this.nad; this.ticho = 0; if (i < 0) { this.sel = this.skus = -1; return false; } const k = this.d[i];
      if (this.sel >= 0 && !k?.b) { const T = this.ok.find((t) => t.z === this.sel && t.na === i); if (T) { /* na dotyku prvé ťuknutie ukáže, čo urobí jazdec, druhé potvrdí */ if (TCH && this.srdF && this.skus !== i) { this.skus = i; g.snd.ui('tick'); return false; } V = T; return true; } const N = this.vs.find((t) => t.z === this.sel && t.na === i); this.skus = -1; if (N) o.odmietne?.(N, this.L.get(this.d[this.sel]!.id)!); else { g.snd.ui('tick'); if (k) this.prianie(k.id); else this.sel = -1; } return false; }
      this.skus = -1; if (k?.b) { if (this.sel === i) this.sel = -1; else { this.sel = i; this.sip = this.sip[0] === i ? this.sip : []; g.snd.ui('click'); this.prianie(k.id); } } else if (k) this.prianie(k.id); else g.snd.ui('tick'); return false;
    }); } finally { this.hra = false; this.nad = this.skus = -1; } const T = V! as Tah; if (T.p) { const n = await g.hud.dialog('Klobúky', `${this.L.get(this.d[T.z]!.id)!.meno} je na konci dosky. Aký klobúk dostane?`, ['Klobúk dámy', 'Klobúk veže', 'Klobúk strelca', 'Klobúk jazdca']); T.p = (['Q', 'R', 'B', 'N'] as Fig[])[n] ?? 'Q'; if (this.m.dead) await this.m.wait(1); } this.sip = []; return T;
  }
  /** hráč ukáže na jednu postavu alebo pole; dobre rozhodne, či to je ono */
  async ukaz(dobre: (i: number) => boolean, zle: (i: number, q: Postava | null) => void) { this.vs = this.ok = []; this.srdF = null; this.sel = this.skus = -1; this.klik = false; this.hra = true; this.ticho = 0; let v = -1; try { await this.m.until((dt) => { if (g.freeze || g.busy) return false; this.ticho += dt; if (g.input.hit('KeyH', 'P1')) { this.rada?.(); return false; } if (!this.klikol()) return false; const i = this.nad; if (i < 0) return false; this.ticho = 0; if (dobre(i)) { v = i; return true; } const k = this.d[i]; zle(i, k ? this.L.get(k.id)! : null); return false; }); } finally { this.hra = false; this.nad = -1; } return v; }
  /** figúrka prejde na nové miesto, zajatá odíde bokom */
  async pohni(t: Tah) { const k = this.d[t.z]!, q = this.L.get(k.id)!, c = this.d[t.na]; this.sel = -1; this.posl = [t.z, t.na]; if (this.dvojica?.includes(k.id)) this.tanecStop(); if (c) { const e = this.L.get(c.id)!; if (this.dvojica?.includes(c.id)) this.tanecStop(); e.p = -1; e.L = [this.bokom(e)]; e.v = 3.6; } this.d = urob(this.d, t); this.zap.d = this.d.slice(); q.p = t.na; q.yaw = null; q.L = cesta(k.f, t.z, t.na); q.v = clamp(hypot2(q.x - q.L[q.L.length - 1][0], q.z - q.L[q.L.length - 1][1]) / 1.9, 2.4, 5.2); await this.m.until(() => !q.L.length); if (t.p) { this.klobuk(q, t.p); g.snd.play('cink', q.x, q.z, 0.8); } this.skusTanec(); }

  /* ---------- každú snímku ---------- */
  private tik(dt: number) {
    if (!this.zije) return; if ((g.freeze || !this.hra) && this.nad !== -2) { this.men.style.display = this.ruka.style.display = 'none'; this.nad = -2; } for (const q of this.L.values()) this.krok(q, dt); const T = this.sel >= 0 ? this.ok.filter((t) => t.z === this.sel) : [], ide = [...new Set(T.map((t) => t.na))], nie = this.sel >= 0 ? [...new Set(this.vs.filter((t) => t.z === this.sel && !ide.includes(t.na)).map((t) => t.na))] : []; let srd = -1; if (this.srdF && this.nad >= 0) { const t = T.find((q) => q.na === this.nad); if (t) srd = this.srdF(urob(this.d, t))?.na ?? -1; }
    const kc = kral(this.d, false), Z: Znak = { sel: this.sel, nad: this.nad, ide, nie, posl: this.posl, sip: this.sip, srd, sach: kc >= 0 && vSachu(this.d, false) ? kc : -1 }; this.zap.tik(dt, Z); const n = Object.values(Z).join('|'); (this.z.M.material as THREE.MeshBasicMaterial).color.setScalar(Math.min(1.15, 0.92 / Math.max(0.05, g.gfx.sky.exposure))); if (n !== this.z.k) { this.z.k = n; this.znacky(Z); }
  }
  private znacky(Z: Znak) { znacky(this.z.c.getContext('2d')!, Z, this.d); this.z.t.needsUpdate = true; }
}
/** vyznačí na plátne 1024 × 1024, čo je vybraté, kam sa dá ísť a čo radí šípka */
export function znacky(k: CanvasRenderingContext2D, Z: Znak, d: Dos) {
    const q = 128, X = (i: number) => (i % 8) * q, Y = (i: number) => (7 - (i >> 3)) * q, S = (i: number): P2 => [X(i) + 64, Y(i) + 64]; k.clearRect(0, 0, 1024, 1024); for (const i of Z.posl) { k.fillStyle = 'rgba(245,197,24,.3)'; k.fillRect(X(i), Y(i), q, q); } if (Z.sach >= 0) { k.fillStyle = 'rgba(225,40,40,.55)'; k.fillRect(X(Z.sach), Y(Z.sach), q, q); }
    if (Z.sel >= 0) { k.fillStyle = 'rgba(245,197,24,.62)'; k.fillRect(X(Z.sel), Y(Z.sel), q, q); k.strokeStyle = '#fff3c0'; k.lineWidth = 9; k.strokeRect(X(Z.sel) + 5, Y(Z.sel) + 5, q - 10, q - 10); } for (const i of Z.ide) { const [a, b] = S(i); k.fillStyle = 'rgba(70,214,110,.26)'; k.fillRect(X(i), Y(i), q, q); k.beginPath(); k.arc(a, b, d[i] ? 52 : 26, 0, 7); if (d[i]) { k.strokeStyle = '#46d66e'; k.lineWidth = 13; k.stroke(); } else { k.fillStyle = '#46d66e'; k.fill(); k.strokeStyle = '#eafff0'; k.lineWidth = 5; k.stroke(); } }
    for (const i of Z.nie) { const [a, b] = S(i); k.fillStyle = 'rgba(224,60,50,.2)'; k.fillRect(X(i), Y(i), q, q); k.strokeStyle = '#ff5a48'; k.lineWidth = 13; k.lineCap = 'round'; k.beginPath(); k.moveTo(a - 24, b - 24); k.lineTo(a + 24, b + 24); k.moveTo(a + 24, b - 24); k.lineTo(a - 24, b + 24); k.stroke(); }
    if (Z.nad >= 0) { k.strokeStyle = '#ffffff'; k.lineWidth = 8; k.strokeRect(X(Z.nad) + 7, Y(Z.nad) + 7, q - 14, q - 14); } if (Z.sip.length) sipka(k, S(Z.sip[0]), S(Z.sip[1]), 34, 'rgba(255,140,30,.92)'); if (Z.srd >= 0) srdce(k, ...S(Z.srd), 46, '#ff4f96');
}
