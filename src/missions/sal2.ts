import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human } from '../actors/human';
import type { Mission, Run } from './core';
import { actor } from './ai';
import { conv, ots, scene, stand, wx } from './scene';
import { ukon } from './story3';
import { BOD } from './gal';
import { postav, rekvizita } from './galset';
import { vRuke } from './sncset';
import { osoba } from './ser1';
import { SA, vezmiPsa } from './sal';
import { Dobry, HELP_PES, PES, pesMisia, type Krok } from './dobry';
import { Dvor, Stevard, type Diera, type P2, type Prek } from './dvor';
import { acko, bariery, bunka, debny, klucik, krabicka, langos, nalepka, obrusok, omrvinky, plot, pohar, prives, pult, rezen, stolLep, taska, vesiak, viecko } from './sal2set';
import { TCH } from '../ui/touch';
import { clamp, hypot2, smooth, vyber, wrapPi } from '../core/util';

/** Ani pes: uzmieriť urazeného psa mlčaním, ísť po stope podľa chvosta a poslať ho pod plot skladu, kde z cudzích desiat robia domáce. */
type V3 = [number, number, number]; type Veta = [string, string];
const P = () => g.player, H = Math.PI, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);

/* ------------------------------------------------------------------ sklad na odstavnej ploche ------------------------------------------------------------------ */
const STRED: P2 = [16232, 6118], OS: P2 = [36.6, 15.9], HU = 17, HV = 12, BRANA: P2 = [0, 4];
const PREK: Prek[] = [{ u: -12.2, v: -8.6, a: 3.05, b: 1.3, h: 2.7 }, { u: 9.5, v: 8.6, a: 4.25, b: 1.25, h: 3.4, pod: true }, { u: -3.5, v: -2.2, a: 1.7, b: 0.47, h: 0.9 }, { u: 11.2, v: -3.4, a: 1.35, b: 0.5, h: 1.4 }, { u: -9.5, v: 5.2, a: 0.5, b: 1.35, h: 1.4 }, { u: 1.2, v: 3.2, a: 1.35, b: 0.5, h: 1.4 }, { u: 6, v: -7.6, a: 1.75, b: 0.35, h: 1.05 }, { u: -13.9, v: 0.6, a: 0.7, b: 0.7, h: 2 }];
const DIERY: Diera[] = [{ u: 17, v: 4, k: 0 }, { u: -11, v: 12, k: 1 }, { u: -17, v: 1, k: 0 }];
/** debny: kam sa pes postaví a čo v nich je */
const DEBNY: [number, number, 'taska' | 'rezen' | ''][] = [[13.15, -3.4, 'taska'], [-10.7, 5.2, 'rezen'], [1.2, 4.4, '']];
const OBCH1: [number, number, number?][] = [[7, 0.5], [-6.4, 0.9, 1.6], [-6.4, 8.8], [3.2, 9.2, 1.6], [7.2, 5.4]], OBCH2: [number, number, number?][] = [[12.6, 0.6], [4.2, 0.2, 1.2], [3.6, -5.4], [12.8, -5.8, 1.6]];
const HACIK: P2 = [-5.9, -2.5];
/** čo hovoria dozorcovia medzi sebou, kým nič nepočujú */
const RECI: Veta[] = [['stevard2', 'Čo mám napísať na štrúdľu?'], ['stevard', 'Domáca desiata. Všetko je domáca desiata.'], ['stevard2', 'V tejto je fotka celej rodiny.'], ['stevard', 'Tú nechaj. To je domácky dojem.'], ['stevard2', 'Môžem si jednu zjesť?'], ['stevard', 'Môžeš. Za deväť eur.'], ['stevard2', 'A čo keď niekto spozná svoju vlastnú?'], ['stevard', 'Tak bude vedieť, že je dobrá.']];
/** výkriky dozorcov: keď niečo počujú, keď nič nenájdu a keď zbadajú psa */
const KRIK1: [string[], string[], string[]] = [['Kto to tam šteká?', 'Haló! Je zatvorené!', 'Počul som psa. Alebo zákazníka.'], ['Nič. Asi konkurencia.', 'Zase nič. Ako celá moja kariéra.'], ['Pes v sklade! Von!', 'Dnu sa nesmie! Ani po štyroch!', 'Kšá! Pes stojí osem eur!']];
const KRIK2: [string[], string[], string[]] = [['To bolo tu niekde…', 'Psst! Kľúč, ty sa nehýb.'], ['Prelepené, zabudnuté.', 'Asi mi škŕkalo v bruchu.'], ['Pes! A nemá nálepku!', 'Stoj! Toto nie je jedáleň!']];
/** čo povie Dano, keď psa vyhodia */
const VYHOD = ['Nič si z toho nerob. Mňa by vyhodili tiež.', 'Skús to, keď sa pozerá inam. Ako na úrade.'];

/** odtiahne autá aj chodcov z odstavnej plochy a nové tam nepustí */
function uprac(m: Run) {
  const [x, z] = STRED, b = { x, z, r: 30 }, hu = g.traffic.density, pe = g.peds.density; g.traffic.blocked.push(b); g.traffic.density = Math.min(hu, 0.4); g.peds.density = Math.min(pe, 0.3); g.peds.quiet = true; m.clean(() => { const i = g.traffic.blocked.indexOf(b); if (i >= 0) g.traffic.blocked.splice(i, 1); g.traffic.density = hu; g.peds.density = pe; g.peds.quiet = false; });
  const f = () => { for (const c of [...g.fleet.cars]) if (c !== P().car && !c.tag.startsWith('m') && hypot2(c.pos.x - x, c.pos.z - z) < 27) { const t = g.traffic.of(c); if (t) g.traffic.remove(t); else { g.traffic.drop(c); c.dispose(); } } for (const h of [...g.peds.list]) if (hypot2(h.x - x, h.z - z) < 23 && !h.ai?.keep) g.peds.kill(h); }; f(); let t = 0; m.on('tick', (dt: number) => { if ((t -= dt) < 0) { t = 1; f(); } });
}
/** postaví sklad; f2 = druhá časť s kľúčom */
function sklad(m: Run, pes: Dobry) {
  uprac(m); const D = new Dvor(m, ...STRED, OS, HU, HV, PREK, DIERY); D.pes = pes; const o = plot(HU, HV, DIERY, ...BRANA), r = (q: THREE.Object3D, u: number, v: number, a = 0) => { const [x, z] = D.w(u, v); return rekvizita(m, q, x, z, D.yaw + a, D.y); }; rekvizita(m, o, D.cx, D.cz, D.yaw, D.y); const vrata = D.steny(BRANA);
  r(bunka(), -12.2, -8.6); r(prives(), 9.5, 8.6); r(stolLep(), -3.5, -2.2); r(debny(1), 11.2, -3.4); r(debny(2), -9.5, 5.2, H / 2); r(debny(3), 1.2, 3.2); r(bariery(), 6, -7.6); r(pohar(), -13.9, 0.6, 0.4); r(vesiak(), HACIK[0], HACIK[1]); r(pult(), 7.5, -14.6, H); r(acko(), 10.1, -15.8, H); const kl = r(klucik(), HACIK[0], HACIK[1]); { const q = D.w(HACIK[0], HACIK[1] + 0.11); kl.position.set(q[0], D.y + 0.76, q[1]); kl.updateMatrixWorld(true); }
  const w = (id: string, u: number, v: number, du: number, dv: number, md: any = 'idle') => { const q = D.w(u, v); return actor(m, id, q[0], q[1], D.smer(du, dv), md); }, ra = w('rampa', 7.5, -13.75, 0, -1, 'predaj'), st = w('stojaci', 6.7, -16.0, 0.1, 1);
  const S1 = new Stevard(D, 'stevard', OBCH1), S2 = new Stevard(D, 'stevard2', [[-3.5, -3.25]], D.smer(0, 1), 'work'); S2.slepy = true; S2.hluchy = true; S1.reci = KRIK1; S2.reci = KRIK2;
  return { D, S1, S2, ra, st, o, kl, vrata };
}
type Sklad = ReturnType<typeof sklad>;

/* ------------------------------------------------------------------ misia 2 ------------------------------------------------------------------ */
/** kam pes prebehne, keď k nemu Dano beží */
const MIESTA: P2[] = [[16334.8, 6143.2], [16325.6, 6153.6], [16342.6, 6152.4], [16331.9, 6137.4]];
/** stopa: kde čo leží, ako to vyzerá a čo na to Dano */
const STOPA: { b: () => P2; o: () => THREE.Object3D; s: string }[] = [
  { b: () => [16357.6, 6164.4], o: obrusok, s: 'Babkin obrúsok. Poskladaný na štyri. Toto žiadny pes nespravil.' },
  { b: () => [16279.2, 6148.6], o: omrvinky, s: 'Omrvinky, pekne v rade. Pes by po sebe upratal.' },
  { b: () => [16262.5, 6137.6], o: nalepka, s: 'Nálepka. Domáca desiata, deväť eur. Za môj rezeň by som toľko nedal ani ja.' },
];
/** lákadlá, kým treba mlčať */
const LAKADLA: [number, string, string, string][] = [[1.9, 'phone', '*[E]* Zdvihnúť telefón', 'Zdvihol si. Irma sa pýtala, či si jedol. *Pes si to vypočul celé.*'], [4.6, 'clovek', '*[E]* Prikývnuť pánovi', 'Prikývol si. *Pes si to zapamätal.*'], [7.2, 'nuda', '*[medzerník]* Vstať, veď koľko tu budeš sedieť', 'Chcel si vstať. *Pes tiež, ale preč.*']];

const anipes: Mission = { id: 'anipes', name: 'Ani pes', sub: 'Domáca desiata', ico: 'D', npc: 'autobusar', req: ['zapcha'], rew: 280, run: async (m) => {
  const p = P(), d = p.h; if (!m.retry) BOD.anipes = 0; const den = () => { if (g.hour < 8 || g.hour > 16.5) g.hour = 11; wx('jasno'); };
  let K: Sklad = null as any, pes: Dobry = null as any, au: Human = null as any; const [ax, az, ay] = SA.autobusar, [px, pz, py] = SA.pes, B0 = BOD.anipes;
  await scene(m, () => { den(); pes = pesMisia(m, px, pz, py); pes.mod = 'sed'; if (BOD.anipes > 0) pes.obojok(true); au = actor(m, 'autobusar', ax, az, ay, 'idle'); K = sklad(m, pes); rekvizita(m, taska(), ax + 0.75, az + 0.35, 0.6); stand(ax + Math.sin(ay) * 2.25, az + Math.cos(ay) * 2.25, ax, az); if (B0 === 2) { const q = K.D.w(21, 5); stand(q[0], q[1], K.D.cx, K.D.cz); } else if (B0 > 2) { const q = K.D.w(6.4, -18.4); stand(q[0], q[1], ...K.D.w(7.4, -13)); } if (B0 > 0) { const a = p.h.yaw; pes.poloz(p.pos.x + Math.cos(a) * 1.1, p.pos.z - Math.sin(a) * 1.1, a); } m.free(); });
  const D = K.D, sluz = () => { pes.urazeny = false; pes.sluzi = true; pes.rob = 'za'; pes.mod = 'stoj'; PES.dot = true; }; if (B0 > 0) sluz(); D.stoj = B0 < 2;

  /* ------------------------------------------------------------------ uzmierenie ------------------------------------------------------------------ */
  if (BOD.anipes < 1) {
    const hv = Math.atan2(px - ax, pz - az);
    await conv(m, [['autobusar', 'Zmizla mi desiata. Včera makovník, dnes celá krabička.'], ['dano', 'Mne zmizol rezeň. V chlebe.'], ['autobusar', 'Už tretí týždeň miznú desiaty celej kolóne. To ten žltý pes.'], ['dano', 'Videl ho niekto?'], ['autobusar', 'Netreba. Zo Šale ani pes neni dobrý.']], { wide: { p: [ax - 1.6, 2.0, az + 7.2], q: [ax - 1.2, 1.8, az + 6.4], l: [ax + 0.7, 0.85, az - 1.2], t: 3.4, fov: 44 }, keep: true });
    await m.cut([{ p: [px - Math.sin(hv) * 0.2 - 1.5, 0.75, pz + 1.9], q: [px - 1.3, 0.72, pz + 1.7], l: [px, 0.5, pz], t: 3.2, fov: 40, f: () => { pes.urazeny = true; pes.yaw = Math.atan2(px - ax, pz - az); pes.ukaz('…', 2.6); g.snd.play('kvil', px, pz, 0.7); } }, { ...ots(d, au, 1, 3, 38), say: [['dano', 'Tá taška je zapnutá na zips.']] }, { ...ots(au, d, 1, 3, 38), say: [['autobusar', 'Je to šikovný pes.']] }, { ...ots(d, au, -1, 3, 38), say: [['dano', 'Požičajte mi ho. Nájdem vašu desiatu aj svoj rezeň.']] }, { ...ots(au, d, 1, 3, 38), say: [['autobusar', 'Skús. Nikoho nepočúva. Od jari je urazený.']] }]);
    let faza = 1, utiekol = 0; pes.urazeny = true; g.hud.help('Pes je *urazený*. Prídi k nemu *krokom*, pred bežcami uteká.', '', 8); m.obj('Prídi pomaly k *urazenému psovi*'); g.hud.blips.set('m:pes', { x: px, z: pz, c: '#d9a24c', big: true, far: true, name: 'Urazený pes', ref: () => [pes.x, pes.z] });
    const sad = ukon(m, 'Sadnúť si vedľa neho', 1.9, () => faza === 1 && !pes.robi, () => { faza = 2; });
    m.on('tick', (dt: number) => { if (faza !== 1 || g.freeze) return; sad.x = pes.x; sad.z = pes.z; if (pes.robi) return; const a = Math.atan2(pes.x - p.pos.x, pes.z - p.pos.z); pes.yaw += wrapPi(a - pes.yaw) * Math.min(1, dt * 3); if (near(pes.x, pes.z) < 8 && p.h.v > 4.5) { let b = MIESTA[0], bd = -1; for (const q of MIESTA) { const D_ = near(q[0], q[1]) - pes.d(q[0], q[1]) * 0.2; if (pes.d(q[0], q[1]) > 3 && D_ > bd) { bd = D_; b = q; } } pes.ukaz('…', 1.6); pes.daj([{ p: b, v: 5.4 }]); if (!utiekol++) g.hud.toast('Pes odbehol. Bežať sa v Šali oplatí len *na autobus*.'); } });
    await m.until(() => faza === 2); g.hud.blips.delete('m:pes'); await ticho(m, pes); BOD.anipes = 1;
    const s = Math.sin(pes.yaw), c = Math.cos(pes.yaw), W = (f: number, l: number, y: number): V3 => [pes.x + s * f + c * l, y + pes.y, pes.z + c * f - s * l]; pes.urazeny = false; pes.mod = 'sed'; pes.pozri = { x: p.pos.x, y: 1.1, z: p.pos.z };
    const zk = pes.znamka, dvaja = { p: W(3.0, -1.7, 1.15), q: W(2.7, -1.5, 1.1), l: W(0, -0.45, 0.62), fov: 42 };
    await m.cut([{ ...dvaja, t: 4, f: () => { d.set('sed'); pes.rad = 4; }, say: [['dano', 'Ja viem, že si to nebol ty. Ten zips by ťa prezradil.']] }, { p: W(1.25, 0.3, 0.66), q: W(1.12, 0.24, 0.63), l: zk, t: 5, fov: 21, f: () => { pes.obojok(true); pes.pozri = { x: W(3, 0.2, 1)[0], y: 1.2, z: W(3, 0.2, 1)[2] }; d.set('sed'); }, say: [['dano', 'Veď ty máš obojok. A na ňom je napísané: Dobrý.']] }, { ...dvaja, t: 5, f: () => { pes.pozri = { x: p.pos.x, y: 1.1, z: p.pos.z }; d.set('sed'); }, say: [['dano', 'Takže celé mesto o tebe hovorí, že nie si ty. To by som sa urazil aj ja.']] }, { ...dvaja, p: W(2.3, 1.7, 0.95), q: W(2.1, 1.55, 0.92), t: 4, f: () => { pes.rad = 5; pes.ukaz('♥', 2.5); pes.stekni(); d.set('sed'); }, say: [['dano', 'Poď, Dobrý. Nájdeme toho, kto to na teba hodil.']] }], { keep: true });
    await m.fade(1, 0.3); pes.pozri = null; p.st = 'foot'; stand(ax + Math.sin(ay) * 2.4 + 1.2, az + Math.cos(ay) * 2.4 + 0.6, ax, az); d.set('idle'); pes.poloz(p.pos.x + 1.3, p.pos.z + 0.2, d.yaw); m.free(); sluz(); void g.hud.fade(0, 0.5);
  }

  /* ------------------------------------------------------------------ po stope ------------------------------------------------------------------ */
  if (BOD.anipes < 2) {
    g.hud.help(HELP_PES, '', 12); m.obj('Choď tam, kde Dobrý *vrtí chvostom rýchlejšie*'); g.hud.toast('Dobrý oňuchal prázdnu tašku. *Vie, čo hľadá.*'); let i = 0, vyr = 0, rozpr = 0; for (const q of STOPA) rekvizita(m, q.o(), ...q.b(), 0.7);
    const LX = 16355.2, LZ = 6169.6, pan = osoba(m, 'Pán s lángošom', LX, LZ, -2.2, 'drink', 'dedo', 5310), lg = langos(); rekvizita(m, lg, LX, LZ, 0); m.on('tick', () => vRuke(pan, lg, 0, 0.02, 0.05)); pes.onPovel = (k) => { if (k < 0) { if (vyr === 1) { vyr = 2; m.obj('Choď tam, kde Dobrý *vrtí chvostom rýchlejšie*'); pes.rad = 0; } return false; } if (vyr === 1) { pes.ukaz('♥'); return true; } if (k) return false; const [x, z] = STOPA[i]?.b() ?? D.w(18.6, 4), a = Math.atan2(x - pes.x, z - pes.z), L0 = Math.min(6, Math.max(0.5, pes.d(x, z) - 1.5)), st_ = g.phys.cast(pes.x, pes.y + 0.35, pes.z, Math.sin(a), 0, Math.cos(a), L0 + 0.5), L = st_ ? Math.max(0.3, st_.t - 0.5) : L0; pes.daj([{ cuch: 0.7 }, { p: [pes.x + Math.sin(a) * L, pes.z + Math.cos(a) * L], v: 4 }, { kam: [x, z] }, { stek: 1 }, { sed: 1.8 }]); return true; };
    await m.until((dt) => { if (g.freeze) return false; rozpr -= dt; const [x, z] = STOPA[i]?.b() ?? D.w(18.6, 4), k = vyr === 1 ? 0 : clamp(1 - near(x, z) / 62); pes.stopaK = k * k; m.bar('Chvost', vyr === 1 ? 0.02 : Math.max(0.02, k)); if (rozpr > 0) return false;
      if (vyr === 0 && i === 1) { /* lángoš prebije každú stopu */ vyr = 1; pes.rob = 'nic'; pes.daj([{ p: [LX - 0.9, LZ - 0.7], v: 5 }, { kam: [LX, LZ] }, { f: () => { pes.mod = 'sed'; pes.rad = 60; pes.ukaz('♥', 4); pes.pozri = { x: LX, y: 1.3, z: LZ }; } }]); m.obj('Zavolaj *Dobrého* k nohe'); g.hud.help(TCH ? 'Dobrý našiel *lángoš* a zabudol na stopu. Zavolaj ho tlačidlom *[K NOHE]*.' : 'Dobrý našiel *lángoš* a zabudol na stopu. Zavolaj ho k nohe: krátke *[Q]*.', '', 9); m.talk([['Pán s lángošom', 'Nič nedostaneš! Keby si bol aspoň dobrý…'], ['dano', 'On je Dobrý. Má to na krku.']]).catch(() => {}); return false; } if (vyr === 1) return false; pes.pozri = null;
      if (Math.min(near(x, z), pes.d(x, z) + 1) > 4.2) return false; if (i >= STOPA.length) return true; const q = STOPA[i++]; rozpr = 3.4; g.snd.ui('check'); pes.daj([{ p: [x, z], v: 4.4, r: 0.55 }, { cuch: 1 }, { stek: 2 }, { sed: 1.2 }]); m.say('dano', q.s, { nowait: true }).catch(() => {}); return false; });
    m.bar('Chvost', -1); pes.stopaK = 0; pes.onPovel = null; m.obj(''); BOD.anipes = 2;
  }

  /* ------------------------------------------------------------------ pod plotom ------------------------------------------------------------------ */
  const { S1, S2, ra, st, kl } = K, w3 = (u: number, v: number, y: number) => D.w3(u, v, y); let maju = 0, dost = false; pes.onPovel = (k) => D.povel(k);
  let von = false; const este = () => !von; D.ukryt(-15.4, 1.2, 'za pohár', este); D.ukryt(9.5, 8.6, 'pod príves', este); D.ukryt(6, -8.55, 'za zábrany', este); for (const [u, v] of DEBNY) D.ukryt(u, v, 'k debnám', este);
  D.onChyt = () => { pes.pusti(); m.count('Vyhodili Dobrého', `${D.chytili} z 3`); if (D.chytili >= 3 && !dost) { dost = true; m.wait(1.8).then(() => m.abort('Dobrého vyhodili tri razy. Teraz strážia aj dieru.')).catch(() => {}); } }; D.onVon = () => { if (D.chytili < 3) m.say('dano', VYHOD[Math.min(1, D.chytili - 1)], { nowait: true }).catch(() => {}); };
  /* rozhovory dozorcov a poznámka, keď Dano okúňa pri plote */ let rT = 9, rI = 0, okun = false, mluv = true; const klud = () => mluv && !D.unik && !D.stoj && !g.freeze && K.D.dozor.every((s) => s.stav === 'obch' && s.pod < 0.1); m.on('tick', (dt: number) => { if (!klud() || BOD.anipes < 2) return; if ((rT -= dt) < 0 && rI < RECI.length) { rT = rI % 2 ? 11 : 3.6; const [w, t] = RECI[rI++]; m.say(w, t, { nowait: true }).catch(() => {}); } if (!okun) { const [u, v] = D.l(p.pos.x, p.pos.z); if (Math.max(Math.abs(u) - HU, Math.abs(v) - HV) < 1.6 && hypot2(S1.h.x - p.pos.x, S1.h.z - p.pos.z) < 6.5) { okun = true; g.peds.say(S1.h, 'Pohľad cez plot je za šesť eur!', true); } } });
  /** pes donesie vec Danovi */
  const dones = (o: THREE.Object3D, f: () => void): Krok[] => [{ f: () => { pes.vezmi(o); g.snd.play('jedlo', pes.x, pes.z, 0.5); D.domov(() => { pes.pusti(); pes.rob = 'za'; pes.rad = 3; pes.ukaz('♥', 1.4); g.snd.ui('check'); f(); }); } }];

  if (BOD.anipes < 3) {
    if (!m.retry || B0 < 2) { D.stoj = false; pes.sluzi = false; { const q = D.w(19.6, 4.6); await m.fade(1, 0.35); stand(q[0], q[1], D.cx, D.cz); pes.zahod(); pes.poloz(...D.w(19.0, 3.4), D.smer(-1, 0)); pes.rob = 'nic'; await m.wait(0.3); void g.hud.fade(0, 0.5); }
      await m.cut([{ p: w3(25, 12, 7.5), q: w3(21, 9, 6), l: w3(-1, -1, 0), t: 5, fov: 50, say: [['dano', 'Sklad firmy Kolóna. Čo skladuje niekto, kto predáva čakanie?']] }, { p: w3(-1.1, 0.7, 1.75), q: w3(-1.4, 0.3, 1.7), l: w3(-3.6, -3.1, 1.2), t: 4, fov: 42, say: [['stevard2', 'Rezeň v chlebe. Ešte teplý. A je na ňom meno.']] }, { ...ots(S1.h, null, 1, 4, 40), say: [['stevard', 'Tak to prelep. Preto sa to volá nálepka.']] }, { p: w3(16.2, 1.6, 1.0), q: w3(16.35, 2.0, 0.95), l: w3(19.4, 4.3, 0.95), t: 6, fov: 46, f: () => { pes.pozri = { x: p.pos.x, y: 1.4, z: p.pos.z }; pes.mod = 'sed'; }, say: [['dano', 'Mňa dnu nepustia. Teba tiež nie. Ale ty sa zmestíš.']] }]); pes.pozri = null; sluz(); }
    D.chytili = 0; m.count('Desiaty', '0 z 2'); m.obj('Nájdi v debnách *rezeň* a *šoférovu krabičku*'); g.hud.help(TCH ? 'Pozri sa na značku a ťukni povel. *[PODLEZ]* = potichu do úkrytu, *[HĽADAJ]* = oňuchá debny. Žltým kužeľom sa vyhni.' : '*[Q]* PODLEZ = potichu do úkrytu, HĽADAJ = oňuchá debny, PRINES = rýchlo tam a späť. Žltým kužeľom sa vyhni.', '', 14);
    const cuch = [false, false, false], VECI = { taska: { n: 'šoférovu krabičku', o: () => krabicka(0x3f7fb0) }, rezen: { n: 'tvoj rezeň', o: rezen } };
    DEBNY.forEach(([u, v, co], i) => { D.ciel(0, u, v, 'oňuchaj debny', () => BOD.anipes < 3 && !cuch[i], () => [{ cuch: 1.7 }, { f: () => { cuch[i] = true; pes.mod = 'lez'; if (co) { pes.ukaz('!', 1.6); pes.rad = 1.5; g.hud.toast(`Dobrý našiel *${VECI[co].n}*. Povel PRINES.`); } else { pes.ukaz('?', 1.6); g.hud.toast('Bageta z benzínky. *Tú nikto nehľadá.*'); } } }]); if (co) { let mam = false; D.ciel(1, u, v, VECI[co].n, () => cuch[i] && !mam && !pes.nesie, () => dones(VECI[co].o(), () => { mam = true; maju++; m.count('Desiaty', `${maju} z 2`); m.say('dano', co === 'taska' ? 'Krabička linky dvanásť. S makovníkom a s cudzou nálepkou.' : 'Môj rezeň! Prelepený, ale nezlomený.', { nowait: true }).catch(() => {}); })); } });
    await m.until(() => maju >= 2); mluv = false; await m.wait(3.2); m.count('Desiaty', null); m.count('Vyhodili Dobrého', null); m.obj('');
    m.goal(...D.w(5.6, -17.2), 2.2, 1.6, 'Predaj desiat'); m.obj('Choď s rezňom k *predajnému pultu* pred bránou'); await m.until(() => near(...D.w(5.6, -17.2)) < 2.6); m.nogoal(); m.obj(''); D.stoj = true;
    { await m.fade(1, 0.35); const q = D.w(5.7, -16.4); pes.zahod(); stand(q[0], q[1], ...D.w(7.5, -13.75)); { const s = D.w(8.7, -16.6); st.x = s[0]; st.z = s[1]; st.yaw = D.smer(-0.6, 1); if (st.ai.home) st.ai.home = [st.x, st.z, st.yaw]; } pes.poloz(...D.w(4.6, -16.6), D.smer(0.5, 1)); pes.rob = 'nic'; pes.mod = 'sed'; pes.sluzi = false; await m.wait(0.3); void g.hud.fade(0, 0.5); }
    await conv(m, [['dano', 'Tento rezeň je môj. Zmizol mi z tašky.'], ['rampa', 'Blahoželám ku kúpe! Deväť eur.'], ['dano', 'Vy ste ho ukradli a prelepili.'], ['rampa', 'Všetky rezne sú si podobné. Dôkaz by bol za bránou, ale tá je zamknutá.'], ['dano', 'A kľúč?'], ['rampa', 'Ten je v bezpečí. Visí dnu.']], { wide: { p: D.w3(1.6, -19.6, 2.5), q: D.w3(2.4, -19.0, 2.3), l: D.w3(7.2, -14.4, 1.1), t: 3.4, fov: 44 }, keep: false }); BOD.anipes = 3; sluz();
  }

  /* ------------------------------------------------------------------ kľúč ------------------------------------------------------------------ */
  {
    D.stoj = false; D.chytili = 0; mluv = true; let mam = false; S1.way = OBCH2; S1.reset(1); S2.way = [[HACIK[0] - 0.1, HACIK[1] - 1.0]]; S2.slepy = false; S2.hluchy = false; S2.R = 9.5; S2.zmen(D.smer(-0.15, 1), 'idle'); { const q = D.w(...(S2.way[0] as unknown as P2)); S2.h.x = q[0]; S2.h.z = q[1]; }
    m.obj('Pošli Dobrého po *kľúč od brány*'); g.hud.help(TCH ? 'Kľúč stráži nálepkár. *[ŠTEKAJ]* ho odláka k psovi, no pes sa musí hneď *doplaziť inam*. Potom *[PRINES]*.' : 'Kľúč stráži nálepkár. *ŠTEKAJ* ho odláka k psovi, no pes sa musí hneď *doplaziť inam*. Potom *PRINES*.', '', 14);
    D.ciel(1, HACIK[0], HACIK[1] + 0.45, 'kľúč', () => !mam && !pes.nesie, () => [{ kam: D.w(...HACIK) }, { skok: D.w(HACIK[0], HACIK[1] + 0.4), h: 0.45, t: 0.4 }, { f: () => { kl.visible = false; g.snd.play('cink', pes.x, pes.z, 0.9); } }, ...dones(klucik(), () => { mam = true; })], 1.9);
    const stare = D.onChyt; D.onChyt = (s) => { kl.visible = true; stare(s); }; await m.until(() => mam); von = true; mluv = false; m.count('Vyhodili Dobrého', null); m.say('dano', 'Kľúč. Trochu oslintaný, ale bude pasovať.', { nowait: true }).catch(() => {});
    let odom = false; const [bx, bz] = D.w(2, -13.1), u = ukon(m, 'Odomknúť bránu', 2.1, () => mam && !odom && !dost, () => { odom = true; }); u.x = bx; u.z = bz; m.goal(bx, bz, 1.4, 1.6, 'Brána skladu'); m.obj('Odomkni *bránu skladu*'); await m.until(() => odom); m.nogoal(); m.obj(''); D.stoj = true;
  }

  /* ------------------------------------------------------------------ čo bolo pod nálepkou ------------------------------------------------------------------ */
  {
    const kr = (K.o.userData as any).k as THREE.Group[], zam = (K.o.userData as any).zam as THREE.Object3D; await m.fade(1, 0.35); pes.zahod(); pes.sluzi = false; pes.rob = 'nic'; PES.dot = false; const daj = (h: Human, u: number, v: number, du: number, dv: number, md: any = 'idle') => { const q = D.w(u, v); h.x = q[0]; h.z = q[1]; h.y = D.y; h.v = 0; h.yaw = D.smer(du, dv); if (h.ai?.home) h.ai.home = [h.x, h.z, h.yaw]; h.set(md); };
    { const q = D.w(1.7, -13.6); stand(q[0], q[1], ...D.w(2, -8)); } pes.poloz(...D.w(0.6, -13.9), D.smer(0, 1)); pes.mod = 'sed'; daj(au, 2.5, -16.5, 0, 1); daj(st, 4.7, -17.0, -0.3, 1, 'drink'); daj(ra, 6.0, -13.8, -1, 0.1); daj(S1.h, 3.2, -4.2, -0.2, -1); daj(S2.h, -3.4, -3.2, 0, 1, 'work'); const a0 = [0, 0]; kr[0].rotation.y = kr[1].rotation.y = 0; await m.wait(0.3); void g.hud.fade(0, 0.5);
    let ot = 0; m.on('tick', (dt: number) => { if (!ot) return; ot = Math.min(1.6, ot + dt); const k = smooth(0, 1.4, ot - 0.1); kr[0].rotation.y = -1.75 * k; kr[1].rotation.y = 1.75 * k; }); void a0;
    await m.cut([{ p: w3(-1.4, -18.6, 2.4), q: w3(-0.7, -17.6, 2.2), l: w3(1.1, -7, 0.8), t: 3.6, fov: 50, f: () => { zam.visible = false; g.snd.play('cink', bzv(D)[0], bzv(D)[1], 1); g.snd.play('vrzg', bzv(D)[0], bzv(D)[1], 1); ot = 0.001; } }, { p: w3(-1.6, -6.6, 1.65), q: w3(-1.9, -6.2, 1.62), l: w3(-3.5, -3.0, 1.15), t: 4, fov: 40, f: () => { S2.h.yaw = D.smer(0.4, -1); S2.h.set('idle'); }, say: [['stevard2', 'Máme obednú prestávku. Teda… všetci ju máte u nás.']] }, { p: w3(3.5, -13.4, 1.7), q: w3(3.35, -13.7, 1.68), l: w3(2.5, -16.6, 1.32), t: 4, fov: 40, say: [['autobusar', 'Tamto je moja krabička! A tá vedľa je desiatky!']] }], { keep: true });
    { const a = { p: w3(3.2, -14.1, 1.68), q: w3(3.35, -14.35, 1.66), l: w3(4.7, -17.0, 1.32), t: 4, fov: 40 }; await m.cut([{ ...a, f: () => { d.yaw = Math.atan2(st.x - d.x, st.z - d.z); st.yaw = Math.atan2(d.x - st.x, d.z - st.z); st.set('idle'); }, say: [['stojaci', 'Ja si nemôžem sťažovať. Chutí ako od mojej ženy.']] }, { p: w3(4.35, -16.0, 1.68), q: w3(4.15, -15.8, 1.66), l: w3(1.7, -13.6, 1.3), t: 4, fov: 38, say: [['dano', 'Veď je. Odlepte tú nálepku.']] }], { keep: true }); }
    { /* viečko zblízka */ const q = D.w(5.4, -14.55), vi = viecko(), off = postav(vi, q[0], q[1], D.yaw + H, D.y + 1.02); m.clean(off); const F = (f: number, l: number, y: number): V3 => D.w3(5.4 - l, -14.55 - f, 1.02 + y); await m.cut([{ p: F(0.42, 0.06, 0.62), q: F(0.34, 0.04, 0.52), l: F(0.0, 0.01, 0.02), t: 4.6, fov: 34, say: [['stojaci', 'Jožko, kúp mlieko. To je jej písmo!']] }], { keep: true }); off(); }
    ra.yaw = Math.atan2(d.x - ra.x, d.z - ra.z); d.yaw = Math.atan2(ra.x - d.x, ra.z - d.z);
    await m.cut([{ ...ots(ra, d, -1, 4, 40), say: [['rampa', 'To nie je krádež. To je logistika.']] }, { ...ots(d, ra, -1, 4, 40), say: [['dano', 'Zobrali ste im desiaty a predali im ich naspäť.']] }, { ...ots(ra, d, 1, 5, 40), say: [['rampa', 'Presunul som jedlo k hladným. Že sú to tí istí ľudia, to je náhoda trhu.']] }, { ...ots(au, ra, 1, 4, 40), say: [['autobusar', 'A my sme to celý čas hádzali na psa.']] }], { keep: true });
    { const o = w3(1.4, -12.2, 0.75); pes.yaw = D.smer(0.3, 1); pes.urazeny = true; await m.cut([{ p: o, q: w3(1.3, -12.35, 0.72), l: w3(0.6, -13.9, 0.5), t: 4, fov: 40, f: () => { m.wait(1.9).then(() => { pes.urazeny = false; pes.pozri = { x: au.x, y: 1.5, z: au.z }; pes.ukaz('?', 1.6); }).catch(() => {}); }, say: [['autobusar', 'No dobre. Zo Šale ani pes neni zlodej.']] }, { ...ots(d, au, 1, 3, 40), say: [['dano', 'To je pokrok. Ale on to chce počuť celé.']] }, { ...ots(ra, d, 1, 5, 40), say: [['rampa', 'Od zajtra predávam čakanie na desiatu. To sa ukradnúť nedá.']] }], { keep: true }); }
    /* rezeň na polovicu */ { await m.fade(1, 0.3); const q = D.w(1.5, -15.6); stand(q[0], q[1], ...D.w(0.3, -15.2)); pes.poloz(...D.w(0.25, -15.15), D.smer(1, -0.35)); pes.mod = 'sed'; pes.pozri = { x: q[0], y: 1.0, z: q[1] }; daj(au, 3.4, -16.3, -1, 0.4); const re = rezen(), rr = postav(re, q[0], q[1], 0, D.y); let vr = true; m.clean(rr); m.on('tick', () => { if (vr) vRuke(d, re, 0, 0, 0.04); }); await m.wait(0.3); void g.hud.fade(0, 0.4);
      await m.cut([{ p: w3(0.3, -19.5, 1.35), q: w3(0.4, -19.1, 1.3), l: w3(0.95, -15.4, 0.92), t: 3.6, fov: 44, f: () => { d.set('podaj'); }, say: [['dano', 'Rezeň na polovicu. Zaslúžiš si.']] }, { p: w3(1.6, -16.7, 0.75), q: w3(1.5, -16.5, 0.72), l: w3(0.3, -15.2, 0.62), t: 2.6, fov: 42, f: () => { vr = false; re.visible = false; pes.stekni(0.5); g.snd.play('jedlo', pes.x, pes.z, 1.2); pes.rad = 6; pes.ukaz('♥', 2.4); } }, { p: w3(-1.9, -17.1, 1.3), q: w3(-1.65, -16.9, 1.28), l: w3(0.95, -15.4, 0.95), t: 4, fov: 42, f: () => { d.set('idle'); }, say: [['dano', 'Tak teraz si ho už naozaj zjedol.']] }, { ...ots(au, d, 1, 3, 40), f: () => { d.yaw = p.yaw = Math.atan2(au.x - d.x, au.z - d.z); }, say: [['autobusar', 'Veď som to vravel.']] }], { keep: true }); }
    await m.fade(1, 0.5); stand(ax + Math.sin(ay) * 3.2, az + Math.cos(ay) * 3.2, ax, az); p.yaw = d.yaw; g.phys.stream(p.pos.x, p.pos.z, true); vezmiPsa(true); await m.wait(0.3); void g.hud.fade(0, 0.7); g.hud.toast('Dobrý ide odteraz *s tebou*. Podrž *[Q]* a vyber povel, krátke *[Q]* ho zavolá.');
  }
} };
const bzv = (D: Dvor) => D.w(2, -12);

/** Sedieť vedľa psa a nerobiť nič. Hra ponúka všetko možné, správna odpoveď je nechytiť sa ničoho. */
async function ticho(m: Run, pes: Dobry) {
  const p = P(), I = g.input, d = p.h, PREC = new Set(['Escape', 'KeyP', 'KeyM', 'Tab', 'F12', 'KeyT']); await m.fade(1, 0.3); const s = Math.sin(pes.yaw), c = Math.cos(pes.yaw); let od = 1.25; const x = pes.x - c * od, z = pes.z + s * od; pes.zahod(); p.warp(x, z, pes.yaw); p.st = 'seat'; p.lock = true; d.set('sed'); m.clean(() => { if (p.st === 'seat') p.st = 'foot'; if (d.mode === 'sed') d.set('idle'); p.lock = false; p.cine = null; });
  const cx = (x + pes.x) / 2, cz = (z + pes.z) / 2, cam = g.cam; let T = 0, k = 0, n = 0, rus = 0, zv = 0; /* pán, čo ide okolo: stojí tam, kde je voľno */ const [mx, mz] = ([[5.2, -2.4], [5.2, 2.6], [-4.6, -2.6], [-4.6, 2.6], [1.5, -5]] as P2[]).map(([f, l]) => [cx + s * f + c * l, cz + c * f - s * l] as P2).find(([a, b]) => { const e = hypot2(a - cx, b - cz); return !g.phys.cast(cx, pes.y + 0.9, cz, (a - cx) / e, 0, (b - cz) / e, e + 0.8); }) ?? [cx - s * 4, cz - c * 4], muz = osoba(m, 'Cestujúci', mx, mz, Math.atan2(cx - mx, cz - mz), 'idle', 'dedo', 5521);
  p.cine = (dt) => { zv += dt; const a = 0.5 + Math.sin(zv * 0.12) * 0.25, D = 3.7 - k * 0.7; cam.position.set(cx + s * Math.cos(a) * D + c * Math.sin(a) * D, pes.y + 1.05, cz + c * Math.cos(a) * D - s * Math.sin(a) * D); cam.up.set(0, 1, 0); cam.fov = 42; cam.updateProjectionMatrix(); cam.lookAt(cx, pes.y + 0.68, cz); cam.updateMatrixWorld(); g.gfx.fx.blur = 0; };
  void g.hud.fade(0, 0.5); await m.wait(0.5); m.obj('Seď a *mlč*. Ničoho sa nechytaj'); I.end(); const chyba = () => I.moveX() !== 0 || I.moveY() !== 0 || (I.btn & 1) > 0 || [...I.keys].some((q) => !PREC.has(q)) || (!!I.pad && I.pad.buttons.some((b, i) => b.pressed && i !== 9 && i !== 8));
  await m.until((dt) => { if (g.freeze) return false; T += dt; rus -= dt; d.v = 0; if (d.mode !== 'sed') d.set('sed'); const L = LAKADLA[n]; if (L && T > L[0]) { n++; if (L[1] === 'phone') g.snd.ui('phone'); else if (L[1] === 'clovek') g.peds.say(muz, 'Zo Šale ani pes neni dobrý, čo?', true); g.hud.help(L[2], '', 2.4); }
    if (rus <= 0 && T > 0.7 && chyba()) { rus = 1.4; k = Math.max(0, k - 0.34); pes.ukaz('…', 1.4); g.snd.play('kvil', pes.x, pes.z, 0.6); g.hud.toast(LAKADLA[Math.max(0, n - 1)][3]); if (n && T - LAKADLA[n - 1][0] < 2.6) g.hud.help('', '', 0.01); } if (rus <= 0) k = Math.min(1, k + dt / 9.2); m.bar('Dôvera', Math.max(0.02, k)); pes.urazeny = k < 0.72; if (k > 0.35) pes.rad = Math.max(pes.rad, (k - 0.35) * 0.4); if (!pes.urazeny) pes.pozri = { x: p.pos.x, y: 1.1, z: p.pos.z }; /* po kúskoch sa prisúva */ const ciel = 1.25 - smooth(0.3, 1, k) * 0.62; od += (ciel - od) * Math.min(1, dt * 1.6); pes.x = x + c * od; pes.z = z - s * od; pes.mod = 'sed'; if (n >= LAKADLA.length && k < 1 && T > 11) { n = 0; T = 0.8; } return k >= 1; });
  m.bar('Dôvera', -1); m.obj(''); g.hud.help('', '', 0.01); pes.ukaz('♥', 1.6); g.snd.ui('check'); await m.wait(0.8); g.peds.kill(muz);
}
export const SAL2: Mission[] = [anipes]; void vyber; void town;
