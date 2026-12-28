import * as THREE from 'three';
import { g } from '../game/ctx';
import type { Mode } from '../actors/human';
import type { Run } from './core';
import { drzi, pis, platno } from './lupk';
import { C, H, Svetlo, diel, rekvizita } from './galset';
import { kotlik, sudZ, surovinyStol } from './serset';
import { solid } from './set';
import { kot, smer } from './ser';
import { clamp, damp, vyber } from '../core/util';

/** Varenie v kotolni: Dano stojí na plošine pri kotle, ručička ukazuje, ako sa mu darí, a Šiška sbiera podozrenie. Suroviny sú vymyslené. */
type P2 = [number, number];
const P = () => g.player, R = Math.random, HL = 'Hlas z reproduktora';
const ZLE: [string, string][][] = [[[HL, 'Čo to tam robí?'], ['siska', 'Improvizuje, šéfka.']], [['lupen', 'Toto robil aj ten predtým. Ten, čo teraz umýva autobusy.']], [['siska', 'Majster, si si istý? Kotol sa zatváril.']], [[HL, 'Ešte raz a pošlem ho umývať schody!']]];

/** reproduktor na stĺpe, z ktorého hovorí Ježibaba */
export const tlampac = () => diel([[C(0.05, 0.07, 3.6, 10), 0x5f676c, 0, 1.8, 0], [new THREE.CylinderGeometry(0.12, 0.42, 0.55, 20, 1, true), 0xb9bec0, 0, 3.5, 0.36, 0.25 - H, 0, 0], [new THREE.CylinderGeometry(0.09, 0.39, 0.5, 20), 0x3a3f43, 0, 3.5, 0.34, 0.25 - H, 0, 0], [new THREE.TorusGeometry(0.42, 0.022, 8, 24), 0x8f9698, 0, 3.43, 0.625, 0.25, 0, 0], [C(0.09, 0.12, 0.2, 14), 0x5f676c, 0, 3.46, 0.55, 0.25 - H, 0, 0], [C(0.13, 0.13, 0.22, 14), 0x5f676c, 0, 3.55, 0.05, H, 0, 0], [C(0.25, 0.3, 0.08, 16), 0x3a3f43, 0, 0.04, 0]], 0.5, 0.15);
/** varňa v kotolni: kotol, stôl s prísadami, sudy, reproduktor a zelené svetlo. Miesta sú v súradniciach kot(s, o). */
export function varna(m: Run) {
  const K = kot(13.5, -16), y = smer(K, kot(13.5, 0)), o = rekvizita(m, kotlik(), K[0], K[1], y); m.clean(solid(K[0], 0.8, K[1], 0.8, 0.8, 0.8, y)); const S = kot(9.2, -15.4); rekvizita(m, surovinyStol(), S[0], S[1], smer(S, kot(9.2, 0))); m.clean(solid(S[0], 0.45, S[1], 1.25, 0.45, 0.36, smer(S, kot(9.2, 0)))); const T = kot(17.6, -17); rekvizita(m, tlampac(), T[0], T[1], smer(T, kot(14, -8)));
  for (const [s, q, d] of [[19.4, -13.4, 1], [20.1, -13.3, 1], [19.8, -12.6, 1], [6.4, -12, 0], [5.8, -11.4, 1], [21.6, -8.4, 0], [6.1, -8.2, 1]]) { const a = kot(s, q); rekvizita(m, sudZ(!!d), a[0], a[1], R() * 6); m.clean(solid(a[0], 0.44, a[1], 0.29, 0.44, 0.29, 0)); } const L = new Svetlo(K[0], K[1], 12, 0x9cf2a8, 0.85), Z = kot(13.5, -5), L2 = new Svetlo(Z[0], Z[1], 11, 0xffd9a0, 0.6); m.clean(() => { L.off(); L2.off(); }); return { o, K, y };
}
/** para a bubliny nad kotlom */
export const para = (K: P2, dt: number, k = 1) => { const n = g.night > 0.3; /* v noci ju osvetľuje kotol, nie obloha */ if (R() < dt * 9 * k) g.fx.add(n ? 13 : 0, K[0] + (R() - 0.5) * 1.1, 1.5, K[1] + (R() - 0.5) * 1.1, (R() - 0.5) * 0.4, 0.9 + R() * 0.6, (R() - 0.5) * 0.4, 2.6, 0.3, 1.6, n ? (R() < 0.6 ? 0x5a7657 : 0x6f7d6a) : R() < 0.6 ? 0xc6efc4 : 0xe8f4e4, n ? 0.13 : 0.4); };

/** budík nad kotlom: ručička 0–1, zelené pásmo a koľko z kroku už je hotové */
export class Budik {
  v = 0; a = 0.4; b = 0.6; hot = 0; private bl = 0; private Z; constructor(m: Run, public nazov: string, public pod: string) { this.Z = platno(m, 720, 330, '', 'budik'); (g as any).budik = this; }
  kresli(dt: number) {
    if ((this.bl -= dt) > 0) return; this.bl = 1 / 40; const k = this.Z.k, u = (q: number) => ((-68 + clamp(q) * 136) * Math.PI) / 180; k.clearRect(0, 0, 720, 330); k.fillStyle = '#12161acc'; k.beginPath(); k.roundRect(4, 4, 712, 322, 22); k.fill(); pis(k, this.nazov, 360, 36, 30, '#ffffff', 'center', 800, 680);
    k.save(); k.translate(360, 296); k.lineWidth = 34; k.strokeStyle = '#4a525a'; k.beginPath(); k.arc(0, 0, 196, u(0) - Math.PI / 2, u(1) - Math.PI / 2); k.stroke(); k.strokeStyle = '#2fd06a'; k.beginPath(); k.arc(0, 0, 196, u(this.a) - Math.PI / 2, u(this.b) - Math.PI / 2); k.stroke(); k.fillStyle = '#aab3ba'; for (let i = 0; i <= 10; i++) { k.save(); k.rotate(u(i / 10)); k.fillRect(-2, -174, 4, i % 5 ? 10 : 18); k.restore(); } const ok = this.v >= this.a && this.v <= this.b; k.rotate(u(this.v)); k.fillStyle = ok ? '#8df0ae' : '#f4f6f7'; k.beginPath(); k.moveTo(-8, 0); k.lineTo(0, -204); k.lineTo(8, 0); k.fill(); k.beginPath(); k.arc(0, 0, 18, 0, 7); k.fill(); k.restore();
    if (this.hot > 0) { k.fillStyle = '#ffffff22'; k.fillRect(24, 308, 672, 8); k.fillStyle = '#2fd06a'; k.fillRect(24, 308, 672 * clamp(this.hot), 8); } pis(k, this.pod, 360, 74, 22, '#c9d2d8', 'center', 700, 660);
  }
  off() { this.Z.off(); }
}

export class Kuchyna {
  poz = 0; mod: Mode = 'work'; on = true; /** koľko pary prešlo cez masku */ opar = 0; private C = new THREE.Color(0x24221f); private Ci = new THREE.Color(0x24221f); private lad = 0.6; private uh = 0; private rec = 0; private za: P2; private fr: Promise<unknown> = Promise.resolve(); private fi = 0;
  constructor(public m: Run, private o: THREE.Object3D, private K: P2, private y: number) {
    this.za = [K[0] + Math.sin(y) * 1.32, K[1] + Math.cos(y) * 1.32]; const hl = o.userData.hl.material as THREE.MeshStandardMaterial; hl.color.copy(this.C); hl.emissiveIntensity = 0; this.stoj(); m.clean(() => this.off());
    m.on('tick', (dt: number) => { if (!this.on || dt <= 0) return; this.rec -= dt; this.stoj(); para(this.K, dt, 1 + this.lad * 0.6); this.C.lerp(this.Ci, 1 - Math.exp(-dt * 1.4)); hl.color.copy(this.C); hl.emissive.copy(this.C); hl.emissiveIntensity = damp(hl.emissiveIntensity, this.C.g > this.C.r * 1.4 ? 0.7 : 0.08, 1.5, dt); this.uh += dt * this.lad * 9; const va = this.o.userData.va as THREE.Object3D; va.position.set(Math.sin(this.uh) * 0.34, 1.45, Math.cos(this.uh) * 0.34); va.rotation.set(Math.cos(this.uh) * 0.24, 0, -Math.sin(this.uh) * 0.24); g.gfx.fx.trip = damp(g.gfx.fx.trip, this.opar, 1.2, dt); m.bar('Podozrenie', this.poz > 0.005 ? clamp(this.poz) : -1); });
  }
  private stoj() { const p = P(), h = p.h, w = this.y + Math.PI; p.st = 'seat'; p.pos.set(this.za[0], 0.63 + 0.9, this.za[1]); h.x = this.za[0]; h.z = this.za[1]; h.y = 0.63; h.yaw = w; h.v = 0; if (h.mode !== this.mod && h.mode !== 'talk') h.set(this.mod); }
  off() { if (!this.on) return; this.on = false; const p = P(); if (p.st === 'seat') p.st = 'foot'; p.h.set('idle'); this.m.bar('Podozrenie', -1); }
  /** repliky idú za sebou; čo sa nestihlo povedať včas, to sa vynechá */
  hovor(L: [string, string][]) { const i = ++this.fi; this.fr = this.fr.then(() => (this.fi - i > 1 || this.m.dead ? undefined : this.m.talk(L))).catch(() => {}); }
  /** nechá dohovoriť, čo sa práve hovorí, a zvyšok zahodí */
  async ticho() { this.fi += 2; await this.fr; }
  farba(c: number) { this.Ci.setHex(c); }
  /** chyba pridá podozrenie; pri plnom pruhu misia končí */
  chyba(k: number, t?: [string, string][]) { this.poz += k; g.snd.play('pisk', this.K[0], this.K[1], 0.8); if (this.poz >= 1) { this.m.abort('Šiška ti stiahol masku. Majster Karamel vraj takto nevyzerá ani zozadu.'); return; } if (this.rec <= 0) { this.rec = 5; this.hovor(t ?? vyber(ZLE)); } }
  private cakaj(t: number) { return this.m.wait(t); }

  /** sypanie: drž, a pusti skôr, než ručička dôjde do zeleného, lebo sa ešte dosype */
  async syp(nazov: string, a: number, b: number, c: number, prasok: number) {
    const B = new Budik(this.m, nazov, 'drž a včas pusti, zvyšok sa dosype'), hl = this.o.userData.hl as THREE.Object3D, w = new THREE.Vector3(); B.a = a; B.b = b; let v = 0, dr = false, ti = 0, pred = false; this.mod = 'work'; try {
      await this.m.until((dt) => {
        if (dt <= 0) return false; if (!pred) { if (!drzi()) pred = true; B.kresli(dt); return false; } const d = !g.busy && drzi(); v = damp(v, d ? 0.62 : 0, d ? 2.2 : 4.4, dt); B.v = Math.min(1, B.v + v * dt); if (d) { dr = true; ti = 0; if (R() < dt * 40) { hl.getWorldPosition(w); g.fx.add(1, w.x + (R() - 0.5) * 0.25, w.y + 0.85, w.z + (R() - 0.5) * 0.25, 0, -1.4, 0, 0.55, 0.07, 0.16, prasok, 0.9, 0.6); } if (R() < dt * 6) g.snd.play('stone', this.K[0], this.K[1], 0.25); } else if (dr) ti += dt; B.kresli(dt);
        if (dr && ti > 0.75) { if (B.v > b) { this.chyba(0.25, [[HL, 'Toľko tam nedávali ani za socializmu!'], ['siska', 'Odoberiem lopatkou, šéfka.']]); B.v = 0.3; dr = false; ti = 0; } else if (B.v >= a) return true; else { dr = false; ti = 0; } } return false;
      });
    } finally { B.off(); } g.snd.ui('check'); this.farba(c); await this.cakaj(0.4);
  }
  /** miešanie: striedavo A a D, ani pomaly, ani divoko */
  async mies(nazov: string, sek: number, c: number) {
    const B = new Budik(this.m, nazov, 'striedaj A a D'), I = g.input; B.a = 0.38; B.b = 0.72; let px = 0, hot = 0, po = 0; this.mod = 'sweep'; try {
      await this.m.until((dt) => {
        if (dt <= 0) return false; const mx = g.busy ? 0 : I.moveX(), k = mx < -0.5 ? -1 : mx > 0.5 ? 1 : 0; if (k && k !== px) { px = k; B.v = Math.min(1, B.v + 0.14); g.snd.play('voda', this.K[0], this.K[1], 0.25); } B.v = Math.max(0, B.v - dt * (0.2 + B.v * 0.32)); this.lad = B.v * 1.5; const ok = B.v >= B.a && B.v <= B.b; if (ok) { hot += dt; po = 0; } else po += dt; B.hot = hot / sek; B.kresli(dt);
        if (B.v > 0.95) { B.v = 0.5; po = 0; g.fx.splash(this.K[0], 1.6, this.K[1], 8, 2.4); this.chyba(0.16, [['lupen', 'Majster, poleva mi priletela do oka! Vidím sladko!']]); } if (po > 4.5) { po = 0; this.chyba(0.14, [['siska', 'Pripaľuje sa to! Cítim to aj cez mikinu!']]); } return hot >= sek;
      });
    } finally { B.off(); } this.lad = 0.6; g.snd.ui('check'); this.farba(c); await this.cakaj(0.4);
  }
  /** teplota: A a D otáčajú plynom, ručička sa toči po svojom. V polovici začne kotol spievať. */
  async teplo(nazov: string, sek: number, c: number) {
    const B = new Budik(this.m, nazov, 'A uberá, D pridáva plyn'), I = g.input; B.a = 0.42; B.b = 0.64; B.v = 0.12; let vv = 0, hot = 0, von = 0, t = 0, sp = 0, spieval = false, dr = 0; this.mod = 'work'; try {
      await this.m.until((dt) => {
        if (dt <= 0) return false; t += dt; const mx = g.busy ? 0 : I.moveX(); if ((dr -= dt) < 0) { dr = 0.9 + R() * 1.1; vv += (R() - 0.5) * 0.36; } vv += (mx * 0.85 - vv * 1.5) * dt; B.v = clamp(B.v + vv * dt); const ok = B.v >= B.a && B.v <= B.b; if (ok) { hot += dt; von = 0; } else von += dt; B.hot = hot / sek; this.lad = 0.4 + B.v; B.kresli(dt); if (von > 5) { von = 0; this.chyba(0.14, B.v > B.b ? [['siska', 'Majster, z kotla ide para ako z rozvodu!']] : [['lupen', 'Majster, ja som sa oň oprel a je studený.']]); }
        if (!spieval && hot > sek * 0.45) { spieval = true; sp = 5.5; this.m.obj('Kotol začal spievať! Zaspievaj mu tercový hlas cez *[E]*'); this.hovor([['lupen', 'Majster! Kotol spieva!']]); } if (sp > 0) { if (Math.floor(sp * 1.6) !== Math.floor((sp - dt) * 1.6)) g.snd.play('mee', this.K[0], this.K[1], 0.55); sp -= dt; if (I.hit('KeyE', 'P2')) { sp = -1; this.mod = 'hands'; this.m.obj('Drž *teplotu* v zelenom'); this.hovor([['dano', 'Karamel môj, karamel, načo si sa rozvaril!'], ['siska', 'Počuješ ho? To je škola!']]); void this.cakaj(3).then(() => { if (this.mod === 'hands') this.mod = 'work'; }, () => {}); } else if (sp <= 0) { this.m.obj('Drž *teplotu* v zelenom'); this.chyba(0.28, [['siska', 'Kotol spieval a ty si mlčal. To sa v tejto kuchyni nerobí.']]); } }
        return hot >= sek && sp <= 0;
      });
    } finally { B.off(); } g.snd.ui('check'); this.farba(c); await this.cakaj(0.4);
  }
  /** ventil: tlak rastie, držaním sa vypúšťa; maska pritom netesní */
  async ventil(nazov: string, sek: number) {
    const B = new Budik(this.m, nazov, 'držaním vypúšťaš paru'); B.a = 0.36; B.b = 0.7; B.v = 0.5; let hot = 0, von = 0, vv = 0, sy = 0; this.mod = 'work'; try {
      await this.m.until((dt) => {
        if (dt <= 0) return false; const d = !g.busy && drzi(); vv = damp(vv, d ? -0.42 : 0.2 + R() * 0.05, 3.5, dt); B.v = clamp(B.v + vv * dt); const ok = B.v >= B.a && B.v <= B.b; if (ok) { hot += dt; von = 0; } else von += dt; B.hot = hot / sek; this.opar = 0.42 * clamp(hot / sek); this.lad = 0.5 + B.v; if (d) { for (let i = 0; i < 2; i++) if (R() < dt * 40) g.fx.add(g.night > 0.3 ? 13 : 0, this.K[0] + (R() - 0.5) * 0.5, 1.9, this.K[1] + (R() - 0.5) * 0.5, (R() - 0.5) * 3, 1.5 + R() * 2, (R() - 0.5) * 3, 1.8, 0.4, 2.2, g.night > 0.3 ? 0x647f60 : 0xd8f4d4, g.night > 0.3 ? 0.2 : 0.5); if ((sy -= dt) < 0) { sy = 0.5; g.snd.play('spray', this.K[0], this.K[1], 0.6); } } B.kresli(dt);
        if (B.v > 0.96) { B.v = 0.55; this.chyba(0.2, [['lupen', 'Majster, uletela mi čiapka! A ja žiadnu nemám!']]); } if (von > 4.5) { von = 0; this.chyba(0.12, [['siska', 'Tlak ti ušiel! Naháňaj ho!']]); } return hot >= sek;
      });
    } finally { B.off(); } g.snd.ui('check');
  }
}
/** miesto kuchára pri kotle a odkiaľ sa naň pozerá kamera */
export const kuchPos = (s: number, o: number, y: number): [number, number, number] => { const q = kot(s, o); return [q[0], y, q[1]]; };
