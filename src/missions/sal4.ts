import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { P as M_, P2 as N_, type Look } from '../actors/body';
import type { Human } from '../actors/human';
import type { Car } from '../veh/vehicle';
import { front, type Mission, type Run, type Shot } from './core';
import { actor, lane } from './ai';
import { ots, scene, stand, wx } from './scene';
import { ukon } from './story3';
import { BOD } from './gal';
import { rekvizita } from './galset';
import { platno, pis, stlacil } from './lupk';
import { Baterka } from './noc';
import { solid } from './set';
import { GR, ig } from '../phys/phys';
import { SA, vezmiPsa } from './sal';
import { type Dobry, PES, pesMisia } from './dobry';
import { KDE, YAW, na, na3, type P2, type V3 } from './kolik';
import { kolik } from './sal3set';
import { CAS, Okraj, baliky, boky, dalekohlad, deka, hodinky, kamene, kolaje, krava, langosVelky, majak, odkaz, plot, sadic, snimka, tanier, teniska, voda } from './sal4set';
import { WEATHER } from '../gfx/sky';
import { TCH } from '../ui/touch';
import { clamp, damp, hypot2, wrapPi } from '../core/util';

/** Za rohom galaxie: prechádzka cudzou spomienkou, ktorá sa mení podľa toho, kto z dvoch svedkov práve hovorí. Pravdu má ich ďalekohľad. */
type Veta = [string, string]; type Kto = 'hmla' | 'dymo'; interface Verzia { w: Kto; s: string; v: number }
const P = () => g.player, near = (q: P2) => hypot2(P().pos.x - q[0], P().pos.z - q[1]), R = Math.random;
/** stred spomienky na osi obchvatu a miesta oboch svedkov: Hmla leží vľavo, Dymo vpravo */
const C0 = 62, HL: P2 = [C0 - 2, -8.4], DL: P2 = [C0 + 2, 8.4], OKR = 21;
const obloha = (h: number, fog: number, over: number) => { g.hour = h; const w = { ...WEATHER.polojasno, fog, over, cloud: 0.35, cirrus: 0, trail: 0 }; g.gfx.sky.target = w; g.gfx.sky.w = { ...w }; };
const NOC = 2.33, noc = () => { obloha(NOC, 2.2, 0); g.gfx.sky.mesiac = 5.5; };
const puf = (x: number, z: number, r = 1.6, n = 16, c = 0xe8ecf0) => { for (let i = 0; i < n; i++) { const a = R() * 6.28; g.fx.add(0, x + Math.cos(a) * r * R(), 0.3 + R() * 1.6, z + Math.sin(a) * r * R(), Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5, 0.75, 0.5, 2.0, c, 0.5, -0.05, 1.6); } g.snd.play('swing', x, z, 0.5); };
const pozri = (h: Human, x: number, z: number) => { h.yaw = Math.atan2(x - h.x, z - h.z); if (h.ai?.home) h.ai.home[2] = h.yaw; };

/* ------------------------------------------------------------------ hádka ------------------------------------------------------------------ */
/** dvaja svedkovia si skáču do reči a s každou vetou sa zmení svet; hráč ich môže zastaviť */
class Hadka {
  i = -1; t = 0; d = 0; v = -1; on = false; stoj = false; kolo = 0;
  constructor(private m: Run, private L: Verzia[], private zmena: (q: Verzia) => void, public tempo = 1, private hlas = true) { m.on('tick', (dt: number) => this.tik(dt)); }
  tik(dt: number) { if (!this.on || this.stoj || g.freeze) return; if ((this.t += dt) >= this.d) this.dalsia(); }
  dalsia() { this.i++; if (this.i >= this.L.length) { this.i = 0; this.kolo++; } const q = this.L[this.i], h = this.m.who(q.w).h, vl = g.snd.len(q.s, h, q.w); this.t = 0; this.d = Math.max(1.55, vl ? vl + 0.2 : 0.9 + q.s.length * 0.046) / this.tempo; this.v = q.v; this.zmena(q); if (this.hlas) this.m.say(q.w, q.s, { nowait: true }).catch(() => {}); }
}

/** stav pre skúšky: ktorý spor beží a ktorá verzia je pravdivá */
export const SPOM: { H: Hadka | null; i: number; ok: number; p: P2 | null; on: boolean } = { H: null, i: 0, ok: 0, p: null, on: false };

/* ------------------------------------------------------------------ o čom sa hádajú ------------------------------------------------------------------ */
interface Spor { L: Verzia[]; ok: number; p: P2; co: string; rec: Veta; zle: Record<number, Veta[]>; ano: Veta[]; obj: string }
const V = (q: [Kto, string], v: number): Verzia => ({ w: q[0], s: q[1], v });
const SPORY: Spor[] = [
  { ok: 3, p: [C0 - 9, 1.5], co: 'Pozrieť sa na stopy', rec: ['dano', 'Stopy pneumatík, široké vpredu aj vzadu. Krava má kopytá a lángoš nemá nič.'], obj: 'Čo to vlastne bolo?',
    L: [V(['hmla', 'Bol to tanier. Svietil a bzučal.'], 0), V(['dymo', 'Bol to lángoš. Cítil som cesnak.'], 1), V(['hmla', 'Zozadu to bola krava. Prisahám.'], 2), V(['dymo', 'Dobre, tak dodávka. Taká obyčajná.'], 3), V(['hmla', 'Tanier! Hlboký, na polievku.'], 0), V(['dymo', 'Krava! Pozerala sa mi do duše.'], 2), V(['hmla', 'Možno dodávka, ale hviezdna.'], 3), V(['dymo', 'Lángoš, veľký ako dom. Mal som hlad.'], 1)],
    zle: { 0: [['dano', 'Tanier nenecháva stopy pneumatík.'], ['hmla', 'Tento mal podvozok.']], 1: [['dano', 'Lángoš s kolesami je stánok.'], ['dymo', 'Tak vidíš. Blížime sa.']], 2: [['dano', 'Krava by tu nechala kopytá. A nielen tie.'], ['hmla', 'Mala topánky.']] }, ano: [['dano', 'Stoj! Dodávka. Stopy sedia.'], ['hmla', 'Škoda. Tanier bol krajší.']] },
  { ok: 4, p: [C0 + 14, 3.2], co: 'Pozrieť sa na odtlačok', rec: ['dano', 'Odtlačok tenisky, číslo štyridsaťtri. A v ňom lístok z kríka.'], obj: 'Kto tam sadil kolíky?',
    L: [V(['hmla', 'Vystúpili traja zelení. Mali veľké hlavy.'], 0), V(['dymo', 'Tučniaky. Všetky vo fraku.'], 1), V(['hmla', 'Kríky. Úplne normálne kríky.'], 3), V(['dymo', 'Kríky v teniskách. Pekné tenisky.'], 4), V(['hmla', 'Alebo snehuliaci. Bola mi zima.'], 2), V(['dymo', 'Tučniaky! Jeden mi dal vizitku.'], 1), V(['hmla', 'Kríky v teniskách. Bežali na červenú.'], 4), V(['dymo', 'Zelení. Pýtali sa na cestu do Nitry.'], 0)],
    zle: { 0: [['dano', 'Zelený s tromi prstami a teniska číslo štyridsaťtri?'], ['hmla', 'Možno mal aj väčšie sestry.']], 1: [['dano', 'Tučniak v štyridsaťtrojke by spadol na zobák.'], ['dymo', 'Veď padali. Jeden za druhým.']], 2: [['dano', 'Snehuliak by sa roztopil. Aj s teniskou.'], ['hmla', 'Preto po nich ostali mláky.']], 3: [['dano', 'Krík áno. Ale čo mal obuté?'], ['dymo', 'Aha. Detaily.']] }, ano: [['dano', 'Stoj! Kríky v teniskách. Tie poznám osobne.'], ['dymo', 'Jeden mi zaželal dobrú noc.']] },
  { ok: 3, p: [C0 - 5, 13.5], co: 'Zdvihnúť hodinky', rec: ['dano', 'Niečie hodinky. Stoja na dve hodiny dvadsať.'], obj: 'Kedy to bolo?',
    L: [V(['dymo', 'Bolo pravé poludnie. Celý som sa potil.'], 0), V(['hmla', 'Snežilo. V čaji som mal ľad.'], 1), V(['dymo', 'Zapadalo slnko. Alebo som zatváral oči.'], 2), V(['hmla', 'Boli dve v noci a niečo.'], 3), V(['dymo', 'Svitalo. Spieval kohút. Alebo Hmla.'], 4), V(['hmla', 'Snežilo aj vo vnútri.'], 1), V(['dymo', 'Noc. Hlboká ako moje vrecko.'], 3), V(['hmla', 'Poludnie. Slnko svietilo aj zdola.'], 0)],
    zle: { 0: [['dano', 'Hodinky tvrdia niečo iné.'], ['dymo', 'Hodinky stoja. Čo už tie môžu vedieť.']], 1: [['dano', 'Snežiť mohlo tebe v hlave.'], ['hmla', 'Aj tam sa treba teplo obliecť.']], 2: [['dano', 'Západ slnka o pol tretej?'], ['dymo', 'V zime to tak býva.']], 4: [['dano', 'Kohút o pol tretej v noci?'], ['hmla', 'Bol zo Šale. Nemal hodinky.']] }, ano: [['dano', 'Stoj! Dve dvadsať v noci. Vtedy stoja aj hodinky.'], ['dymo', 'To sú moje! Utopil som ich v čaji.']] },
];
const OBLOHY: [number, number, number][] = [[12.6, 1.2, 0], [13, 5, 0.9], [19.15, 1.6, 0], [NOC, 2.2, 0], [5.5, 2, 0.1]];
/** hádka počas naháňačky: jeden zatvára cestu, druhý ju otvára */
const CESTA: Verzia[] = [V(['hmla', 'Bola žltá a cez pole viedol plot!'], 0), V(['dymo', 'Modrá! A ten plot mal dieru.'], 1), V(['hmla', 'Potom ležali kamene z mesiaca. Nízke.'], 0), V(['dymo', 'Balíky slamy! Jeden vedľa druhého!'], 1), V(['hmla', 'A rybník. Ten chlap za ňou plával!'], 0), V(['dymo', 'Mláka. Plával v nej po členky.'], 1), V(['hmla', 'Jedna krava. A tá spala.'], 0), V(['dymo', 'Celé stádo kráv! Zatarasili to!'], 1), V(['hmla', 'A znova ten plot, ešte vyšší!'], 0), V(['dymo', 'Ten istý. Len ty si už sedel.'], 1), V(['hmla', 'Žltá ako moja nálada.'], 0), V(['dymo', 'Modrá ako moja nálada.'], 1)];

/* ------------------------------------------------------------------ spomienka ------------------------------------------------------------------ */
class Spomienka {
  okraj = new Okraj(); vec: THREE.Object3D[]; sad: THREE.Object3D[][] = []; zl!: Car; mo!: Car; bk!: THREE.Group; ks: THREE.Object3D[] = []; H: Human; Y: Human; ring: (() => void)[] = []; s = C0; vv = 0; /** ktorá verzia dodávky sa ukazuje: −1 nič, 0 žltá, 1 modrá, 2 skutočná */ far = 0; private look: Look; private t = 0; on = true;
  constructor(private m: Run) {
    const q = na(C0), y = town.height(...q); this.vec = [tanier(), langosVelky(), krava()].map((o, i) => { if (i === 2) o.scale.setScalar(1.75); const r = rekvizita(m, o, ...q, i === 1 ? YAW + 0.5 : YAW, y); r.visible = false; return r; });
    for (const [s, w] of [[C0 + 8.5, -2.6], [C0 + 11, 2.2], [C0 + 13.5, -1.4]]) this.sad.push([0, 1, 2, 3, 4].map((v) => { const p = na(s, w), r = rekvizita(m, sadic(v), ...p, YAW + Math.PI + (w > 0 ? 0.5 : -0.5)); r.visible = false; return r; }));
    KDE.forEach((s, i) => { const k = rekvizita(m, kolik(i + 1), ...na(s, 0), YAW); if (Math.abs(s - C0) < 3.4) k.visible = false; this.ks.push(k); });
    const c = (col: number) => { const k = g.fleet.spawn('tranzit', q[0], q[1], YAW, { kin: true, col, y: y + 0.02 }); k.owner = 'misia'; k.tag = 'noenter'; const M = majak(); M.position.set(0, k.geo.half[1] * 2 + 0.02, 0.5); k.mesh.add(M); m.clean(() => { if (g.fleet.cars.has(k)) k.dispose(); }); return k; }; this.zl = c(0xf0b429); this.mo = c(0x2f6fb0); const h = this.zl.geo.half; this.bk = boky(h[0] * 2, h[2] * 1.12, h[1] * 1.18, h[1] * 0.98, -h[2]); this.bk.visible = false; this.zl.mesh.add(this.bk);
    this.H = actor(m, 'hmla', ...na(...HL), 0, 'sed'); this.Y = actor(m, 'dymo', ...na(...DL), 0, 'sed'); rekvizita(m, deka(0x4a6a86), ...na(...HL), YAW); rekvizita(m, deka(0x7a4a3a), ...na(...DL), YAW); for (const h of [this.H, this.Y]) { h.ai.kind = 'free'; h.visible = true; pozri(h, ...na(C0)); }
    /* tak si Dymo pamätá sám seba */ this.look = this.Y.look; this.Y.look = { ...this.look, top: 0xeef0f2, bottom: 0xeef0f2, shoes: 0xdfe3e6, extra: 0xe07a3a, mask: (this.look.mask & (M_.BEARD | M_.BELLY)) | M_.PACK | M_.HOOD }; m.clean(() => { this.Y.look = this.look; this.okraj.off(); this.ring.forEach((f) => f()); });
    for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283, p = na(C0 + Math.cos(a) * OKR, Math.sin(a) * OKR); this.ring.push(solid(p[0], 1.5, p[1], 3.2, 3, 0.3, YAW - a + Math.PI / 2)); }
    this.okraj.daj(...na(C0), OKR + 1.2, OKR + 1.2, YAW); this.auto(-1); m.on('tick', (dt: number) => this.tik(dt));
  }
  tik(dt: number) { if (!this.on) return; this.t += dt; this.okraj.tik(dt); if (this.far >= 0) { const c = this.far === 1 ? this.mo : this.zl, q = na(this.s), v = this.vv; c.moveKin(q[0], town.height(...q) + 0.03 + (v > 0.4 ? Math.abs(Math.sin(this.s * 1.9)) * 0.05 : 0), q[1], YAW, v, v > 0.4 ? Math.sin(this.s * 1.1) * 0.02 : 0); if (!g.freeze || v) g.fleet.beam(q[0], q[1], this.t * 5, 9, 6, new THREE.Color(1, 0.45, 0.08)); } if (this.vec[0].visible) { this.vec[0].position.y = town.height(...na(C0)) + 0.35 + Math.sin(this.t * 2.2) * 0.16; this.vec[0].rotation.y = this.t * 0.7; } if (this.sad[0].some((o) => o.visible)) for (let i = 0; i < 3; i++) for (const o of this.sad[i]) o.rotation.z = Math.sin(this.t * 3 + i) * 0.05; }
  /** ktorá dodávka je v spomienke: −1 žiadna, 0 žltá, 1 modrá, 2 taká, aká naozaj bola */
  auto(k: number) { this.far = k; const q = na(this.s); for (const [c, on] of [[this.zl, k === 0 || k === 2], [this.mo, k === 1]] as [Car, boolean][]) { c.mesh.visible = on; c.moveKin(q[0], on ? 0.03 : -40, q[1], YAW, 0); } this.bk.visible = k === 2; }
  co(v: number) { this.vec.forEach((o, i) => { o.visible = i === v; }); if (v === 3) this.auto(R() < 0.5 ? 0 : 1); else this.auto(-1); puf(...na(this.s), 2.4, 22); }
  kto(v: number) { this.sad.forEach((S, i) => { S.forEach((o, j) => { o.visible = j === v; }); if (v >= 0) puf(S[0].position.x, S[0].position.z, 0.5, 6); void i; }); }
  naspat() { this.Y.look = this.look; }
  bezKruhu() { this.ring.forEach((f) => f()); this.ring = []; }
}

/** Dano je v cudzej spomienke tiež len tak, ako si ho pamätajú */
function prezlec(m: Run) { const d = P().h, L0 = d.look, n = (q: Partial<Look> | null) => { d.look = q ? { ...L0, m2: 0, ...q } : L0; if (q) puf(d.x, d.z, 0.5, 8); }; m.clean(() => { d.look = L0; }); return { kapitan: () => n({ top: 0x1c2a4a, bottom: 0xf2efe6, shoes: 0xf2efe6, extra: 0xf0c94a, mask: M_.SUIT | M_.CAP | M_.BEARD, hair: 0xe9e5da }), potapac: () => n({ top: 0x1c2024, bottom: 0x1c2024, extra: 0xf0b429, mask: 0, m2: N_.BOMBA | N_.PLUTVY | N_.SNORCH }), naspat: () => n(null) }; }

/* ------------------------------------------------------------------ naháňačka ------------------------------------------------------------------ */
interface Brana { s: number; /** kto cestu zatvára: 0 Hmla, 1 Dymo */ z: number; A: THREE.Object3D; B: THREE.Object3D | null; off: (() => void) | null; voda?: boolean; on: boolean }
function brany(m: Run): Brana[] {
  const G = (s: number, z: number, A: THREE.Object3D, B: THREE.Object3D | null, voda = false): Brana => { for (const o of [A, B]) if (o) { rekvizita(m, o, ...na(s), YAW); o.visible = false; } return { s, z, A, B, off: null, voda, on: false }; };
  const stado = (n: number) => { const o = new THREE.Group(); for (let i = 0; i < n; i++) { const k = krava(); k.position.set(-9.4 + i * 3.1, 0, (i % 2) * 0.7 - 0.3); k.rotation.y = Math.PI / 2 + (i % 3 ? 0.12 : Math.PI - 0.1); k.scale.setScalar(1.15); o.add(k); } return o; }, jedna = () => { const o = new THREE.Group(), k = krava(true); k.position.set(5.5, 0, 0.3); k.rotation.y = 0.8; o.add(k); return o; };
  const L = [G(92, 0, plot(23), plot(23, 2.4)), G(116, 1, baliky(23), kamene(22)), G(140, 0, voda(10.8, 6), voda(2.2, 1.5), true), G(163, 1, stado(7), jedna()), G(183, 0, plot(23), plot(23, 2.4)), G(191.5, 1, baliky(23), kamene(22)), G(212, 1, stado(7), jedna()), G(220.5, 0, plot(23), plot(23, 2.4))]; m.clean(() => { for (const b of L) b.off?.(); }); return L;
}
export const HRA: { on: boolean; s: number; v: number; kto: number; stoj: boolean; dych: number; B: Brana[] } = { on: false, s: 0, v: 0, kto: 0, stoj: false, dych: 1, B: [] };
async function nahanacka(m: Run, S: Spomienka) {
  const p = P(), B = brany(m), Z = [-11.4, 11.4].map((w) => { const q = na(150, w); return solid(q[0], 1.5, q[1], 0.3, 3, 112, YAW); }), W = Object.assign(HRA, { on: true, s: C0, v: 0, kto: 0, stoj: false, dych: 1, B }); m.clean(() => { Z.forEach((f) => f()); HRA.on = false; p.brn = 1; if (p.override === 'plav') p.override = null; }); S.bezKruhu();
  const sw = () => { const x = p.pos.x - na(0)[0], z = p.pos.z - na(0)[1], u = [Math.sin(YAW), Math.cos(YAW)]; return x * u[0] + z * u[1]; };
  const H = new Hadka(m, CESTA, (q) => { W.kto = q.v; S.auto(q.v); for (const b of B) if (b.on) puf(...na(b.s, (R() - 0.5) * 12), 3, 8); }, 1.0); H.on = true; H.dalsia();
  const st = ukon(m, 'Stoj! Podrž túto verziu', 99, () => !g.freeze && !W.stoj && W.dych > 0.3 && W.s < 238, () => { W.stoj = true; H.stoj = true; g.snd.play('vrzg', p.pos.x, p.pos.z, 0.6); }); let daleko = false, plav = false, konec = false, ukaz = 0;
  m.on('tick', (dt: number) => {
    st.x = p.pos.x; st.z = p.pos.z; if (konec || g.freeze) return; const s = sw(), d = W.s - s; W.v = damp(W.v, W.s > 236 ? 0 : d < 9 ? 6.6 : d > 27 ? 3.5 : 4.7, 2.2, dt); W.s = Math.min(238, W.s + W.v * dt); S.s = W.s; S.vv = W.v; S.okraj.daj(...na(W.s - 16), 33, 13.2, YAW, 10);
    g.gfx.fx.desat = damp(g.gfx.fx.desat, W.stoj ? 0.8 : 0, 9, dt); if (W.stoj) { W.dych -= dt / 2.7; if (W.dych <= 0) { W.dych = 0; W.stoj = H.stoj = false; } } else W.dych = Math.min(1, W.dych + dt * 0.3); if ((ukaz -= dt) < 0) { ukaz = 0.12; m.bar('Dych na „Stoj!“', W.dych); m.bar('Spomienka', clamp(1 - (d - 8) / 40)); }
    for (const b of B) { if (!b.on && W.s > b.s + 7) { b.on = true; puf(...na(b.s), 6, 18); } if (!b.on) continue; const zav = W.kto === b.z, vo = Math.abs(s - b.s) < 1.15; b.A.visible = zav; if (b.B) b.B.visible = !zav; if (b.voda) continue; if (zav && !b.off && !vo) { const q = na(b.s); b.off = solid(q[0], 1.5, q[1], 11.2, 3, 0.42, YAW); } else if (!zav && b.off) { b.off(); b.off = null; } }
    const r = B.find((b) => b.voda)!, vRyb = r.on && W.kto === 0 && Math.abs(s - r.s) < 5.4; p.brn = vRyb ? 0.42 : 1; if (vRyb !== plav) { plav = vRyb; p.override = vRyb ? 'plav' : null; if (vRyb) g.snd.play('splash', p.pos.x, p.pos.z, 0.7); else if (p.h.mode === 'plav') p.h.set('idle'); }
    if (d > 32 && !daleko) { daleko = true; g.hud.toast('Spomienka ti *uniká*. Pridaj!'); } if (d < 26) daleko = false; if (d > 48) { konec = true; m.abort('Auto odišlo zo spomienky. Hmla aj Dymo si ho už pamätajú len ako autobus.'); }
    if (W.s > 236 && d < 8.5) konec = true;
  });
  await m.until(() => konec); m.bar('Dych na „Stoj!“', -1); m.bar('Spomienka', -1); g.gfx.fx.desat = 0; H.on = false; W.on = false; p.brn = 1; if (p.override === 'plav') p.override = null; g.mis.unspot(st); W.v = 0; S.vv = 0;
}

/* ------------------------------------------------------------------ záznam ------------------------------------------------------------------ */
const NAJDI: { a: number; b: number; d: Veta; co: string }[] = [
  { a: 2.36, b: 2.6, co: 'kto posúval kolíky', d: ['dano', 'Tri kríky v teniskách. A vedľa pes so salámou. Dobrý, zase?'] },
  { a: 2.63, b: 2.88, co: 'čo má auto na druhej strane', d: ['dano', 'Zajtra zápcha, aj na kruhovom objazde. To nie je reklama. To je priznanie.'] },
  { a: 9.45, b: 10.2, co: 'ako to dopadlo ráno', d: ['dano', 'Pole, dvaja spáči a svadobné auto. Dymo, prečo si v obleku?'] }];
export const ZAZ: { t: number; n: number; mam: boolean[]; on: boolean } = { t: 0, n: 0, mam: [], on: false };
async function zaznam(m: Run) {
  const W = 960, Q = 612, c = platno(m, W, Q, '', 'zaz'), Z = Object.assign(ZAZ, { t: 0.02, n: 0, mam: NAJDI.map(() => false), on: true }); let cas = 0, v = 0, blik = 0, rec = 0, drz = 0; m.clean(() => { Z.on = false; }); (g as any).kryt = 'kol'; m.clean(() => { (g as any).kryt = undefined; });
  const kresli = () => { const k = c.k, h = snimka(k, W, 540, Z.t, cas); k.fillStyle = '#17131f'; k.fillRect(0, 540, W, Q - 540); k.fillStyle = '#4a3f5e'; k.fillRect(40, 570, W - 80, 10); k.fillStyle = '#d9b04a'; k.fillRect(40, 570, (W - 80) * Z.t, 10); NAJDI.forEach((q, i) => { if (!Z.mam[i]) return; let a = 0; for (let j = 0; j < 200; j++) if (CAS(j / 200) < (q.a + q.b) / 2) a = j / 200; k.fillStyle = '#8fd06a'; k.beginPath(); k.arc(40 + (W - 80) * a, 575, 11, 0, 7); k.fill(); }); k.fillStyle = '#fff'; k.beginPath(); k.arc(40 + (W - 80) * Z.t, 575, 13, 0, 7); k.fill(); pis(k, '◀◀', 20, 576, 18, '#b9aed0'); pis(k, '▶▶', W - 20, 576, 18, '#b9aed0'); if (blik > 0) { k.fillStyle = `rgba(255,255,255,${blik * 0.7})`; k.fillRect(0, 0, W, 540); } return h; };
  const ciel = () => { const i = Z.mam.findIndex((q) => !q); m.obj(i < 0 ? '' : `Pretoč záznam a nájdi, *${NAJDI[i].co}*`); m.count('Záznam', `${Z.n} z ${NAJDI.length}`); }; ciel(); g.input.end();
  await m.until((dt) => { cas += dt; blik = Math.max(0, blik - dt * 3); rec -= dt; if (g.freeze) { kresli(); return false; } const I = g.input, [lx] = I.look(dt), x = clamp(I.moveX(), -1, 1); drz = Math.abs(x) > 0.2 ? Math.min(1, drz + dt * 0.7) : 0; v = damp(v, x * (0.07 + drz * 0.16), 9, dt); Z.t = clamp(Z.t + v * dt + lx * 0.18); const h = kresli();
    if (stlacil() && rec <= 0) { const i = NAJDI.findIndex((q, j) => !Z.mam[j] && h >= q.a && h <= q.b); if (i >= 0) { Z.mam[i] = true; Z.n++; blik = 1; g.snd.play('foto', P().pos.x, P().pos.z, 1); g.snd.ui('check'); rec = 1.2; m.talk([NAJDI[i].d]).catch(() => {}); ciel(); } else { g.snd.ui('back'); rec = 1; g.hud.toast(h > 3.2 && h < 9.4 ? 'Tu len *spia*. Šesť hodín v kuse.' : 'Tu sa nič nedeje. Teda okrem *nich dvoch*.'); } }
    return Z.n >= NAJDI.length && rec <= -2.6; }); m.count('Záznam', null); (g as any).kryt = undefined; Z.on = false; m.obj(''); return c;
}

/* ------------------------------------------------------------------ cesta domov ------------------------------------------------------------------ */
const DOM: P2 = [16814.5, 6324.8];
/** bránka pred domom: miesto na plote, jeho natočenie k ulici a jazdný pruh, kde sa dá zastaviť */
function branka() { const f = front(DOM[0], -DOM[1], 0), s = Math.sin(f[2]), c = Math.cos(f[2]), D = 10; g.phys.stream(f[0], f[1], true); const h = g.phys.cast(f[0] + s * D, 1.25, f[1] + c * D, -s, 0, -c, D, ig(0xffff, GR.ST | GR.LOW)), k = h ? D - h.t : 5; return { x: f[0] + s * k, z: f[1] + c * k, yaw: f[2] }; }
const ZLE: Veta[] = [['hmla', 'Teraz doľava. Alebo to bolo v piatok.'], ['dymo', 'Doprava, pri tom modrom aute.'], ['dano', 'To modré auto ide s nami.'], ['hmla', 'Stoj! Tu bývam. Nie, tu ma len raz našli.'], ['dymo', 'Betka by vedela. Tá vedela vždy všetko.'], ['dano', 'Povedal si jej to niekedy?'], ['dymo', 'Nie. Myslel som, že to vie.'], ['hmla', 'Kedysi bola pri mojom dome lampa.'], ['dano', 'To je v Šali presný popis každého domu.']];
/** pes pozná cestu: štekne na tú stranu, kam treba odbočiť */
function navigator(m: Run, c: Car, T: P2) { let t = 0, hh = 0, pos = '', on = true; m.on('tick', (dt: number) => { if (!on || g.freeze || P().car !== c || (t -= dt) > 0) return; t = 0.35; hh -= 0.35; const r = town.route(c.pos.x, c.pos.z, ...T); if (!r) return; const L = [c.pos.x, c.pos.z, ...town.routePts(r)]; let l = 0, i = 2, bx = L[0], bz = L[1]; for (; i < L.length; i += 2) { const d = hypot2(L[i] - L[i - 2], L[i + 1] - L[i - 1]); if (l + d > 26) { const k = (26 - l) / d; bx = L[i - 2] + (L[i] - L[i - 2]) * k; bz = L[i - 1] + (L[i + 1] - L[i - 1]) * k; break; } l += d; bx = L[i]; bz = L[i + 1]; } const a = wrapPi(Math.atan2(bx - c.pos.x, bz - c.pos.z) - c.yaw), s = Math.abs(a) > 2.2 ? '↻ otoč to' : a > 0.42 ? '◀ doľava' : a < -0.42 ? 'doprava ▶' : '▲ rovno'; m.count('Dobrý šteká', s); if (s !== pos) { pos = s; if (s[0] !== '▲') hh = 0; } if (hh <= 0 && s[0] !== '▲') { hh = 1.9; g.snd.play('haf', c.pos.x, c.pos.z, 0.9); PES.d?.ukaz('!', 0.8); } }); return () => { on = false; m.count('Dobrý šteká', null); }; }

const galaxia: Mission = { id: 'galaxia', name: 'Za rohom galaxie', sub: 'Dvaja svedkovia, šesť verzií', ico: 'G', npc: 'hmla', req: ['koliky'], rew: 340, run: async (m) => {
  const p = P(), d = p.h; if (!m.retry) BOD.galaxia = 0; const B0 = BOD.galaxia; let pes: Dobry = null as any, S: Spomienka = null as any; const hus = [g.peds.density, g.traffic.density], den = () => { if (g.hour < 9 || g.hour > 17) g.hour = 15.5; wx('jasno'); };
  m.clean(() => { [g.peds.density, g.traffic.density] = hus; g.gfx.sky.mesiac = 1; wx('jasno'); if (g.hour < 7 || g.hour > 21) g.hour = 16; g.gfx.fx.desat = 0; d.visible = true; for (const i of ['hmla', 'dymo']) { const h = g.peds.npcs.get(i)?.h; if (h) { h.visible = true; if (h.car) g.peds.unboard(h); } } });
  /* dvor čajovne: miestne súradnice kupoly */ const cj = SA.cajovna, dv = (x: number, z: number): P2 => [cj[0] + Math.cos(cj[2]) * x + Math.sin(cj[2]) * z, cj[1] - Math.sin(cj[2]) * x + Math.cos(cj[2]) * z], dv3 = (x: number, z: number, y: number): V3 => { const q = dv(x, z); return [q[0], town.height(...q) + y, q[1]]; };
  /** záber na jedného z dvojice na lavici */ const sed = (w: Kto, f = 34): Shot => { const h = m.who(w).h!, a = w === 'hmla'; return { p: dv3(a ? -1.35 : -3.0, a ? 6.7 : 6.0, 1.3), q: dv3(a ? -1.45 : -2.95, a ? 6.45 : 5.75, 1.28), l: [h.x, h.y + 0.86, h.z], t: 4, fov: f }; }, dn = (): Shot => ({ p: dv3(-2.3, 4.5, 1.25), q: dv3(-2.2, 4.6, 1.27), l: [d.x, d.y + 1.4, d.z], t: 4, fov: 40 }), zal = (): Shot => { const h = m.who('salka').h!; return { p: dv3(2.9, 7.5, 1.6), q: dv3(2.75, 7.25, 1.6), l: [h.x, h.y + 1.6, h.z], t: 4, fov: 38 }; }, hm = () => m.who('hmla').h!, dy = () => m.who('dymo').h!, STO = dv(0.7, 6.6), DAL = dv(-0.9, 6.9);

  /* ------------------------------------------------------------------ spomienka: čo je pravda ------------------------------------------------------------------ */
  if (B0 < 2) {
    if (!m.retry) {
      den(); pes = pesMisia(m, ...dv(1.7, 6.0), cj[2] + Math.PI + 0.4); pes.obojok(true); pes.mod = 'sed'; stand(...STO, ...dv(-1.6, 3.7));
      /* čajovníčka tu ešte nemusí stáť, ak hráč pribehol práve teraz */ pozri(actor(m, 'salka', ...(SA.salka as V3), 'idle'), d.x, d.z);
      await m.cut([{ p: dv3(7.2, 11.5, 2.7), q: dv3(6.2, 10.4, 2.3), l: dv3(-0.7, 3.6, 1.35), t: 4.2, fov: 46, say: [['dano', 'Vraj ste pri obchvate videli ufo.']] }, { ...sed('hmla'), say: [['hmla', 'Videli. Malo maják a sadilo kolíky.']] }, { ...sed('dymo'), say: [['dymo', 'Nesadilo. Vyťahovalo.']] }, { ...dn(), say: [['dano', 'Tak sadilo, alebo vyťahovalo?']] }, { ...zal(), say: [['salka', 'Takto sa hádajú od utorka. Čaj im už trikrát vystydol.']] }, { ...dn(), say: [['dano', 'Skúste to od začiatku. Presne tak, ako to bolo.']] }, { ...sed('hmla'), say: [['hmla', 'Zavri oči. Bola noc.']] }, { ...sed('dymo'), say: [['dymo', 'Bolo poludnie.']] }, { ...sed('hmla', 28), say: [['hmla', 'Bola noc, Dymo. Ty si mal zavreté oči.']] }], { keep: true });
    }
    await scene(m, () => { g.peds.density = g.traffic.density = 0; S = new Spomienka(m); S.co(-1); noc(); m.free(); pes = pesMisia(m, ...na(C0 - 10.4, 2.6), YAW); pes.obojok(true); if (B0 < 1) stand(...na(C0 - 12.4, 1.2), ...na(C0)); else { stand(...na(C0 - 9, 0.6), ...na(C0)); S.kto(4); S.auto(0); } }, m.retry ? 0.3 : 0.7);
    const lampa = new Baterka(m, d, 13, 2.4); d.svet = true; let sviet = true; m.on('tick', () => { if (!sviet) return; lampa.smer = clamp(wrapPi(p.yaw - d.yaw), -1.3, 1.3); lampa.sklon = clamp(0.1 - p.pitch * 0.8, -0.35, 0.6); if (g.freeze || g.night < 0.3) lampa.o.visible = false; else lampa.tik(); }); m.clean(() => lampa.off());
    pes.rob = 'za'; pes.sluzi = true; PES.dot = true;
    if (B0 < 1) {
      if (!m.retry) { const sh = (w: number, y: number): Shot => ({ p: na3(C0 - 18.6, w, y), q: na3(C0 - 17, w * 0.8, y * 0.86), l: na3(C0, 0, 1), t: 3, fov: 52 });
        await m.cut([{ ...sh(5, 4.4), say: [['dano', 'Toto pole poznám. Len vtedy malo aj kraje.']] }, { p: na3(C0 - 9.5, -4.6, 1.7), q: na3(C0 - 8.6, -5.2, 1.6), l: na3(HL[0], HL[1] - 0.2, 0.75), t: 3.4, fov: 44, say: [['hmla', 'Ďalej si to nepamätáme. Tam radšej nechoď.']] }, { p: na3(C0 - 6.5, 4.4, 1.5), q: na3(C0 - 5.6, 5.0, 1.4), l: na3(DL[0], DL[1] + 0.2, 0.75), t: 3, fov: 44, f: () => { obloha(12.6, 1.2, 0); g.gfx.sky.mesiac = 1; }, say: [['dymo', 'A bolo poludnie!']] }, { ...sh(0, 5.0), f: () => noc(), say: [['hmla', 'Bola noc, Dymo.']] }]); }
      /* tri spory */
      const nit = { n: 3 }, K = [kolaje(15), teniska(), hodinky()], O = SPORY.map((q, i) => { const o = rekvizita(m, K[i], ...na(q.p[0] - (i ? 0 : 4), i ? q.p[1] : 0), YAW + (i ? Math.PI + (i === 1 ? 0.25 : -0.2) : 0)); return o; }), stopa = O.map(() => false), pr = prezlec(m); m.count('Niť rozprávania', '3 z 3'); const vypni = () => { pes.ciele = []; };
      for (let i = 0; i < 3; i++) {
        const q = SPORY[i], b = na(...q.p); let hot = false, stoji = 0, vid = 0, kopa = false; if (i > 0) S.auto(R() < 0.5 ? 0 : 1);
        const H = new Hadka(m, q.L, (z) => { if (i === 0) S.co(z.v); else if (i === 1) { S.kto(z.v); S.auto(1 - Math.max(0, S.far)); } else { const o = OBLOHY[z.v]; obloha(...o); g.gfx.sky.mesiac = z.v === 3 ? 5.5 : 1; S.auto(1 - Math.max(0, S.far)); } }, 1 + i * 0.08);
        Object.assign(SPOM, { H, i, ok: q.ok, p: b, on: true }); pes.ciele = [{ k: 0, x: b[0], z: b[1], n: 'dôkaz', r: 60, on: () => !stopa[i], f: () => [{ p: na(q.p[0] - 0.7, q.p[1] - 0.7), v: 4.4 }, { kam: b }, { cuch: 1.4 }, { stek: 2 }, { f: () => { kopa = true; pes.mod = 'sed'; g.hud.blips.set('m:dok', { x: b[0], z: b[1], c: '#f0b429', big: true, name: 'Dôkaz' }); g.hud.toast('Dobrý našiel *dôkaz*.'); } }] }];
        const oko = ukon(m, q.co, 1.9, () => !stopa[i] && !g.freeze, async () => { H.stoj = true; const c = { p: na3(q.p[0] - 1.5, q.p[1] + 0.5, 1.25) as V3, l: na3(q.p[0], q.p[1], 0.03) as V3 }; if (i === 2) { c.p = na3(q.p[0] - 0.42, q.p[1] + 0.1, 0.42); } else if (i === 1) c.p = na3(q.p[0] - 0.62, q.p[1] + 0.16, 0.7); const me = g.gfx.sky.mesiac; d.visible = false; g.gfx.sky.mesiac = 10; await m.cut([{ p: c.p, q: [c.p[0], c.p[1] - 0.08, c.p[2]], l: c.l, t: 3, fov: 44, say: [q.rec] }]); g.gfx.sky.mesiac = me; d.visible = true; stopa[i] = true; g.hud.blips.delete('m:dok'); g.snd.ui('check'); H.stoj = false; m.obj(`${q.obj} Zastav spomienku pri *správnej verzii*`); }); oko.x = b[0]; oko.z = b[1];
        const st = ukon(m, 'Stoj! Takto to bolo', 99, () => !g.freeze && !hot && stoji <= 0 && H.v >= 0 && (stopa[i] || near(b) > 2.1), async () => {
          if (!stopa[i]) { stoji = 1; m.say('dano', 'Najprv dôkaz. Inak sa tu budeme hádať traja.', { nowait: true }).catch(() => {}); return; } const z = H.v; H.stoj = true; stoji = 9; g.snd.play('vrzg', p.pos.x, p.pos.z, 0.8);
          if (z === q.ok) { hot = true; g.snd.ui('ok'); await m.talk(q.ano); vid = 1; return; } nit.n--; g.snd.ui('back'); m.count('Niť rozprávania', `${nit.n} z 3`); await m.talk(q.zle[z]); if (nit.n <= 0) { m.fail('Hmla zaspal uprostred vety. Dymo uprostred slova.'); } if (m.retry || nit.n === 1) g.hud.toast(`Pomôcka: *${q.rec[1]}*`); H.stoj = false; stoji = 0; }); m.on('tick', (dt: number) => { if (SPOM.H !== H || !SPOM.on) return; st.x = p.pos.x; st.z = p.pos.z; g.gfx.fx.desat = damp(g.gfx.fx.desat, H.stoj && !g.freeze ? 0.85 : 0, 9, dt); if (stoji > 0 && stoji < 5) stoji -= dt; });
        m.obj(`${q.obj} Najprv nájdi *dôkaz*`); H.on = true; H.dalsia(); if (i === 0) g.hud.help(TCH ? 'S každou vetou sa spomienka zmení. Dôkaz nájdeš *na zemi*, pomôže *[HĽADAJ]*. Potom spomienku zastav tlačidlom *[E]*.' : 'S každou vetou sa spomienka zmení. Dôkaz nájdeš *na zemi*, pomôže pes: podrž *[Q]* a *[W]*. Potom spomienku zastav klávesom *[E]*.', '', 14); if (m.retry && i === 0) g.hud.blips.set('m:dok', { x: b[0], z: b[1], c: '#f0b429', big: true, name: 'Dôkaz' });
        await m.until(() => hot && vid > 0); vypni(); void kopa; H.on = false; g.mis.unspot(oko); g.mis.unspot(st); if (i === 0) S.co(3); if (i === 1) S.kto(4); if (i === 2) noc(); m.obj(''); SPOM.on = false; g.gfx.fx.desat = 0;
        if (i === 0) { await m.wait(0.3); await m.talk([['hmla', 'A vedľa sedel pes.'], ['dymo', 'Sedel. Žltý, jedno ucho ohnuté.'], ['dano', 'Počkať. Na tom sa zhodnete?'], ['dymo', 'Psa si človek nepomýli.']]); pes.zahod(); pes.mod = 'sed'; pes.ukaz('…', 2.6); await m.say('dano', 'Dobrý! Ty si bol pri tom?'); g.hud.toast('Na psovi sa *zhodli obaja*. Čo sa v spomienke nemení, to sa naozaj stalo.'); await m.wait(1.2);
          /* ako si pamätajú Dana */ await m.say('hmla', 'A stál tam ešte nejaký kapitán.'); pr.kapitan(); await m.wait(1.1); await m.say('dymo', 'Nie. Potápač.'); pr.potapac(); await m.wait(1.1); await m.say('dano', 'To som ja! A vôbec som tam nebol.'); pr.naspat(); await m.say('hmla', 'Vidíš? Ani on si to nepamätá.'); }
        if (i === 1) await m.wait(0.8);
      }
      m.count('Niť rozprávania', null); await m.wait(0.5); /* kríky vytiahnu kolíky a posunú ich o meter */ let k = 0, ide = true; m.on('tick', (dt: number) => { if (!ide) return; k = Math.min(1, k + dt / 1.6); S.ks.forEach((o, i) => { if (Math.abs(KDE[i] - C0) < 24) { const q = na(KDE[i], k); o.position.set(q[0], town.height(...q) + Math.sin(k * Math.PI) * 0.5, q[1]); } }); S.sad.forEach((A, i) => { const o = A[4]; o.position.y = town.height(o.position.x, o.position.z) + Math.abs(Math.sin(k * 12 + i)) * 0.22 * (k < 1 ? 1 : 0); }); if (k >= 1) ide = false; });
      g.snd.play('zvon', ...na(C0), 0.5); await m.cut([{ p: na3(C0 - 8, -6.5, 2.6), q: na3(C0 - 6.6, -6, 2.3), l: na3(C0 + 9, 0.6, 0.7), t: 3.6, fov: 48, say: [['dano', 'Meter vedľa. Presne ako u Olívie.']] }, { p: na3(C0 + 9, 7, 2.0), q: na3(C0 + 8, 6.6, 1.9), l: na3(C0 + 0.5, 0, 1.3), t: 3, fov: 46, say: [['dymo', 'A potom to odišlo!'], ['hmla', 'Odletelo to, Dymo. Aj s majákom.']] }]); BOD.galaxia = 1; stand(...na(C0 - 9, 0.6), ...na(C0 + 20));
    }

    /* ------------------------------------------------------------------ naháňačka ------------------------------------------------------------------ */
    for (const o of S.sad.flat()) o.visible = false; pes.zahod(); pes.rob = 'za'; m.say('dano', 'Akú to malo farbu? Rýchlo, kým si to pamätáte!', { nowait: true }).catch(() => {}); m.obj('Bež za dodávkou, kým si ju *ešte pamätajú*'); g.hud.help(TCH ? 'Cestu raz zatvára Hmla, raz Dymo. Prebehni, keď je voľná. Tlačidlo *[E]* podrží verziu, ktorá ti vyhovuje.' : 'Cestu raz zatvára Hmla, raz Dymo. Prebehni, keď je voľná. *[E]* podrží verziu, ktorá ti vyhovuje. Beží sa so *[Shift]*.', '', 11);
    await nahanacka(m, S); m.obj('');
    /* každý ležal na inej strane */ S.s = 238; S.auto(2); const kon = 238, hs = (h: Human, w: number) => { const q = na(kon - 0.6, w); h.x = q[0]; h.z = q[1]; h.y = town.height(...q); h.set('idle'); h.v = 0; pozri(h, ...na(kon)); }; hs(S.H, -4.6); hs(S.Y, 4.6); S.okraj.daj(...na(kon - 2), 17, 17, YAW, 10); pes.zahod(); pes.poloz(...na(kon - 6, 1.4), YAW); pes.mod = 'sed'; stand(...na(kon - 5.6, -0.2), ...na(kon)); g.gfx.fx.desat = 0;
    const zad = (w: number, y = 1.7): V3 => na3(kon - 7.6, w, y);
    await m.cut([{ p: na3(kon - 3.4, -6.9, 1.7), q: na3(kon - 3.0, -6.6, 1.65), l: na3(kon - 0.2, -1.6, 1.25), t: 3.6, fov: 50, say: [['hmla', 'Vidíš? Žltá. Ako horčica.']] }, { p: na3(kon - 3.4, 6.9, 1.7), q: na3(kon - 3.0, 6.6, 1.65), l: na3(kon - 0.2, 1.6, 1.25), t: 3.6, fov: 50, say: [['dymo', 'Vidíš? Modrá. Ako more.']] }, { p: na3(kon - 1.4, -2.2, 1.9), q: na3(kon - 1.6, -2.0, 1.85), l: na3(kon - 5.6, -0.2, 1.45), t: 4, fov: 42, f: () => { S.auto(2); }, say: [['dano', 'Vidím. Každý ste ležali na inej strane.']] }, { p: zad(-1.4), q: na3(kon - 6.6, -0.7, 1.6), l: na3(kon, 0.1, 1.3), t: 4, fov: 48, say: [['hmla', 'A tá krava?'], ['dano', 'Krava je na dverách. Predáva mlieko.']] }, { ...ots(S.H, d, 1, 4, 40), say: [['hmla', 'Takže sme mali pravdu obaja?']] }, { ...ots(S.Y, d, -1, 4, 40), say: [['dymo', 'To sa nám ešte nestalo.']] }], { keep: true });
    sviet = false; lampa.off(); d.svet = false; BOD.galaxia = 2; PES.dot = false;
  }

  /* ------------------------------------------------------------------ záznam z ďalekohľadu ------------------------------------------------------------------ */
  const dvor = () => { if (S) { S.naspat(); S.on = false; S.okraj.m.visible = false; } g.gfx.sky.mesiac = 1; g.hour = 18.2; wx('jasno'); [g.peds.density, g.traffic.density] = hus; const s = (id: string, q: V3) => { const h = actor(m, id, q[0], q[1], q[2], 'sit'); h.y = town.height(q[0], q[1]) + 0.36; h.visible = true; h.ai.kind = 'free'; h.set('sit'); h.yaw = q[2]; h.x = q[0]; h.z = q[1]; return h; }; s('hmla', SA.hmla as V3); s('dymo', SA.dymo as V3); actor(m, 'salka', ...(SA.salka as V3), 'idle'); pes = pesMisia(m, ...dv(1.9, 6.3), cj[2] + Math.PI + 0.4); pes.obojok(true); pes.mod = 'sed'; };
  if (BOD.galaxia < 3) {
    await scene(m, () => { dvor(); m.free(); rekvizita(m, dalekohlad(), ...DAL, cj[2] - 0.6); stand(...STO, ...dv(-1.8, 3.6)); });
    if (!m.retry || B0 < 2) await m.cut([{ ...zal(), say: [['salka', 'Mohli ste sa rovno spýtať jeho. Ten nikdy neklame.']] }, { ...dn(), say: [['dano', 'Koho sa mám spýtať?']] }, { p: dv3(2.6, 8.6, 1.5), q: dv3(2.2, 8.2, 1.45), l: dv3(-0.9, 6.7, 1.2), t: 4, fov: 40, say: [['salka', 'Ich ďalekohľadu. Nahráva každú noc.']] }, { ...sed('hmla'), say: [['hmla', 'Aby sme ráno vedeli, čo sme videli.']] }], { keep: true });
    m.free(); p.lock = true; pozri(d, ...DAL); d.set('work'); const oko = { p: dv3(1.5, 8.4, 1.75), l: dv3(-0.6, 5.6, 1.15) }; p.cine = () => { const c = g.cam; c.position.set(...oko.p); c.up.set(0, 1, 0); c.fov = 44; c.updateProjectionMatrix(); c.lookAt(...oko.l); c.updateMatrixWorld(); g.gfx.fx.blur = 0; };
    g.hud.help(TCH ? 'Záznam pretáčaš *páčkou* do strán alebo ťahom. Keď niečo vidíš, stlač *[BÚCHAJ]*.' : 'Záznam pretáčaš *[A]* a *[D]* alebo myšou. Keď niečo vidíš, stlač *[E]*.', '', 12); const c = await zaznam(m); c.off(); d.set('idle'); p.cine = null; p.lock = false;
    /* vážne aj smiešne */ stand(...STO, ...dv(-1.8, 3.6)); pes.mod = 'lez';
    await m.cut([{ ...sed('dymo'), say: [['dymo', 'To som ja? Prečo mám na sebe oblek?']] }, { ...zal(), say: [['salka', 'Lebo bola sobota. O desiatej si sa ženil.']] }, { ...sed('dymo', 28), say: [['dymo', 'A… bolo to pekné?']] }, { ...zal(), say: [['salka', 'Neviem. Spal si. Betka sem volala trinásťkrát.']] }, { p: dv3(1.9, 8.6, 1.5), q: dv3(1.5, 7.9, 1.35), l: dv3(-2.0, 3.6, 0.95), t: 3.4, fov: 40 }, { ...sed('hmla'), say: [['hmla', 'Mal som ho tam odviezť. Zaspal som prvý.']] }, { ...ots(d, hm(), -1, 4, 40), say: [['dano', 'A na to pole ste prišli ako?']] }, { ...sed('hmla'), say: [['hmla', 'Autom. Vodičák mi vzali ráno a robotu v pondelok.']] }, { ...ots(d, hm(), -1, 4, 38), say: [['dano', 'Mohol si niekoho zraziť, Hmla.']] }, { ...sed('hmla', 25), say: [['hmla', 'Viem. Toto si pamätám úplne presne.']] }, { ...ots(d, hm(), 1, 4, 40), say: [['dano', 'Vstávajte. Odveziem vás domov.']] }], { keep: true });
    BOD.galaxia = 3;
  }

  /* ------------------------------------------------------------------ domov ------------------------------------------------------------------ */
  const f0 = front(DOM[0], -DOM[1], 7), T = lane(f0[0], f0[1]); let c: Car = null as any; const st = (() => { const a = lane(17150, 5857, ...DOM), q = town.route(a.x, a.z, T.x, T.z); if (!q) return a; const L = [a.x, a.z, ...town.routePts(q)]; let l = 0; for (let i = 2; i < L.length; i += 2) { const dx = L[i] - L[i - 2], dz = L[i + 1] - L[i - 1], k = hypot2(dx, dz); if (l + k > 13) { const u = (13 - l) / k; return { x: L[i - 2] + dx * u, z: L[i - 1] + dz * u, yaw: Math.atan2(dx, dz) }; } l += k; } return a; })();
  await scene(m, () => { dvor(); m.free(); g.hour = 18.6; c = m.car('loganka', st.x, st.z, st.yaw, { col: 0x5a8f7a, vital: 'Loganka to vzdala. Hmla s Dymom idú pešo a nevedia kam.' }); for (const h of [hm(), dy()]) { h.set('idle'); g.peds.board(h, c); } p.enter(c, true); pes.zahod(); pes.rob = 'za'; pes.sluzi = true; });
  m.obj('Odvez Hmlu a Dyma *domov*. Cestu pozná len Dobrý'); g.hud.help('Hmla s Dymom poradia zle. *Pes šteká na tú stranu*, kam treba odbočiť. Smer vidíš pri jeho mene.', '', 12); const ticho = navigator(m, c, [T.x, T.z]); let bliz = false;
  (async () => { await m.wait(1.5); await m.talk([['dano', 'Tak kde bývate?'], ['hmla', 'Rovno. Potom ešte viac rovno.'], ['dymo', 'Doľava. Pri tom strome, čo tu už nie je.'], ['dano', 'Dobrý, ty vieš kam?']]); g.snd.play('haf', c.pos.x, c.pos.z, 1); for (let i = 0; i < ZLE.length && !bliz; ) { await m.wait(3.6); if (bliz) break; do { await m.talk([ZLE[i++]]); } while (i < ZLE.length && ZLE[i][0] === 'dano' && !bliz); } })().catch(() => {});
  m.on('tick', () => { if (!bliz && hypot2(c.pos.x - T.x, c.pos.z - T.z) < 60) { bliz = true; m.goal(T.x, T.z, 4.5, 1.4, 'Domov'); } }); await m.until(() => p.car === c && hypot2(c.pos.x - T.x, c.pos.z - T.z) < 6.5 && Math.abs(c.speed) < 1.2); m.nogoal(); m.obj(''); ticho(); bliz = true;
  await m.fade(1, 0.4); p.leave(true); const F = branka(), os = Math.sin(F.yaw), oc = Math.cos(F.yaw), pm = (a: number, b: number): P2 => [F.x + os * (a + 1.25) + oc * b, F.z + oc * (a + 1.25) - os * b]; rekvizita(m, odkaz(), F.x + os * 0.06, F.z + oc * 0.06, F.yaw, town.height(F.x, F.z) + 1.36); const pm3 = (a: number, b: number, y: number): V3 => { const q = pm(a, b); return [q[0], town.height(...q) + y, q[1]]; }, H = hm(), Y = dy(); for (const [h, q] of [[H, pm(0.9, -1.5)], [Y, pm(-0.35, 0.15)]] as [Human, P2][]) { if (h.car) g.peds.unboard(h); h.ai.kind = 'free'; h.set('idle'); h.v = 0; h.x = q[0]; h.z = q[1]; h.y = town.height(...q); h.visible = true; } Y.yaw = F.yaw + Math.PI; pozri(H, Y.x, Y.z); stand(...pm(1.7, 0.9), Y.x, Y.z); pes.zahod(); pes.rob = 'nic'; pes.poloz(...pm(2.0, -0.6), F.yaw + Math.PI); pes.mod = 'sed'; await m.wait(0.3); void g.hud.fade(0, 0.5);
  await m.cut([{ p: pm3(4.8, 3.4, 1.9), q: pm3(4.2, 2.9, 1.75), l: pm3(-0.4, -0.1, 1.15), t: 3.6, fov: 46, say: [['dymo', 'Na bránke je odkaz. Od Betky.']] }, { p: pm3(-0.3, 0.6, 1.5), q: pm3(-0.45, 0.45, 1.46), l: pm3(-1.2, 0.02, 1.36), t: 4.6, fov: 34, f: () => { const q = pm(-0.2, -0.75); Y.x = q[0]; Y.z = q[1]; }, say: [['dymo', 'Torta je v mrazničke. Ona je u mamy.']] }, { ...ots(d, Y, 1, 4, 40), f: () => { pozri(Y, d.x, d.z); pozri(d, Y.x, Y.z); }, say: [['dano', 'Zavolaj jej.']] }, { p: pm3(1.9, 0.3, 1.55), q: pm3(1.75, 0.2, 1.52), l: pm3(-0.2, -0.75, 1.42), t: 3, fov: 36, say: [['dymo', 'Možno zajtra.']] }, { ...ots(d, Y, 1, 4, 38), say: [['dano', 'Dnes. A povedz jej pravdu. Prvýkrát len jednu verziu.']] }, { p: pm3(3.4, -0.4, 1.6), q: pm3(3.1, -0.5, 1.55), l: [H.x, town.height(H.x, H.z) + 1.45, H.z], t: 3.6, fov: 38, f: () => { pozri(H, d.x, d.z); Y.set('phone'); }, say: [['hmla', 'A kde vlastne bývam ja?']] }, { p: pm3(3.9, 0.7, 0.75), q: pm3(3.6, 0.5, 0.72), l: pm3(2.0, -0.6, 0.5), t: 2.2, fov: 40, f: () => { pes.yaw = F.yaw + Math.PI / 2 + Math.PI; pes.ukaz('!', 2); pes.stekni(1); g.snd.play('haf', pes.x, pes.z, 1); } }, { p: pm3(3.4, -0.4, 1.6), q: pm3(3.2, -0.45, 1.56), l: [H.x, town.height(H.x, H.z) + 1.45, H.z], t: 4.4, fov: 36, say: [['hmla', 'Aha, vedľa. Zo Šale ani pes neni stratený.']] }, { ...ots(d, H, -1, 4, 40), say: [['dano', 'Pes nie. Vy dvaja ste to mali tesné.']] }], { keep: true });
  await m.fade(1, 0.5); if (Y.mode === 'phone') Y.set('idle'); vezmiPsa(true); m.free(); stand(...pm(3.4, 1.6), T.x, T.z); await m.wait(0.3); void g.hud.fade(0, 0.7);
} };

export const SAL4 = [galaxia];
