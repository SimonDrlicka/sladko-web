import * as THREE from 'three';
import { g } from '../game/ctx';
import { geo } from '../game/items';
import { town } from '../core/data';
import { canvas } from '../core/assets';
import { P as MA } from '../actors/body';
import type { Run } from './core';
import { CAST, actor } from './ai';
import { C, H, Svetlo, X, mat } from './galset';
import { dress } from './side';
import { sadni } from './ser1';
import { vMiest } from './veca';
import { DRUH, znacky, type Veta, type Znak } from './vecdoska';
import { STOLIK } from './vecset3';
import { DVA, JEDEN } from './veculohy';
import { kral, mat1, mat2, rozostav, stav, tahy, urob, vSachu, type Dos, type Fig, type Tah } from './vecasach';
import { TCH } from '../ui/touch';
import { clamp, hypot2, lerp, smooth } from '../core/util';

/** Úloha na dnes: Ondrej pri betónovom stolíku každý deň rozostaví jednu pozíciu z partií, ktoré s Lanom odkričali cez rieku. */
type P2 = [number, number]; type V3 = [number, number, number];
const PI = Math.PI, P = () => g.player, OND = 'ondrej', vyber = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
/** stolík pred kultúrnym domom: stred a smer, ktorým hrá biely */
export const STOL: [number, number, number, number] = [18605.4, 4000.2, 0.72, 0];
/** strana poľa a výška dosky nad zemou */
const Q = 0.07, VYS = 0.7915;
const svet = (x: number, z: number): P2 => vMiest(STOL, x, z), lok = (i: number): P2 => [(3.5 - (i % 8)) * Q, ((i >> 3) - 3.5) * Q];
/** bod v osiach stolíka a vo výške nad zemou: +z je smer bieleho, +x jeho ľavá ruka */
const kd = (x: number, y: number, z: number): V3 => { const q = svet(x, z); return [q[0], town.height(STOL[0], STOL[1]) + y, q[1]]; };

/* ------------------------------------------------------------------ čo sa pri stolíku hovorí ------------------------------------------------------------------ */
export const PONUKA = ['Dnešná pozícia je na stole. Ja hrám za Lana, ty za mňa.', 'Sadni si. Dnes som ju staval opatrne, nič nekvapká.', 'Úloha na dnes čaká. Lano ju prehral a dodnes tvrdí, že nie.'];
export const RYCHLA: Veta[] = [[OND, 'Jeden ťah. Na to sa ani nesadá, ale keď už sedíš.'], [OND, 'Toto je rýchla oprava. Jeden ťah a hotovo.'], [OND, 'Pozri sa, kam kráľ ešte môže. A tam mu zavri.'], [OND, 'Lano ju prehral, kým mu stydla káva. Jeden ťah.']];
export const SPRAVNE: Veta[] = [[OND, 'Presne. Odteraz je každý jeho ťah zlý.'], [OND, 'Dobre. Počuješ, ako prestalo kvapkať?'], [OND, 'Na toto som prišiel až na druhý deň.'], [OND, 'Tak. A teraz to už len dotiahni.']];
export const VEDLA: Veta[] = [[OND, 'Na to ti ujdem sem. A ešte si aj zamávam.'], [OND, 'Pekný ťah. Mat to nie je, ale pekný.'], [OND, 'Skoro. Keby sa hralo na skoro, mám päť pohárov.'], [OND, 'Kráľ našiel škáru. Voda a kráľ si vždy nájdu škáru.'], [OND, 'Takto to neutesníš. Skús z druhej strany.'], [OND, 'Na toto by Lano kričal od radosti až do rána.']];
export const DRUHY: Veta[] = [[OND, 'Prvý ťah bol správny. Druhý sa ponáhľal.'], [OND, 'Šach možno. Mat nie. Vráť to o jeden.'], [OND, 'Už si ho mal. Ruka bola rýchlejšia než hlava.']];
export const PAT: Veta[] = [[OND, 'Pat. Nemá kam a nič mu nehrozí. Lanova obľúbená.'], [OND, 'Pat. Tým sa u nás končí každá druhá partia. A každá svadba.']];
export const RADA: Veta[][] = [[[OND, 'Pozeraj na túto. Tá dnes ešte nič neurobila.']], [[OND, 'Táto figúrka nudou až praská. Zamestnaj ju.']], [[OND, 'Sem s ňou. Ale nehovor Lanovi, že som radil.']], [[OND, 'Tadiaľto. Poradil by som to aj jemu, keby počul.']]];
export const MATY: Veta[][] = [
  [[OND, 'Mat. Idem to zakričať Lanovi.'], ['lano', 'Čo? Pat? Beriem!']],
  [[OND, 'Mat! Počuješ, Lano?'], ['lano', 'Nepočujem! A pre istotu nesúhlasím!']],
  [[OND, 'Čistá robota. Nikde ani kvapka.'], ['dano', 'To bola sekunda.'], [OND, 'Sekunda. Mne trvala od stredy.']],
  [[OND, 'Matej nad ňou sedel dva večery. Nehovor mu to.'], ['dano', 'A vyriešil ju?'], [OND, 'Zjedol mi pri nej všetky orechy.']],
  [[OND, 'Mat. Kráľ si ľahol a kladivo netreba.'], ['lano', 'Ten tam ležal už predtým! Vidím ho!']],
  [[OND, 'Zapíšem to do zošita. Kukátková mi jeden nechala.'], ['dano', 'Čo v ňom bolo?'], [OND, 'Všetky moje ťahy za deväť rokov. Aj s hodinou.']],
];
/** čo povie, keď je dnešná úloha hotová */
export const ZAJTRA = ['Dnešnú už máš. Príď zajtra, šach sa nemá hltať.', 'Na dnes stačilo. Zajtra bude nová, Lano už na nej kričí.', 'Hotovo je hotovo. Zajtra ti nachystám takú, že si sadneš.'];

/* ------------------------------------------------------------------ drevené figúrky ------------------------------------------------------------------ */
/** figúrky sú nižšie než v skutočnosti, aby nezakrývali pole za sebou */ const NIZ = 0.84, VYSKA: Record<Fig, number> = { P: 0.98 * NIZ, R: 1.12 * NIZ, N: 1.42 * NIZ, B: 1.55 * NIZ, Q: 1.72 * NIZ, K: 2.02 * NIZ };
const TVAR = new Map<string, THREE.BufferGeometry>();
/** figúrka vysústružená z dreva, spodok v nule; rozmery sú v stranách poľa */
function tvar(f: Fig, b: boolean) {
  const kl = f + (b ? 1 : 0), ma = TVAR.get(kl); if (ma) return ma; const c = b ? 0xffd28a : 0x33200f, c2 = b ? 0xa86a2c : 0x7a5632, S = (r: number, n = 12) => new THREE.SphereGeometry(r, n, 9), O = (...L: number[][]) => new THREE.LatheGeometry(L.map(([r, y]) => new THREE.Vector2(r, y)), 22), D: any[] = [];
  if (f === 'P') D.push([O([0, 0], [0.3, 0], [0.31, 0.07], [0.25, 0.14], [0.14, 0.28], [0.105, 0.5], [0.2, 0.55], [0.2, 0.59], [0.1, 0.62], [0, 0.62]), c], [S(0.185), c, 0, 0.79, 0]);
  if (f === 'R') { D.push([O([0, 0], [0.34, 0], [0.35, 0.09], [0.28, 0.17], [0.2, 0.34], [0.185, 0.78], [0.28, 0.86], [0.28, 0.98], [0.19, 0.98], [0.19, 0.92], [0, 0.92]), c]); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; D.push([X(0.13, 0.14, 0.09), c, Math.sin(a) * 0.235, 1.04, Math.cos(a) * 0.235, 0, a, 0]); } }
  if (f === 'B') D.push([O([0, 0], [0.32, 0], [0.33, 0.09], [0.26, 0.17], [0.14, 0.38], [0.115, 0.78], [0.23, 0.84], [0.23, 0.88], [0.12, 0.92], [0.2, 1.08], [0.19, 1.24], [0.1, 1.4], [0, 1.44]), c], [S(0.06, 8), c, 0, 1.48, 0], [X(0.05, 0.3, 0.2), c2, 0, 1.24, -0.15, -0.6, 0, 0]);
  if (f === 'Q') { D.push([O([0, 0], [0.36, 0], [0.37, 0.09], [0.29, 0.18], [0.16, 0.42], [0.125, 1.0], [0.26, 1.07], [0.26, 1.12], [0.14, 1.17], [0.29, 1.5], [0.2, 1.46], [0.1, 1.53], [0, 1.54]), c], [S(0.075, 9), c2, 0, 1.6, 0]); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; D.push([S(0.048, 7), c, Math.sin(a) * 0.27, 1.52, Math.cos(a) * 0.27]); } }
  if (f === 'K') D.push([O([0, 0], [0.37, 0], [0.38, 0.09], [0.3, 0.18], [0.17, 0.42], [0.135, 1.08], [0.28, 1.15], [0.28, 1.2], [0.15, 1.25], [0.27, 1.6], [0.1, 1.7], [0, 1.71]), c], [X(0.085, 0.34, 0.085), c2, 0, 1.84, 0], [X(0.25, 0.085, 0.085), c2, 0, 1.87, 0]);
  if (f === 'N') { const s = new THREE.Shape(); ([[-0.2, 0.16], [-0.18, 0.4], [-0.04, 0.64], [-0.09, 0.74], [-0.25, 0.7], [-0.36, 0.76], [-0.4, 0.88], [-0.28, 1.03], [-0.16, 1.18], [-0.1, 1.36], [0, 1.23], [0.14, 1.1], [0.24, 0.86], [0.26, 0.5], [0.22, 0.16]] as P2[]).forEach((q, i) => (i ? s.lineTo(...q) : s.moveTo(...q))); D.push([O([0, 0], [0.33, 0], [0.34, 0.09], [0.28, 0.17], [0, 0.18]), c], [new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, 0, -0.08), c], [X(0.07, 0.62, 0.1), c2, 0.21, 0.88, 0, 0, 0, 0.28]); for (const z of [-1, 1]) D.push([S(0.032, 7), c2, -0.17, 1.0, 0.14 * z]); }
  const o = geo(...D).scale(Q, Q * NIZ, Q); TVAR.set(kl, o); return o;
}
/** drevená doska s písmenami a číslami po obvode */
function doska() {
  const N = 1240, o = 60, q = 140, c = canvas(N, N), k = c.getContext('2d')!, R = Math.random, leto = (x: number, y: number, w: number, h: number, f: string, l: string, zv: boolean) => { k.save(); k.beginPath(); k.rect(x, y, w, h); k.clip(); k.fillStyle = f; k.fillRect(x, y, w, h); k.strokeStyle = l; for (let i = 0; i < 15; i++) { const u = R() * (zv ? w : h), v = (R() - 0.5) * 26; k.globalAlpha = 0.1 + R() * 0.24; k.lineWidth = 0.8 + R() * 2.6; k.beginPath(); if (zv) { k.moveTo(x + u, y); k.bezierCurveTo(x + u + v, y + h / 3, x + u - v, y + (h * 2) / 3, x + u, y + h); } else { k.moveTo(x, y + u); k.bezierCurveTo(x + w / 3, y + u + v, x + (w * 2) / 3, y + u - v, x + w, y + u); } k.stroke(); } k.restore(); };
  leto(0, 0, N, N, '#4d2c16', '#1f0f06', false); for (let i = 0; i < 64; i++) { const s = i % 8, r = 7 - (i >> 3), sv = (s + r) % 2 === 0; leto(o + s * q, o + r * q, q, q, sv ? '#d9b27c' : '#8d5b34', sv ? '#9a6a38' : '#4a2812', (s * 3 + r) % 2 === 0); } k.strokeStyle = '#2a160a'; k.lineWidth = 5; k.strokeRect(o - 2, o - 2, q * 8 + 4, q * 8 + 4);
  k.fillStyle = '#e9cf9c'; k.font = '700 38px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; for (let i = 0; i < 8; i++) for (const y of [o / 2, N - o / 2]) { k.fillText('abcdefgh'[i], o + (i + 0.5) * q, y + 1); k.fillText(String(8 - i), y, o + (i + 0.5) * q); } return { c, s: (N / q) * Q };
}
let tienT: THREE.CanvasTexture | null = null; const tien = () => { if (!tienT) { const c = canvas(64, 64), k = c.getContext('2d')!, r = k.createRadialGradient(32, 32, 6, 32, 32, 31); r.addColorStop(0, 'rgba(12,6,2,.62)'); r.addColorStop(0.55, 'rgba(12,6,2,.3)'); r.addColorStop(1, 'rgba(12,6,2,0)'); k.fillStyle = r; k.fillRect(0, 0, 64, 64); tienT = new THREE.CanvasTexture(c); } return tienT; };

/* ------------------------------------------------------------------ hra na stolíku ------------------------------------------------------------------ */
interface Kusok { f: Fig; b: boolean; o: THREE.Group; M: THREE.Mesh; t: THREE.Mesh; x: number; z: number; /** kam sa práve nesie */ c: { a: P2; b: P2; t: number; T: number; h: number } | null; /** pole, −1 = stojí vedľa dosky */ p: number; /** ako veľmi leží */ pad: number }
const VP = new THREE.Vector3(), LUC = new THREE.Raycaster(), NDC = new THREE.Vector2(), ZEM = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), BOD = new THREE.Vector3();
class Stol {
  d: Dos = Array(64).fill(null); /** hráč je na ťahu */ hra = false; sel = -1; sip: number[] = []; rada: (() => void) | null = null; private nad = -1; private posl: number[] = []; private L = new Map<string, Kusok>(); private G = new THREE.Group(); private ma = mat(0.38, 0.02); private tm = new THREE.MeshBasicMaterial({ map: tien(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); private z: { k: CanvasRenderingContext2D; t: THREE.CanvasTexture; M: THREE.Mesh; n: string }; private ruka: HTMLElement; private men: HTMLElement; private mx = innerWidth / 2; private my = innerHeight / 2; private klav = false; private kur = 12; private os = ''; private opak = 0; private klik = false; private vs: Tah[] = []; private C = new THREE.Vector3(); private T = new THREE.Vector3(); private fov = 34; private kl = ''; private cineF = (dt: number) => this.snimka(dt);
  constructor(private m: Run) {
    const D = doska(), t = new THREE.CanvasTexture(D.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const rov = (s: number, M: THREE.Material, y: number, r: number) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-H).rotateY(PI), M); o.position.y = y; o.renderOrder = r; this.G.add(o); return o; }; this.G.add(new THREE.Mesh(geo([X(D.s + 0.012, 0.031, D.s + 0.012), 0x3a2010, 0, VYS - 0.0165, 0]), this.ma)); const B = rov(D.s, new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), VYS, 0);
    const c = canvas(1024, 1024), zt = new THREE.CanvasTexture(c); zt.colorSpace = THREE.SRGBColorSpace; zt.anisotropy = 8; this.z = { k: c.getContext('2d')!, t: zt, M: rov(Q * 8, new THREE.MeshBasicMaterial({ map: zt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), VYS + 0.0006, 2), n: '' }; this.G.position.set(STOL[0], town.height(STOL[0], STOL[1]), STOL[1]); this.G.rotation.y = STOL[2]; this.G.traverse((o) => { o.receiveShadow = true; o.layers.enable(1); }); g.gfx.scene.add(this.G); const sada = STOLIK.sada; if (sada) sada.visible = false;
    const div = (k: string, h = '') => { const e = document.createElement('div'); e.className = k; e.innerHTML = h; document.getElementById('ui')!.before(e); return e; }; this.ruka = div('srukaS', '<svg viewBox="0 0 24 24"><path d="M4 2l15 11.2-6.6.9 3.8 6.9-3 1.6-3.8-7L4.6 20z" fill="#fffdf4" stroke="#1d2433" stroke-width="1.7" stroke-linejoin="round"/></svg>'); this.men = div('smenoS'); this.ruka.style.display = this.men.style.display = 'none';
    const mys = (e: MouseEvent) => { if (!g.input.locked && !TCH && this.hra) { this.mx = e.clientX; this.my = e.clientY; this.klav = false; } }; addEventListener('mousemove', mys); g.input.touch.tuk = null; (g as any).stol = this;
    m.clean(() => { removeEventListener('mousemove', mys); this.ruka.remove(); this.men.remove(); g.gfx.scene.remove(this.G); for (const o of [B, this.z.M]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } t.dispose(); zt.dispose(); this.ma.dispose(); this.tm.dispose(); if (sada) sada.visible = true; this.pohlad(false); if ((g as any).stol === this) (g as any).stol = null; }); m.on('tick', (dt: number) => this.tik(dt));
  }
  pohlad(on = true) { const p = P(); if (on) { p.lock = true; p.cine = this.cineF; } else if (p.cine === this.cineF) p.cine = null; for (const q of ['sach', 'uloha']) document.body.classList.toggle(q, on); if (on) (g as any).kryt = 'uloha'; else if ((g as any).kryt === 'uloha') (g as any).kryt = null; if (!on) this.ruka.style.display = this.men.style.display = 'none'; }

  /* ---------- figúrky ---------- */
  private zmen(q: Kusok, f: Fig) { q.f = f; q.M.geometry = tvar(f, q.b); }
  private daj(id: string, f: Fig, b: boolean): Kusok { const o = new THREE.Group(), M = new THREE.Mesh(tvar(f, b), this.ma), t = new THREE.Mesh(new THREE.PlaneGeometry(Q * 1.02, Q * 1.02).rotateX(-H), this.tm); M.castShadow = M.receiveShadow = true; /* jazdec sa díva bokom, aby bolo vidieť hlavu */ M.rotation.y = b ? PI - 0.5 : PI + 0.5; if (f !== 'N') M.rotation.y = b ? PI : 0; t.renderOrder = 1; o.add(M, t); o.traverse((e) => e.layers.enable(1)); this.G.add(o); const q: Kusok = { f, b, o, M, t, x: 0, z: 0, c: null, p: -1, pad: 0 }; this.L.set(id, q); return q; }
  /** miesto vedľa dosky pre vyhodené figúrky */
  private bokom(b: boolean): P2 { const n = [...this.L.values()].filter((q) => q.p < 0 && q.b === b).length - 1; return [(b ? 1 : -1) * 0.363, (b ? -1 : 1) * (0.26 - (n % 8) * 0.066)]; }
  /** postaví figúrky podľa pozície; hned = bez prenášania */
  async rozloz(d: Dos, hned = false) {
    this.d = d.slice(); this.sel = -1; this.sip = []; this.posl = []; const J = new Set<string>(); d.forEach((k, i) => { if (!k) return; J.add(k.id); const q = this.L.get(k.id) ?? this.daj(k.id, k.f, k.b); if (q.f !== k.f) this.zmen(q, k.f); q.pad = 0; const c = lok(i); if (hned) { [q.x, q.z] = c; q.c = null; } else if (hypot2(q.x - c[0], q.z - c[1]) > 1e-3) this.nes(q, c, 0.34); q.p = i; }); for (const [id, q] of this.L) if (!J.has(id)) { this.G.remove(q.o); this.L.delete(id); } if (!hned) await this.dosli();
  }
  private nes(q: Kusok, b: P2, T: number, h = 0.05) { q.c = { a: [q.x, q.z], b, t: 0, T, h }; }
  private dosli() { return this.m.until(() => ![...this.L.values()].some((q) => q.c)); }
  /** prenesie figúrku; vyhodená odíde vedľa dosky */
  async pohni(t: Tah) { const k = this.d[t.z]!, q = this.L.get(k.id)!, v = this.d[t.na], a = lok(t.z), b = lok(t.na); this.sel = -1; this.sip = []; this.posl = [t.z, t.na]; if (v) { const e = this.L.get(v.id)!; e.p = -1; this.nes(e, this.bokom(e.b), 0.5, 0.13); } this.d = urob(this.d, t); q.p = t.na; this.nes(q, b, clamp(hypot2(a[0] - b[0], a[1] - b[1]) / 0.75, 0.32, 0.72), k.f === 'N' ? 0.14 : 0.075); await this.dosli(); if (t.p) { this.zmen(q, t.p); g.snd.play('cink', STOL[0], STOL[1], 0.7); } }
  /** porazený kráľ si ľahne */
  async padni() { const q = this.L.get(this.d[kral(this.d, false)]!.id)!; let t = 0; await this.m.until((dt) => { t += dt; q.pad = Math.min(1, (t / 0.42) ** 2); return t > 0.42; }); g.snd.play('wood', STOL[0], STOL[1], 1); }
  private krok(q: Kusok, dt: number) {
    let y = 0; if (q.c) { const c = q.c; c.t = Math.min(c.T, c.t + dt); const u = smooth(0, 1, c.t / c.T); q.x = lerp(c.a[0], c.b[0], u); q.z = lerp(c.a[1], c.b[1], u); y = Math.sin((PI * c.t) / c.T) * c.h; if (c.t >= c.T) { q.c = null; g.snd.play('wood', STOL[0], STOL[1], 0.55); } }
    q.o.position.set(q.x, VYS + (Math.abs(q.x) > 0.33 ? -0.031 : 0), q.z); q.M.position.set(q.pad * 0.3 * Q, y + q.pad * 0.34 * Q, 0); q.M.rotation.z = -q.pad * H; q.t.scale.setScalar(1 + y * 5 + q.pad * 0.6); q.t.position.set(q.pad * Q, 0.0011, 0);
  }

  /* ---------- kamera ---------- */
  private umiestni() {
    const A = innerWidth / innerHeight, n = innerWidth + 'x' + innerHeight; if (n === this.kl) return; this.kl = n; const vys = A < 1, u = vys ? 1.2 : 1.17, xm = vys ? 0.96 : 0.9, y0 = vys ? -0.22 : -0.68, y1 = vys ? 0.66 : 0.84, stredX = !vys && TCH ? -0.14 : 0, B = 0.33; this.fov = vys ? 42 : 34; const c = new THREE.PerspectiveCamera(this.fov, A, 0.05, 50), tg = Math.tan((this.fov * PI) / 360), K = [[B, 0, -B], [-B, 0, -B], [B, 0, B], [-B, 0, B], [B - 0.04, 0.12, B - 0.04], [0.04 - B, 0.12, B - 0.04]]; let lo = 0.4, hi = 5, tz = 0, D = 1;
    for (let i = 0; i < 20; i++) { D = (lo + hi) / 2; let a = 0, b = 0, e = 0; for (let j = 0; j < 7; j++) { c.position.set(0, D * Math.sin(u), tz - D * Math.cos(u)); c.lookAt(0, 0, tz); c.updateMatrixWorld(); a = 0; b = 9; e = -9; for (const q of K) { VP.set(q[0], q[1], q[2]).project(c); a = Math.max(a, Math.abs(VP.x)); b = Math.min(b, VP.y); e = Math.max(e, VP.y); } tz -= (((y0 + y1) / 2 - (b + e) / 2) * D * tg) / Math.sin(u); } if (a < xm && e - b < y1 - y0) hi = D; else lo = D; }
    const sx = stredX * D * tg * A; this.C.set(...kd(sx, VYS + D * Math.sin(u), tz - D * Math.cos(u))); this.T.set(...kd(sx, VYS, tz));
  }
  private snimka(dt: number) { this.umiestni(); const c = g.cam, a = (this.mx / innerWidth - 0.5) * (TCH ? 0 : 0.05); c.position.set(this.C.x - Math.cos(STOL[2]) * a, this.C.y, this.C.z + Math.sin(STOL[2]) * a); c.fov = this.fov; c.up.set(0, 1, 0); c.updateProjectionMatrix(); c.lookAt(this.T); c.updateMatrixWorld(); g.gfx.fx.blur = 0; this.pohybR(dt); }

  /* ---------- ukazovateľ ---------- */
  private naObr(x: number, y: number, z: number): P2 { VP.set(...kd(x, y, z)).project(g.cam); return [(VP.x * 0.5 + 0.5) * innerWidth, (0.5 - VP.y * 0.5) * innerHeight]; }
  private pohybR(dt: number) {
    const I = g.input, [lx, ly] = I.look(dt), q = I.touch.tuk; I.touch.tuk = null; const zap = this.hra && !g.freeze && !g.busy; this.ruka.style.display = zap && !TCH && !this.klav ? '' : 'none'; if (!zap) { this.men.style.display = 'none'; this.nad = -1; return; }
    if (!TCH && I.locked && Math.abs(lx) + Math.abs(ly) > 1e-4) { this.mx = clamp(this.mx + lx / 0.0023, 3, innerWidth - 6); this.my = clamp(this.my + (I.invY ? -ly : ly) / 0.0023, 3, innerHeight - 6); this.klav = false; } if (q) { this.mx = q.x; this.my = q.y; this.klav = false; this.klik = true; }
    const x = I.moveX(), y = I.moveY(), s = Math.max(Math.abs(x), Math.abs(y)) < 0.5 ? '' : Math.abs(x) >= Math.abs(y) ? (x > 0 ? 'p' : 'l') : y > 0 ? 'h' : 'd'; if (!s) this.os = ''; else if (s !== this.os || (this.opak -= dt) <= 0) { this.opak = s !== this.os ? 0.34 : 0.13; this.os = s; const f = this.klav ? this.kur : this.nad >= 0 ? this.nad : this.kur; this.kur = clamp((f % 8) + (s === 'p' ? 1 : s === 'l' ? -1 : 0), 0, 7) + clamp((f >> 3) + (s === 'h' ? 1 : s === 'd' ? -1 : 0), 0, 7) * 8; this.klav = true; g.snd.ui('tick'); }
    if (this.klav) { const b = lok(this.kur); [this.mx, this.my] = this.naObr(b[0], VYS, b[1]); } this.ruka.style.transform = `translate(${this.mx}px,${this.my}px)`; const n = this.najdi(); this.nad = TCH && !this.klav && !this.klik ? -1 : n; const i = this.nad >= 0 && this.d[this.nad] ? this.nad : TCH ? this.sel : -1, k = i >= 0 ? this.d[i] : null; if (!k) { this.men.style.display = 'none'; return; }
    const c = lok(i), [a, b] = this.naObr(c[0], VYS + (VYSKA[k.f] + 0.35) * Q, c[1]), t = `${k.b ? 'biely' : 'čierny'} ${DRUH[k.f]}`.replace(/^(biel|čiern)y (dáma|veža)/, '$1a $2'); this.men.style.display = ''; if (this.men.textContent !== t) this.men.textContent = t; this.men.style.transform = `translate(${clamp(a, 80, innerWidth - 80)}px,${Math.max(20, b)}px) translate(-50%,-50%)`;
  }
  /** pole, na ktoré sa ukazuje: raz podľa figúrky, raz podľa dosky */
  private najdi() {
    if (this.klav) return this.kur; NDC.set((this.mx / innerWidth) * 2 - 1, 1 - (this.my / innerHeight) * 2); LUC.setFromCamera(NDC, g.cam); ZEM.constant = -town.height(STOL[0], STOL[1]) - VYS; let z = -1; if (LUC.ray.intersectPlane(ZEM, BOD)) { const a = BOD.x - STOL[0], b = BOD.z - STOL[1], s = Math.sin(STOL[2]), c = Math.cos(STOL[2]), st = Math.floor(4 - (a * c - b * s) / Q), r = Math.floor((a * s + b * c) / Q + 4); if (st >= 0 && st < 8 && r >= 0 && r < 8) z = r * 8 + st; } let t = -1, bd = 1;
    for (const q of this.L.values()) { if (q.p < 0) continue; const a = this.naObr(q.x, VYS, q.z), b = this.naObr(q.x, VYS + VYSKA[q.f] * Q, q.z), r = Math.max(TCH ? 17 : 11, Math.abs(this.naObr(q.x + 0.3 * Q, VYS, q.z)[0] - a[0])), dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((this.mx - a[0]) * dx + (this.my - a[1]) * dy) / (dx * dx + dy * dy || 1)), e = Math.hypot(this.mx - a[0] - dx * u, this.my - a[1] - dy * u) / r; if (e < bd) { bd = e; t = q.p; } }
    if (this.sel >= 0) { const L = this.vs.filter((q) => q.z === this.sel); if (t >= 0 && L.some((q) => q.na === t)) return t; if (z >= 0 && L.some((q) => q.na === z)) return z; return t >= 0 ? t : z; } return t >= 0 && this.d[t]?.b ? t : z >= 0 && this.d[z]?.b ? z : t >= 0 ? t : z;
  }
  klikol() { const I = g.input, k = this.klik; this.klik = false; return k || I.hit('KeyE', 'P0', 'P2', 'Space', 'Enter') || (!TCH && I.click(0)); }
  /** hráč vyberie ťah bieleho; null = vstal od stola */
  async tah(): Promise<Tah | null> {
    this.vs = tahy(this.d, true); this.sel = -1; this.klik = false; this.hra = true; let V: Tah | null = null; if (!this.klav) this.kur = this.d.findIndex((k) => k?.b);
    try { await this.m.until(() => {
      if (g.freeze || g.busy) return false; const I = g.input; if (I.hit('KeyF', 'P3')) return true; if (I.hit('KeyH', 'P1')) { this.rada?.(); return false; } if (!this.klikol()) return false; const i = this.nad; if (i < 0) { this.sel = -1; return false; }
      if (this.sel >= 0) { const T = this.vs.find((t) => t.z === this.sel && t.na === i); if (T) { V = { ...T }; return true; } } if (this.d[i]?.b && this.sel !== i) { this.sel = i; if (this.sip[0] !== i) this.sip = []; g.snd.ui('click'); } else { this.sel = -1; g.snd.ui('tick'); } return false;
    }); } finally { this.hra = false; this.nad = -1; } const T = V as Tah | null; if (T?.p) { const n = await g.hud.dialog(CAST.ondrej.n, 'Pešiak je na konci dosky. Čo z neho bude?', ['Dáma', 'Veža', 'Strelec', 'Jazdec']); T.p = (['Q', 'R', 'B', 'N'] as Fig[])[n] ?? 'Q'; if (this.m.dead) await this.m.wait(1); } return T;
  }
  private tik(dt: number) {
    for (const q of this.L.values()) this.krok(q, dt); if (g.freeze || !this.hra) this.ruka.style.display = this.men.style.display = 'none'; const kc = kral(this.d, false), Z: Znak = { sel: this.sel, nad: this.nad, ide: this.sel >= 0 ? [...new Set(this.vs.filter((t) => t.z === this.sel).map((t) => t.na))] : [], nie: [], posl: this.posl, sip: this.sip, srd: -1, sach: kc >= 0 && vSachu(this.d, false) ? kc : -1 }, n = Object.values(Z).join('|');
    (this.z.M.material as THREE.MeshBasicMaterial).color.setScalar(Math.min(1.15, 0.92 / Math.max(0.05, g.gfx.sky.exposure))); this.z.M.visible = !g.freeze; if (n !== this.z.n) { this.z.n = n; znacky(this.z.k, Z, this.d); this.z.t.needsUpdate = true; }
  }
}

/* ------------------------------------------------------------------ úloha ------------------------------------------------------------------ */
const zrkadlo = (s: string) => s.split(' ').map((w) => w[0] + String.fromCharCode(201 - w.charCodeAt(1)) + w[2]).join(' ');
/** je dnešná úloha už vyriešená? */
export const dnesMa = () => (g.save?.flags as any)?.ulohaD === g.day;
/** Úloha na dnes: na výber je mat jedným alebo dvoma ťahmi. Keď sa minú všetky, začnú sa odznova v zrkadle. */
export async function uloha() {
  const p = P(), F = (g.save!.flags ??= {}) as Record<string, any>, n = await g.hud.dialog(CAST.ondrej.n, vyber(PONUKA), ['Mat *jedným* ťahom (20 €)', 'Mat *dvoma* ťahmi (40 €)', 'Dnes nie'], g.peds.npcs.get(OND)?.h ?? null); if (n !== 0 && n !== 1) return;
  const dva = n === 1, kl = dva ? 'ulohaT' : 'ulohaL', po = (F[kl] || 0) as number, V: string[][] = dva ? DVA : JEDEN, U = V[po % V.length], zr = Math.floor(po / V.length) % 2 === 1, d0 = rozostav(zr ? zrkadlo(U[0]) : U[0], zr ? zrkadlo(U[1]) : U[1]), zl = dva ? 'ulohaZ' : 'ulohaY'; let ok = false; const cena = () => (dva ? Math.max(12, 40 - 7 * (F[zl] || 0)) : Math.max(6, 20 - 4 * (F[zl] || 0)));
  await g.mis.job({ id: 'uloha', name: 'Úloha na dnes', sub: dva ? U[2] : 'Mat jedným ťahom', ico: '', req: [], rew: 0, run: async (m) => {
    await m.fade(1, 0.35); if (p.car) p.leave(true); const y = town.height(STOL[0], STOL[1]) + 0.29, a = svet(0, 0.79), b = svet(0, -0.79), on = actor(m, OND, a[0], a[1], STOL[2] + PI, 'sit'); on.ai.kind = 'free'; on.ai.mute = true; on.y = y; on.lookAt = null; m.clean(() => { on.ai.mute = false; }); const vstan = sadni(m, b[0], b[1], STOL[2], y); p.h.lookAt = null; if (g.hour > 19.2 || g.hour < 5.6) { const sv = new Svetlo(STOL[0], STOL[1], 2.6, 0xffe2b4, 1.1); m.clean(() => sv.off()); }
    const S = new Stol(m); await S.rozloz(d0, true); const uk = () => m.count('Odmena', `${cena()} €`), chyba = () => { F[zl] = (F[zl] || 0) + 1; uk(); }, veta = (L: Veta) => m.say(L[0], L[1], { nowait: true, tu: true }); let ra = 0;
    /** Ondrej niečo povie a nečaká sa dlhšie, než hráč chce */ const pocka = async (L: Veta) => { void veta(L); const T = 1.1 + L[1].length * 0.052; let t = 0; await m.until((dt) => { t += dt; return t > T || (t > 0.5 && !g.busy && S.klikol()); }); };
    S.rada = () => { const r = dva && ra < 10 ? mat2(S.d, true)[0] : mat1(S.d, true)[0]; if (!r) return; const u = ra % 10; if (u > 1) { S.sip = [r.z, r.na]; return; } ra++; chyba(); if (u === 0) { S.sel = r.z; void veta(vyber(RADA.slice(0, 2))[0]); } else { S.sel = r.z; S.sip = [r.z, r.na]; void veta(vyber(RADA.slice(2))[0]); } g.snd.ui('ok'); };
    await m.wait(0.35); void g.hud.fade(0, 0.6); await m.cut([{ p: kd(1.66, 1.5, -1.62), q: kd(1.52, 1.43, -1.45), l: kd(0, 1.0, 0.16), t: 2.6, fov: 38, say: [dva ? [OND, U[3]] : vyber(RYCHLA)], uz: { p: kd(1.9, 1.7, -2.1), q: kd(1.7, 1.62, -1.9), l: kd(0, 0.88, 0.1) } }], { keep: true }); m.free(); S.pohlad(); uk(); g.hud.help(TCH ? 'Hráš *bielymi*. Ťukni na figúrku a potom na pole. *[PORAĎ]* poradí, *[VSTAŤ]* odíde od stola.' : 'Hráš *bielymi*. Ukáž *myšou* alebo šípkami, potvrď klikom alebo *[E]*. *[H]* poradí, *[F]* vstať od stola.', 'uloha1', 12);
    const hraj = async () => { for (;;) {
      m.obj(dva ? 'Daj čiernemu *mat dvoma ťahmi*. Nájdi prvý ťah' : 'Daj čiernemu *mat jedným ťahom*'); const t = await S.tah(); if (!t) return false; await S.pohni(t); if (stav(S.d, false) === 'mat') return true; const O = tahy(S.d, false); if (!O.length) { chyba(); await pocka(vyber(PAT)); await S.rozloz(d0); continue; }
      const U1 = dva ? O.filter((o) => !mat1(urob(S.d, o), true).length) : O; if (U1.length) { /* ukáže sa, kadiaľ kráľ ujde */ chyba(); await m.wait(0.35); const kr = U1.filter((o) => S.d[o.z]!.f === 'K'); await S.pohni(vyber(kr.length ? kr : U1)); await pocka(vyber(VEDLA)); await S.rozloz(d0); continue; }
      void veta(vyber(SPRAVNE)); g.snd.ui('check'); ra = 10; await m.wait(0.9); /* najdlhší odpor: odpoveď, na ktorú je najmenej matov */ const N = O.map((o) => mat1(urob(S.d, o), true).length), mi = Math.min(...N); await S.pohni(vyber(O.filter((_, i) => N[i] === mi))); const d1 = S.d.slice();
      for (;;) { m.obj('Výborne! A teraz *mat*'); const t2 = await S.tah(); if (!t2) return false; await S.pohni(t2); const s = stav(S.d, false); if (s === 'mat') return true; chyba(); if (s === 'pat') await pocka(vyber(PAT)); else { await m.wait(0.3); const O2 = tahy(S.d, false), kr = O2.filter((o) => S.d[o.z]!.f === 'K'); await S.pohni(vyber(kr.length ? kr : O2)); await pocka(vyber(DRUHY)); } await S.rozloz(d1); }
    } };
    ok = await hraj(); m.obj(''); m.count('Odmena', null); g.hud.wipe(); if (ok) { await S.padni(); g.snd.ui('check'); await m.wait(0.7); S.pohlad(false); await m.cut([{ p: kd(1.42, 1.42, -1.25), q: kd(1.28, 1.36, -1.05), l: kd(0, 1.06, 0.5), t: 3, fov: 36, say: vyber(MATY), uz: { p: kd(1.35, 1.6, -1.5), q: kd(1.22, 1.52, -1.35), l: kd(0, 0.98, 0.4) } }], { keep: true }); }
    await m.fade(1, 0.35); S.pohlad(false); m.free(); vstan(); const c = svet(1.2, -0.75); p.warp(c[0], c[1], Math.atan2(STOL[0] - c[0], STOL[1] - c[1])); p.yaw = STOL[2] - 0.6;
  } });
  void g.hud.fade(0, 0.5); if (!ok) return;
  /* odmena, séria a čo je za vernosť */ const e = cena(); F[kl] = po + 1; F[zl] = 0; F.ulohaS = F.ulohaD === g.day - 1 ? (F.ulohaS || 0) + 1 : 1; F.ulohaD = g.day; p.earn(e, 'úloha na dnes'); g.hud.big('MAT!', `${dva ? U[2] : 'Jedným ťahom'} · ${e} €`, 'pass', 3.6); const N = (F.ulohaT || 0) + (F.ulohaL || 0);
  if (F.ulohaS % 7 === 0) { p.earn(100, 'sedem dní po sebe'); g.hud.toast(`Úloha *${F.ulohaS} dní po sebe*. Ondrej ti vyplatil stovku z fondu na nový kľúč trinásť.`); }
  if (N === 5) { dress({ top: 0xf2ead8, extra: 0x2b2f3a, mask: (P().h.look.mask & ~(MA.HOOD | MA.SUIT | MA.TIE | MA.STRIPE | MA.VEST | MA.DUNG)) | MA.CHECK, sleeve: true }); setTimeout(() => g.hud.big('PIATA ÚLOHA', 'Ondrej ti dal šachovaný sveter. Visí aj v babkinej skrini.', 'pass', 4.5), 4200); }
  if (dva && F.ulohaT === DVA.length) { p.earn(300, 'všetky úlohy pána Horvátha'); setTimeout(() => g.hud.big('MAJSTER DRUHÉHO BREHU', 'Vyriešil si všetky úlohy. Od zajtra ich Ondrej stavia zrkadlovo.', 'pass', 5), 4200); }
}
