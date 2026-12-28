import * as THREE from 'three';
import { g } from '../game/ctx';
import { P2 as W2 } from '../actors/body';
import type { Human } from '../actors/human';
import { GR, ig } from '../phys/phys';
import type { Run } from './core';
import { C, H, X, diel } from './galset';
import { PLECH, RYTLOOK, TS, TT } from './muzeum';
import { clamp, damp, hypot2, wrapPi } from '../core/util';

/** Nočné hry v múzeu: brnenie, výhľad cez priezor, baterky a zlodeji, ktorých sa dá nastrašiť. */
type P2d = [number, number]; const P = () => g.player, R = Math.random, iny = <T>(L: T[]) => L[Math.floor(R() * L.length)];

/* ------------------------------------------------------------------ brnenie ------------------------------------------------------------------ */
/** plechy v poradí, v akom ich Dano pri úteku odhadzuje */
export const KUSY = [W2.HELMA, W2.RUKAVY, W2.KYRYS, W2.NOHAVY], KUSN2 = ['Helma', 'Rukávy', 'Kyrys', 'Nohavice'];
export class Brnenie {
  kusy = PLECH; /** ako hlasno rinčí: 0 ticho, 1 beh */ hl = 0; private s: Human['look']; private kr = 0; private on = true;
  constructor(m: Run, public tempo = 0.75) { const L = P().h.look; this.s = { ...L }; Object.assign(L, RYTLOOK, { m2: PLECH, mask: 0, sleeve: true }); P().brn = tempo; m.clean(() => this.dole()); m.on('tick', (dt: number) => this.tik(dt)); }
  zhod(i: number) { const L = P().h.look; this.kusy &= ~KUSY[i]; L.m2 = this.kusy; if (KUSY[i] === W2.HELMA) { L.mask = this.s.mask; L.hair = this.s.hair; } }
  dole() { if (!this.on) return; this.on = false; Object.assign(P().h.look, { m2: 0 }, this.s); P().brn = 1; }
  private tik(dt: number) { const p = P(), v = p.speed; if (!this.on || g.freeze || !this.kusy || p.st !== 'foot') { this.hl = 0; return; } this.hl = damp(this.hl, v > 3.4 ? 1 : v > 1.6 ? 0.45 : 0, 9, dt); if (v > 0.4 && (this.kr -= v * dt) < 0) { this.kr = 0.7; g.snd.play(R() < 0.5 ? 'cink' : 'metal', p.pos.x, p.pos.z, v > 3.4 ? 0.5 : v > 1.6 ? 0.22 : 0.05); } }
}
const OC = 0xb9bfc7, MO = 0xc9a24a, S = (r: number, a = 16, b = 11) => new THREE.SphereGeometry(r, a, b), T = (q: number, r: number, a = 8, b = 20) => new THREE.TorusGeometry(q, r, a, b);
/** odhodený kus plechu */
export const plech = (i: number) => [
  () => diel([[S(0.12).scale(1, 1.12, 1.18), OC, 0, 0.13, 0], [new THREE.ConeGeometry(0.075, 0.16, 14), OC, 0, 0.11, 0.15, H], [X(0.15, 0.012, 0.05), 0x15171a, 0, 0.165, 0.115], [C(0.115, 0.13, 0.05, 18), OC, 0, 0.02, 0], ...[0, 1, 2, 3].map((k) => [S(0.045, 9, 7), 0xb3202c, 0, 0.27 - k * k * 0.02, -0.02 - k * 0.06])], 0.32, 0.8),
  () => diel([-1, 1].flatMap((e) => [[C(0.052, 0.058, 0.26, 14), OC, e * 0.16, 0.06, 0.05, H], [S(0.058, 12, 9), OC, e * 0.16, 0.06, -0.12], [C(0.058, 0.046, 0.2, 14), OC, e * 0.16, 0.06, -0.24, H], [T(0.056, 0.006), MO, e * 0.16, 0.06, -0.335]]), 0.32, 0.8),
  () => diel([[C(0.175, 0.15, 0.34, 20).scale(1, 1, 0.76), OC, 0, 0.2, 0], [C(0.15, 0.2, 0.14, 20).scale(1, 1, 0.78), OC, 0, 0.0, 0], [S(0.09, 12, 8).scale(1, 0.7, 1), OC, 0.19, 0.34, 0], [S(0.09, 12, 8).scale(1, 0.7, 1), OC, -0.19, 0.34, 0], [T(0.045, 0.012), MO, 0, 0.24, 0.13]], 0.32, 0.8),
  () => diel([-1, 1].flatMap((e) => [[C(0.085, 0.066, 0.3, 16), OC, e * 0.12, 0.08, 0.2, H], [S(0.07, 12, 9), OC, e * 0.12, 0.08, 0], [C(0.062, 0.055, 0.36, 16), OC, e * 0.12, 0.08, -0.22, H], [S(0.06, 12, 8).scale(1, 0.7, 1.7), OC, e * 0.12, 0.05, -0.44]]), 0.32, 0.8)][i]();

/* ------------------------------------------------------------------ priezor helmy ------------------------------------------------------------------ */
export class Priezor {
  private d = document.createElement('div'); private o: HTMLElement; private z = 0;
  constructor(m: Run) { const D = this.d, b: string[] = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = 800 + s * (95 + i * 46 + (j % 2) * 22), y = 632 + j * 34; b.push(`M${x - 11} ${y}a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z`); } const st = 'M70 338Q420 262 800 262T1530 338L1548 452Q1200 575 800 575T52 452Z';
    D.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;'; D.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" style="position:absolute;width:100%;height:100%"><defs><linearGradient id="prz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050608"/><stop offset=".45" stop-color="#14161a"/><stop offset="1" stop-color="#07080a"/></linearGradient></defs><path fill="url(#prz)" fill-rule="evenodd" d="M0 0H1600V900H0Z${st}${b.join('')}"/><path d="${st}" fill="none" stroke="#3b4148" stroke-width="13"/><path d="${st}" fill="none" stroke="#0b0c0e" stroke-width="4"/></svg><i style="position:absolute;inset:0;opacity:0;background:radial-gradient(circle at 50% 46%,#fffbe8 0,#fff2c4d0 16%,#ffe9a800 58%)"></i>`; this.o = D.querySelector('i')!; document.getElementById('ui')!.before(D); m.clean(() => D.remove()); }
  ukaz(on: boolean) { this.d.style.display = on ? 'block' : 'none'; } /** baterka do očí: 0–1 */ osln(k: number, dt: number) { this.z = damp(this.z, k, 7, dt); this.o.style.opacity = (this.z * 0.85).toFixed(2); }
}

/* ------------------------------------------------------------------ baterka ------------------------------------------------------------------ */
const LUC = new THREE.Color(1.5, 1.35, 1.0);
export class Baterka {
  o = new THREE.Group(); private K: THREE.Mesh; private on = true; smer = 0; sklon = 0.1;
  constructor(m: Run, private h: Human, public len = 7.5, public w = 1.5, private farba = LUC) { this.o.add(diel([[C(0.024, 0.024, 0.15, 12), 0x1c1e22, 0, 0, -0.05, H], [C(0.038, 0.028, 0.05, 14), 0x2c2f35, 0, 0, 0.045, H]], 0.4, 0.4)); const l = new THREE.Mesh(S(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.4, 3.2) })); l.position.z = 0.07; this.o.add(l);
    this.K = new THREE.Mesh(new THREE.ConeGeometry(w, len, 30, 1, true).translate(0, -len / 2, 0).rotateX(-H), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: farba } }, vertexShader: 'varying float v; varying vec3 n, e; void main() { v = uv.y; vec4 q = modelViewMatrix * vec4( position, 1. ); n = normalMatrix * normal; e = - q.xyz; gl_Position = projectionMatrix * q; }', fragmentShader: 'uniform vec3 c; varying float v; varying vec3 n, e; void main() { float f = abs( dot( normalize( n ), normalize( e ) ) ); gl_FragColor = vec4( c * pow( clamp( v, 0., 1. ), 1.8 ) * pow( clamp( f, 0., 1. ), 1.7 ) * .17 * smoothstep( .1, .7, length( e ) ), 1. ); }' })); this.K.position.z = 0.06; this.K.renderOrder = 30; this.o.add(this.K); this.o.visible = false; h.hand ??= new THREE.Matrix4(); h.svet = true; g.gfx.scene.add(this.o); m.clean(() => this.off()); }
  /** smer lúča vo svete */ get yaw() { return this.h.yaw + this.smer; }
  tik() { const h = this.h, e = h.hand!.elements; this.o.visible = this.on && h.visible && !h.rp && !!e[13]; if (!this.o.visible) return; const y = this.yaw; this.o.position.set(e[12] + Math.sin(y) * 0.07, e[13], e[14] + Math.cos(y) * 0.07); this.o.rotation.set(this.sklon, y, 0, 'YXZ'); g.fleet.beam(e[12], e[14], y, this.len * 1.1, this.w * 2.1, this.farba); }
  off() { if (!this.on) return; this.on = false; this.h.svet = false; this.o.removeFromParent(); }
}

/* ------------------------------------------------------------------ zlodeji ------------------------------------------------------------------ */
/** body v sieni [s, o], medzi ktorými sa dá prejsť, a na čo sa z nich pozerá */
const UZ: Record<string, P2d> = { A: [8, -1.7], B: [3.4, -2.5], C: [12.6, -2.5], D: [3.5, -6.7], E: [12.5, -6.7], F: [3.7, -11], G: [12.4, -11], H: [8, -11.5], I: [8, -5.0], J: [8, -9.1] }, HR: Record<string, string> = { A: 'BCI', B: 'AD', C: 'AE', D: 'BFIJ', E: 'CGIJ', F: 'DH', G: 'EH', H: 'FGJ', I: 'ADE', J: 'DEH' };
const NA: Record<string, P2d> = { B: [1.8, -2.5], C: [14.2, -2.5], D: [1.8, -6.75], E: [14.2, -6.75], F: [1.8, -11.1], G: [14.2, -11.1], H: [8, -13.2], I: [8, -6.9] };
const uzol = (x: number, z: number) => { const [s, o] = TS(x, z); let b = 'A', d = 1e9; for (const [k, q] of Object.entries(UZ)) { const e = hypot2(q[0] - s, q[1] - o); if (e < d) { d = e; b = k; } } return b; };
/** najkratšia cesta medzi bodmi */
const cesta = (a: string, b: string) => { const Q = [[a]], v = new Set([a]); for (const q of Q) { const e = q[q.length - 1]; if (e === b) return q; for (const n of HR[e]) if (!v.has(n)) { v.add(n); Q.push([...q, n]); } } return [b]; };
/** čo povedia pri exponáte; F2 je prázdny podstavec po rytierovi, E1 a F1 keď na ňom rytier stojí */
export const RECI: Record<string, string[]> = {
  B: ['Dobrý večer, pani. Neodzdravila.', 'Pani z kaštieľa. Tá mala určite práčku s predpierkou.'], C: ['Dráb od praniera. Drží grilovaciu ihlicu.', 'Tento sa mi pozerá rovno do svedomia.'], D: ['Kopáč štrku. Dedo hovoril, že kopal tiež. Spod seba.', 'Osemnásť hodín denne s lopatou. A my máme zákonnú prestávku.'],
  E: ['Exponát v reštaurovaní. Aj môj švagor je v reštaurovaní.', 'Prázdne. Umenie nechápem.'], E1: ['Tu predtým nestál. Alebo stál?', 'Zreštaurovali ho. Rýchlo. To nebude mestská zákazka.'],
  F1: ['Tento je ako živý. Aj ho cítiť.', 'Prisahal by som, že žmurkol. Ale helma nežmurká.', 'Rytier, 1560. Na svoj vek sa drží.'], F2: ['Tu mal byť rytier. Asi je na večeri.', 'Prázdny podstavec. Aj zlodeji majú svojich zlodejov.'], G: ['Strážnik múzea. Fúzy ako živé. Hýbu sa v prievane.', 'Tomu voskovému kvapká z nosa. To je detail!'],
  H: ['Skamenený lángoš. Náš čerstvý vyzerá rovnako.', 'Lopata, pečať, kľúč. Majú tu aj niečo, čo sa dá predať?'], I: ['Päť zámkov. Ja mám doma jeden a aj ten zabúdam.', 'Potiahnem. Nič. Potlačím. Tiež nič. Skúsil som všetko.'] };
export const COTO = ['Kto je tam? Vosk. Samý vosk.', 'Niečo zarinčalo. To som bol ja?', 'Počul si? Ako keby sa niekto hrabal v príboroch.'], VIDIM = ['Ten plech sa pohol!', 'Hej! Odkedy majú exponáty nohy?', 'Rytier kráča! A nemá lístok!'], KRICI = ['Duch! Duch v plechu!', 'Mama! Ten exponát hovorí!', 'Ja sa vzdávam! Aj školského výletu z tretej bé!'], ZEHLI = ['Plech. Vosk. Plech. Nič, čo by sa nedalo vyžehliť.', 'Ten lángoš by som ešte zachránil. Na dvojke, cez utierku.', 'Kto tu naposledy vytieral? Samé šmuhy.', 'Duchovia neexistujú. Existuje len zle vyžehlená plachta.'];
export type Stav = 'caka' | 'ide' | 'stoji' | 'zvuk' | 'hlada' | 'zdrha' | 'prec';
export class Nocny {
  st: Stav = 'caka'; see = 0; b: Baterka; /** posledný bod a cesta pred ním */ u = 'A'; private plan: string[] = []; private i = 0; private t = 0; private hm = 0; private rec = 0; private kr = 0; private otoc = 0; private von = 0;
  constructor(m: Run, public h: Human, private trasa: string, public nerv = false) { this.b = new Baterka(m, h, nerv ? 9 : 7.5, nerv ? 1.9 : 1.5); h.ai.kind = 'free'; h.ai.mute = true; h.hp = 400; g.hud.blips.set('m:noc' + h.id, { x: 0, z: 0, c: '#e0523f', ref: () => (this.st === 'prec' ? null : [h.x, h.z]), cone: () => (this.st === 'zdrha' || this.st === 'prec' ? null : [this.b.yaw, this.b.len, 0.42]) }); m.clean(() => { g.hud.blips.delete('m:noc' + h.id); h.svet = false; }); }
  get tu() { return this.st !== 'caka' && this.st !== 'zdrha' && this.st !== 'prec'; }
  dnu() { this.st = 'ide'; this.i = 0; this.plan = [...'A', ...cesta('A', this.trasa[0]).slice(1)]; }
  /** ide sa pozrieť, čo zarinčalo */ pocul(x: number, z: number) { if (!this.tu || (this.st === 'zvuk' && this.plan.length > 1)) return; const u = uzol(x, z); this.plan = cesta(uzol(this.h.x, this.h.z), u); this.st = 'zvuk'; if (this.kr <= 0) { this.kr = 9; g.peds.say(this.h, this.nerv ? ZEHLI[3] : iny(COTO), true); } }
  vystras() { this.st = 'zdrha'; this.see = 0; this.von = 0; this.b.off(); this.h.v = 0; this.h.set('hands'); this.plan = [...cesta(uzol(this.h.x, this.h.z), 'A')]; this.t = 0.75; }
  /** vidí hráča? */ private vidi(p: { x: number; z: number }) { const h = this.h, dx = p.x - h.x, dz = p.z - h.z, D = hypot2(dx, dz); if (D < 1.3) return D; if (D > this.b.len + 0.6 || Math.abs(wrapPi(Math.atan2(dx, dz) - this.b.yaw)) > 0.42) return 0; return g.phys.cast(h.x, h.y + 1.5, h.z, dx / D, 0, dz / D, Math.max(0.1, D - 0.45), ig(0xffff, GR.ST)) ? 0 : D; }
  /** hrac = dá sa zbadať (nestojí nehybne na podstavci); stojiF = kde rytier práve stojí */
  tik(dt: number, zbadat: boolean, stoji: string) {
    const h = this.h; this.kr -= dt; this.rec -= dt; if (this.st === 'caka' || this.st === 'prec' || h.rp) return; const bod = (k: string) => TT(...UZ[k]);
    if (this.st === 'zdrha') { if ((this.t -= dt) > 0) return; if (h.mode === 'hands') h.set('idle'); const D3: P2d[] = [TT(8, 1.5), TT(9.4, 7), TT(24, 13)], q = this.plan.length ? bod(this.plan[0]) : D3[this.von]; if (g.peds.move(h, q[0], q[1], 5.4, dt, false) < 0.7) { if (this.plan.length) this.plan.shift(); else if (++this.von > 2) { this.st = 'prec'; h.visible = false; } } return; }
    this.b.smer = Math.sin(g.time * 1.3 + h.id * 2) * (this.st === 'hlada' ? 0.5 : 0.24); this.b.sklon = this.st === 'stoji' ? -0.02 : 0.13; this.b.tik();
    const D = zbadat ? this.vidi(P().pos) : 0; if (D) { this.see = clamp(this.see + dt * (1.55 - (D / this.b.len) * 0.95)); h.v = damp(h.v, 0, 8, dt); h.turn(Math.atan2(P().pos.x - h.x, P().pos.z - h.z), dt, 5); if (this.see > 0.35 && this.hm <= 0) { this.hm = 6; g.peds.say(h, iny(VIDIM), true); } return; } this.see = Math.max(0, this.see - dt * 0.32); this.hm -= dt;
    if (this.st === 'ide' || this.st === 'zvuk') { const q = bod(this.plan[0]), d = g.peds.move(h, q[0], q[1], this.st === 'zvuk' ? 1.9 : this.nerv ? 0.95 : 1.15, dt, false); if (d < 0.35) { this.u = this.plan.shift()!; if (!this.plan.length) { if (this.st === 'zvuk') { this.st = 'hlada'; this.t = 2.6; this.otoc = R() < 0.5 ? -1 : 1; } else { this.st = 'stoji'; this.t = 2.4 + R() * 1.6; this.rekni(stoji); } } } }
    else if (this.st === 'hlada') { h.v = 0; h.yaw = wrapPi(h.yaw + this.otoc * dt * 2.3); if ((this.t -= dt) < 0) this.dalej(); }
    else { h.v = 0; const n = NA[this.u]; if (n) { const q = TT(...n); h.turn(Math.atan2(q[0] - h.x, q[1] - h.z), dt, 4); } if ((this.t -= dt) < 0) this.dalej(); }
  }
  private dalej() { this.i = (this.i + 1) % this.trasa.length; this.plan = cesta(uzol(this.h.x, this.h.z), this.trasa[this.i]); if (this.plan.length > 1 && this.plan[0] === this.u) this.plan.shift(); this.st = 'ide'; }
  private rekni(stoji: string) { if (this.rec > 0 || g.snd.speaking) return; const k = this.u === 'F' ? (stoji === 'ryt' ? 'F1' : 'F2') : this.u === 'E' && stoji === 'vol' ? 'E1' : this.u, L = this.nerv ? ZEHLI.slice(0, 3) : RECI[k]; if (!L) return; this.rec = this.nerv ? 14 : 9; g.peds.say(this.h, iny(L), true); }
}
