import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human } from '../actors/human';
import type { Mission, Run, Shot } from './core';
import { actor, chauffeur } from './ai';
import { conv, ots, scene, stand, wx } from './scene';
import { ukon } from './story3';
import { BOD } from './gal';
import { rekvizita } from './galset';
import { lampas, nesie, vRuke } from './sncset';
import { chod, stlacil } from './lupk';
import { Baterka } from './noc';
import { vezmiPsa } from './sal';
import { VI } from './salset';
import { prives } from './sal2set';
import { type Dobry, PES, pesMisia } from './dobry';
import { Dalekohlad, KDE, Os, POVEL_KRIK, Straz, TERC, U, Vytycovac, YAW, krikac, krovie, libela, na, na3, nasad, sw, type P2 } from './kolik';
import { diera, kolik, metro, odtlacok, odtlacokPsa, salama, spacak, teodolit, terc } from './sal3set';
import { WEATHER } from '../gfx/sky';
import { TCH } from '../ui/touch';
import { clamp, hypot2, wrapPi } from '../core/util';

/** Kolíky: cez obrátený ďalekohľad zrovnať os cesty, v noci ju ustrážiť pred kríkmi a ráno zistiť, že je všetko o meter vedľa. */
type Veta = [string, string];
const P = () => g.player, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z), iny = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
/** kde leží spacák a pes, [s, w]; spacák leží pozdĺž osi, hlavou k teodolitu */
const SPAC: P2 = [75, 4.2], PESL: P2 = [72.6, 3.7];
/** čo povie Olívia na odchýlku kolíka */
const PRESNE = ['Na milimeter! Skoro ako ja.', 'Presne. To si zapíšem aj s dátumom.'], DOBRE = ['Dobré. Cesta to znesie.', 'To je v tolerancii. Aj v tej prísnej.'], UJDE = ['Trochu do strany. Asfalt to zakryje.', 'Vodiči si to vyrovnajú volantom.'], ZLE = ['To už nie je os, to je slalom. Ešte raz.', 'Tadiaľto by auto šlo bokom. Znova.'];
const hmla = (fog: number, over: number) => { const w = { ...WEATHER.polojasno, fog, over, cloud: 0.35, cirrus: 0, trail: 0 }; g.gfx.sky.target = w; g.gfx.sky.w = { ...w }; };
const pozri = (h: Human, x: number, z: number) => { h.yaw = Math.atan2(x - h.x, z - h.z); if (h.ai?.home) h.ai.home[2] = h.yaw; };

/** záber zvonka, kým Dano rovná stojan: Dano je vpravo, libela vľavo */
async function vonku(m: Run, f: () => Promise<void>) { const p = P(), c = g.cam, a = na3(0.35, -2.5, 1.62), l = na3(0.95, 0.4, 1.22), lv = na3(0.12, 0.4, 1.22); let t = 0; p.lock = true; p.h.yaw = YAW; p.h.set('work'); p.cine = (dt) => { t += dt; c.position.set(a[0], a[1] + Math.sin(t * 0.6) * 0.02, a[2]); c.up.set(0, 1, 0); const vys = c.aspect < 1; /* na mobile na výšku je Dano vpravo a libela vľavo */ c.fov = vys ? 70 : 44; c.updateProjectionMatrix(); c.lookAt(...(vys ? lv : l)); c.updateMatrixWorld(); g.gfx.fx.blur = 0; }; try { await f(); } finally { if (p.h.mode === 'work') p.h.set('idle'); p.cine = null; p.lock = false; } }
/** dodávka KOLÓNY s prívesom prefrčí poľom vedľa stojana */
function reklamak(m: Run) { const v = 11.5, W = 9; let s = -48, on = true, pr = 0; const q0 = na(s, W), c = g.fleet.spawn('tranzit', q0[0], q0[1], YAW, { kin: true, col: VI, y: town.height(...q0) + 0.02 }), t = prives(); c.owner = 'misia'; c.tag = 'noenter'; chauffeur(c); t.rotation.y = -Math.PI / 2; t.position.set(0, 0.03, -8.1); t.traverse((e) => e.layers.enable(1)); c.mesh.add(t); const off = () => { if (!on) return; on = false; if (c.driver) g.humans.delete(c.driver); c.driver = null; if (g.fleet.cars.has(c)) c.dispose(); }; m.clean(off); m.on('tick', (dt: number) => { if (!on || g.freeze) return; s += v * dt; const q = na(s, W); c.moveKin(q[0], town.height(...q) + 0.03 + Math.abs(Math.sin(s * 1.9)) * 0.05, q[1], YAW, v, Math.sin(s * 1.1) * 0.022); if ((pr -= dt) < 0) { pr = 0.05; const e = na(s - 12, W + (Math.random() - 0.5) * 2); g.fx.add(0, e[0], 0.25, e[1], (Math.random() - 0.5) * 1.4, 0.9, (Math.random() - 0.5) * 1.4, 1.7, 0.5, 2.4, 0x9a8262, 0.5, -0.1, 1.2); } if (s > 175) off(); }); return c; }

/** Hmla a Dymo sa postavia rovno pred ďalekohľad */
async function okoloiduci(m: Run, D: Dalekohlad, H: Human, Y: Human, s: number) {
  const ku = (h: Human, q: P2) => { h.x = q[0]; h.z = q[1]; h.y = town.height(...q); h.visible = true; }; ku(H, na(s, 6)); ku(Y, na(s - 0.4, 7.4)); let n = 0; const st = (h: Human) => () => { n++; h.ai.kind = 'free'; h.v = 0; h.yaw = YAW + Math.PI + (h === H ? -0.12 : 0.14); }; chod(m, H, [na(s, -0.42)], 1.7, st(H)); chod(m, Y, [na(s - 0.4, 0.44)], 1.7, st(Y)); await m.until(() => n > 1); g.hud.toast('Niekto ti stojí *v obraze*.');
  await m.talk([['hmla', 'Dobrý deň. Nevidel si niekde koniec vesmíru?'], ['dano', 'Práve mi v ňom stojíte.'], ['dymo', 'Hmla, vravel som ti, že sme už za ním.'], ['olivia', 'Uhnite, lebo vás zatlčiem namiesto kolíka!']]); D.tras = 0.5; let k = 0; const prec = (h: Human) => () => { k++; h.visible = false; }; chod(m, H, [na(s + 0.5, -9)], 1.9, prec(H)); chod(m, Y, [na(s, -9)], 1.9, prec(Y), 0.5); await m.wait(2.4); void k;
}
/** Dobrý si vytiahol kolík číslo tri a behá s ním pred ďalekohľadom, kým naňho Dano nezakričí */
async function zlodejik(m: Run, pes: Dobry, os: Os, s: number) {
  const i = 2, k = kolik(3), kr = [na(s - 3.4, -2.7), na(s - 3, 2.6)]; os.stoji[i] = false; os.o[i].visible = false; os.kresli(); pes.zahod(); pes.poloz(...na(s - 3.4, 8), YAW - Math.PI / 2); pes.vezmi(k); let j = 0, krik = false; const kolo = () => pes.daj([{ p: kr[j++ % 2], v: 5.2, r: 0.5 }, { f: kolo }]); kolo(); m.obj('Dobrý nesie *kolík číslo 3*. Zakrič naňho'); g.hud.help(TCH ? '*[BÚCHAJ]* = zakričať na psa.' : '*[E]* = zakričať na psa.', '', 6); await m.wait(0.8); let t = 0; await m.until((dt) => { t += dt; if (stlacil() || t > 14) krik = true; return krik; });
  pes.zahod(); pes.poloz(...na(s - 3.2, 0.5), YAW + Math.PI); pes.mod = 'sed'; pes.ukaz('?', 2); await m.say('dano', 'Dobrý, pusti! To nie je palica!'); pes.pusti(); os.stoji[i] = true; os.o[i].visible = true; os.kresli(); m.say('olivia', 'Psa mi do zápisnice nepíš. Nikto by mi to neveril.', { nowait: true }).catch(() => {}); pes.daj([{ p: na(s - 4, 9), v: 5 }, { f: () => { pes.poloz(...na(-1.5, 3.25), YAW); pes.mod = 'sed'; } }]); await m.wait(1.8); m.obj('Naveď Olíviu do *kríža* a zatlč kolík');
}
/** nočná návšteva s lampášom: zájdu k stredu poľa, chvíľu stoja a odídu */
function lampasnici(m: Run, H: Human, Y: Human) {
  const ku = (h: Human, q: P2) => { h.x = q[0]; h.z = q[1]; h.y = town.height(...q); h.visible = true; }; ku(H, na(128, -11)); ku(Y, na(129.6, -10.4)); const la = lampas(); nesie(m, H, la, (h, o) => { vRuke(h, o, 0, -0.42, 0.02); if (o.visible && !g.freeze) for (const a of [0, 2.1, 4.2]) g.fleet.beam(o.position.x, o.position.z, a, 3.4, 5, SVIT); }); const st = (h: Human) => () => { h.ai.kind = 'free'; h.v = 0; pozri(h, P().pos.x, P().pos.z); };
  chod(m, H, [na(110, -7), na(98, -5)], 1.5, () => { st(H)(); m.wait(26).then(() => chod(m, H, [na(120, -26), na(150, -44)], 1.6, () => { H.visible = false; })).catch(() => {}); }); chod(m, Y, [na(111, -6), na(98.6, -3.9)], 1.5, () => { st(Y)(); m.wait(26.6).then(() => chod(m, Y, [na(121, -25), na(151, -43)], 1.6, () => { Y.visible = false; })).catch(() => {}); });
}
const SVIT = new THREE.Color(0.9, 0.62, 0.3);

const koliky: Mission = { id: 'koliky', name: 'Kolíky', sub: 'Každé ráno o meter', ico: 'O', npc: 'olivia', req: ['anipes'], rew: 320, run: async (m) => {
  const p = P(), d = p.h; if (!m.retry) BOD.koliky = 0; const B0 = BOD.koliky, OKO = na(-0.62, 0); let ol: Human = null as any, H: Human = null as any, Y: Human = null as any, pes: Dobry = null as any, os: Os = null as any, vy: Vytycovac = null as any, teo: THREE.Group = null as any, ter: THREE.Group = null as any, kry: ReturnType<typeof krovie> = [];
  const hus = [g.peds.density, g.traffic.density]; g.peds.density = 0; m.clean(() => { [g.peds.density, g.traffic.density] = hus; wx('jasno'); g.gfx.sky.mesiac = 1; for (const h of [ol, H, Y]) if (h) h.visible = true; });
  const den = () => { if (g.hour < 9 || g.hour > 16.5) g.hour = 14.5; wx('jasno'); }, noc = () => { g.hour = 23.2; hmla(2.6, 0); g.gfx.sky.mesiac = 3.2; }, spat = na(74, 2.3);
  await scene(m, () => {
    if (B0 < 2) den(); else noc(); ol = actor(m, 'olivia', ...na(1.0, 1.75), YAW + Math.PI, 'idle'); H = actor(m, 'hmla', ...na(140, -60), 0, 'idle'); Y = actor(m, 'dymo', ...na(142, -60), 0, 'idle'); for (const h of [H, Y]) { h.visible = false; h.ai.kind = 'free'; }
    pes = pesMisia(m, ...na(-1.5, 3.25), YAW); pes.obojok(true); pes.mod = 'sed'; os = new Os(m); kry = krovie(m); teo = rekvizita(m, teodolit(), ...na(0, 0), YAW); ter = rekvizita(m, terc(), ...na(TERC, 0), YAW); vy = new Vytycovac(m, ol); m.free();
    if (B0 < 2) stand(...(m.retry ? OKO : na(-1.05, 1.5)), ...na(4, 1.7)); else { os.vsetky(); stand(...spat, ...na(86, 0)); pes.poloz(...na(72.6, 3.2), YAW); }
  });

  /* ------------------------------------------------------------------ teodolit ------------------------------------------------------------------ */
  let D: Dalekohlad = null as any;
  if (B0 < 1) {
    if (!m.retry) {
      await conv(m, [['dano', 'Dobrý deň. Prečo sa tie dva mosty nestretli?'], ['olivia', 'Išli presne podľa mojich kolíkov. A kolíky sú každé ráno inde.'], ['dano', 'O koľko?'], ['olivia', 'Presne o meter. Už dvadsaťštyri nocí.'], ['dano', 'A medzi mostmi chýba…'], ['olivia', 'Dvadsaťštyri metrov. Rátaš lepšie než celá komisia.']], { wide: { p: na3(-5.6, 5.4, 2.3), q: na3(-4.6, 4.9, 2.05), l: na3(0.7, 0.9, 1.0), t: 4, fov: 44 }, keep: true });
      await m.cut([{ ...ots(ol, d, 1, 3.4, 38), say: [['olivia', 'Potrebujem pomocníka. A toto je kto?']] }, { p: na3(1.0, 3.62, 0.72), q: na3(0.75, 3.59, 0.7), l: na3(-1.5, 3.17, 0.56), t: 2.6, fov: 31, f: () => { pes.yaw = YAW + 0.5; pes.rad = 2.5; }, say: [['dano', 'To je Dobrý.']] }, { ...ots(ol, d, 1, 3, 38), say: [['olivia', 'Nemôže byť. Zo Šale ani pes neni dobrý.']] }, { p: na3(1.0, 3.62, 0.72), q: na3(0.75, 3.59, 0.7), l: na3(-1.5, 3.17, 0.69), t: 3.4, fov: 34, f: () => { pes.urazeny = true; pes.ukaz('…', 2.4); g.snd.play('kvil', pes.x, pes.z, 0.7); }, say: [['dano', 'Tak sa volá. Má to na obojku.']] }, { ...ots(ol, d, -1, 4, 38), f: () => { pes.urazeny = false; }, say: [['olivia', 'Tak to je v Šali prvý. Postav sa k teodolitu.']] }]);
    }
    vy.odloz(na(0.93, 4.0), YAW + Math.PI / 2 + 0.2); stand(...OKO, ...na(4, 0)); m.say('olivia', 'Najprv libela. Bublinu do stredu, inak meriaš kopec.', { nowait: true }).catch(() => {});
    await vonku(m, async () => { m.obj('Vyrovnaj *libelu*: bublina patrí do stredu'); g.hud.help(TCH ? 'Bublinu posúvaš *páčkou*. Drž ju v krúžku.' : 'Bublinu posúvaš *[W] [A] [S] [D]*. Drž ju v krúžku.', '', 8); (g as any).kryt = 'kol'; try { await libela(m); } finally { (g as any).kryt = undefined; } });
    /* zamerať terč */ vy.odloz(na(TERC + 2.5, 1.5), YAW + Math.PI, 'wave'); D = new Dalekohlad(m); D.w = 1.9; D.y = 2.3; D.fov = 9; m.obj('Daj stred kríža na *červeno-biely terč*'); g.hud.help(TCH ? 'Obraz je *naopak*: hore je dole a vľavo je vpravo. Mieriš *páčkou* alebo ťahom, zamkneš tlačidlom *[BÚCHAJ]*.' : 'Obraz je *naopak*: hore je dole a vľavo je vpravo. Mieriš *myšou* alebo *[W] [A] [S] [D]*, zamkneš *[E]*.', '', 14); m.talk([['olivia', 'Ten ďalekohľad je starý. Hore je dole a vľavo je vpravo.'], ['dano', 'To poznám. Tak to chodí aj na úrade.']]).catch(() => {});
    let zam = false; await m.until((dt) => { if (g.freeze) return false; const I = g.input, [lx, ly] = I.look(dt); D.w = clamp(D.w + I.moveX() * 1.1 * dt + lx * 1.4, -2.6, 2.6); D.y = clamp(D.y + I.moveY() * 0.9 * dt - ly * 1.4, 0.4, 3.1); const e = Math.hypot(D.w, D.y - 1.62); if (stlacil()) { if (e < 0.13) zam = true; else { g.snd.ui('back'); g.hud.toast('Kríž je ešte *vedľa terča*.'); } } return zam; });
    g.snd.play('click', p.pos.x, p.pos.z, 1); g.snd.ui('check'); m.say('olivia', 'Máš ho? Zamkni to a už sa toho nedotýkaj.', { nowait: true }).catch(() => {}); await m.wait(1.6); BOD.koliky = 1;
  }

  /* ------------------------------------------------------------------ šesť kolíkov ------------------------------------------------------------------ */
  if (BOD.koliky < 2) {
    D ??= new Dalekohlad(m); m.obj('Naveď Olíviu do *kríža* a zatlč kolík'); g.hud.help(TCH ? '*Keď ju vidíš vľavo, pošli ju doľava.* Posielajú ju tlačidlá *[VĽAVO]* a *[VPRAVO]*, kolík zatlčie *[BÚCHAJ]*.' : '*Keď ju vidíš vľavo, pošli ju doľava.* Posiela ju *[A]* a *[D]*, kolík zatlčie *[E]*.', '', 14);
    const ZAC = [0.95, -1.15, 1.05, -0.9, 1.2, -1.0]; let zlych = 0, sum = 0, posl = 0, kric = 0;
    for (let i = 0; i < KDE.length; i++) {
      m.count('Kolíky', `${i} z ${KDE.length}`); vy.na(KDE[i], ZAC[i]); vy.oneskor = 0.08 + i * 0.05; vy.vietor = i === 1 ? 0.2 : i > 2 ? 0.05 : 0.02; vy.tulak = i === 5 ? 0.42 : 0; vy.zapni(); await D.zaostri(KDE[i]);
      if (i === 1) { m.say('olivia', 'Fúka! Pozeraj na pätu, nie na vrch!', { nowait: true }).catch(() => {}); g.hud.toast('Výtyčka sa kýve. Presná je *jej päta*. V obraze je hore.'); }
      if (i === 2) { reklamak(m); await m.wait(1.4); g.snd.play('trubka', p.pos.x, p.pos.z, 1); D.tras = 2.6; await m.wait(1.0); D.off(); vy.odloz(na(4.4, 1.2), YAW + Math.PI); m.talk([['olivia', 'To bolo Rampovo auto. Chodí tadiaľto schválne.'], ['dano', 'Bublina odišla s ním.']]).catch(() => {}); await vonku(m, async () => { m.obj('Vyrovnaj *libelu* ešte raz'); (g as any).kryt = 'kol'; try { await libela(m, true); } finally { (g as any).kryt = undefined; } }); D = new Dalekohlad(m); D.s = KDE[2]; vy.zapni(); m.obj('Naveď Olíviu do *kríža* a zatlč kolík'); }
      if (i === 3) await okoloiduci(m, D, H, Y, KDE[3] - 3);
      if (i === 4) await zlodejik(m, pes, os, KDE[4]);
      if (i === 5) { vy.h.set('phone'); vy.mob = true; m.talk([['olivia', 'Mami, teraz nemôžem. Stojím na obchvate.'], ['olivia', 'Nie, ešte nie je hotový. Áno, jem.']]).catch(() => {}); g.hud.toast('Olívia telefonuje a *túla sa*. Chyť ju v pravej chvíli.'); }
      for (;;) {
        let buch = false; g.input.end(); await m.until((dt) => { if (g.freeze) return false; const ix = g.input.moveX(), s = Math.abs(ix) > 0.35 ? Math.sign(ix) : 0; kric -= dt; if (s !== posl) { posl = s; vy.povel(s); if (s && kric <= 0) { kric = 3.2; m.say('dano', s > 0 ? 'Kúsok doprava!' : 'Kúsok doľava!', { nowait: true }).catch(() => {}); } } if (stlacil()) buch = true; return buch; });
        const e = Math.abs(vy.w); if (e > 0.34) { zlych++; g.snd.ui('back'); m.say('olivia', iny(ZLE), { nowait: true }).catch(() => {}); g.hud.toast(`Odchýlka *${Math.round(e * 100)} cm*. Chyba ${zlych} z 3.`); if (zlych >= 3) { await m.wait(1.8); D.off(); m.fail('Tri kolíky vedľa. Olívia ti vzala teodolit a dala ti metlu.'); } continue; }
        posl = 0; vy.mob = false; await vy.zatlc(m, os, i); sum += e; g.snd.ui('check'); m.say('olivia', iny(e < 0.06 ? PRESNE : e < 0.17 ? DOBRE : UJDE), { nowait: true }).catch(() => {}); g.hud.toast(`Kolík ${i + 1}: odchýlka *${Math.round(e * 100)} cm*.`); await m.wait(1.4); break;
      }
    }
    m.count('Kolíky', null); m.obj(''); g.hud.toast(`Šesť kolíkov, priemerná odchýlka *${Math.round((sum / 6) * 100)} cm*.`); await m.wait(2.6); await m.fade(1, 0.5); D.off(); os.vsetky(); BOD.koliky = 2;
  }

  /* ------------------------------------------------------------------ večer ------------------------------------------------------------------ */
  const L = na(...SPAC), sp = rekvizita(m, spacak(), ...L, YAW), svetlo = new Baterka(m, d, 13, 2.5); svetlo.o.visible = false; d.svet = false;
  if (!m.retry || B0 < 2) {
    await m.fade(1, 0.3); g.hour = 19.4; hmla(1.8, 0.15); stand(...spat, ...na(77, 1.4)); vy.odloz(na(76.6, 1.7), YAW + Math.PI + 0.3); pes.zahod(); pes.poloz(...na(72.7, 3.0), YAW + 0.3); pes.mod = 'sed'; await m.wait(0.4); void g.hud.fade(0, 0.7);
    await conv(m, [['olivia', 'Šesť kolíkov v jednej priamke. Ráno z nich bude had.'], ['dano', 'Dnes nie. Postrážim ich. Mám baterku, spacák a psa.'], ['olivia', 'Na každom je rolnička. A na poli rastie štrnásť kríkov. Zapamätaj si to.'], ['dano', 'Prečo mám rátať kríky?'], ['olivia', 'Lebo včera v noci ich tu bolo dvadsať.']], { wide: { p: na3(67.2, 6.9, 2.5), q: na3(68.4, 6.3, 2.2), l: na3(76.4, 1.9, 0.9), t: 4, fov: 46 }, keep: true });
    await m.fade(1, 0.5); noc(); await m.wait(0.4); m.free(); stand(...spat, ...na(86, 0)); void g.hud.fade(0, 0.7);
  }
  d.svet = true; pes.zahod(); pes.mod = 'stoj'; pes.rob = 'za'; pes.sluzi = true; PES.dot = true; vy.odloz(na(-300, 60), 0); ol.visible = false; let sviet = true; m.on('tick', () => { if (!sviet) return; svetlo.smer = clamp(wrapPi(p.yaw - d.yaw), -1.3, 1.3); svetlo.sklon = clamp(0.1 - p.pitch * 0.8, -0.35, 0.6); if (g.freeze) svetlo.o.visible = false; else svetlo.tik(); });

  /* ------------------------------------------------------------------ nočná stráž ------------------------------------------------------------------ */
  {
    const S = new Straz(m, os, pes, kry); if (B0 >= 3) S.chyteni = 3; S.pocet(); m.obj('Stráž *kolíky*. Kríkov má byť *štrnásť*'); g.hud.help('Falošný krík sa hýbe, *len keď sa naňho nepozeráš*. Podíď k nemu a potras ním: *[E]*.', '', 12);
    KDE.forEach((_, i) => { const q = os.kde(i); g.hud.blips.set('m:s' + i, { x: q[0], z: q[1], c: '#f0b429', name: `Kolík ${i + 1}` }); }); const znacky = () => { KDE.forEach((_, i) => { g.hud.blips.delete('m:s' + i); g.hud.blips.delete('m:k' + i); }); g.hud.blips.delete('m:r'); }; m.clean(znacky);
    let konec = false, dal = false, prvyR = false, prvyP = false, prve = true; S.onRolnicka = (i) => { const q = os.kde(i); g.hud.toast(`Rolnička pri kolíku *${i + 1}*!`); g.hud.blips.set('m:r', { x: q[0], z: q[1], c: '#e0523f', big: true, name: 'Rolnička' }); m.wait(4).then(() => g.hud.blips.delete('m:r')).catch(() => {}); if (!prvyR) { prvyR = true; m.say('dano', 'Rolnička! Niekto ťahá kolík.', { nowait: true }).catch(() => {}); } };
    S.onPosun = (i) => { g.snd.ui('back'); g.hud.toast(`Kolík ${i + 1} je *o meter vedľa*. Vráť ho *[E]* alebo pošli psa: *PRINES*.`); if (!prvyP) { prvyP = true; m.say('dano', 'Presne meter. Títo si nosia pravítko.', { nowait: true }).catch(() => {}); } if (os.zle >= 3 && !konec) { konec = true; m.wait(1.2).then(() => m.abort('Tri kolíky sú preč. Obchvat teraz vedie rovno do Váhu. Pozdĺžne.')).catch(() => {}); } };
    S.onChyt = () => { if (prve) { prve = false; m.wait(2.4).then(() => m.say('dano', 'Kríky nenosia tenisky.', { nowait: true })).catch(() => {}); } };
    m.on('tick', () => { if (g.freeze || konec || S.stop) return; const q = near(...na(75, 0)); if (q > 115 && !dal) { dal = true; g.hud.toast('Kolíky sú *za tebou*. A kríky to vedia.'); } if (q < 100) dal = false; if (q > 165) { konec = true; m.abort('Odišiel si od kolíkov. Kríky si medzitým postavili vlastný obchvat.'); } });
    const vlna = async (n: number, rec: Veta | null) => { const c = S.chyteni + n; S.vlna(n); g.snd.play('hay', ...na(75, 20), 0.6); if (rec) m.talk([rec]).catch(() => {}); await m.until(() => S.chyteni >= c); };
    if (B0 < 3) { await m.wait(6); await vlna(1, ['dano', 'Pätnásť. Ten jeden tu pred chvíľou nebol.']); await m.wait(4.5); g.hud.help(POVEL_KRIK, '', 13); await vlna(2, ['dano', 'Šestnásť. Buď rastú, alebo klamú.']); BOD.koliky = 3; await m.wait(3.5); }
    else { await m.wait(1.5); g.hud.help(POVEL_KRIK, '', 12); }
    lampasnici(m, H, Y); await m.wait(7); m.talk([['hmla', 'Dobrý večer. Pozdravili sme tri kríky.'], ['dymo', 'Dva odzdravili.'], ['dano', 'Ktoré dva to boli?'], ['hmla', 'Tie, čo išli oproti. Mali dobré tenisky.']]).catch(() => {}); await m.wait(4); await vlna(3, null);
    await m.wait(1); if (os.zle) { m.obj('Vráť kolíky *na miesto*'); await m.until(() => os.zle === 0); } S.koniec(); m.obj(''); await m.wait(1.4); m.say('dano', 'Štrnásť kríkov, šesť kolíkov. Dobrý, máme to.', { nowait: true }).catch(() => {});
    let spi = false; const u = ukon(m, 'Ľahnúť si do spacáka', 2.4, () => !spi, () => { spi = true; }); u.x = L[0]; u.z = L[1]; m.goal(...L, 1.7, 1.2, 'Spacák'); m.obj('Ľahni si *do spacáka*. Len na chvíľu'); await m.until(() => spi); m.nogoal(); m.obj(''); znacky();
  }

  /* ------------------------------------------------------------------ ráno o meter vedľa ------------------------------------------------------------------ */
  await m.fade(1, 0.4); sviet = false; svetlo.off(); PES.dot = false; pes.zahod(); pes.sluzi = false; pes.rob = 'nic'; pes.rad = 0; for (const h of [H, Y]) h.visible = false;
  const leh = (q: P2) => { p.st = 'seat'; p.lock = true; p.override = null; d.nazemi = true; d.set('lie'); d.v = 0; d.x = q[0] + U[0] * 0.93; d.z = q[1] + U[1] * 0.93; d.y = town.height(...q) - 0.1; d.yaw = YAW; p.pos.set(d.x, d.y + 0.2, d.z); }, vstan = (q: P2, x: number, z: number) => { p.st = 'foot'; d.nazemi = false; d.set('idle'); stand(...q, x, z); p.yaw = d.yaw; }; m.clean(() => { if (p.st === 'seat') p.st = 'foot'; d.nazemi = false; if (d.mode === 'lie') d.set('idle'); p.lock = false; });
  leh(L); pes.poloz(...na(...PESL), YAW + 0.4); pes.mod = 'sed'; const NK = [na(79.4, 1.6), na(72.1, 2.0), na(77.6, 7.4)], kk = NK.map((q, i) => krikac(m, i === 1 ? '' : 20 + i, ...q, Math.atan2(L[0] - q[0], L[1] - q[1]))), kr = kk.map((h) => nasad(m, h)), sal = salama(1); for (const h of kk) h.ai.kind = 'free'; let drziS = true; nesie(m, kk[1], sal, (h, o) => { if (drziS) { vRuke(h, o, 0, 0, 0.4); o.rotation.set(0, h.yaw + Math.PI / 2, 0); } }); await m.wait(0.4); void g.hud.fade(0, 0.5);
  await m.cut([{ p: na3(78.6, 6.6, 1.25), q: na3(78.2, 6.3, 1.2), l: na3(74.2, 3.9, 0.35), t: 3.6, fov: 42, f: () => { for (const h of kk) h.visible = false; }, say: [['dano', 'Len jedno oko. To druhé stráži.']] }, { p: na3(68.9, 4.4, 1.05), q: na3(69.2, 4.3, 1.0), l: na3(72.7, 3.0, 0.78), t: 4.6, fov: 42, f: () => { for (const h of kk) h.visible = true; pes.yaw = Math.atan2(kk[1].x - pes.x, kk[1].z - pes.z); kk[1].yaw = Math.atan2(pes.x - kk[1].x, pes.z - kk[1].z); kk[1].set('podaj'); pes.ukaz('?', 1.8); }, say: [['krik', 'Psst. Ani neštekni. Má presne meter.']] }], { keep: true });
  await m.fade(1, 0.5); drziS = false; for (const h of kk) { h.visible = false; g.peds.kill(h); } for (const o of kr) o(); g.hour = 6.6; hmla(2.2, 0.1); os.vsetky(-1); os.dierky(0); for (const [o, s] of [[teo, 0], [ter, TERC]] as [THREE.Group, number][]) { const q = na(s, -1); o.position.set(q[0], town.height(...q), q[1]); } for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52 + YAW; rekvizita(m, diera(), na(0)[0] + Math.sin(a) * 0.5, na(0)[1] + Math.cos(a) * 0.5); }
  { const L1 = na(SPAC[0], SPAC[1] - 1); sp.position.set(L1[0], sp.position.y, L1[1]); rekvizita(m, odtlacok(), ...na(SPAC[0] + 0.05, SPAC[1]), YAW); rekvizita(m, odtlacokPsa(), ...na(...PESL), YAW + 0.4); rekvizita(m, metro(), ...na(SPAC[0] + 1.35, SPAC[1] - 0.5), YAW); leh(L1); pes.poloz(...na(PESL[0], PESL[1] - 1), YAW + 0.4); pes.mod = 'lez'; pes.vezmi(sal); vy.odloz(na(78.8, 1.2), 0); pozri(ol, ...L1);
    g.snd.play('kacka', ...L1, 0.4); await m.wait(0.4); void g.hud.fade(0, 0.8); await m.cut([{ p: na3(64.5, 7.6, 2.6), q: na3(66.2, 6.6, 2.2), l: na3(77.4, 1.6, 0.6), t: 4.8, fov: 46, f: () => { leh(L1); }, say: [['olivia', 'Dobré ráno. Kolíky stoja. Ani jeden nechýba.']] }], { keep: true }); }
  await m.fade(1, 0.25); vstan(na(76.9, 1.9), ol.x, ol.z); pozri(ol, d.x, d.z); p.lock = true; void g.hud.fade(0, 0.3);
  const vrchol: Shot = { p: na3(75.4, 6.3, 3.5), q: na3(75.3, 5.9, 3.2), l: na3(75.1, 3.75, 0), t: 5, fov: 44 };
  await m.cut([{ ...ots(d, ol, 1, 4, 40), say: [['dano', 'Veď vravím. Spal som rovno pri nich a ani sa nepohli.']] }, { ...ots(ol, d, 1, 4, 40), say: [['olivia', 'Pohli sa. Všetkých šesť, presne o meter.']] }, { ...ots(d, ol, -1, 4, 40), say: [['dano', 'To nejde. Cez teodolit to sedí na milimeter.']] }, { p: na3(-2.6, 2.6, 1.7), q: na3(-2.3, 2.3, 1.55), l: na3(0.5, -0.7, 0.75), t: 4, fov: 42, say: [['olivia', 'Lebo aj teodolit je o meter vedľa.']] }, { ...ots(d, ol, 1, 4, 40), say: [['dano', 'A spacák mám presne tam, kde som si ľahol!']] }, { ...vrchol, say: [['olivia', 'Nemáš. Tamto je po ňom odtlačok.']] }, { ...ots(d, ol, -1, 4, 40), say: [['dano', 'Oni ma preniesli? Aj so spacákom?']] }, { p: na3(69.6, 5.2, 1.7), q: na3(70.0, 4.9, 1.55), l: na3(72.6, 3.15, 0.15), t: 4.4, fov: 42, say: [['olivia', 'Aj so psom. Preto ti všetko sedelo.']] }], { keep: true });
  await m.cut([{ p: na3(69.7, 2.0, 0.66), q: na3(70.0, 2.08, 0.64), l: na3(72.6, 2.7, 0.66), t: 4.4, fov: 42, f: () => { pes.yaw = YAW + Math.PI + 0.5; pes.mod = 'sed'; pes.ukaz('…', 2.4); }, say: [['dano', 'Dobrý! Ty si to videl a ani si neštekol?']] }, { ...ots(ol, d, -1, 5, 40), say: [['olivia', 'Meter salámy za meter cesty. Zo Šale ani pes neni lacný.']] }, { p: na3(69.7, 2.0, 0.66), q: na3(70.2, 2.1, 0.62), l: na3(72.6, 2.7, 0.64), t: 2.6, fov: 42, f: () => { pes.rad = 3; pes.ukaz('♥', 2.2); } }], { keep: true });
  { const q = [na(81.2, 3.9), na(81.6, 2.7)]; [H, Y].forEach((h, i) => { h.ai.kind = 'npc'; h.ai.mode = 'idle'; h.ai.home = [...q[i], 0]; h.set('idle'); h.v = 0; h.x = q[i][0]; h.z = q[i][1]; h.y = town.height(...q[i]); h.visible = true; pozri(h, d.x, d.z); });
    await m.cut([{ ...ots(d, ol, 1, 4, 40), say: [['dano', 'Kto má doma toľko salámy a toľko kríkov?']] }, { ...ots(H, d, 1, 5, 42), f: () => { d.yaw = Math.atan2(H.x - d.x, H.z - d.z); pozri(ol, H.x, H.z); }, say: [['hmla', 'My sme to videli. Ufo. Malo maják a sadilo kolíky.']] }, { ...ots(ol, H, 1, 3, 42), f: () => { for (const h of [H, Y]) pozri(h, ol.x, ol.z); }, say: [['olivia', 'A čo ste predtým pili?']] }, { ...ots(Y, ol, -1, 3.4, 42), say: [['dymo', 'Čaj. Teda hlavne čaj.']] }, { ...ots(d, H, -1, 4, 40), say: [['dano', 'Dobrý, dnes ideme na čaj.']] }], { keep: true }); }
  await m.fade(1, 0.5); for (const h of [H, Y]) h.visible = false; vstan(na(-3, 6), 14031, 2446); g.hour = 7.2; wx('jasno'); vezmiPsa(true); await m.wait(0.3); m.free(); void g.hud.fade(0, 0.7); void sw;
} };

export const SAL3 = [koliky];
