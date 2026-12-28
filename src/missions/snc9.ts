import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human, Mode } from '../actors/human';
import { P as M1 } from '../actors/body';
import { Driver, Tape } from '../veh/traffic';
import type { Car } from '../veh/vehicle';
import { GR, ig } from '../phys/phys';
import { HANBA } from '../world/senec';
import type { Mission, Run, Shot } from './core';
import { actor, chauffeur, firework, tour } from './ai';
import { BOD, robota } from './gal';
import { C, H, Svetlo, X, diel, rekvizita } from './galset';
import { sign, solid, text } from './set';
import { chat, conv, scene, stand, wx } from './scene';
import { osoba } from './ser1';
import { biele, menovka } from './prep4';
import { Baterka } from './noc';
import { ukon } from './story3';
import { NAHAN, SN, bezN, prac, smer } from './snc';
import { cennik, lietajuce, megafon, ramBloc, tlaciaren, vRuke } from './sncset';
import { Cesto, HA, HY, Tlaci, Zaplava, kuchyna, rast, vankusC, vozikP, zaseknuty } from './kysnute';
import { kacka, naPas } from './tobogan';
import { doPlaviek } from './snc8';
import { HJ } from '../core/jaz';
import { PLAV } from '../actors/player';
import { Vlacik } from './vlacik';
import { Kamiony, Langose, Plachty, SMAZ, Unik, naTrase, poloha, rozbeh } from './expres';
import { clamp, hypot2, lerp, smooth, wrapPi } from '../core/util';

/** Senec IX: finále. Do posledného prania niekto pridal droždie. */
type P2 = [number, number]; type P3 = [number, number, number]; type Rec = [string, string][];
const P = () => g.player, R = Math.random, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
const A3 = (s: number, o: number, y: number): P3 => { const q = HA(s, o); return [q[0], y, q[1]]; };
const daj = (h: Human, x: number, z: number, yaw: number, md: Mode = 'idle', y = town.height(x, z)) => { h.car = null; h.mount = null; h.rp = null; h.nazemi = false; h.visible = true; Object.assign(h, { x, z, y, yaw, v: 0 }); if (h.ai) { h.ai.kind = 'npc'; h.ai.home = [x, z, yaw]; h.ai.mode = md; h.ai.mute = true; } h.set(md); return h; };
const trasa = (a: P2, b: P2) => Tape.route(town.route(a[0], a[1], b[0], b[1])!);

/* ------------------------------------------------------------------ miesta ------------------------------------------------------------------ */
/** kde čaká vláčik pri Berte, kde ho treba nechať pri práčovni */
const VB: P2 = [-16916.6, -1277], CIEL: P2 = [-17107, -655];
/** práčky, do ktorých ide vankúš: [s, čelo, smer čela] */
const BUBNY: [number, number, 1 | -1][] = [[7.45, -15.9, 1], [13.6, -18.9, -1], [7.1, -32.35, 1], [19.4, -32.35, 1], [25.55, -32.35, 1]];
/** naháňačka: kde sa začína, kde je nájazd na diaľnicu a kde mapa končí */
const Z0: P2 = [-17771, -2662], D1Z: P2 = [-17330, -4862], /** nadjazd na D1, cez ktorý musí trasa ísť */ D1B: P2 = [-19553, -4269], KON: P2 = [-21230, -3038], /** tu dodávka vykysla */ FIN: P2 = [-19553, -4269];

/** keď Dano stojí alebo beží, je podozrivý */
export const STOJIS = ['Čo stojíš? Tlač!', 'Miloš, nestoj! Bielizeň sa krčí!', 'Vozík má kolieska, tak nech sa točia!'], BEZIS = ['Nebež! Kto beží, ten niečo nesie!', 'Kam letíš? Tu sa všetko robí hebko!'];
/** Žehlička Dana pozná */
export const POZNA = ['Počkaj. Ty nie si Miloš.', 'Ten nos poznám. Ten nos pýtal bloček!', 'Stoj! Posvietim ti na tvár!'];
/** zaseknutí v ceste */
export const PRACI: { meno: string; s: number; o: number; seed: number; vola: string; dik: string }[] = [
  { meno: 'Práč Laco', s: 29.6, o: -28.6, seed: 73, vola: 'Haló! Cítim sa ako hrozienko!', dik: 'Dávam výpoveď! Aj písomne!' },
  { meno: 'Práčka Vierka', s: 21.6, o: -13, seed: 84, vola: 'Pomoc! Som plnka!', dik: 'Ďakujem! Nikdy viac kysnuté!' },
  { meno: 'Práč Emil', s: 10.4, o: -5.2, seed: 94, vola: 'Ja som tu len na brigáde!', dik: 'Toto mi musia preplatiť ako nočnú!' },
];
/** Kolík na streche dodávky */
export const STRECHA = ['Chytajte! Čerstvo vypraté!', 'Táto je z hotela! Tú mi vráťte!', 'Štyridsať stupňov a žmýkaná!', 'Šéfe, dochádzajú mi plachty!'], PLACHTA = ['Zložte tú plachtu! Šoféruješ ako duch!', 'Vidím len levanduľu!', 'Tá plachta má monogram! A dieru!'];
const HIT: Rec[] = [
  [['zehlicka', 'Nič nevidím! Samý syr!'], ['avivaz', 'Zapni kúrenie na sklo! Naplno!'], ['blockova', 'Jeden lángoš. Dve eurá. Vydané.']],
  [['kolik', 'Šéfe, strecha sa dvíha! A ja s ňou!'], ['avivaz', 'To sú úroky, Kolík!'], ['nulicka', 'Druhý lángoš, ktorý naozaj existuje. Som dojatý.']],
  [['zehlicka', 'Cesnak! Štípe ma v očiach!'], ['irma', 'Vidíš? Na cesto!'], ['berta', 'Na cestu! To si konečne povedala dobre!']],
  [['avivaz', 'Moje peniaze rastú! Prečo z toho nemám radosť?'], ['nulicka', 'Lebo ste im nikdy neverili, šéfe.']],
  [['zehlicka', 'Šéfe, volant je mäkký!'], ['avivaz', 'Aj ja som mäkký! Zastav!']],
];

/* ------------------------------------------------------------------ rekvizity ------------------------------------------------------------------ */
const lehatkoP = () => { const o = new THREE.Group(); o.add(diel([[X(0.68, 0.05, 1.42), 0xb7a4e0, 0, 0.33, -0.2], [X(0.68, 0.05, 0.6), 0xb7a4e0, 0, 0.4, 0.78, -0.24, 0, 0], ...[-0.31, 0.31].flatMap((x): any[] => [[X(0.05, 0.05, 1.96), 0xf4f4f6, x, 0.28, 0.06], ...[-0.8, 0.1, 0.92].map((z) => [C(0.022, 0.022, 0.28, 8), 0xc3c9cd, x, 0.14, z])]), [X(0.52, 0.09, 0.3), 0xf4f1fa, 0, 0.475, 0.86, -0.24, 0, 0]] as any, 0.7)); return o; };
/** plátok uhorky */
const uhorka = () => { const o = new THREE.Group(); o.add(diel([[C(0.036, 0.036, 0.009, 18), 0x4f9a2a, 0, 0, 0], [C(0.031, 0.031, 0.0105, 18), 0xcfe8a0, 0, 0, 0], ...[0, 1, 2, 3, 4].map((i) => [X(0.004, 0.0115, 0.008), 0xf2f6d0, Math.cos(i * 1.257) * 0.015, 0, Math.sin(i * 1.257) * 0.015, 0, -i * 1.257, 0])] as any, 0.4)); o.traverse((q) => q.layers.enable(1)); return o; };
const termostat = (t: string, c: string) => { const o = new THREE.Group(); o.add(diel([[X(0.36, 0.5, 0.06), 0xe9ecee, 0, 0, 0], [C(0.085, 0.085, 0.05, 24), 0x6a4fb0, 0, -0.1, 0.05, H, 0, 0], [X(0.014, 0.07, 0.02), 0xffffff, 0, -0.06, 0.08]] as any, 0.4)); const s = sign(0.26, 0.14, (k, W, Q) => { k.fillStyle = '#14101c'; k.fillRect(0, 0, W, Q); text(k, t, W / 2, Q * 0.54, Q * 0.82, c); }, 900, 1.4); s.position.set(0, 0.13, 0.034); o.add(s); return o; };
/** dvere kancelárie, otáčajú sa okolo ľavej hrany */
const dvereK = () => { const o = new THREE.Group(); o.add(diel([[X(1.14, 2.1, 0.05), 0xe6e2f2, 0.6, 1.1, 0], [X(0.9, 0.7, 0.055), 0x9fb4c4, 0.6, 1.62, 0], [C(0.02, 0.02, 0.14, 8), 0x8a9499, 1.06, 1.04, 0.06, 0, 0, H]] as any, 0.5)); const s = sign(0.62, 0.16, (k, W, Q) => { k.fillStyle = '#6a4fb0'; k.fillRect(0, 0, W, Q); text(k, 'KANCELÁRIA', W / 2, Q * 0.54, Q * 0.56, '#ffffff'); }, 300); s.position.set(0.6, 1.06, 0.03); o.add(s); return o; };

/** kus uhorky na oku: drží sa hlavy, aj keď ju človek zdvihne */
const nk = new THREE.Matrix4(), ne = new THREE.Euler(), naOko = (o: THREE.Object3D, h: Human, x: number) => { const r = h.rot; o.matrix.copy(h.hrud!).multiply(nk.makeTranslation(0, 0.23, 0)).multiply(nk.makeRotationFromEuler(ne.set(r[9], r[10], r[11]))).multiply(nk.makeTranslation(x, 0.187, 0.124)).multiply(nk.makeRotationX(H)); o.matrixWorldNeedsUpdate = true; };
/** chodí po hale a pozerá sa okolo seba: [s, o, pauza, kam sa pozrie] */
class Obchodzka {
  i = 0; t = 0; constructor(public h: Human, private W: [number, number, number?, number?][], public v = 1) { h.ai.kind = 'free'; h.ai.mute = true; h.hp = 500; }
  tik(dt: number) { const h = this.h; if (h.rp || !h.visible) return; const q = this.W[this.i], w = HA(q[0], q[1]); if (this.t > 0) { this.t -= dt; h.v = 0; if (q[3] !== undefined) h.yaw = wrapPi(h.yaw + clamp(wrapPi(q[3] - h.yaw), -dt * 2.4, dt * 2.4)); if (this.t <= 0) this.i = (this.i + 1) % this.W.length; return; } if (h.mode !== 'idle') h.set('idle'); if (g.peds.move(h, w[0], w[1], this.v, dt, false) < 0.4) { this.t = q[2] ?? 0.05; h.v = 0; } }
  /** vidí hráča? 0–1 podľa vzdialenosti */
  vidi(d0: number, uh: number, yaw = this.h.yaw) { const h = this.h, p = P().pos, dx = p.x - h.x, dz = p.z - h.z, d = hypot2(dx, dz); if (h.rp || !h.visible || d > d0 || d < 0.05) return 0; if (d > 1.1 && Math.abs(wrapPi(Math.atan2(dx, dz) - yaw)) > uh) return 0; return g.phys.cast(h.x, h.y + 1.55, h.z, dx / d, 0, dz / d, Math.max(0.1, d - 0.45), ig(0xffff, GR.ST)) ? 0 : 1 - (d / d0) * 0.6; }
}

/* ------------------------------------------------------------------ 11. Plákanie ------------------------------------------------------------------ */
const avivaz: Mission = { id: 'avivaz', name: 'Plákanie', sub: 'Do posledného prania niekto pridal droždie', ico: 'A', npc: 'berta', req: ['kamikadze'], rew: 1200, run: async (m) => {
  const p = P(), h = p.h; if (!m.retry) BOD.avivaz = 0; bezN(m, 'dodavky', 'vlacik'); wx('jasno'); g.police.off = true; const hu = g.traffic.density; m.clean(() => { g.police.off = false; g.traffic.density = hu; }); g.traffic.density = Math.min(hu, 0.25);
  let zlec = () => {}; const prezlec = () => { zlec(); const a = biele(m, h, { ciapka: true }), s = menovka(m, h, 'MILOŠ'); zlec = () => { s.removeFromParent(); a(); zlec = () => {}; }; };
  let L!: Car, Z!: Vlacik, be!: Human, ir!: Human, bl!: Human, nu!: Human, kys = 0.04, okul = () => {}; const vank: THREE.Object3D[] = [], hodiny = (t: number) => { g.hour = t; };
  /* kto o čom hovorí za jazdy: jedna veta po druhej, výplň sa pri zhone vynechá */
  let rad: Promise<unknown> = Promise.resolve(), cak = 0; const rec = (q: Rec, dol = false) => { if (cak > (dol ? 2 : 0)) return; cak++; rad = rad.then(() => m.talk(q)).catch(() => {}).then(() => { cak--; }); };
  const vlak = (x: number, z: number, yaw: number) => { if (p.car) p.leave(true); L = m.car('expres', x, z, yaw, { keep: true, dirt: 0, blip: 'Slniečko Expres', vital: 'Z expresu ostal len komín. Irma ho chce na údené.' }); g.traffic.vip.add(L); Z = new Vlacik(L, 1); const l = L, v = Z; m.clean(() => { g.traffic.vip.delete(l); v.off(); if (p.car === l) p.leave(true); if (g.fleet.cars.has(l)) l.dispose(); }); m.on('tick', (dt: number) => { if (Z === v) v.tik(dt); }); };
  const ka = kacka(); const osadka = () => { const q = L.pos; nu = actor(m, 'nulicka', q.x, q.z, 0, 'sit'); bl = actor(m, 'blockova', q.x, q.z, 0, 'sit'); be = actor(m, 'berta', q.x, q.z, 0, 'sit'); ir = actor(m, 'irma', q.x, q.z, 0, 'sit'); [nu, bl].forEach((e, i) => Z.posad(e, i)); [be, ir].forEach((e, i) => { Z.posad(e, 4 + i); e.mount![3] = Math.PI; }); };
  g.gfx.scene.add(ka); ka.traverse((q) => q.layers.enable(1)); m.clean(() => ka.removeFromParent()); m.on('tick', () => { if (nu) naPas(ka, nu); });

  /* ---------- 0. tretia ráno pri Berte ---------- */
  if (BOD.avivaz < 1) {
    const D: P2 = [-16958.2, -1300.6], K = (a: number, b: number): P2 => [D[0] + 0.73 * a - 0.69 * b, D[1] - 0.69 * a - 0.73 * b]; let zo!: Human;
    await scene(m, () => {
      hodiny(3.05); if (p.car) p.leave(true); stand(D[0], D[1], SN.berta[0], SN.berta[1]); be = actor(m, 'berta', SN.berta[0], SN.berta[1], SN.berta[2]); bl = actor(m, 'blockova', 0, 0, 0); const b = K(-1.7, 0.2), n = K(-1.1, 1.5), i = K(2.0, 0.5), z = K(3.2, 1.7); daj(bl, b[0], b[1], smer(b, D)); nu = actor(m, 'nulicka', 0, 0, 0); daj(nu, n[0], n[1], smer(n, D)); ir = actor(m, 'irma', 0, 0, 0); daj(ir, i[0], i[1], smer(i, D)); zo = actor(m, 'zoli', 0, 0, 0); daj(zo, z[0], z[1], smer(z, D)); ir.visible = zo.visible = false;
      const T = trasa(VB, [-17112, -690]), q = T.at(9); vlak(q.x, q.z, Math.atan2(q.tx, q.tz)); for (let k = 0; k < 5; k++) { const v = vankusC(k % 2 ? 0xc9b6ea : 0xf4f1fa); v.position.set((k % 2 ? -1 : 1) * 0.36 * (k < 4 ? 1 : 0), k < 4 ? 0.72 : 1.0, 0.1 - Math.floor(k / 2) * 0.05); v.rotation.y = k * 1.4; Z.V[0].mesh.add(v); vank.push(v); } [[-16957.3, -1299.4, 4.6], [L.pos.x, L.pos.z, 6]].forEach(([x, w, r]) => { const s = new Svetlo(x, w, r, 0xffd29a, 1.1); m.clean(() => s.off()); });
    }, m.retry ? 0.3 : 0.6);
    if (!m.retry) {
      const S0: Shot = { p: [D[0] - 5.4, 2.5, D[1] - 5.2], q: [D[0] - 3.4, 1.9, D[1] - 3.6], l: [D[0] + 0.7, 1.35, D[1] + 0.6], t: 4.6, fov: 46 };
      await conv(m, [['berta', 'Tri hodiny ráno. V tomto čase nespia len pekári, zlodeji a ja.'], ['dano', 'A my sme čo?'], ['berta', 'Dnes? Všetko naraz.'], ['blockova', 'Svedka mám. Listinu mám. Chýbajú mi bankovky.'], ['blockova', 'Kým sú v bubne, je to bielizeň. Keď sú v dodávke, je to útek s peniazmi.'], ['nulicka', 'Nakladajú o štvrtej. Zaokrúhľujem nadol.'], ['dano', 'Takže im nesmieme zabrániť v odchode. Musíme ich len spomaliť.'], ['berta', 'Kysnuté cesto. To spomalilo už aj môjho muža.'], ['dano', 'Jedna kocka droždia? Alebo sedem? Atrament je rozmazaný.']], { wide: S0, keep: true, turn: false });
      ir.visible = true; g.snd.play('step', ir.x, ir.z, 1); await conv(m, [['irma', 'Jedna. Sedem dáva len ten, kto nevie čakať.'], ['berta', 'Irma! Dvadsať rokov si tu nebola.'], ['irma', 'Čakala som, kým priznáš, že cesnak patrí na cesto.'], ['berta', 'Do cesta! Do!'], ['dano', 'Dámy. Čo sa stane, keď tých kociek dáme sedemdesiat?'], ['irma', 'Sedemdesiat? To by nezastavila ani armáda.'], ['berta', 'To by nezastavila ani svokra.'], ['dano', 'Výborne. Dáme osemdesiat.'], ['berta', 'Ale chce to štyridsať stupňov. Pri šesťdesiatke droždie uhynie.'], ['nulicka', 'Perú na šesťdesiat. Termostat je v kancelárii.'], ['dano', 'Kľúč od nej mám. A v čom tam to cesto dostanem?'], ['irma', 'V obliečkach na vankúše. Do tých sa v práčovni nikto nepozerá.']], { keep: true, turn: false });
      zo.visible = true; const f = L.world(1.7, 1.0, 5.6, new THREE.Vector3()), f2 = L.world(1.1, 1.3, 4.4, new THREE.Vector3()), o = L.world(0, 1.35, 0.9, new THREE.Vector3()); L.lights = true;
      await conv(m, [['zoli', 'Prepáčte, že meškám. Montoval som do vláčika kombajn.'], ['dano', 'Kombajn? Do výletného vláčika?']], { keep: true, turn: false });
      await m.cut([{ p: [f.x, f.y, f.z], q: [f2.x, f2.y, f2.z], l: [o.x, o.y, o.z], t: 7, fov: 44, f: () => { g.snd.play('pistalka', L.pos.x, L.pos.z, 1); for (let i = 0; i < 26; i++) { const e = L.world((i % 2 ? 0.9 : -0.9), 0.6, -0.9, new THREE.Vector3()); g.fx.add(12, e.x, e.y, e.z, (R() - 0.5) * 2, 1.5 + R() * 2, (R() - 0.5) * 2, 0.5 + R() * 0.3, 0.3, 0.05, 0xffa040, 1, -1); } }, say: [['zoli', 'Slniečko Expres. Do vagóna som dal druhý motor, nech sa nehádajú.'], ['zoli', 'Bol výletný. Teraz už len letí.']] }], { keep: true });
      await conv(m, [['zoli', 'A Dodo ti posiela spätné zrkadlo. Vraj vieš, prečo.'], ['dano', 'Konečne niekto vypočul loď.']], { turn: false });
    }
    await scene(m, () => { zo.visible = false; osadka(); const q = L.world(1.9, 0, 0.4, new THREE.Vector3()); stand(q.x, q.z, L.pos.x, L.pos.z); }, 0.3);
    await m.enter(L, 'Nasadni do *Slniečko Expres*'); g.hud.guide([CIEL[0], CIEL[1]]); m.goal(CIEL[0], CIEL[1], 5, 2.2, 'Za práčovňou'); m.obj('Odvez cesto k *práčovni BIELA PENA*, kým nevykysne'); g.hud.help('Cesto v obliečkach *kysne*. Expres ide rýchlo, vagón za ním tiež.', '', 9);
    let jazda = true, vol = false; m.on('tick', (dt: number) => { if (!jazda || g.freeze) return; kys = Math.min(1, kys + dt / 260); m.bar('Kysnutie', kys); vank.forEach((v, i) => rast(v, clamp(kys * 1.5 + i * 0.03))); if (kys >= 1) m.abort('Cesto vykyslo vo vagóne. Irma s Bertou ho jedia a hádajú sa o cesnak.'); if (!vol && near(CIEL[0], CIEL[1]) < 620) { vol = true; rec([['berta', 'Danko, tie vankúše dýchajú!'], ['dano', 'To je dobre, alebo zle?'], ['irma', 'To je rýchlo! Pridaj!']], true); } });
    chat(m, [['irma', 'Keď cesnak natrieš, vonia. Keď ho zapečieš, urazí sa.'], ['berta', 'Urazila si sa ty. V osemdesiatom treťom.'], ['nulicka', 'Dámy, mám to zapísať ako jednu hádku, alebo ako dve?'], ['blockova', 'Ako jednu. S predĺžením.']], 2.5);
    await m.until(() => p.car === L && near(CIEL[0], CIEL[1]) < 7 && Math.abs(L.speed) < 1); jazda = false; m.nogoal(); g.hud.guide(null); m.obj(''); BOD.avivaz = 1; kys = Math.max(0.3, Math.min(kys, 0.4));
  }
  if (BOD.avivaz < 2) await vPracovni();
  if (BOD.avivaz < 3) await kysne();
  if (BOD.avivaz < 5) await nahanacka();
  await svitanie();
  await pranier();
  await vecierok();

  function bezOkuliarov(h: Human) { const k = h.look.mask!; if (!(k & M1.SHADES)) return; h.look.mask = k & ~M1.SHADES; const z = () => { h.look.mask = h.look.mask! | M1.SHADES; }; okul = z; m.clean(z); }
  /* ---------- 1. kto tlačí vozík, je neviditeľný ---------- */
  function kancelaria(zamk: boolean) {
    const q = HA(41, -26), dv = dvereK(); rekvizita(m, dv, q[0], q[1], HY(0, 1), 0.05); /* šírka dverí ide od pántu pozdĺž steny */ const y0 = Math.atan2(HA(42, -26)[0] - q[0], HA(42, -26)[1] - q[1]) - Math.PI / 2; dv.rotation.y = y0; const c = HA(41.6, -26); let off: (() => void) | null = zamk ? solid(c[0], 1.1, c[1], 0.6, 1.1, 0.06, y0) : null; if (off) m.clean(() => off?.());
    const le = HA(44.7, -30.6), ly = HY(0, -1); rekvizita(m, lehatkoP(), le[0], le[1], ly, 0.05); const t = HA(40, -33.2), T6 = termostat('60°', '#ff8a5a'), T4 = termostat('40°', '#7fe0ff'); for (const e of [T6, T4]) rekvizita(m, e, t[0], t[1], HY(0, 1), 1.45); T4.visible = false;
    return { dv, y0, le, ly, T6, T4, otvor: (f: number) => { dv.rotation.y = y0 + f * 1.75; if (off && f > 0.1) { off(); off = null; } } };
  }
  async function vPracovni() {
    let zeh!: Obchodzka, bat!: Baterka, Tl!: Tlaci, K!: ReturnType<typeof kancelaria>, pe!: Human; const W: Obchodzka[] = [], U: THREE.Object3D[] = []; let ziv = true, pod = 0, dov = '', stal = 0, kri = 3, robi = false, uh = true, vK = false; kys = Math.max(kys, 0.3);
    await scene(m, () => {
      hodiny(3.6); if (p.car) p.leave(true); if (!L) vlak(CIEL[0], CIEL[1], 0); for (const v of vank.splice(0)) v.removeFromParent(); if (!be) osadka(); for (const e of [be, ir, bl, nu]) e.visible = false; const q = HA(16.3, 3.4); p.warp(q[0], q[1], HY(0, -1)); p.yaw = HY(0, -1); prezlec(); K = kancelaria(true);
      for (const o of [SN.dod1, SN.dod2]) { const c = m.car('bielapena', o[0], o[1], o[2], { kin: true, dirt: 0.05 }); c.tag = 'noenter'; }
      const N: [[number, number, number?, number?][], number][] = [[[[7, -12.2, 1.6, HY(0, -1)], [21.4, -12.2, 2.2, HY(0, -1)]], 1.0], [[[16.4, -30.7, 5.5, HY(0, -1)], [16.4, -29.6, 3, HY(0, 1)]], 0.8], [[[24.6, -4.6, 2.4, HY(-1, 0)], [12.4, -7.4, 2, HY(0, 1)]], 1.0]];
      N.forEach(([w, v], i) => { const a = HA(w[0][0], w[0][1]), e = prac(m, a[0], a[1], { hp: 500 }); e.yaw = w[0][3] ?? 0; W.push(new Obchodzka(e, w, v)); });
      { const a = HA(19.6, -22.6), e = actor(m, 'zehlicka', a[0], a[1], HY(-1, 0)); daj(e, a[0], a[1], HY(-1, 0), 'idle', 0.05); zeh = new Obchodzka(e, [[19.6, -22.8, 1.2, HY(0, -1)], [9.6, -23.6, 2.2, HY(0, -1)], [3.5, -23.4], [3.4, -12.6, 1.4, HY(0, 1)], [20.2, -12.8, 2, HY(1, 0)], [20.2, -20.4]], 1.25); bat = new Baterka(m, e, 7.5, 1.7, new THREE.Color(1.1, 0.35, 2.2)); g.hud.blips.set('m:zeh', { x: 0, z: 0, c: '#b06cff', ref: () => (ziv ? [e.x, e.z] : null), cone: () => (ziv ? [bat.yaw, bat.len, 0.42] : null) }); m.clean(() => g.hud.blips.delete('m:zeh')); }
      { const lx = K.le[0] - Math.sin(K.ly) * 0.84, lz = K.le[1] - Math.cos(K.ly) * 0.84; pe = actor(m, 'avivaz', lx, lz, K.ly); daj(pe, lx, lz, K.ly + Math.PI, 'slnko', 0.36); pe.ai.kind = 'free'; pe.nazemi = true; bezOkuliarov(pe); pe.hrud ??= new THREE.Matrix4(); for (const x of [-0.036, 0.036]) { const o = uhorka(); o.matrixAutoUpdate = false; o.userData.x = x; g.gfx.scene.add(o); U.push(o); m.clean(() => o.removeFromParent()); } }
      Tl = new Tlaci(m, vozikP(), 5); Tl.yaw = HY(0, -1);
    }, 0.5);
    m.on('tick', () => { if (!pe?.hrud) return; for (const o of U) { o.visible = uh && pe.visible && !!pe.hrud.elements[13]; naOko(o, pe, o.userData.x); } });
    m.on('tick', (dt: number) => {
      if (!ziv || g.freeze) return; Tl.k = kys; Tl.tik(dt); if (!vK) { kys = Math.min(1, kys + dt / 330); m.bar('Kysnutie', kys); if (kys >= 1) { m.abort('Cesto ti vyrástlo rovno vo vozíku. Miloš dostal výpoveď aj s koláčom.'); return; } } for (const w of W) w.tik(dt); zeh.tik(dt); bat.smer = Math.sin(g.time * 1.4) * 0.3; bat.tik();
      const v = hypot2(p.vel.x, p.vel.z); stal = v < 0.35 && !robi ? stal + dt : 0; let u = 0, kto = null as Human | null, co = STOJIS; if (!vK) { const zv = zeh.vidi(7.9, 0.5, bat.yaw); if (zv) { u += 0.55 + zv * 0.7; kto = zeh.h; co = POZNA; } else for (const w of W) { const q = w.vidi(8.5, 0.95); if (!q || robi) continue; if (stal > 1.3) { u += 0.34; kto = w.h; co = STOJIS; } else if (p.running) { u += 0.42; kto = w.h; co = BEZIS; } } }
      kri -= dt; if (kto && kri < 0) { kri = 4.2; const i = Math.floor(R() * co.length); g.peds.say(kto, co[i], true); } pod = clamp(pod + (u ? u * dt : -dt * 0.14)); m.bar('Podozrenie', pod > 0.01 ? pod : -1); for (const w of [...W, zeh]) if (w.h.rp) pod = 1; if (pod >= 1) m.abort(kto === zeh.h ? 'Žehlička ťa spoznal. Podľa nosa a podľa bločku.' : 'Miloš tu dnes nemá službu. Vedel to každý okrem teba.');
    });
    m.obj('Zatlač vozík do haly'); g.hud.help('Kto *stojí*, je podozrivý. Kto *tlačí vozík*, je neviditeľný. Žehlička ťa pozná: jeho *fialovej lampe* sa vyhni.', '', 13);
    chat(m, [['nulicka', 'Som na telefóne. Pravidlo číslo jeden: kto stojí, je podozrivý.'], ['nulicka', 'Kto tlačí vozík, je neviditeľný. Štyri roky som tak chodil na obed.']], 0.8);
    /* päť bubnov */ const hot = BUBNY.map(() => false), A = BUBNY.map(([s, o, e], i) => { const a = ukon(m, 'Vložiť vankúš', 2.3, () => !hot[i] && !robi && ziv && Tl.V.length > 0, () => void vloz(i)), q = HA(s, o + e * 1.7); a.x = q[0]; a.z = q[1]; a.ring = true; const k = 'm:bub' + i; g.hud.blips.set(k, { x: q[0], z: q[1], c: '#7fe0ff' }); m.clean(() => g.hud.blips.delete(k)); return a; }); void A;
    async function vloz(i: number) {
      robi = true; const [s, o, e] = BUBNY[i], q = HA(s, o + e * 0.62), y = HY(0, -e); Tl.on = false; const a = HA(s + 1.25, o + e * 1.35), o0 = Tl.o.position.clone(), r0 = Tl.o.rotation.y, r1 = HY(1, 0); let t = 0, let1 = null as THREE.Object3D | null, lt = 0; const b0 = new THREE.Vector3(), b1 = new THREE.Vector3(...A3(s, o - e * 0.1, 0.95)); let on = true; m.on('tick', (dt: number) => { if (!on) return; t = Math.min(1, t + dt / 0.45); const f = smooth(0, 1, t); Tl.o.position.set(lerp(o0.x, a[0], f), o0.y, lerp(o0.z, a[1], f)); Tl.o.rotation.y = r0 + wrapPi(r1 - r0) * f; if (let1) { lt = Math.min(1, lt + dt / 0.5); let1.position.lerpVectors(b0, b1, lt); let1.position.y += Math.sin(lt * Math.PI) * 0.35; let1.scale.setScalar(1 - lt * 0.35); if (lt >= 1) { let1.removeFromParent(); let1 = null; } } });
      p.walkTo = { x: q[0], z: q[1], v: 2.4 }; await m.wait(0.55); p.walkTo = null; const v = Tl.zober(); if (v) { v.updateWorldMatrix(true, false); b0.setFromMatrixPosition(v.matrixWorld).add(Tl.o.position); g.gfx.scene.add(v); v.position.copy(b0); let1 = v; } g.snd.play('door', q[0], q[1], 0.7); await robota(m, 'Vankúš ide do bubna', 1.7, { yaw: y }); g.snd.play('zaber', q[0], q[1], 0.7); hot[i] = true; g.hud.blips.delete('m:bub' + i); on = false; let1?.removeFromParent(); Tl.yaw = smer([p.pos.x, p.pos.z], [Tl.o.position.x, Tl.o.position.z]); Tl.on = true; robi = false; stal = 0; const n = hot.filter(Boolean).length; m.count('Vankúše', `${n}/5`); if (n === 1) m.obj('Naplň *päť práčok* vankúšmi s cestom'); if (n === 3) rec([['nulicka', 'Tri z piatich. To je šesťdesiat percent. Ako pri tej teplote.']]);
    }
    m.count('Vankúše', '0/5'); await m.until(() => hot.every(Boolean)); m.count('Vankúše', null); m.obj('Dotlač vozík ku *kancelárii* a odomkni ju [E]'); { const q = HA(41.6, -24.7); m.goal(q[0], q[1], 1.2, 1.6, 'Kancelária'); }
    let odom = false; { const a = ukon(m, 'Odomknúť kanceláriu', 1.9, () => !odom && !robi, () => { odom = true; }), q = HA(41.6, -24.9); a.x = q[0]; a.z = q[1]; } await m.until(() => odom); robi = true; Tl.on = false; p.brn = 1; m.nogoal(); m.obj(''); await robota(m, 'Kľúč od Nuličku pasuje', 1.6, { yaw: HY(0, -1), snd: 'cvak' }); vK = true; robi = false; m.bar('Kysnutie', -1); m.bar('Podozrenie', -1); g.snd.play('vrzg', p.pos.x, p.pos.z, 0.8); let ot = 0; m.on('tick', (dt: number) => { if (ot < 1) { ot = Math.min(1, ot + dt / 0.7); K.otvor(smooth(0, 1, ot)); } });
    /* ---- šéf odpočíva ---- */
    const st = HA(43.2, -31.6); m.obj('Vojdi dnu. *Potichu*'); await m.until(() => { const q = HA(41.6, -27.6); return near(q[0], q[1]) < 1.1 || near(K.le[0], K.le[1]) < 2.6; }); m.obj('');
    const hl = A3(44.7, -31.7, 0.85), zP = (say: Rec, d = 0): Shot => ({ p: A3(43.0 - d * 0.3, -30.5 + d * 0.3, 1.5), q: A3(43.2 - d * 0.3, -30.6 + d * 0.3, 1.42), l: hl, t: 3, fov: 40, say }), zD = (say: Rec): Shot => ({ p: A3(44.5, -32.6, 1.5), l: A3(42.4, -31.4, 1.5), t: 3, fov: 42, say }); p.warp(st[0], st[1], smer(st, K.le));
    await m.cut([zP([['avivaz', 'Kolík, si to ty?']]), zD([['dano', 'Áno, šéfe.']]), zP([['avivaz', 'Máš zmenený hlas.']], 1), zD([['dano', 'Nový štipec.']]), zP([['avivaz', 'Včera sa nám pri šesťdesiatke zrazili stovky. Na päťdesiatky!'], ['avivaz', 'Stiahni to na štyridsať. A vymeň mi uhorky, cez tieto už vidím.']]), zD([['dano', 'Hneď, šéfe. Hlavne ich zatiaľ neskladajte.']])]);
    let vym = false, ter = false; { const a = ukon(m, 'Vymeniť uhorky', 1.9, () => !vym && !robi, () => { vym = true; }); a.x = st[0]; a.z = st[1]; a.ring = true; } { const a = ukon(m, 'Stiahnuť na 40 °C', 1.5, () => !ter && !robi, () => { ter = true; }), q = HA(40, -32.3); a.x = q[0]; a.z = q[1]; a.ring = true; } m.obj('Vymeň *uhorky* a stiahni *termostat* na štyridsať [E]'); let a1 = false, a2 = false;
    while (!a1 || !a2) { await m.until(() => (vym && !a1) || (ter && !a2)); robi = true; if (vym && !a1) { uh = false; await robota(m, 'Uhorky', 1.2, { yaw: smer([p.pos.x, p.pos.z], K.le) }); uh = true; a1 = true; g.snd.play('plac', p.pos.x, p.pos.z, 0.4); await m.cut([zP([['avivaz', 'Sú slané.']]), zD([['dano', 'Morské, šéfe. Luxusná rada.']])]); } else { let q = 60; await robota(m, 'Termostat', 2.6, { yaw: HY(0, -1), f: (k) => { const w = 60 - Math.floor(k * 4) * 5; if (w !== q) { q = w; g.snd.play('tick', p.pos.x, p.pos.z, 1); } } }); K.T6.visible = false; K.T4.visible = true; g.snd.ui('ok'); a2 = true; if (!a1) m.obj('Vymeň šéfovi *uhorky* [E]'); } robi = false; }
    m.obj(''); await m.cut([zP([['avivaz', 'Kolík? Nejako mi tu vonia pekáreň.']]), zD([['dano', 'To je nová aviváž, šéfe. Ranné pečivo.']])], { keep: true }); await m.fade(1, 0.35); ziv = false; m.free(); for (const w of W) g.peds.kill(w.h); zeh.h.visible = false; bat.off(); pe.visible = false; Tl.o.removeFromParent(); BOD.avivaz = 2;
  }

  /* ---------- 2. cesto kysne ---------- */
  async function kysne() {
    let Za!: Zaplava, pe!: Human, ze!: Human, uz = false, ho = false; const Q: { h: Human; w: P2; von: boolean; act: ReturnType<typeof ukon>; t: number }[] = []; const u1 = uhorka();
    await scene(m, () => {
      hodiny(4.05); if (p.car) p.leave(true); if (!L) vlak(CIEL[0], CIEL[1], 0); if (!be) osadka(); for (const e of [be, ir, bl, nu]) e.visible = false; prezlec(); const K = kancelaria(false); K.otvor(1); K.T6.visible = false; K.T4.visible = true; const a = HA(39.6, -23.2); p.warp(a[0], a[1], HY(-1, 0.4)); p.yaw = HY(-1, 0.5); h.visible = false; Za = new Zaplava(m, BUBNY.map(([s, o, e]): P2 => [s, o + e * 0.6])); Za.k = 0.035;
      for (const k of PRACI) { const w = HA(k.s, k.o), e = osoba(m, k.meno, w[0], w[1], HY(0, 1), 'idle', '', k.seed, { top: 0xf8f8f6, bottom: 0x2f3440, extra: 0xb7a4e0, sleeve: false }); e.look.mask = (e.look.mask! & (M1.HAIR | M1.LONG | M1.BUN | M1.BEARD | M1.MOUST | M1.GLASS)) | M1.APRON; Q.push({ h: e, w, von: false, act: null as any, t: 2 + R() * 3 }); }
      const c = HA(41.6, -25.2); pe = actor(m, 'avivaz', c[0], c[1], HY(0, 1)); daj(pe, ...HA(41.6, -27.4), HY(0, 1), 'hands', 0.05); bezOkuliarov(pe); pe.visible = false; ze = actor(m, 'zehlicka', c[0], c[1], 0); daj(ze, ...HA(39.4, -22.6), HY(0.6, -1), 'idle', 0.05); pe.hrud ??= new THREE.Matrix4(); u1.matrixAutoUpdate = false; g.gfx.scene.add(u1); m.clean(() => u1.removeFromParent());
    }, 0.4);
    m.on('tick', (dt: number) => { u1.visible = pe.visible && !!pe.hrud!.elements[13]; naOko(u1, pe, -0.036); if (!uz) Za.k = Math.min(0.2, Za.k + dt * 0.013); for (const q of Q) if (!q.von) { const y = Za.vyska(q.w[0], q.w[1]); if (y > 0.5) zaseknuty(q.h, Math.max(0.05, y - 0.95)); } });
    { let c = 0; m.on('tick', (dt: number) => { if (!pe.visible || ho) return; c = Math.min(1, c + dt / 1.1); const a = HA(41.6, lerp(-27.4, -24.9, c)); pe.x = a[0]; pe.z = a[1]; pe.v = c < 1 ? 2.4 : 0; }); }
    if (!m.retry) await m.cut([
      { p: A3(9.4, -11.9, 1.55), q: A3(8.9, -12.8, 1.35), l: A3(7.4, -15.6, 0.7), t: 3.4, fov: 46, f: () => { Q[0].h.x = HA(10.6, -13.4)[0]; Q[0].h.z = HA(10.6, -13.4)[1]; Q[0].h.yaw = HY(-1, -0.8); }, say: [['Práč Laco', 'Šéfe! Tá práčka dýcha!']] },
      { p: A3(23.4, -26.6, 1.8), q: A3(22.6, -27.6, 1.6), l: A3(19.6, -31.4, 0.7), t: 3.4, fov: 46, f: () => { Q[0].h.x = Q[0].w[0]; Q[0].h.z = Q[0].w[1]; Q[1].h.x = HA(21.2, -30)[0]; Q[1].h.z = HA(21.2, -30)[1]; Q[1].h.yaw = HY(-0.6, -1); }, say: [['Práčka Vierka', 'A vonia ako moja babka!']] },
      { p: A3(42.9, -21.6, 1.65), q: A3(42.6, -22.2, 1.62), l: A3(41.5, -25.6, 1.4), t: 4.2, fov: 44, f: () => { Q[1].h.x = Q[1].w[0]; Q[1].h.z = Q[1].w[1]; pe.visible = true; g.snd.play('vrzg', pe.x, pe.z, 1); }, say: [['avivaz', 'Moje peniaze! Kysnú!'], ['zehlicka', 'Šéfe, to je cesto!']] },
      { p: A3(41.9, -23.4, 1.72), l: A3(41.6, -25, 1.56), t: 3.4, fov: 38, say: [['avivaz', 'Vidím! Jedným okom! Naložte všetko! Aj s cestom!']] },
      { p: A3(37.4, -20.6, 1.7), q: A3(36.9, -20.2, 1.8), l: A3(39.6, -23.2, 1.45), t: 3.2, fov: 44, f: () => { ho = true; pe.visible = ze.visible = false; h.visible = true; }, say: [['dano', 'Osemdesiat kociek bolo možno veľa.']] }]); else m.free();
    ho = true; pe.visible = ze.visible = false; h.visible = true; uz = true; Za.k = Math.max(Za.k, 0.13);
    let hlb = 0, zah = 0, zach = 0, von = false; const vys = HA(16.3, 5); m.on('tick', (dt: number) => {
      if (von || g.freeze) return; { const ma = [0.2, 0.34, 0.47, 0.6][Math.min(3, zach)]; Za.k = Math.min(1, Za.k + dt / (Za.k < ma ? 26 : 92)); } hlb = Za.brod(dt); m.bar('Cesto', Za.k); zah = hlb > 1.45 ? zah + dt : Math.max(0, zah - dt); if (hlb > 1.2) m.bar('Dych', clamp(1 - zah / 4.5)); else m.bar('Dych', -1); if (zah > 4.5) m.abort('Cesto ťa zavinulo. Na povrchu ostala len čiapka s menom Miloš.');
      for (const [i, q] of Q.entries()) { if (q.von) { const [s, o] = i === 1 ? [27.4, -9] : [16.3, -3]; void s; void o; continue; } q.t -= dt; if (q.t < 0 && near(q.w[0], q.w[1]) < 26) { q.t = 6 + R() * 3; g.peds.say(q.h, PRACI[i].vola, true); } }
    });
    Q.forEach((q, i) => { const k = 'm:pr' + i; g.hud.blips.set(k, { x: q.w[0], z: q.w[1], c: '#7fe0ff', big: true }); m.clean(() => g.hud.blips.delete(k)); q.act = ukon(m, 'Vytiahnuť z cesta', 3, () => !q.von && uz, () => { void (async () => { q.von = true; await robota(m, 'Ťaháš', 1.3, { mode: 'work', yaw: smer([p.pos.x, p.pos.z], q.w), snd: 'cuch' }); g.hud.blips.delete(k); g.snd.play('puk', q.w[0], q.w[1], 1.3); for (let j = 0; j < 14; j++) g.fx.add(1, q.w[0], q.h.y + 1, q.w[1], (R() - 0.5) * 4, 2 + R() * 2, (R() - 0.5) * 4, 0.9, 0.12, 0.05, 0xf3e3be, 1, 8, 0.6); g.peds.say(q.h, PRACI[i].dik, true); zach++; m.count('Zachránení', `${zach}/3`); q.h.set('idle'); q.h.ai.kind = 'free'; const C2: P2[] = [...(q.w[1] !== 0 && PRACI[i].o < -9 ? [HA(27, -11), HA(26.8, -8)] : []), HA(16.3, -3), HA(16.3, 9)]; let j = 0; m.on('tick', (dt: number) => { if (j >= C2.length || !q.h.visible) return; q.h.y = Math.max(0.05, Za.vyska(q.h.x, q.h.z) - 1.15); if (g.peds.move(q.h, C2[j][0], C2[j][1], 4.4, dt, false) < 0.8 && ++j >= C2.length) q.h.visible = false; }); })().catch(() => {}); }); q.act.x = q.w[0]; q.act.z = q.w[1]; });
    m.count('Zachránení', '0/3'); m.obj('Vytiahni z cesta *troch práčov* [E]'); g.hud.help('V ceste sa ide *ťažko* a stále ho pribúda. Nenechaj sa zasypať.', '', 9); await m.until(() => zach >= 3); m.count('Zachránení', null); await m.goto(vys[0], vys[1], { r: 3, foot: true, text: 'Von! *Bránou!*', h: 4 }); von = true; m.bar('Cesto', -1); m.bar('Dych', -1); p.brn = 1; m.obj('');

    /* ---- vonku: cesto lezie z komínov, dodávka odchádza a prichádza vláčik ---- */
    let V!: Car, dV!: Driver, dL!: Driver, ko!: Human, ide = 0; const sm = Math.atan2(HA(16.3, 9)[0] - HA(16.3, 0)[0], HA(16.3, 9)[1] - HA(16.3, 0)[1]); await scene(m, () => {
      hodiny(4.6); Za.k = 1; Za.dnu = true; const D = new Cesto(g.gfx.scene, 40, 2, 31, 0.6); m.clean(() => D.off()); m.on('tick', (dt: number) => D.tik(dt)); for (const [s, o, y, r, od] of [[15.2, 0.3, 0.7, 1.35, 0], [17.5, 0.5, 0.6, 1.25, 0.3], [16.3, 0.1, 2.2, 1.6, 0.6], [15, 0.2, 3.3, 1.1, 1], [17.8, 0.2, 3.2, 1.05, 1.2], [16.4, 1.6, 0.5, 1.2, 1.8], [24.5, 0.2, 1, 0.8, 0.6], [24.5, 0.5, 0.4, 0.8, 1.3], [24.4, 0.2, 1.8, 0.62, 1.7], [8, -30, 9.4, 0.8, 0.4], [8.3, -30.2, 10.2, 0.6, 1.4], [20, -31, 9.4, 0.8, 0.9], [33, -23, 9.4, 0.85, 0.2], [32.7, -22.8, 10.3, 0.62, 1.6]] as number[][]) { const q = HA(s, o); D.pridaj(q[0], y, q[1], r, { T: 2.4, od }); }
      const a = HA(16.3, 15); stand(a[0], a[1], ...HA(16.3, 0)); for (const c of [...g.fleet.cars]) if (c.s.id === 'bielapena') c.dispose(); const T = trasa([-17117, -688], [-17326, -1070]), v = T.at(16); V = m.car('bielapena', v.x, v.z, Math.atan2(v.tx, v.tz), { dirt: 0.04 }); chauffeur(V); dV = new Driver(V); dV.tape = T; dV.s = 16; dV.max = 14; ko = actor(m, 'kolik', v.x, v.z, 0); naStrechu(ko, V); actor(m, 'avivaz', v.x, v.z, 0).visible = false; okul(); ze.visible = false;
      if (be) for (const e of [be, ir, bl, nu]) e.visible = true; const w = HA(34, 13); L.teleport(w[0], w[1], HY(-1, 0.12)); Z.tik(0); osadka(); chauffeur(L, ir.look as any, ''); if (L.driver) L.driver.visible = true; dL = new Driver(L); dL.max = 9;
    }, 0.35);
    m.on('tick', (dt: number) => { if (ide > 0 && g.fleet.cars.has(V)) dV.follow(dt); else if (g.fleet.cars.has(V)) V.ctl.brk = 1; const q = HA(19.5, 13.6); if (ide > 1 && L.driver && L.driver !== h) { const d = hypot2(q[0] - L.pos.x, q[1] - L.pos.z); if (d > 4) dL.toward(q[0], q[1], clamp(d, 3, 9), dt); else { L.ctl.thr = 0; L.ctl.brk = 1; L.ctl.steer = 0; } } });
    const vp = V.world(4.2, 2.3, 7, new THREE.Vector3()), vl = V.world(0, 1.8, 0, new THREE.Vector3()), vz = V.world(-5.5, 1.5, -5, new THREE.Vector3()), vk = V.world(0, 1.2, 19, new THREE.Vector3()); void sm; await m.cut([
      { p: A3(10.5, 17, 1.7), q: A3(12.5, 14, 2.1), l: A3(16.8, 0, 2.6), m: A3(18, -4, 5.4), t: 4.6, fov: 56, say: [['dano', 'Nulička, tu sa prestáva zaokrúhľovať nadol.']] },
      { p: [vp.x, vp.y, vp.z], q: [vp.x, vp.y - 0.4, vp.z], l: [vl.x, vl.y, vl.z], t: 4.6, fov: 46, ease: true, say: [['kolik', 'Šéfe, prečo som na streche?'], ['avivaz', 'Lebo dnu sú peniaze!']] },
      { p: [vz.x, vz.y, vz.z], l: [vl.x, vl.y, vl.z], m: [vk.x, vk.y, vk.z], t: 2.8, fov: 50, ease: false, f: () => { ide = 1; g.snd.play('pisk', V.pos.x, V.pos.z, 0.8); V.horn = 0.7; } },
      { p: A3(15.5, 18.6, 1.6), q: A3(14.8, 17.6, 1.7), l: A3(21, 13.4, 1.3), t: 5.6, fov: 48, f: () => { ide = 2; L.horn = 1.4; }, say: [['berta', 'Nasadaj! Olej je horúci!'], ['dano', 'Kto to sem doviezol?'], ['irma', 'Ja! Mám papiere na kombajn!']] }], { keep: true }); await m.fade(1, 0.35); ide = -1; const dr = L.driver; if (dr && dr !== h) { L.driver = null; g.peds.kill(dr); g.humans.delete(dr); } m.free(); BOD.avivaz = 3;
  }
  /** Kolík sedí na streche chrbtom k smeru jazdy */
  function naStrechu(ko: Human, V: Car) { ko.nazemi = false; ko.car = V; ko.mount = [0, 2.26, -1.5, Math.PI]; ko.ai.kind = 'free'; ko.ai.mute = true; ko.v = 0; ko.visible = true; ko.set('sed'); m.on('tick', () => { if (ko.car === V && g.fleet.cars.has(V)) { ko.x = V.pos.x; ko.z = V.pos.z; ko.y = V.pos.y; } }); }

  /* ---------- 3. a 4. naháňačka ---------- */
  async function nahanacka() {
    const T = tour([Z0, D1B, KON]), T2 = tour([Z0, D1B, KON]), sD = T.near(D1Z[0], D1Z[1], 2600, 700).s, naD1 = BOD.avivaz > 3; let V!: Car, U!: Unik, Pl!: Plachty, La!: Langose, Ka = null as Kamiony | null, ko!: Human, hs = naD1 ? sD + 6 : 8, hl = 0, von = 0, ziv = true, ule = 0, uprav = 0; const oc = new THREE.Vector3();
    await scene(m, () => {
      hodiny(naD1 ? 6.04 : 5.2); zlec(); const q = naTrase(T, hs); if (L && g.fleet.cars.has(L)) { Z.off(); if (p.car === L) p.leave(true); L.dispose(); } vlak(q.x, q.z, q.yaw); osadka(); rekuch(); p.warp(q.x + 2, q.z, q.yaw); p.enter(L, true); p.yaw = q.yaw; const s1 = hs + (naD1 ? 62 : 74), v = naTrase(T, s1); V = m.car('bielapena', v.x, v.z, v.yaw, { dirt: 0.04, blip: 'Dodávka BIELA PENA' }); chauffeur(V, (actor(m, 'zehlicka', v.x, v.z, 0) as Human).look as any, ''); actor(m, 'zehlicka', v.x, v.z, 0).visible = false; actor(m, 'avivaz', v.x, v.z, 0).visible = false; ko = actor(m, 'kolik', v.x, v.z, 0); naStrechu(ko, V); V.lights = L.lights = true; U = new Unik(m, V, T2, s1, sD, ko); Pl = new Plachty(m, () => { g.peds.say(R() < 0.5 ? be : ir, PLACHTA[Math.floor(R() * PLACHTA.length)], true); }); La = new Langose(m, Z, U, zasah); La.zrk.chce = false;
    }, 0.4);
    function rekuch() { const k = kuchyna(); k.position.set(0, 0.42, 0.12); Z.V[0].mesh.add(k); let t = 0; m.on('tick', (dt: number) => { if ((t -= dt) > 0 || !Z.V[0] || !g.fleet.cars.has(L)) return; t = 0.16; const e = Z.V[0].world(-0.1, 1.15, 0.12, oc); g.fx.add(0, e.x, e.y, e.z, L.vel.x * 0.6, 0.9, L.vel.z * 0.6, 0.7, 0.08, 0.3, 0xf6f2e6, 0.25, -0.3, 1); }); }
    function zasah(n: number) { m.count('Lángoše na skle', `${n}/5`); g.hud.toast(`Bloček č. ${n}: lángoš, 2 €. *Vydaný.*`); rec(HIT[Math.min(4, n - 1)], true); m.wait(0.8).then(() => { U.cesto.viac(); if (n > 2 && ko.mount) { ko.mount[1] = [2.7, 3.05, 3.2][n - 3]; ko.set('wave'); } }).catch(() => {}); }
    /* druhý motor z kombajna */ L.torqueK = 1.5; rozbeh(L, naD1 ? 26 : 16); rozbeh(V, naD1 ? 28 : 20);
    /* hráč aj dodávka na tej istej trase */
    /* svitá pomalšie než inokedy: na diaľnici má slnko práve vyjsť */ let blik = 0, cas = g.hour; m.on('tick', (dt: number) => {
      if (!ziv || dt <= 0) return; if (!g.freeze) { const w = BOD.avivaz > 3; cas = w ? Math.min(6.42, Math.max(cas, 6.04) + dt / 330) : Math.min(6.04, cas + dt / 120); } g.hour = cas; if (g.freeze) { V.ctl.brk = 1; return; } const q = poloha(T, L.pos.x, L.pos.z, hs, 80); if (q.d < 30) { hs = q.s; hl = q.l; } L.hp = Math.min(100, L.hp + dt * 1.4); U.tik(dt, { s: hs, l: hl }, Ka); Pl.tik(dt, L); La.tik(dt); const gap = U.s - hs, D = hypot2(V.pos.x - L.pos.x, V.pos.z - L.pos.z);
      /* plachty zo strechy, kým je vláčik vzadu */ if (gap > 11 && gap < 62 && U.slepa <= 0 && U.n < 5) { if ((Pl.cd -= dt) < 0) { Pl.cd = 3.4 + R() * 2.2; V.world(0, 2.9, -1.9, oc); ko.set('throw'); ule = 0.7; Pl.hodit(oc, L); if (Pl.hod % 3 === 1) g.peds.say(ko, STRECHA[Math.floor(Pl.hod / 3) % STRECHA.length], true); } } if (ule > 0 && (ule -= dt) <= 0) ko.set(U.n > 2 ? 'wave' : 'sed');
      /* zrkadlo a hádzanie */ const mi = La.mieri() > 0 && U.n < 5; La.zrk.ok = mi && La.nab <= 0 ? 1 : 0; if (BOD.avivaz > 3) { La.zrk.chce = !p.cine && D < 150 && gap < 25; if (La.nab > 0) m.bar('Lángoš sa smaží', 1 - La.nab / SMAZ); else m.bar('Lángoš sa smaží', -1); if (mi && La.nab <= 0 && !blik) { blik = 1; g.snd.ui('tick'); } if (!mi) blik = 0; }
      if (p.car !== L && p.st !== 'in') { von += dt; if (von > 9) m.abort('Vláčik bez šoféra je zasa len výletný.'); } else von = 0; m.bar('Dodávka mizne', gap > 150 ? clamp(1 - (gap - 150) / 130) : -1); if (gap > 280) m.abort('Dodávka ti ušla. Peniaze sa sušia v Bratislave.'); if (U.s > T.L - 150 && U.n < 5) m.abort('Dodávka prešla hranicu okresu. Tam už lángoše nedoletia.');
    });
    const akt = ukon(m, 'Páľ lángoš!', 9, () => p.car === L && BOD.avivaz > 3 && La.nab <= 0 && !La.L.length && U.n < 5 && La.mieri() > 0, () => { La.hod(2 + (uprav++ % 2)); }, true); m.on('tick', () => { akt.x = L.pos.x; akt.z = L.pos.z; });
    if (!naD1) {
      m.obj('Dobehni *dodávku BIELA PENA*'); g.hud.help('Kolík hádže zo strechy *mokré plachty*. Vyhni sa im, inak nič neuvidíš.', '', 10);
      chat(m, [['blockova', 'Cesto vykysne samo. Lenže až za Bratislavou.'], ['berta', 'Tak im treba prikúriť! Teplý lángoš na čelné sklo!'], ['irma', 'Zapnú kúrenie, cesto dostane teplo a rastie!'], ['nulicka', 'To je prvá investícia, ktorej rozumiem.']], 1.6);
      await m.until(() => hs > sD - 10); BOD.avivaz = 4;
    } else m.obj('');
    Ka = new Kamiony(m, T, [[620, 0], [1040, 1], [1420, 0], [1500, 2], [2050, 1], [2600, 0], [3150, 1]].map(([s, q]): [number, number] => [sD + s, q]).filter(([s]) => s < T.L - 80));
    m.obj('Predbehni dodávku a drž sa *v jej pruhu*'); m.count('Lángoše na skle', `${U.n}/5`); g.hud.help('Predbehni dodávku a sleduj *zrkadlo*. Keď je v jej pruhu a rám svieti *na zeleno*, hoď lángoš *[E]*.', '', 14);
    chat(m, [['dano', 'Diaľnica! Ako ich mám trafiť, keď sú predo mnou?'], ['berta', 'Tak ich predbehni! My hádžeme dozadu!'], ['irma', 'Zrkadlo máš, tak sa doň pozeraj!']], 0.6);
    let pr = false; m.on('tick', () => { if (!pr && ziv && hs > U.s + 8 && BOD.avivaz > 3) { pr = true; m.obj('Drž sa *pred dodávkou* v jej pruhu a hádž lángoše [E]'); } });
    await m.until(() => U.n >= 5 && La.L.length === 0); m.obj(''); m.count('Lángoše na skle', null); m.bar('Lángoš sa smaží', -1); await m.wait(1.4); await Promise.race([rad, m.wait(8)]); U.cesto.viac(); U.stoj = true; La.zrk.chce = false; g.snd.play('pisk', V.pos.x, V.pos.z, 1); await m.wait(1.6); ziv = false; La.zrk.chce = false; m.bar('Dodávka mizne', -1); await m.fade(1, 0.5); La.zrk.poloz = null; BOD.avivaz = 5; g.slow = 1; p.cine = null; Ka.off(); Pl.cd = 99; for (const e of [be, ir, bl, nu]) e.visible = true; g.hud.blips.delete('m:' + V.id); if (g.fleet.cars.has(V)) V.dispose();
  }

  /* ---------- svitanie na diaľnici ---------- */
  async function svitanie() {
    const T = trasa([-19000, -4497], KON), s = T.near(FIN[0], FIN[1], 700, 500).s, B = naTrase(T, s, 3.6), t: P2 = [B.tx, B.tz], l: P2 = [B.tz, -B.tx], W = (a: number, b: number): P2 => [B.x + t[0] * a + l[0] * b, B.z + t[1] * a + l[1] * b], Y = (a: number, b: number, y: number): P3 => { const q = W(a, b); return [q[0], town.height(...q) + y, q[1]]; }; let V!: Car, pe!: Human, ze!: Human, ko!: Human;
    await scene(m, () => {
      hodiny(6.42); if (p.car) p.leave(true); const q = W(17, 3.4); if (!L || !g.fleet.cars.has(L)) { vlak(q[0], q[1], B.yaw); osadka(); } L.teleport(q[0], q[1], B.yaw + 0.16); Z.tik(0); for (let i = 0; i < 6; i++) void i; V = m.car('bielapena', B.x, B.z, B.yaw + 0.42, { kin: true, dirt: 0.1 }); V.lights = true; const D = new Cesto(V.mesh, 60, 4, 17, 0.42); m.clean(() => D.off()); m.on('tick', (dt: number) => { if (g.fleet.cars.has(V)) D.tik(dt); });
      for (const [x, y, z, r] of [[0, 1.55, -0.7, 1.95], [0, 1.25, -2.7, 1.8], [0, 1.1, 1.0, 1.35], [1.0, 0.75, -1.3, 1.45], [-1.0, 0.75, -1.3, 1.45], [0, 0.72, -4.2, 1.35], [0.8, 0.5, 2.1, 0.95], [-0.8, 0.5, 2.1, 0.95], [1.6, 0.4, 0.4, 1.0], [-1.6, 0.4, 0.2, 1.05], [0, 2.7, -1.6, 1.3], [1.4, 0.4, -3.2, 1.1], [-1.4, 0.4, -3.2, 1.1], [0.3, 0.3, 3.1, 0.7]]) D.pridaj(x, y, z, r, { T: 0.05, sy: 0.92 });
      const vo = (h: Human, x: number, y: number, z: number, md: Mode) => { h.rp = null; h.nazemi = false; h.car = V; h.mount = [x, y, z, 0]; h.ai.kind = 'free'; h.ai.mute = true; h.v = 0; h.visible = true; h.x = V.pos.x; h.z = V.pos.z; h.set(md); }; pe = actor(m, 'avivaz', B.x, B.z, 0); ze = actor(m, 'zehlicka', B.x, B.z, 0); ko = actor(m, 'kolik', B.x, B.z, 0); vo(pe, -0.62, 1.0, 1.55, 'idle'); vo(ze, 0.68, 0.92, 1.5, 'idle'); vo(ko, 0, 2.55, -1.2, 'wave');
      const O: [Human, number, number][] = [[bl, 8.2, 1.5], [nu, 8.6, 2.7], [be, 9.4, -2.0], [ir, 10.1, -3.0]]; for (const [e, a, b] of O) { const w = W(a, b); daj(e, w[0], w[1], smer(w, [V.pos.x, V.pos.z])); } const d = W(8.0, 0); stand(d[0], d[1], V.pos.x, V.pos.z); for (const [a, b, y] of [[-24, 1.5, 0.25], [-29, 5.2, -0.2]]) { const w = W(a, b), c = m.car('policia', w[0], w[1], B.yaw + y, { kin: true }); c.tag = 'noenter'; c.siren = c.hush = true; }
    }, 0.3);
    const vz = [V.pos.x, V.pos.y + 1.7, V.pos.z] as P3, hv = (x: number, z: number, y: number): P3 => { const q = V.world(x, y, z, new THREE.Vector3()); return [q.x, q.y, q.z]; }, zPe: Shot = { p: hv(-1.6, 5.6, 2.3), l: hv(-0.62, 1.55, 2.45), t: 3, fov: 34 }, zZe: Shot = { p: hv(1.7, 5.6, 2.2), l: hv(0.68, 1.5, 2.4), t: 3, fov: 34 };
    await m.cut([
      { p: Y(21, 0.6, 1.5), q: Y(13.5, 0.4, 1.9), l: vz, t: 5.4, fov: 50, ease: true, say: [['kolik', 'Šéfe, nohy mám v tisícke.'], ['avivaz', 'Mlč, Kolík. Cesto počúva.']] },
      { p: Y(4.6, 1.6, 1.75), l: [bl.x, bl.y + 1.55, bl.z], t: 3, fov: 38, say: [['blockova', 'Bločková, finančná kontrola. Čo veziete?']] },
      { ...zPe, say: [['avivaz', 'Lángoše! Deväťsto kíl. Mám to v knihách!']] },
      { p: Y(5.4, 3.4, 1.7), l: [nu.x, nu.y + 1.5, nu.z], t: 3, fov: 36, say: [['nulicka', 'Šéfe, prvýkrát to sedí. Na kilo presne.']] },
      { p: Y(4.6, 1.6, 1.75), l: [bl.x, bl.y + 1.55, bl.z], t: 3, fov: 34, say: [['blockova', 'Výborne. Tak mi ukážte bločky.']] },
      { ...zPe, say: [['avivaz', 'Aké bločky? Na cesto?']] },
      { p: Y(4.8, 2.2, 1.7), l: [bl.x, bl.y + 1.55, bl.z], t: 3, fov: 36, say: [['blockova', 'Deväťsto kíl lángošov a ani jeden bloček. A diaľničná známka z roku dvetisícpätnásť.']] },
      { ...zZe, say: [['zehlicka', 'Ja som vravel, že elektronickú.']] }], { keep: true, fadeIn: true });
    await m.cut([
      { p: Y(4.4, -0.8, 1.7), l: [h.x, h.y + 1.6, h.z], t: 3, fov: 38, say: [['dano', 'Vždy ste chceli, aby vám peniaze rástli.']] },
      { ...zPe, say: [['avivaz', 'Ale nie do výšky!']] },
      { p: Y(5.6, -3.4, 1.7), l: [(be.x + ir.x) / 2, 1.5 + be.y, (be.z + ir.z) / 2], t: 3, fov: 42, say: [['berta', 'A na štyridsiatke. Pekne pomaly, ako sa patrí.'], ['irma', 'Po praní príde sušenie.']] },
      { p: Y(4.8, 2.2, 1.7), l: [bl.x, bl.y + 1.55, bl.z], t: 3, fov: 36, say: [['blockova', 'Sušička je v Trnave. Má mreže a výhľad na cukrovar.']] },
      { p: Y(13, -5, 3), q: Y(24, -9, 11), l: vz, t: 7.5, fov: 48, ease: true, f: () => { const q = V.world(0, 4, -1, new THREE.Vector3()); lietajuce(q.x, q.y, q.z, 60, 3); g.snd.play('pistalka', L.pos.x, L.pos.z, 1); }, say: [['kolik', 'Šéfe, ja by som to zjedol.'], ['avivaz', 'Je to päťdesiatkami plnené, ty hlupák!']] }], { keep: true });
    await m.fade(1, 0.7); m.free(); for (const e of [pe, ze, ko, be, ir, bl, nu]) { e.car = null; e.mount = null; e.nazemi = false; } p.st = 'foot'; Z.off(); if (g.fleet.cars.has(L)) L.dispose(); V.dispose(); g.hud.blips.delete('m:' + L.id);
  }

  /* ---------- pranier ---------- */
  async function pranier() {
    const na = Math.atan2(0.86, -0.5), kr = (r: number, a: number): P2 => [HANBA[0] + Math.sin(na + a) * r, HANBA[1] + Math.cos(na + a) * r]; let kl!: Human, pe!: Human, ze!: Human, ko!: Human; const tl = tlaciaren();
    await scene(m, () => {
      hodiny(10.6); const q = kr(5.2, 0.5); stand(q[0], q[1], ...HANBA); const dajK = (id: string, r: number, a: number, md: Mode = 'idle') => { const w = kr(r, a), e = actor(m, id, w[0], w[1], 0); daj(e, w[0], w[1], smer(w, kr(3.6, 0)), md); return e; }; pe = dajK('avivaz', 3.3, -0.06); pe.yaw = na; ze = dajK('zehlicka', 3.5, -0.5, 'cross'); ze.yaw = na - 0.2; ko = dajK('kolik', 3.6, -0.88); ko.yaw = na - 0.3; for (const e of [pe, ze, ko]) e.ai.kind = 'free'; bl = dajK('blockova', 4.9, 0.12); bl.yaw = smer([bl.x, bl.z], [pe.x, pe.z]); kl = dajK('klucik', 3.3, 0.7); nu = dajK('nulicka', 5.6, -0.3); be = dajK('berta', 6.4, 0.86); ir = dajK('irma', 6.9, 0.98); m.on('tick', () => { if (bl.visible) vRuke(bl, tl); }); rekvizita(m, tl, bl.x, bl.z, bl.yaw);
      for (let i = 0; i < 12; i++) { const w = kr(7.6 + (i % 3) * 0.9, -1.0 + i * 0.17), e = g.peds.make(w[0], w[1], 9100 + i * 17, ''); e.y = town.height(w[0], w[1]); e.yaw = smer(w, HANBA) + (R() - 0.5) * 0.3; if (e.ai) { e.ai.kind = 'free'; e.ai.mute = true; } e.set((['idle', 'cross', 'phone', 'idle', 'hands'] as Mode[])[i % 5]); m.clean(() => g.peds.kill(e)); }
    }, 0.6);
    g.hud.toast('O tri dni neskôr'); const ti = (e: Human, a: number, d: number, y = 1.62): Shot => ({ p: [e.x + Math.sin(e.yaw + a) * d, e.y + y, e.z + Math.cos(e.yaw + a) * d], l: [e.x, e.y + 1.5 * e.h, e.z], t: 3, fov: 38 });
    await m.cut([
      { p: [kr(14.5, -0.36)[0], 3.4, kr(14.5, -0.36)[1]], q: [kr(10.6, -0.3)[0], 2.5, kr(10.6, -0.3)[1]], l: [HANBA[0], 2.0, HANBA[1]], t: 5, fov: 46, say: [['klucik', 'Mesto Senec, pranier zo sedemnásteho storočia. Dnes po dlhšej odmlke v prevádzke.']] },
      { ...ti(bl, 0.5, 2.4), say: [['blockova', 'Bonifác Pena. Za pranie peňazí, krátenie dane a jeden lángoš.']] },
      { ...ti(pe, -0.35, 2.4), say: [['avivaz', 'Aký jeden lángoš?']] },
      { ...ti(bl, 0.4, 2.2), say: [['blockova', 'Devätnásť eur, bez bločku. Prvý deň. Mladý muž oň pekne poprosil.']] },
      { ...ti(h, 0.4, 2.3), say: [['dano', 'Dvakrát som poprosil.']] },
      { ...ti(pe, 0.3, 2.2), say: [['avivaz', 'To všetko pre jeden papierik?']] },
      { ...ti(nu, -0.4, 2.3), say: [['nulicka', 'Za papierik sa chodí sedieť, šéfe. To som vám hovoril už v marci.']] },
      { p: [kr(7, -0.66)[0], 1.65, kr(7, -0.66)[1]], l: [kr(3.5, -0.69)[0], 1.45, kr(3.5, -0.69)[1]], t: 3, fov: 40, say: [['kolik', 'Žehlička, mám sa teraz usmiať?'], ['zehlicka', 'Teraz už môžeš. Hebko.']] },
      { ...ti(bl, 0.45, 2.3), say: [['blockova', 'Kým súd rozhodne, budete prať. Ručne. Na štyridsať. A teraz váš bloček, pán Dano.']] }], { keep: true, fadeIn: true });
    const B = ramBloc(); rekvizita(m, B, h.x, h.z, h.yaw); m.on('tick', () => { B.position.set(h.x + Math.sin(h.yaw) * 0.34, h.y + 1.18, h.z + Math.cos(h.yaw) * 0.34); B.rotation.y = h.yaw; }); h.nosi = true; m.clean(() => { h.nosi = false; });
    await m.cut([{ ...ti(h, 0.34, 2.3), t: 4, fov: 42, say: [['dano', 'Môj prvý bloček zo Senca. Ten patrí na pranier.'], ['dano', 'Nech každý vidí, že sa to dá.']] }, { p: [kr(5.4, -0.34)[0], 1.75, kr(5.4, -0.34)[1]], q: [kr(3.9, -0.2)[0], 1.8, kr(3.9, -0.2)[1]], l: [NAHAN[0], 1.85, NAHAN[1]], t: 5, fov: 40, f: () => { B.visible = false; h.nosi = false; rekvizita(m, ramBloc(), NAHAN[0], NAHAN[1], NAHAN[2], 1.75); g.snd.play('wood', HANBA[0], HANBA[1], 0.9); }, say: [['klucik', 'Exponát číslo tristoosemnásť. Zamykám. Dva razy.']] }], { keep: true }); h.nosi = false; B.visible = false; await m.fade(1, 0.6); m.free();
    for (const e of [pe, ze, ko, kl]) e.visible = false;
  }

  /* ---------- voda je voľná ---------- */
  async function vecierok() {
    const S: P2 = [-16966, -1326], vo: P2 = [-16964, -1351], sm = smer(S, vo), W = (a: number, b: number): P2 => [S[0] + Math.sin(sm) * a + Math.cos(sm) * b, S[1] + Math.cos(sm) * a - Math.sin(sm) * b], Y = (a: number, b: number, y: number): P3 => { const q = W(a, b); return [q[0], y, q[1]]; }; const D: { h: Human; b: number; v: number }[] = []; let ku!: Human, so!: Human, pa!: Human, me!: THREE.Object3D, bez = false;
    await scene(m, () => {
      hodiny(19.55); g.plaz.prazdno = true; m.clean(() => { g.plaz.prazdno = false; }); bezN(m, 'cennik'); rekvizita(m, cennik(true), ...HA2(-16953.6, -1302.4), smer([-16953.6, -1302.4], [-16960, -1312])); doPlaviek(m, h, 0xd9266a); const d = W(3.2, 0.2); stand(d[0], d[1], ...W(-2, 0)); const dajV = (id: string, a: number, b: number, md: Mode = 'idle') => { const w = W(a, b), e = actor(m, id, w[0], w[1], 0); return daj(e, w[0], w[1], smer(w, [h.x, h.z]), md); };
      be = dajV('berta', 0.9, -0.55); ir = dajV('irma', 0.9, 0.75); nu = dajV('nulicka', 2.2, 3.2); bl = dajV('blockova', 1.6, 4.2); ku = dajV('kukurica', 1.5, -4.2, 'predaj'); so = dajV('sona', 3.4, -2.8, 'cross'); pa = dajV('palo', 4.4, -3.9); me = megafon(); g.gfx.scene.add(me); m.clean(() => me.removeFromParent()); m.on('tick', () => vRuke(ku, me));
      for (let i = 0; i < 16; i++) { const a = -2 - (i % 3) * 1.6 + R(), b = -9 + i * 1.2 + (R() - 0.5), w = W(a, b), e = g.peds.make(w[0], w[1], 8800 + i * 13, 'plaz'); e.y = town.height(w[0], w[1]); e.yaw = sm + (R() - 0.5) * 0.8; if (e.ai) { e.ai.kind = 'free'; e.ai.mute = true; } e.set((['dance', 'hands', 'idle', 'dance', 'wave'] as Mode[])[i % 5]); D.push({ h: e, b, v: 3.6 + R() * 1.8 }); m.clean(() => g.peds.kill(e)); }
    }, 0.7);
    g.snd.kapela = 0.5; g.snd.kapelaHz = 3200; m.clean(() => { g.snd.kapela = 0; g.snd.kapelaHz = 480; });
    await conv(m, [['irma', 'Do cesta trochu.'], ['berta', 'A na cesto tiež.'], ['dano', 'Takže dvadsať rokov ste mali pravdu obe?'], ['berta', 'To nikdy nikomu nehovor!'], ['irma', 'Lángoš za dve eurá. S cesnakom do aj na.']], { fadeIn: true, keep: true, turn: false, wide: { p: Y(8, 3.6, 2.4), q: Y(6.4, 2.8, 2.1), l: Y(0.9, 0, 1.3), t: 4, fov: 46 } });
    const ti = (e: Human, a: number, d: number, y = 1.62): Shot => ({ p: [e.x + Math.sin(e.yaw + a) * d, e.y + y, e.z + Math.cos(e.yaw + a) * d], l: [e.x, e.y + 1.5 * e.h, e.z], t: 3, fov: 38 }); await m.cut([
      { ...ti(so, 0.4, 2.4), say: [['sona', 'Zmluva je v koši a jazerá sú zase naše. Vlezieš, alebo budeš stáť ako dodávka?']] },
      { ...ti(bl, -0.4, 2.3), say: [['blockova', 'Mám dovolenku. Teraz už naozaj. Bez výkazu.']] },
      { ...ti(nu, 0.4, 2.3), say: [['nulicka', 'Kačku mám, bloček na ňu mám. Idem do toho. Zaokrúhľujem nahor!']] },
      { ...ti(ku, 0.35, 2.6), say: [['kukurica', 'VÁŽENÍ! VODA JE ČISTÁ! PENIAZE ŠPINAVÉ! KTO JE POSLEDNÝ, UMÝVA PLECHY!']] }], { keep: true });
    /* všetci do vody */ let vb = 0; const VS: { h: Human; b: number; v: number; a?: number; pena?: number }[] = [...D.map((q, i) => ({ ...q, a: 35 + (i % 4) * 2.6 })), { h: so, b: -2.6, v: 5 }, { h: nu, b: 3, v: 3.4 }, { h: pa, b: -4.2, v: 4.2 }, { h: bl, b: 4.6, v: 3.2 }], cv = new Set<Human>(); m.on('tick', (dt: number) => { if (!bez) return; vb += dt; for (const q of VS) { const w = W(q.a ?? 38, q.b), e = q.h; if (e.visible) { const hlb = town.height(e.x, e.z) < HJ - 0.95, dx = w[0] - e.x, dz = w[1] - e.z, d = hlb ? Math.hypot(dx, dz) : g.peds.move(e, w[0], w[1], q.v, dt, false); if (hlb && d > 0.3) { e.turn(Math.atan2(dx, dz), dt, 5); e.v = 2.4; e.x += (dx / d) * 2.4 * dt; e.z += (dz / d) * 2.4 * dt; } const zem = town.height(e.x, e.z), pla = HJ - PLAV * e.h; e.y = Math.max(pla, zem); if (zem < HJ + 0.2 && !cv.has(e)) { cv.add(e); g.fx.splash(e.x, -0.7, e.z, 26, 3); g.snd.play('splash', e.x, e.z, 0.6); } if (zem < pla - 0.05) { const mo: Mode = d > 1 ? 'plav' : 'slap'; if (e.mode !== mo) { e.set(mo); e.ai.kind = 'free'; } if ((q.pena = (q.pena ?? R()) - dt) < 0) { q.pena = 0.45 + R() * 0.5; g.fx.splash(e.x + (R() - 0.5) * 0.7, HJ + 0.03, e.z + (R() - 0.5) * 0.7, 5, 1.5); } } if (d < 1) e.v = 0; } } });
    p.lock = true; await m.cut([{ p: Y(26, -7, 1.1), q: Y(24.5, -5, 0.9), l: Y(6, 0, 1.2), t: 5.2, fov: 54, ease: false, f: () => { bez = true; for (const q of VS) q.h.set('idle'); p.walkTo = { x: W(33, 0)[0], z: W(33, 0)[1], v: 4.6 }; g.snd.play('trubka', S[0], S[1], 0.7); } }, { p: Y(21, 10, 2.2), q: Y(14, 3, 7.5), l: Y(38, 1, 0), m: Y(52, -1, 3.8), t: 10, fov: 56, f: () => { hodiny(19.8); let n = 0; const oh = () => { if (n++ > 15 || m.dead) return; const q = W(62 + R() * 26, -34 + R() * 68); firework(q[0], 20 + R() * 16, q[1]); setTimeout(oh, 420 + R() * 520); }; oh(); }, say: [['dano', 'Teta Berta! Koľko má tá voda?'], ['berta', 'Štyridsať nie. Ale dnes ti to odpustím!']] }], { keep: true });
    await m.fade(1, 0.8); bez = false; p.walkTo = null; m.free(); p.ponor = false; stand(...W(1.5, 0.2), ...W(10, 0)); void g.hud.fade(0, 0.9); g.hud.toast('Pred stanicou odteraz parkuje *Slniečko Expres*. Kľúče sú v komíne.');
  }
} };
/** miesto ako dvojica pre rekvizitu */
const HA2 = (x: number, z: number): P2 => [x, z];
export const SNC9: Mission[] = [avivaz];
