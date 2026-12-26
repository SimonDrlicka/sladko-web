import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { Tape } from '../veh/traffic';
import type { Car } from '../veh/vehicle';
import type { Human } from '../actors/human';
import { P as L } from '../actors/body';
import { Mission, Run, Shot } from './core';
import { CAST, Guard, Hunter, actor, borrow, firework, lane, rescue } from './ai';
import { chat, conv, irma, remarks, scene, stand, wx } from './scene';
import { KM, KOS, capa, crowd, pobocka, pub, put, retaz, taterka, ziara } from './kos';
import { mytnica, oproti, sluha, srdcia, teniska, ukon } from './story3';
import { hose, ignite, snuff } from '../game/fire';
import { geo } from '../game/items';
import { clamp, dampAngle, hypot2, smooth } from '../core/util';

/** Finále Košút: hasičské auto odtiahne grófov zámok aj s grófom za tabuľu Sládkovičovo. */
const P = () => g.player, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
/** gróf v pyžame: bez cylindra, bez saka a bosý */
const PYZAMO = { ...CAST.grof.look, top: 0xc3d6ee, bottom: 0xb4c8e4, shoes: 0xf3d3b8, mask: L.HAIR | L.STRIPE };
type Repliky = [string, string][];
/** uhol od pohľadu hovoriaceho, odstup kamery a zorné pole */
type Uhly = Record<string, [number, number, number?]>;
/** rozhovor viacerých: každého hovoriaceho vidno šikmo spredu, bez ohľadu na to, komu to hovorí */
const okolo = (m: Run, L: Repliky, U: Uhly): Shot[] => { const S: Shot[] = []; for (let i = 0; i < L.length; ) { const w = L[i][0], say: Repliky = []; while (i < L.length && L[i][0] === w && say.length < 2) say.push(L[i++]); const h = m.who(w).h; if (!h) continue; const [a, d, f] = U[w] ?? [0.4, 2.1], b = h.yaw + a, y = h.y + 1.56 * h.h, at = (r: number, e: number): [number, number, number] => [h.x + Math.sin(b) * r, y + e, h.z + Math.cos(b) * r]; S.push({ p: at(d, 0.07), q: at(d - 0.3, 0.03), l: [h.x, y - 0.1, h.z], t: 3, fov: f ?? 36, say, ease: false }); } return S; };

/** súprava na trase: kde práve je a kam ju vrátiť, keď sa prevráti */
function trasa(m: Run, T: Car, x0: number, z0: number, x: number, z: number) {
  const o = { Q: Tape.route(town.route(x0, z0, x, z)!), s: 0, on: true }; let t = 0;
  m.on('tick', (dt: number) => { if (!o.on) return; const n = o.Q.near(T.pos.x, T.pos.z, o.s, 60); if (n.d < 16) o.s = n.s; else if ((t -= dt) < 0) { t = 0.8; const q = o.Q.near(T.pos.x, T.pos.z, 0, 1e9); if (q.d < 16) o.s = q.s; } });
  return o;
}
/** repliky za jazdy: dôležité čakajú v rade, vtipy zaznejú, len keď je ticho */
function hlasy(m: Run) {
  const rad: Repliky = []; let t = 0; const povedz = (w: string, s: string) => { t = 1.5 + s.length * 0.062; m.say(w, s, { nowait: true }).catch(() => {}); };
  m.on('tick', (dt: number) => { t -= dt; if (t < 0 && rad.length && !g.freeze) povedz(...rad.shift()!); });
  return { rad: (R: Repliky) => { rad.push(...R); }, vtip: (R: Repliky) => { if (t > -1.2 || rad.length || g.freeze) return false; povedz(...R[Math.floor(Math.random() * R.length)]); return true; }, ticho: () => { rad.length = 0; t = 0; } };
}
const AU: Repliky = [['grof', 'Nenarážajte! To je historický nábytok!'], ['grof', 'Au! Moja koruna! Teda hlava!'], ['grof', 'Mýtnici, jemne! Mám tu porcelán z akcie!'], ['grof', 'Kto mi to búcha na bránu?!']];
const MOKRO: Repliky = [['grof', 'Prší mi do postele! Dnu!'], ['grof', 'Kto tu strieka?! Ja som sa kúpal v nedeľu!']];
const UMYTE: Repliky = [['dodo', 'UMYTÝ! AJ S PODVOZKOM!'], ['dodo', 'ĎALŠÍ! A BEZ VOSKU!'], ['dodo', 'PRANIE SKONČILO! ŽMÝKANIE TIEŽ!'], ['dodo', 'TEN UŽ NEPOTREBUJE UMYVÁREŇ!']];

export const stahovanie: Mission = { id: 'stahovanie', name: 'Sťahovanie grófa', sub: 'Zámok má kolesá, Dodo má hák', ico: 'D', npc: 'dodo', req: ['hasici'], rew: 600, run: async (m) => {
  const p = P(), DM = KM.dodo, sy = Math.sin(DM[2]), cy = Math.cos(DM[2]), pred = (a: number, b: number): [number, number] => [DM[0] + cy * a + sy * b, DM[1] - sy * a + cy * b]; if (!m.retry) KOS.bod = 0; if (g.peds.npcs.get('grof')?.talk) g.peds.drop('grof');
  // porada pri zbrojnici
  if (!m.retry) {
    await scene(m, () => { g.hour = 20.3; wx('polojasno'); const E = borrow(m, 'etela', ...pred(-1.75, 1.7), 0), B = borrow(m, 'bozka', ...pred(1.7, 1.5), 0, 'cross'), c = pred(0, 1.4); stand(...pred(0.1, 2.75), ...c); for (const h of [E, B]) oproti(h, ...c); });
    const w0 = pred(4.4, 6.6), w1 = pred(3.4, 5.4), w2 = pred(-0.2, 1.2);
    await conv(m, [['etela', 'Gróf spí v karavane pri jazere. Má troch strážnikov, zlaté záclony a žiadne výčitky.'], ['bozka', 'Zavolajme konečne políciu!'], ['dano', 'Už vytáčam.']], { wide: { p: [w0[0], 2.3, w0[1]], q: [w1[0], 1.9, w1[1]], l: [w2[0], 1.35, w2[1]], t: 3.4, fov: 46 }, keep: true });
    p.override = 'phone'; p.h.set('phone'); g.snd.ui('phone'); m.clean(() => (p.override = null));
    await conv(m, [['Rudo', 'Mestská polícia Sládkovičovo, Pokuta.'], ['dano', 'Rudo, v Košútoch jeden gróf vyberá mostné, podymné aj chodníkovné.'], ['Rudo', 'V Košútoch? Tam nemám rajón. Môj rajón sa začína pri tabuli Sládkovičovo.'], ['dano', 'A keby ten jeho zámok stál náhodou za tabuľou?'], ['Rudo', 'Karavan bez známky, v mojom rajóne? V noci? Dano, neopováž sa ma pripraviť o taký krásny deň.']], { keep: true, turn: false });
    p.override = null; p.h.set('idle'); g.snd.ui('back');
    await conv(m, [['dodo', 'TAKŽE ZÁMOK MÁ KOLESÁ A JA MÁM ŤAŽNÉ ZARIADENIE!'], ['dano', 'Dodo, ideme kradnúť zámok. To sa robí potichu.'], ['dodo', 'JA VIEM BYŤ TICHO!'], ['etela', 'Toto počuli až v Galante.'], ['bozka', 'Ja zatiaľ zobudím dedinu. Teda tých, ktorých nezobudil Dodo.']]);
  }
  const T = taterka(m, 'Taterka to vzdala. Zámok ostáva v Košútoch.'), D = borrow(m, 'dodo', ...DM), H = hlasy(m); let faza = 0, mimo = 0; g.police.clear(); g.police.off = true; hose.off = true; m.clean(() => { g.police.off = false; hose.off = false; hose.aim = null; hose.pump = 0; T.siren = T.hush = false; });
  g.trains.hold = true; for (const t of [...g.trains.list]) if (hypot2(g.trains.at(t.tr, clamp(t.s, 1, g.trains.tr[t.tr].L - 1)).x - p.pos.x, g.trains.at(t.tr, clamp(t.s, 1, g.trains.tr[t.tr].L - 1)).z - p.pos.z) > 400) g.trains.remove(t); m.clean(() => (g.trains.hold = false));
  /** Dodo na sedadle spolujazdca alebo za volantom */
  const dodo = (volant: boolean) => { if (T.driver === D) T.driver = null; if (D.car) g.peds.unboard(D); if (volant) { D.car = T; D.seat = 0; T.driver = D; D.set('drive'); } else g.peds.board(D, T); D.ai.kind = 'free'; }; m.clean(() => { if (T.driver === D) T.driver = null; });
  m.on('tick', (dt: number) => {
    if (dt <= 0) return; T.hp = Math.max(T.hp, 14); if (faza < 3 && T.siren) { T.siren = false; H.vtip([['dodo', 'Nie, nie, nie! Teda… nie. Potichu.']]); }
    if (g.freeze || faza < 2 || faza > 3) return; if (p.car === T) mimo = 0; else if ((mimo += dt) > 16) m.abort('Gróf využil prestávku a odtlačil si zámok domov.'); else if (mimo > 3 && mimo - dt <= 3) g.hud.toast('Vráť sa do *Taterky*, zámok sa sám neodtiahne.');
  });

  // karavan pri jazere; po finále z neho bude lángošová pobočka
  const Z = m.car('karavan', ...KM.zamok, { kin: true, dirt: 0.05, keep: true }); Z.owner = 'zamok'; Z.tag = 'noenter'; m.clean(() => { if (KOS.pobocka !== Z && g.fleet.cars.has(Z)) Z.dispose(); }); m.clean(() => T.unhitch());
  const zar = retaz(); Z.mesh.add(zar); m.clean(() => zar.removeFromParent()); m.on('tick', () => { zar.visible = g.night > 0.05; if (zar.visible && zar.parent) ziara(Z); });
  /** súprava na ceste: Taterka, za ňou karavan, hráč za volantom */
  const suprava = (x: number, z: number, yaw: number) => { T.unhitch(); T.setKin(false); Z.setKin(false); T.repair(); T.teleport(x, z, yaw); T.placeTrailer(Z); T.hitch(Z); T.owner = 'misia'; if (p.car !== T) { if (p.car) p.leave(true); p.enter(T, true); } if (D.car !== T || T.driver === D) dodo(false); p.yaw = yaw; p.pitch = -0.12; };

  if (KOS.bod < 1) {
    await m.enter(T, 'Nasadni do *hasičskej Taterky*'); dodo(false);
    remarks(m, [[1520, 3350, 45, 'dodo', 'Dano. Toto je môj šepot. Počuješ ho prvý raz.'], [1640, 3190, 50, 'dano', 'Je príjemný. Taký… tichý.'], [1761, 3074, 50, 'dodo', 'Bolí ma z neho hrdlo.'], [2005, 3160, 50, 'dodo', 'Keď dlho nekričím, píska mi v ušiach. Možno je to siréna.'], [1893, 3462, 50, 'dano', 'Siréna je vypnutá, Dodo.']]);
    await m.goto(1787, 3674, { r: 8, car: T, stop: true, text: 'Choď potichu k *jazeru* a zaparkuj za stromami' });
    await stratiStraze();
  }

  /** pešo k oju: tri stráže, oheň a chrápajúci gróf */
  async function stratiStraze() {
    faza = 1; const oj = Z.world(0, 0, 3.7, new THREE.Vector3()), F = ignite(1841.4, 3730.6, { r: 0.42, hp: 1e6 }), veci = [[1842.9, 3729.2, 1.0], [1840.6, 3732.9, 2.6]].map(([x, z, y]) => { const i = g.items.add('klada', x, 0.19, z, { tag: 'mis' }); i.b.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, y, 0, 'YXZ')), true); i.b.setBodyType(1, true); return i; }); m.clean(() => { snuff(F); for (const i of veci) if (!i.dead) g.items.remove(i); });
    const cesty: [number, number][][] = [[[1843.6, 3732.1]], [[1846.4, 3722], [1845.8, 3743], [1838, 3738]], [[1855.4, 3720], [1855, 3744.5], [1847, 3747]]], G = cesty.map((w) => new Guard(m, w, undefined, 15)); G[0].h.yaw = -1.9; let alarm = false, bdie = true, odistene = false, rec = false, chrr = 5;
    const wake = (s: string) => { if (alarm || !bdie) return; alarm = true; m.bar('Odhalenie', -1); g.snd.ui('star'); g.snd.play('pistalka', G[0].h.x, G[0].h.z, 1.4); m.say('Strážnik', s, { nowait: true }).catch(() => {}); m.obj('Zlož *stráže*, kým sa nezobudí gróf'); for (const q of G) if (!q.h.ai.out) { q.h.ai.kind = 'fight'; q.h.ai.t = 9999; q.h.ai.tgt = p.h; } }, lezia = () => G.every((q) => q.h.ai.out);
    m.on('tick', (dt: number) => {
      if (!bdie || g.freeze) return; const d = near(Z.pos.x, Z.pos.z); if ((chrr -= dt) < 0 && d < 45 && rec) { chrr = 13; H.vtip([['Gróf', 'Chrrr… mostné… chrrr… aj za kačky…'], ['Gróf', 'Chrrr… klaňajte sa… chrrr… nižšie…']]); } if (!rec && d < 62) { rec = true; H.rad([['Strážnik', 'Počuj, načo má zámok kolesá?'], ['Mýtnik', 'Aby sa dal zdaniť v dvoch okresoch.']]); }
      if (alarm) return; let s = 0; for (const q of G) { s = Math.max(s, q.update(dt)); if (q.h.ai.kind === 'fight') wake('Hej! Čo to má byť?!'); } m.bar('Odhalenie', s > 0.02 ? s : 0); if (s >= 1) wake('Hej! Nočná prehliadka zámku stojí desať eur!');
    });
    await scene(m, () => { g.hour = 22.7; wx('polojasno'); if (p.car) p.leave(true); T.lights = false; T.off = true; const dx = oj.x - T.pos.x, dz = oj.z - T.pos.z, l = hypot2(dx, dz) || 1; stand(T.pos.x + (dx / l) * 8.5, T.pos.z + (dz / l) * 8.5, oj.x, oj.z); });
    chat(m, [['dodo', 'Motor vypnutý, siréna vypnutá, ja skoro vypnutý.'], ['dano', 'Odistím oje a bliknem ti telefónom. Potom príď po zámok.'], ['dodo', 'Cúvať viem. Na cúvanie vodičák netreba.']], 0.6);
    g.hud.help('Stráže vidia asi 15 metrov pred seba. Obíď ich poza stromy, [Alt] = pomalá chôdza. Dá sa to aj nasilu, ale spí tam gróf.', '', 12); m.obj('Prikradni sa k *oju karavanu*'); m.goal(oj.x, oj.z, 1.3, 1.4, 'Oje karavanu');
    const a = ukon(m, 'Odistiť oje', 2.6, () => bdie && (!alarm || lezia()), () => { if (odistene) return; odistene = true; g.snd.play('metal', oj.x, oj.z, 0.8); }); a.x = oj.x; a.z = oj.z; m.until(() => alarm && lezia()).then(() => m.obj('Ticho. Odisti *oje karavanu*')).catch(() => {});
    await m.until(() => odistene); bdie = false; m.bar('Odhalenie', -1); m.nogoal(); m.obj(''); if (!alarm) p.earn(40, 'gróf aj stráže spia ďalej');
    await zapriahni(G);
  }
  /** Dodo nacúva k oju a pípa u toho sám */
  async function zapriahni(G: Guard[]) {
    const yw = Z.yaw, d = T.s.wb / 2 + T.s.ro + 0.12 + Z.s.wb / 2 + Z.s.fo + 1.3, X = Z.pos.x + Math.sin(yw) * d, Y = Z.pos.z + Math.cos(yw) * d, f = Math.sin(yw), c = Math.cos(yw); let t = 0, ide = false; const at = (k: number, l: number, y: number): [number, number, number] => [X + f * k + c * l, y, Y + c * k - f * l];
    m.on('tick', (dt: number) => { if (!ide) return; t += dt; const k = 13 * (1 - smooth(0, 6.2, t)), v = t < 6.2 ? -3 : 0; T.moveKin(X + f * k, town.height(X, Y) + 0.03, Y + c * k, yw, v); });
    await scene(m, () => { for (const q of G) g.peds.kill(q.h); T.setKin(true); T.teleport(X + f * 13, Y + c * 13, yw); T.off = false; T.lights = true; dodo(true); const q = at(-4.4, -2.1, 0); stand(q[0], q[2], X + f * 6, Y + c * 6); p.override = 'phone'; p.h.set('phone'); ide = true; });
    await m.cut([{ p: at(3.4, -13, 2.0), q: at(-0.6, -9.6, 1.6), l: at(3.2, 0, 1.2), m: at(-2.4, 0, 1.2), t: 5.4, fov: 46, say: [['dodo', 'Píp… píp… píp…']] }], { keep: true }); p.override = null; p.h.set('idle');
    const dv = at(-4.4, -2.1, 1.55); await m.cut([{ p: at(-1.6, -3.3, 1.75), q: at(-2.0, -3.1, 1.7), l: [dv[0], 1.5, dv[2]], t: 2.6, fov: 38, say: [['dano', 'Dodo, prečo pípaš?']] }], { keep: true }); t = Math.max(t, 6.2);
    await m.cut([{ p: at(6.4, -3.4, 2.1), q: at(6.0, -3.2, 2.05), l: at(2.4, 0.3, 1.95), t: 3, fov: 40, say: [['dodo', 'Predpis. Pri cúvaní sa pípa.']] }], { keep: true });
    g.snd.play('metal', X, Y, 1); await scene(m, () => { ide = false; T.setKin(false); T.teleport(1690, 3560, 0); Z.setKin(false); Z.teleport(1700, 3560, 0); T.setKin(true); Z.setKin(true); T.lights = false; T.off = true; const a = sluha(m, X - f * 6.4 - c * 1.7, Y - c * 6.4 + f * 1.7, 0, 'idle'), b = sluha(m, X - f * 5.2 - c * 2.9, Y - c * 5.2 + f * 2.9, 0, 'cross'); { const q = at(9, -15, 0); stand(q[0], q[2]); } m.on('tick', () => { if (faza === 1) for (const h of [a, b]) g.fleet.beam(h.x, h.z, h.yaw, 9, 12, BATERKA); }); for (const h of [a, b]) { oproti(h, X - f * 7.2, Y - c * 7.2); m.until(() => faza === 2).then(() => g.peds.kill(h)).catch(() => {}); } });
    await m.cut([{ p: at(-2.6, -7.2, 1.65), q: at(-3.3, -6.6, 1.6), l: at(-6.6, -1.2, 1.25), t: 5, fov: 44, say: [['Strážnik', 'Počuj, nestál tu pred chvíľou zámok?'], ['Mýtnik', 'Stál. Asi sa išiel prejsť.']] }]);
    KOS.bod = 1;
  }

  // mýtnica na moste, tentoraz z druhej strany
  const b0 = town.nearest(1711, 3092, 24)!, bs = b0.tx < 0 ? 1 : -1, M1 = mytnica(m, b0.x, b0.z, b0.tx * bs, b0.tz * bs, 'MOSTNÉ', ['karavan 70 €', 'zámok 700 €', 'gróf zadarmo'], b0.e.w), mytnik = sluha(m, ...M1.W(-4.6, 0.6), M1.by + Math.PI, 'cross');
  let S = trasa(m, T, 1805.2, 3712.4, 1660, 3119); const at = () => { const q = S.Q.at(clamp(S.s, 13, S.Q.L - 5)); return { x: q.x, z: q.z, yaw: Math.atan2(q.tx, q.tz) }; };
  /** poznámky viazané na miesto, len kým platí podmienka */
  const cestou = (R: [number, number, number, string, string][], on: () => boolean) => { const q = [...R]; m.on('tick', () => { if (g.freeze || !on()) return; const i = q.findIndex((r) => near(r[0], r[1]) < r[2]); if (i >= 0) { const [, , , w, t] = q.splice(i, 1)[0]; H.rad([[w, t]]); } }); };
  let spi = 1, bol = 0, zh = 100, vlna = 0, au = 0; const lov: Hunter[] = [], zive = () => lov.filter((h) => !h.dead), mokre = new Map<Car, number>();
  const uhni = (h: Human) => { if (h.ai.kind === 'flee' || h.rp) return; h.ai.kind = 'flee'; h.ai.t = 8; h.ai.fear = { x: T.pos.x, z: T.pos.z }; h.set('idle'); };
  let G: Human | null = null, poklop: THREE.Mesh | null = null, R: Car | null = null, ru: Human | null = null;
  /** gróf sa zobudí a vykukne strešným oknom */
  const zobud = () => {
    if (faza === 3) return; faza = 3; m.bar('Spánok grófa', -1); if (KOS.bod < 2 && near(1668, 3111.5) > 40) m.obj('Odtiahni *zámok* cez most. Už netreba potichu'); hose.off = false; hose.tank = 1; hose.pump = 0.05; T.siren = true; g.snd.play('trubka', T.pos.x, T.pos.z, 0.8); const h = (G = m.npc('grof', 'Gróf Kosoud', PYZAMO, Z.pos.x, Z.pos.z, 0, 'hands', { voice: 0.9 })); h.ai.kind = 'free'; h.ai.mute = true; h.car = Z; h.mount = [0, 1.42, -0.5, 0];
    const X = (a: number, b: number, c: number) => new THREE.BoxGeometry(a, b, c); poklop = new THREE.Mesh(geo([X(0.92, 0.05, 0.92), 0x1c1220, 0, 2.47, -0.5], [X(1.0, 0.08, 0.06), 0xe0ae35, 0, 2.49, -0.02], [X(1.0, 0.08, 0.06), 0xe0ae35, 0, 2.49, -0.98], [X(0.06, 0.08, 1.0), 0xe0ae35, 0.49, 2.49, -0.5], [X(0.06, 0.08, 1.0), 0xe0ae35, -0.49, 2.49, -0.5], [X(0.96, 0.05, 0.96), 0x5e2a70, 0, 2.86, -1.18, -1.1]), g.items.mat); poklop.layers.set(1); poklop.castShadow = true; Z.mesh.add(poklop); m.clean(() => poklop?.removeFromParent());
    H.rad([['grof', 'Haló? Hýbe sa mi izba! Je to zemetrasenie? Alebo to pivo?'], ['dano', 'Izbová služba, pán gróf!'], ['grof', 'Kto mi hýbe so zámkom?! Stráže! Mýtnici! Mamička!'], ['dodo', 'KONEČNE MÔŽEM KRIČAŤ! ZAPÍNAM SIRÉNU!']]);
    g.hud.help('Mýtnici chcú zámok späť. Drž [X] alebo *ľavé tlačidlo*: Dodo strieka a mieri sám. Kto je mokrý, ten sa roztočí. [B] = pohľad dozadu.', '', 13);
  };
  /** nový prenasledovateľ: naráža do karavanu, nie do hasičov */
  const honci = (id: string, x: number, z: number, yaw: number, col: number) => { const K = m.car(id, x, z, yaw, { col, plate: 60 + lov.length }); K.owner = 'zamok'; const h = new Hunter(m, K, 27); h.tgt = Z; h.ram = 3.2; lov.push(h); return h; };
  const stoj = (h: Hunter) => { h.dead = true; h.c.ctl.thr = 0; h.c.ctl.brk = 1; h.c.ctl.hand = true; };
  const zozadu = (id: string, col: number, d: number) => { const q = S.Q.at(Math.max(4, S.s - d)); honci(id, q.x, q.z, Math.atan2(q.tx, q.tz), col); };
  hose.aim = () => { let b: Car | null = null, bd = 46; for (const h of zive()) { const d = hypot2(h.c.pos.x - T.pos.x, h.c.pos.z - T.pos.z); if (d < bd) { bd = d; b = h.c; } } return b ? { x: b.pos.x, y: b.pos.y + 1.1, z: b.pos.z, vx: b.vel.x, vz: b.vel.z } : null; };
  m.on('voda', (q: any) => {
    if (faza !== 3) return; const h = zive().find((k) => (q.own?.k === 'car' && q.own.o === k.c) || hypot2(k.c.pos.x - q.x, k.c.pos.z - q.z) < 2.6); if (!h) { if (hypot2(Z.pos.x - q.x, Z.pos.z - q.z) < 3 && Math.random() < 0.05) H.vtip(MOKRO); return; }
    const n = (mokre.get(h.c) || 0) + 1; mokre.set(h.c, n); if (n % 3 === 0) g.fx.smoke(h.c.pos.x, 1.1, h.c.pos.z, 1, 0xffffff, 1.1, 0.5); if (n < 34) return; const c = h.c, k = Math.random() < 0.5 ? 1 : -1; h.dead = true; c.ctl.thr = 0; c.ctl.brk = 0.25; c.ctl.hand = true; c.ctl.steer = k; c.body.applyTorqueImpulse({ x: 0, y: k * c.s.mass * 3.4, z: 0 }, true); c.dirt = 0; for (let i = 0; i < 10; i++) g.fx.smoke(c.pos.x, 0.8, c.pos.z, 1, 0xffffff, 1.6, 0.7); g.fx.splash(c.pos.x, 0.6, c.pos.z, 22, 5); g.snd.play('spray', c.pos.x, c.pos.z, 1.2); g.snd.ui('cash'); p.earn(5, 'ručné umytie auta'); H.vtip(UMYTE); m.wait(3).then(() => { c.ctl.steer = 0; c.ctl.brk = 1; }).catch(() => {});
  });
  rescue(m, T, at, 100, 'Dodo pridvihol zámok aj s grófom. Nepýtaj sa ako.');
  m.on('crash', (e: any) => { if (faza === 2 && e.dv > 1) spi -= Math.min(0.3, e.dv * 0.035); });
  m.on('tick', (dt: number) => {
    if (dt <= 0 || g.freeze || (faza !== 2 && faza !== 3)) return; if (Z.hp < zh - 0.8) { bol += zh - Z.hp; if (faza === 2) spi -= (zh - Z.hp) * 0.02; else if (au < 0 && H.vtip(AU)) au = 7; } zh = Z.hp; au -= dt;
    if (faza === 2) { const v = Math.abs(T.speed) * 3.6, a = Math.abs(T.body.angvel().y * T.speed); spi = clamp(spi + dt * (v < 42 && a < 2.4 ? 0.012 : 0) - dt * (Math.max(0, v - 46) * 0.011 + Math.max(0, a - 3) * 0.07)); m.bar('Spánok grófa', spi); if (spi <= 0) zobud(); return; }
    m.bar('Zámok', clamp(Z.hp / 100)); if (Z.hp <= 4) { m.abort('Zo zámku ostala len posteľ. A tá nemá kolesá.'); return; }
    const zv = zive(); for (const h of zv) h.update(dt); if (G?.mount) { const b = zv.some((h) => hypot2(h.c.pos.x - Z.pos.x, h.c.pos.z - Z.pos.z) < 26) ? Math.PI : 0; G.mount[3] = dampAngle(G.mount[3], b, 3, dt); if (G.sayT <= 0 && G.mode === 'idle') G.set(b ? 'hands' : 'wave'); }
  });

  // tichý odťah od jazera k mostu
  if (KOS.bod < 2) {
    await scene(m, () => { if (m.retry) g.hour = 23; T.off = false; T.lights = true; suprava(1805.2, 3712.4, -2.73); faza = 2; });
    g.hud.help('Gróf spí. Zobudia ho nárazy, prudké zákruty a rýchlosť nad 45 km/h.', '', 9);
    cestou([[1776, 3646, 30, 'dodo', 'Šepkám už štvrť hodiny. Mám z toho závrat.'], [1800, 3514, 30, 'Gróf', 'Chrrr… pán vrchný… ešte jedno podymné… chrrr…'], [1893, 3465, 30, 'dano', 'Rozpráva zo sna. Aj tam vyberá dane.'], [1870, 3368, 30, 'dodo', 'Dano, môžem aspoň pri moste? Len jedno malé „hej“?'], [1955, 3317, 30, 'dano', 'To by dedina neprežila.'], [2050, 3268, 30, 'dodo', 'A potichu nahlas?'], [2005, 3160, 30, 'dano', 'Dodo, to je to isté, len horšie.'], [1940, 3030, 30, 'Gróf', 'Chrrr… kto mi to hojdá posteľ… mamička?…'], [1850, 3035, 30, 'dano', 'Spinkaj, grófko, spinkaj.']], () => faza === 2);
    const zavora = m.until(() => hypot2(T.pos.x - b0.x, T.pos.z - b0.z) < 26); zavora.then(() => { if (faza === 2) p.earn(40, 'gróf prespal celú cestu'); H.ticho(); H.rad([['Mýtnik', 'Stáť! Mostné! Nadrozmerný náklad, sedemdesiat eur!'], ['dodo', 'DANO! JA TO UŽ NEVYDRŽÍM! UHNI, TY PARKOVACÍ AUTOMAT!']]); mytnik.set('hands'); m.obj('Preraz *mýtnicu*!'); g.snd.play('pistalka', mytnik.x, mytnik.z, 1.2); }).catch(() => {});
    m.on('tick', () => { if (hypot2(T.pos.x - mytnik.x, T.pos.z - mytnik.z) < 15 && Math.abs(T.speed) > 1.5) uhni(mytnik); });
    await m.goto(1668, 3111.5, { r: 9, car: T, text: 'Odtiahni *zámok* cez most. Potichu' }); zobud(); KOS.bod = 2;
  }
  await nahanacka(); await rajon(); await hody();

  /** cez dedinu a polia až za tabuľu; mýtnici, balíky slamy a jeden vlak */
  async function nahanacka() {
    const V0: [number, number] = [-12, 627.5]; S.on = false; S = trasa(m, T, 1660, 3119, ...V0); const vyj = S.Q.near(748.5, 3147.5, 0, 1e9).s, krc = S.Q.near(1420, 3409, 0, 1e9).s, gt = g.trains.gates.reduce((a, b) => (hypot2(a.x - 136, a.z - 1051) < hypot2(b.x - 136, b.z - 1051) ? a : b)), kol = S.Q.near(gt.x, gt.z, 0, 1e9).s;
    if (faza !== 3) { await scene(m, () => { g.hour = 23.4; T.off = false; T.lights = true; const q = S.Q.at(26); suprava(q.x, q.z, Math.atan2(q.tx, q.tz)); zobud(); }); } m.obj('');
    // výjazdné na konci dediny
    const e = S.Q.at(vyj), en = town.nearest(e.x, e.z, 12)!, M2 = mytnica(m, en.x, en.z, e.tx, e.tz, 'VÝJAZDNÉ', ['auto 10 €', 'karavan 90 €', 'bez návratu 200 €'], en.e.w), vyb = [sluha(m, ...M2.W(-4.4, 0.8), M2.by + Math.PI, 'cross'), sluha(m, ...M2.W(-3.2, en.e.w / 2 + 1.4), M2.by + Math.PI, 'phone')];
    // krčma: chlapi s balíkmi čakajú, kým zámok prejde
    const by = Math.atan2(0.66, 0.75), LB = [0, 1, 2, 3, 4].map((i) => { const [x, z] = pub(-1.5 + i * 2.7, 6.5), b = g.items.add('balik', x, 0.78, z, { yaw: by, tag: 'mis' }); b.b.setBodyType(1, true); return b; }), dav = crowd(m, [0, 1, 2, 3, 4, 5].map((i) => pub(-2.4 + i * 2.7, 4.7)), pub(5, 12), ['idle', 'hands', 'cross']), B = borrow(m, 'bozka', ...pub(6.6, 3.6), by, 'wave'); m.clean(() => { for (const b of LB) if (!b.dead) { b.tag = undefined; b.life = b.t + 40; } }); B.ai.mute = true; let balia = 0;
    const gul = () => { balia = 1e-3; for (const b of LB) { b.b.setBodyType(0, true); b.b.setLinvel({ x: 0.66 * 4, y: 0, z: 0.75 * 4 }, true); b.b.setAngvel({ x: 0.75 * 5.3, y: 0, z: -0.66 * 5.3 }, true); } for (const h of dav) h.set('hands'); H.rad([['Božka', 'Idú! Chlapi, gúľať! Dnes sa dlhy odpúšťajú!'], ['dodo', 'BALÍKY! NÁŠ POSLEDNÝ ZÁPAS BOL TRÉNING!']]); };
    // pravidelné vlny podľa toho, kde súprava práve je
    const vlny: [number, boolean, () => void][] = [[58, true, () => { const a = S.Q.at(5), b = lane(1688, 3101, 1663, 3112); honci('kodiak', a.x, a.z, Math.atan2(a.tx, a.tz), 0x15181c); honci('kodiak', b.x, b.z, b.yaw, 0x15181c); }], [krc + 175, true, () => { zozadu('golfik', 0x5a2a6a, 78); H.rad([['Gróf', 'Haló, polícia? Unášajú mi zámok! Aj so mnou!'], ['Rudo', 'Mestská polícia Sládkovičovo, Pokuta. Únos zámku? Vydržte, pán gróf, idú rovno ku mne.'], ['Gróf', 'Výborne! A zoberte aj fotografa!']]); }], [krc + 330, true, () => zozadu('bavorak', 0x2a1a35, 84)], [vyj - 190, false, () => H.rad([['grof', 'Zastavte ich na výjazdnom! Desať eur! Dvadsať!'], ['dano', 'Výjazdné? Ty si vážne spoplatnil aj odchod?']])],
      [vyj + 22, true, () => { for (const d of [40, 52]) zozadu('kodiak', 0x4a1f5a, d); }], [vyj + 420, false, () => H.rad([['grof', 'Dám vám titul! Obaja! Barón a barónka!'], ['dodo', 'JA CHCEM BYŤ BARÓNKA!']])], [vyj + 760, true, () => zozadu('kodiak', 0x15181c, 85)], [vyj + 1050, false, () => H.rad([['dodo', 'RADŠEJ SA NEOBZERAJ! TEDA OBZERAJ! TEDA ŠOFÉRUJ!']])], [vyj + 1300, true, () => zozadu('bavorak', 0x2a1a35, 85)]];
    // nákladný vlak príde presne vtedy, keď je karavan za koľajami
    let vlak: ReturnType<typeof g.trains.spawn> | null = null, pusti = false, stoja = false, koniec = false; const sg = gt.s[1], ZAV = 228;
    m.on('tick', (dt: number) => {
      if (dt <= 0 || g.freeze || faza !== 3) return; while (vlna < vlny.length && S.s > vlny[vlna][0]) { /* naraz najviac dvaja: ďalšia vlna počká, kým sa uvoľní miesto */ if (vlny[vlna][1] && zive().length >= 2 && S.s < vlny[vlna][0] + 260) break; vlny[vlna++][2](); }
      for (const h of vyb) if (hypot2(T.pos.x - h.x, T.pos.z - h.z) < 17) uhni(h);
      // pri krčme sa mýtnici držia ďalej, aby ich balíky zastihli
      const dz = S.s - krc; if (dz > -45 && dz < 26 && !balia) for (const h of zive()) if (hypot2(h.c.pos.x - Z.pos.x, h.c.pos.z - Z.pos.z) < 21) { h.c.ctl.thr = 0; h.c.ctl.brk = Math.max(h.c.ctl.brk, 0.7); } if (!balia && dz > 17 && dz < 90) gul();
      if (balia) { balia += dt; if (balia > 1.25 && balia - dt <= 1.25) for (const b of LB) if (!b.dead) { b.b.setLinearDamping(2.4); b.b.setAngularDamping(3.5); } if (balia < 30) for (const h of zive()) { const q = S.Q.near(h.c.pos.x, h.c.pos.z, krc, 80); if (q.d < 9 && q.s < krc + 4 && q.s > krc - 17) { stoj(h); m.wait(0.8).then(() => { g.snd.play('hay', h.c.pos.x, h.c.pos.z, 1.2); for (const o of dav) o.set('wave'); }).catch(() => {}); } } }
      // vlak drží krok so súpravou, posledných 45 metrov už ide svojím tempom
      const dT = kol - S.s; if (!vlak && dT < 620 && dT > 0) { vlak = g.trains.spawn(1, false, sg - ZAV - 900, ['loko', 'kont', 'cisterna', 'cisterna', 'vysyp', 'kont', 'vysyp', 'cisterna']); m.clean(() => { const t = vlak!; if (g.trains.list.includes(t) && near(g.trains.at(1, clamp(t.s, 1, g.trains.tr[1].L - 2)).x, g.trains.at(1, clamp(t.s, 1, g.trains.tr[1].L - 2)).z) > 500) g.trains.remove(t); }); }
      if (vlak && !pusti) { const c = sg - ZAV - Math.max(0, dT - 45) * (19 / Math.max(9, T.speed)); vlak.v = clamp(19 + (c - vlak.s) * 0.7, 0, 46); vlak.vmax = Math.max(vlak.v, 1); if (dT <= 45) { pusti = true; vlak.v = 19; vlak.vmax = 19; H.rad([['dano', 'Závory idú dole!'], ['dodo', 'PRIDAJ! VLAK MEŠKÁ LEN VTEDY, KEĎ NAŇ ČAKÁŠ!']]); } }
      if (vlak && g.night > 0.1) { const a = g.trains.at(1, clamp(vlak.s, 2, g.trains.tr[1].L - 8)), b = g.trains.at(1, clamp(vlak.s + 4, 3, g.trains.tr[1].L - 4)); g.fleet.beam(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), 120, 26, SVETLO); }
      if (dT < 60 && vlak) for (const h of zive()) { const q = S.Q.near(h.c.pos.x, h.c.pos.z, kol - 20, 120), r = kol - q.s; if (r > 0 && r < 13 + Math.max(0, h.c.speed) * 1.5) { stoj(h); stoja = true; } else if (r <= 0) { stoj(h); } }
      if (!koniec && dT < -22) { koniec = true; for (const h of zive()) stoj(h); if (stoja) H.rad([['dodo', 'STOJA! ONI STOJA PRED ZÁVOROU!'], ['dano', 'Mýtnici. Závoru nikdy neprejdú. Profesionálna úcta.'], ['grof', 'Zbabelci! Strhnem vám to zo závorného!']]); H.rad([['grof', 'Počkať. Čo je to tam za tabuľu?'], ['dano', 'Sládkovičovo, pán gróf. Vitajte v rajóne.']]); }
    });
    // hliadka za tabuľou
    const pol = lane(-20.5, 601, -26, 588); R = m.car('mestska', pol.x + 1.2, pol.z, pol.yaw + 1.15, { kin: true }); R.owner = 'policia'; R.tag = 'noenter'; R.siren = true; R.hush = true; ru = actor(m, 'rudo', pol.x + 2.6, pol.z + 5.2, 0.35, 'hands'); ru.ai.mute = true;
    m.obj('Dotiahni *zámok* za tabuľu *Sládkovičovo*'); m.goal(...V0, 9); /* kto tabuľu prestrelí, nemusí s prívesom cúvať */ await m.until(() => { const x = T.pos.x - 1.9, z = T.pos.z - 662.8, k = -0.39 * x - 0.92 * z, l = 0.92 * x - 0.39 * z; return p.car === T && k > 27 && k < 115 && Math.abs(l) < 16 && Math.abs(T.speed) < 2; }); m.nogoal(); m.obj(''); g.snd.ui('check'); faza = 4; m.bar('Zámok', -1); for (const h of zive()) stoj(h); T.siren = false; H.ticho();
  }

  /** kontrola na úsvite: vodičák, technický a korunovačné klenoty */
  async function rajon() {
    const q = S.Q.at(S.Q.L - 4.5), c0 = S.Q.at(S.Q.L - 12.2), y = Math.atan2(q.tx, q.tz), fx = Math.sin(y), fz = Math.cos(y), W = (k: number, l: number): [number, number] => [c0.x + fx * k - fz * l, c0.z + fz * k + fx * l], V = (k: number, l: number, h: number): [number, number, number] => { const w = W(k, l); return [w[0], town.height(...w) + h, w[1]]; };
    await scene(m, () => {
      g.hour = 6.4; wx('jasno'); if (p.car) p.leave(true); if (D.car) g.peds.unboard(D); T.siren = false; T.lights = false; T.off = true; T.teleport(q.x, q.z, y); T.placeTrailer(Z); T.ctl.thr = 0; T.ctl.brk = 1; T.ctl.hand = true;
      if (G) { G.mount = null; G.car = null; put(G, ...W(1.3, 2.7), 0, 'hands'); } put(D, ...W(3.1, 4.4), 0, 'cross'); put(ru!, ...W(1.7, 5.2), 0, 'idle'); const E = borrow(m, 'etela', ...W(-1.1, 4.5), 0), w = W(-9.4, 0.1); R!.teleport(w[0], w[1], y); stand(...W(0.2, 4.9), ...W(1.3, 2.7)); for (const h of [D, ru!, E]) oproti(h, ...W(1.3, 2.7)); if (G) oproti(G, ...W(1.1, 5.2)); for (const h of [ru!, E]) h.ai.kind = 'free'; /* inak by sa otáčali za Danom */
    });
    const U: Uhly = { grof: [0.42, 2.0], rudo: [-0.5, 2.1], etela: [-0.35, 1.9], dodo: [0.4, 2.2], dano: [-0.3, 2.0] };
    await m.cut([{ p: [3.8, 1.45, 672.5], q: [2.9, 1.55, 670], l: [-0.6, 1.95, 652], t: 3.6, fov: 47 }, { p: V(-3.6, 9.4, 2.1), q: V(-2.6, 8.4, 1.8), l: V(1, 2.6, 1.25), t: 4, fov: 48, say: [['rudo', 'Dobré ráno, kontrola. Vodičák, technický a korunovačné klenoty.']] },
      ...okolo(m, [['grof', 'Konečne polícia! Títo dvaja mi ukradli zámok! Aj s posteľou!'], ['rudo', 'Zámok? Ja vidím karavan. Bez známky. V mojom rajóne.'], ['grof', 'Ja som gróf Kosoud! Mám listinu z roku tisícstotridsaťosem!'], ['etela', 'Písanú písmom z počítača. A s preklepom vo vlastnom mene.'], ['rudo', 'Občiansky! Jaro Závora. Povolanie: gróf. Prečiarknuté a prepísané perom.'], ['rudo', 'Mostné bez povolenia, známkovné bez pošty, podymné bez komína. A karavan bez známky, to je najhoršie.'], ['grof', 'Ja som pri žiadnej sýpke nebol!'], ['rudo', 'O sýpke ešte nikto nič nepovedal.']], U)], { keep: true });
    // teniska ako v rozprávke: najprv vedľa bosej nohy, potom na nej
    const O = teniska(), gy = G ? G.yaw : 0, sx = Math.sin(gy), cz = Math.cos(gy), N = (x: number, h: number, z: number): [number, number, number] => [(G?.x ?? 0) + x * cz + z * sx, (G?.y ?? 0) + h, (G?.z ?? 0) - x * sx + z * cz], obuj = (x: number, z: number, o: number) => { const n = N(x, 0.004, z); O.position.set(...n); O.rotation.y = gy - Math.PI / 2 + o; }; g.gfx.scene.add(O); m.clean(() => g.gfx.scene.remove(O)); obuj(-0.2, 0.55, 0.9); if (G) G.set('idle');
    await m.cut([{ p: N(-0.95, 0.42, 1.35), q: N(-0.8, 0.36, 1.2), l: N(-0.12, 0.12, 0.3), t: 4, fov: 40, say: [['dano', 'Nestratili ste niečo, pán gróf? Veľkosť štyridsaťdva, trochu prihorená.']] }, ...okolo(m, [['grof', 'Moja teniska! Tú som všade hľadal! …Teda, v živote som ju nevidel.'], ['dodo', 'NECH SI JU OBUJE! AKO POPOLUŠKA!']], U)], { keep: true });
    obuj(-0.145, 0.05, -0.12); O.scale.setScalar(1.25); g.snd.play('click', O.position.x, O.position.z, 1);
    await m.cut([{ p: N(-0.75, 0.3, 0.85), q: N(-0.62, 0.26, 0.72), l: N(-0.06, 0.1, 0.05), t: 3, fov: 40, say: [['rudo', 'Sedí. Pán Závora, touto teniskou sa rozprávka končí.']] }, ...okolo(m, [['etela', 'A tu máte doporučene. S modrým pruhom.']], U)], { keep: true });
  }
  /** večer na námestí: voľby, ohňostroj a lángoše */
  async function hody() {
    let oh = false, ot = 0; const M = KM.pobocka, za = (n: string, x: number, z: number, mode: any = 'idle') => { const h = g.peds.get(n) ?? borrow(m, n, x, z, 0); put(h, x, z, 0, mode); return h; }, puk = () => firework(1312 + Math.random() * 50, 30 + Math.random() * 16, 3546 + Math.random() * 26); let K: ReturnType<typeof capa> | null = null;
    m.clean(() => { irma(false); KOS.at = 'hody'; void g.hud.fade(0, 1.1); let n = 9; const iv = setInterval(() => { if (--n < 0) clearInterval(iv); else if (!g.paused) puk(); }, 900); });
    m.on('tick', (dt: number) => { if (K && g.night > 0.05) ziara(Z, true); if (oh && (ot -= dt) < 0) { ot = 0.55 + Math.random() * 0.7; puk(); } });
    await scene(m, () => {
      g.hour = 20.95; wx('jasno'); T.unhitch(); T.setKin(true); T.teleport(...KM.taterka); Z.setKin(true); zar.removeFromParent(); poklop?.removeFromParent(); Z.teleport(...M); Z.repair(); Z.dirt = 0; pobocka(Z); g.peds.drop('grof'); G = null; R!.teleport(1362, 3503, 2.6); R!.siren = false;
      const E = za('etela', 1334.2, 3520.3), B = za('bozka', 1335.8, 3520.2), I = borrow(m, 'irma', 1350.7, 3520.9, 0), X = actor(m, 'zavora', 1329.4, 3518.3, 0, 'sweep'); put(D, 1337.6, 3516.6, 0, 'idle'); stand(1335, 3516.4, 1335, 3520.3); for (const h of [E, B, D]) oproti(h, 1335.1, h === D ? 3520 : 3514); oproti(I, 1351.4, 3516); X.yaw = 2.62; for (const h of [E, B, I, X]) h.ai.kind = 'free';
      K = capa(m); K.put(1338, 3519.7, Math.PI + 0.25, 1.2); K.set('stay'); K.mean = false; K.crown.visible = true;
      const L: [number, number][] = []; for (const [z, x0, x1, n] of [[3510.9, 1331.7, 1337.6, 4], [3512.3, 1330.6, 1338.9, 5], [3513.9, 1329.4, 1340.4, 5]]) for (let i = 0; i < n; i++) L.push([x0 + ((x1 - x0) * i) / (n - 1) + Math.sin(i * 5 + z) * 0.35, z + Math.cos(i * 7 + z) * 0.3]); crowd(m, L, [1335.4, 3520], ['idle', 'hands', 'cross', 'wave', 'idle']);
    });
    g.hud.big('Hody v Košútoch', 'o dva dni neskôr', 'name', 3.6); const U: Uhly = { etela: [0.3, 2.3], bozka: [-0.25, 2.3], irma: [-0.35, 2.4], dodo: [0.6, 2.2], dano: [0.6, 2.1], zavora: [0.3, 3.3, 42] };
    await m.cut([{ p: [1334.2, 2.9, 3499.5], q: [1334.5, 2.4, 3504.5], l: [1335.2, 2.9, 3522], t: 4.4, fov: 50 }, ...okolo(m, [['etela', 'Vyhlasujem voľby košútskeho grófa za platné. Jediný kandidát. A jediný, ktorý protikandidátovi zjedol listinu.']], U)], { keep: true });
    oh = true; g.snd.play('trubka', 1336, 3520, 1); g.snd.play('mee', 1338, 3520, 1.3); srdcia(1338, 1.4, 3519.4, 14);
    await m.cut([{ p: [1337.4, 1.25, 3517.1], q: [1337.6, 1.15, 3517.4], l: [1338, 1.05, 3519.7], t: 3.6, fov: 44, say: [['bozka', 'Nech žije gróf Košút Prvý!']] }, { p: [1333.4, 1.9, 3496], q: [1333.4, 2.2, 3497], l: [1335, 10.5, 3524], m: [1335, 12, 3524], t: 4.2, fov: 62 }], { keep: true });
    await m.cut([{ p: [1352.6, 1.75, 3515.9], q: [1352.2, 1.7, 3516.7], l: [1350.9, 1.5, 3521.4], t: 4, fov: 44, say: [['irma', 'Karavan beriem ja. Zlaté záclony som vyprala a lángoše budú aj v Košútoch!']] }, ...okolo(m, [['bozka', 'A čo tie ulice? Dáme im konečne mená, aby to už nikto neskúšal?'], ['dodo', 'ULICA DODA HADICU!'], ['bozka', 'Pivná!'], ['etela', 'Opovážte sa! Dvadsaťosem rokov som sa tie čísla učila naspamäť!'], ['dano', 'Tak ostanú čísla.'], ['zavora', 'Dvesto hodín verejných prác. Zametám po svojom nástupcovi.']], U), { p: [1334.4, 2.2, 3499], q: [1334, 3.6, 3493], l: [1335.4, 8, 3524], m: [1335.4, 13, 3524], t: 5.6, fov: 62 }], { keep: true });
    await m.fade(1, 0.8); KOS.pobocka = Z; stand(1341.2, 3518, 1350, 3520.6); m.clean(() => { setTimeout(() => g.hud.help('Babka Irma má v Košútoch pobočku pri kultúrnom dome. Bývalý gróf zametá pri krčme a korunu nosí ten, kto si ju zaslúžil.', '', 11), 5500); });
  }
} };
const SVETLO = new THREE.Color(1.7, 1.55, 1.2), BATERKA = new THREE.Color(1.15, 1.1, 0.95);
