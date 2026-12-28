import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human, Mode } from '../actors/human';
import type { Lod } from '../veh/lode';
import type { Mission, Run } from './core';
import { actor } from './ai';
import { chat, conv, ots, scene, stand, wx } from './scene';
import { BOD } from './gal';
import { rekvizita } from './galset';
import { nesie } from './sncset';
import { osoba } from './ser1';
import { cln, naLod, plav } from './voda';
import { SA, bezS, miesta } from './sal';
import { gril, kvapky, kytica, sach, stan, stolicka } from './salset';
import { Kolona, USEKY, bod, osa } from './kolona';
import { pesMisia } from './dobry';

/** Kolóna: po strechách áut cez most, po vode späť. Liek treba na tom brehu, z ktorého sa začínalo. */
type V3 = [number, number, number]; type Veta = [string, string]; type Pri = [number, string, string];
const P = () => g.player, H = Math.PI;
/** bod vedľa cesty: metre po osi, vpravo od nej, výška nad zemou */
const na = (s: number, w: number, y = 0): V3 => { const b = bod(s, w); return [b[0], town.height(b[0], b[2], 99) + y, b[2]]; };
/** postaví človeka k ceste; oto = natočenie voči smeru do Veče */
const kCeste = (h: Human, s: number, w: number, oto: number, md: Mode = 'idle') => { const b = na(s, w); h.car = null; h.mount = null; h.rp = null; h.visible = true; h.x = b[0]; h.y = b[1]; h.z = b[2]; h.yaw = osa(s).yaw + oto; h.v = 0; if (h.ai) { h.ai.home = [b[0], b[2], h.yaw]; h.ai.mode = md; } h.set(md); return h; };
const VPRAVO = -H / 2, VLAVO = H / 2;

/* ------------------------------------------------------------------ život pri krajnici ------------------------------------------------------------------ */
/** čo hovoria ľudia, ktorí v kolóne už bývajú */
const KRAJ = ['Dáte si klobásu? Do večera sa aj tak nepohneme.', 'Zospodu ste vyzerali vyšší!', 'Šach. A už tretí deň som na ťahu.', 'Nešliapte mi do sna, práve sa v ňom hýbeme!'];
/** gril, šach a stan na krajnici nájazdu */
function zivot(m: Run) {
  const R: [number, Human, string][] = [], c = (md: Mode, s: number, w: number, oto: number, seed: number, kind = '') => { const b = na(s, w), h = osoba(m, 'Človek z kolóny ' + seed, b[0], b[2], 0, md, kind, seed); return kCeste(h, s, w, oto, md); }, r = (o: any, s: number, w: number, oto = 0) => { const b = na(s, w); rekvizita(m, o, b[0], b[2], osa(s).yaw + oto, b[1]); };
  r(gril(), 296.4, 5.6); R.push([293, c('drink', 296.2, 6.3, VLAVO, 4211), KRAJ[0]], [301, c('idle', 297.6, 5.0, VLAVO + 0.6, 4212), KRAJ[1]]); r(stolicka(0xc8501c), 294.6, 6.4, VLAVO);
  r(sach(), 316, 5.6); r(stolicka(), 315.1, 5.6, 0); r(stolicka(0x4f8f4a), 316.9, 5.6, H); const a = c('sit', 315.1, 5.6, 0, 4213, 'dedo'), b = c('sit', 316.9, 5.6, H, 4214, 'dedo'); a.y += 0.27; b.y += 0.27; R.push([312, a, KRAJ[2]]);
  r(stan(), 333, 5.5, VLAVO); r(stan(0xd9792a), 337, 5.6, VLAVO + 0.2); r(stolicka(0xd9b04a), 335.2, 4.3, VLAVO); const d = c('sit', 335.2, 4.3, VLAVO, 4215); d.y += 0.27; R.push([331, d, KRAJ[3]]);
  let i = 0; m.on('tick', () => { const K = (g as any).kolona as Kolona | undefined; if (!K || K.stav !== 'ide' || i >= R.length || K.q < R[i][0]) return; const [, h, t] = R[i++]; g.peds.say(h, t, true); });
}

/* ------------------------------------------------------------------ misia 1 ------------------------------------------------------------------ */
const zapcha: Mission = { id: 'zapcha', name: 'Kolóna', sub: 'Stojíme pri vás', ico: 'I', at: () => [17366, 5160], req: ['lup'], rew: 240, run: async (m) => {
  const p = P(), S = miesta(); if (!m.retry) BOD.zapcha = 0; let K: Kolona = null as any; g.police.off = true; m.clean(() => { g.police.off = false; });
  const den = () => { if (g.hour < 7.5 || g.hour > 17) g.hour = 10; wx('jasno'); };
  /** nový úsek kolóny; f pripraví postavy skôr, než sa autá ukážu */
  const usek = (k: keyof typeof USEKY, f?: (K: Kolona) => void) => { K?.off(); if (p.car) p.leave(true); if (p.lod) p.vystup(true); K = new Kolona(m, USEKY[k]); f?.(K); return K; };
  /** jeden beh po strechách: k autu ciel, reci zaznejú po prejdení daného metra */
  const beh = async (ciel: string, text: string, cas: number, reci: Pri[]) => {
    const a = K.auto(ciel), v = a.x === 'terasa' ? 2.4 : a.S.body ? a.S.H : a.S.rf[1], hud = () => m.count('Pády', K.pady ? `${K.pady} z 3` : null); K.pady = 0; K.onPad = () => { hud(); if (!K.kytica) m.count('Kytica', null); }; m.obj(text); const tm = m.timer('Kvapky', cas, () => m.abort('Margite medzitým stúpol tlak. Tebe tiež.')), L = [...reci];
    await m.until(() => { const b = bod(a.s, a.w, v); m.mk.set(b[0], b[2], 0.8, 1.5, b[1]); g.hud.blips.set('goal', { x: b[0], z: b[2], c: '#f5c518', big: true, far: true, name: 'Kam bežíš' }); if (L.length && K.stav === 'ide' && K.q > L[0][0]) { const [, w, s] = L.shift()!; m.say(w, s, { nowait: true }).catch(() => {}); } /* na čelo sa dá zoskočiť aj z druhej strany */ return K.stav === 'ide' && K.zem && (K.na === a || (ciel === 'nechsa' && K.w > 0 && K.q > 1100)); });
    tm.stop(); m.nogoal(); m.obj(''); m.count('Pády', null); g.snd.ui('check');
  };

  /* ------------------------------------------------------------------ pred mostom ------------------------------------------------------------------ */
  if (BOD.zapcha < 1) {
    let ma: Human = null as any, au: Human = null as any; const zac = () => { den(); usek('rampa', (q) => { q.vodici.set('margita', (ma = actor(m, 'margita', p.pos.x, p.pos.z, 0, 'drive'))); au = actor(m, 'autobusar', p.pos.x, p.pos.z, 0, 'idle'); q.vezie('bus', au, [0, 1.93, 2.2, H]); }); zivot(m); };
    if (!m.retry) {
      let st: Human = null as any; const pes = pesMisia(m, ...((b) => [b[0], b[2], osa(276.6).yaw + VPRAVO, b[1]] as [number, number, number, number])(na(276.6, 5.4)));
      await scene(m, () => { zac(); st = kCeste(actor(m, 'stojaci', p.pos.x, p.pos.z, 0, 'idle'), 275, 4.9, VPRAVO); pes.mod = 'sed'; actor(m, 'rampa', ...SA.rampa, 'idle'); const q = na(271.8, 14.3); stand(q[0], q[2]); p.h.yaw = p.yaw = osa(271).yaw - 0.5; });
      const d = p.h, tel = () => { d.set('phone'); g.snd.ui('phone'); };
      await m.cut([{ p: [17340, 8.6, 5194], q: [17345, 7.8, 5187], l: [17420, 2, 5085], t: 7, fov: 46, f: tel, say: [['irma', 'Danko, si už v Šali?'], ['dano', 'Som. Stojím pred mostom. Stojí tu celé mesto.']] },
        { p: na(274.6, 15.6, 1.62), q: na(274.2, 15.3, 1.6), l: na(271.6, 14.2, 1.5), t: 9, fov: 38, say: [['irma', 'Vezieš Margite kvapky na tlak. Býva vo Veči, hneď za mostom.'], ['dano', 'Hneď za mostom je aj Nitra.'], ['irma', 'Desiatu máš v taške. Rezeň v chlebe. A nejedz ho hneď!'], ['dano', 'Nechám si ho na oslavu.']] }], { keep: true });
      if (d.mode === 'phone') d.set('idle'); { const [x, z, y] = SA.rampa; stand(x + Math.sin(y) * 2.2, z + Math.cos(y) * 2.2, x, z); }
      await conv(m, [['rampa', 'Vitajte v kolóne! Firma Kolóna. Stojíme pri vás!'], ['dano', 'Potrebujem na druhý breh. Pôjdem po chodníku.'], ['rampa', 'Chodník je v prenájme. Môj. Vstup šesť eur, výstup osem.'], ['dano', 'To je drahšie ako parkovanie.'], ['rampa', 'Veď to je parkovanie. Len sa pri ňom chodí.']], { wide: { p: [17356, 2.4, 5172], q: [17360, 2.1, 5167], l: [17381, 1.7, 5152], t: 3.6, fov: 40, say: [['rampa', 'Nech sa páči, zaraďte sa! Miesta na státie máme ešte dosť.']] }, keep: true });
      { const q = na(276.2, 7.6); stand(q[0], q[2]); p.h.yaw = osa(276).yaw + VLAVO + 0.35; }
      await m.cut([{ p: na(279.4, 9.3, 1.75), q: na(278.6, 8.8, 1.7), l: na(275.2, 4.9, 1.15), t: 4, fov: 42, say: [['stojaci', 'Stojím tu od stredy. Zo Šale ani pes neni dobrý.']] },
        { p: na(278.4, 8.2, 0.78), q: na(278.1, 7.8, 0.74), l: na(276.5, 5.2, 0.62), t: 3.2, fov: 42, f: () => { pes.urazeny = true; pes.yaw = osa(276.6).yaw + VLAVO; pes.ukaz('…', 2.6); g.snd.play('kvil', pes.x, pes.z, 0.7); } },
        { ...ots(d, st, 1, 3, 38), say: [['dano', 'Ten pes vám asi rozumel.']] }, { ...ots(st, d, -1, 3, 38), say: [['stojaci', 'Ktorý pes? Ja žiadneho nevidím.']] },
        { p: na(270.2, 13.2, 2.7), q: na(271.2, 12.4, 2.5), l: na(288, 1.5, 1.3), m: na(292, 1, 1.5), t: 4.6, fov: 50, say: [['dano', 'Cesta je plná, chodník je drahý. Ale strechy sú prázdne.']] }], { keep: true });
      await m.fade(1, 0.35); K.poloz(K.auto('margita'), 0.1); await m.wait(0.2); void g.hud.fade(0, 0.5); const a = K.auto('margita'), W = (z: number, w: number, y: number): V3 => bod(a.s + z, a.w + w, y); K.stoj = true; pes.o.visible = false;
      await m.cut([{ p: W(-5.0, 1.0, 2.0), q: W(-4.6, 0.95, 1.95), l: W(0, 0, 1.85), t: 3.6, fov: 58, say: [['margita', 'Mladý muž! Po kapote sa nechodí!']] }, { p: W(3.1, -1.3, 2.9), q: W(2.8, -1.2, 2.85), l: W(0.1, 0, 2.55), t: 3.2, fov: 44, say: [['dano', 'Pardon, teta. Ponáhľam sa za tetou.']] }]); K.stoj = false;
    } else { await scene(m, () => { zac(); K.poloz(K.auto('margita'), 0.1); }); }
    K.hraj(); g.hud.help('*[W]* beží, *[Shift]* pridá, *[medzerník]* preskočí medzeru, *[X]* čupne. Na aute nestoj dlho, *vodičovi dôjdu nervy*. Pruh môžeš zmeniť skokom do strany.', '', 14); void ma;
    await beh('bus', 'Prebehni po strechách až na *autobus*. Na cestu nespadni', 105, [[284, 'rampa', 'Vážení stojaci! Rýchlejší pruh je vždy ten vedľa.'], [322, 'rampa', 'Pán na strechách! Aj na strechách je kolóna!']]);
    { const a = K.auto('bus'), W = (z: number, w: number, y: number): V3 => bod(a.s + z, a.w + w, y); K.poloz(a, 0.35, -0.1); K.film(); K.stoj = true; const A = { p: W(-1.35, 0.8, 4.62), q: W(-1.1, 0.75, 4.55), l: W(2.2, -0.05, 3.75), fov: 40 }, B = { p: W(3.5, -0.95, 4.7), l: W(0.35, -0.1, 4.35), fov: 40 };
      await m.cut([{ ...A, t: 4, say: [['autobusar', 'Vitaj na linke dvanásť. Ďalšia zastávka je tá istá.']] }, { ...B, t: 3, say: [['dano', 'Vezieš ma na druhú stranu?']] }, { ...A, t: 4, say: [['autobusar', 'Veziem. Od stredy. Zatiaľ sme prešli tri autá.']] }, { ...B, t: 3, say: [['dano', 'Tak ja pôjdem napred.']] }, { ...A, t: 4, say: [['autobusar', 'Keď stretneš tú desiatku predo mnou, pozdrav ju. Mala prísť včera.']] }], { keep: true }); void au; }
    BOD.zapcha = 1;
  }

  /* ------------------------------------------------------------------ nad riekou ------------------------------------------------------------------ */
  if (BOD.zapcha < 2) {
    let ne: Human = null as any, dv: Human = null as any; await scene(m, () => { den(); usek('rieka', (q) => { ne = actor(m, 'nevestak', p.pos.x, p.pos.z, 0, 'idle'); const a = q.auto('nevesta'); q.vezie('nevesta', ne, [0, a.S.rf[1] - 0.96, a.strecha + 0.2, H]); q.vodici.set('zenich', actor(m, 'zenichk', p.pos.x, p.pos.z, 0, 'drive')); dv = actor(m, 'dovolenkar', p.pos.x, p.pos.z, 0, 'slnko'); q.vezie('terasa', dv, [-0.45, 2.37, -0.62, 0], 'slnko'); }); K.poloz(K.auto('start'), -1.4); m.free(); });
    const ky = nesie(m, ne, kytica()); K.hraj(); g.hud.big('O STO ÁUT ĎALEJ', 'Stred mosta. Výhľad je zatiaľ zadarmo.', 'name', 3.2); g.hud.help('Pod *bielizňou* sa čupne *[X]*. *Matrac* na streche ťa vyhodí aj na kamión. Na *prehriatej kapote* nestoj.', '', 12);
    let sv = false; K.onNa = (a) => { if (a.k === 'nevesta' && !sv) sv = true; if (a.k === 'zenich' && a.h) g.peds.say(a.h, 'Povedz jej, že áno! Ja sa odtiaľto nedostanem!', true); };
    const vesta = async () => { await m.until(() => sv && K.zem && K.na?.k === 'nevesta'); const a = K.auto('nevesta'), W = (z: number, w: number, y: number): V3 => bod(a.s + z, a.w + w, y), y = a.S.rf[1]; K.poloz(a, a.strecha - 0.62, 0.12); const A = { p: W(a.strecha + 1.55, 2.1, y + 1.15), q: W(a.strecha + 1.4, 1.95, y + 1.1), l: W(a.strecha - 0.05, 0, y + 0.84), fov: 50 }, B = { p: W(a.strecha + 1.5, -0.95, y + 1.3), l: W(a.strecha - 0.6, 0.1, y + 1.42), fov: 42 };
      await K.strih([{ ...A, t: 4, say: [['nevestak', 'Nevidel si ženícha? Sedí o tri autá vpredu.']] }, { ...B, t: 3, say: [['dano', 'A kde bude svadba?']] }, { ...A, t: 4, say: [['nevestak', 'Asi tu. Farár stojí za nami a hostia pred nami.'], ['nevestak', 'Na, chytaj kyticu! Keď spadneš, padneš aspoň do mäkkého.']] }]); ky(); K.kytica = 1; m.count('Kytica', 'stlmí jeden pád'); };
    void vesta().catch(() => {}); await beh('terasa', 'Dostaň sa po strechách na *dodávku s terasou*', 140, [[745, 'rampa', 'Stred mosta! Pohľad na rieku nájdete na bločku.'], [789, 'dano', 'Odtiaľto vidím koniec! Nie, to je len ďalší kamión.'], [828, 'rampa', 'Hľadá sa majiteľ bielej dodávky. Manželka mu odkazuje, že večera bola v stredu.']]);
    { const a = K.auto('terasa'), W = (z: number, w: number, y: number): V3 => bod(a.s + z, a.w + w, y); K.poloz(a, 0.75, -0.5); K.film(); K.stoj = true; dv.set('sed'); const A = { p: W(1.5, 2.0, 3.75), q: W(1.35, 1.85, 3.7), l: W(-0.55, 0.3, 2.95), fov: 44 }, B = { p: W(-1.75, 0.95, 4.0), l: W(0.7, -0.45, 3.8), fov: 42 };
      await m.cut([{ ...A, t: 4, say: [['dovolenkar', 'Pozor na uterák! Je rezervovaný.']] }, { ...B, t: 3, say: [['dano', 'Vy tu máte terasu?']] }, { ...A, t: 5, say: [['dovolenkar', 'Išiel som k moru. Tu je voda tiež a nemusím sa baliť.']] }, { ...B, t: 3, say: [['dano', 'A ako sa dostanem ďalej?']] }, { ...A, t: 5, say: [['dovolenkar', 'Vľavo ide rýchlejší pruh. Má nízke bránky, tak sa mu klaňaj.']] }], { keep: true }); }
    BOD.zapcha = 2;
  }

  /* ------------------------------------------------------------------ rýchlejší pruh ------------------------------------------------------------------ */
  const celo = (q: Kolona): [Human, Human, Human] => { q.prazdne.add('nechsa').add('kdeze'); return [kCeste(actor(m, 'nechsa', p.pos.x, p.pos.z, 0, 'idle'), 1109.3, 1.0, 0.35), kCeste(actor(m, 'kdeze', p.pos.x, p.pos.z, 0, 'idle'), 1112.1, 2.2, H + 0.35), kCeste(actor(m, 'susedka', p.pos.x, p.pos.z, 0, 'idle'), 1107.6, 6.4, VLAVO)]; };
  if (BOD.zapcha < 3) {
    let L: [Human, Human, Human] = null as any; await scene(m, () => { den(); usek('prud', (q) => { q.vezie('terasa', actor(m, 'dovolenkar', p.pos.x, p.pos.z, 0, 'slnko'), [-0.45, 2.37, -0.62, 0], 'slnko'); L = celo(q); }); K.poloz(K.auto('terasa'), 0.75, -0.5); m.free(); }); K.hraj(); g.hud.help('Skoč *vľavo* na idúce auto a vez sa. Pod bránkou sa čupne *[X]*. V rýchlom pruhu majú vodiči *kratšie nervy*.', '', 12);
    await beh('nechsa', 'Preskoč do *rýchlejšieho pruhu* a odvez sa na čelo kolóny', 95, [[925, 'rampa', 'Vitajte v rýchlejšom pruhu. Na konci sa otáča na začiatok.'], [1010, 'dano', 'Dvanásť eur za kolotoč. To je ešte dobrá cena.']]);
    const [nc, kd, su] = L, d = p.h; K.film(); await m.fade(1, 0.35); K.dolu(1110.6, 3.5); K.stred = 1108; d.yaw = p.yaw = osa(1110).yaw + VLAVO; await m.wait(0.3); void g.hud.fade(0, 0.5); nc.set('wave'); kd.set('wave');
    const C = { p: na(1118.5, -3.6, 3.3), q: na(1117.5, -3.2, 3.0), l: na(1110.2, 1.9, 1.1), fov: 42 };
    await m.cut([{ ...C, t: 6, say: [['nechsa', 'Nech sa páči, choďte prvý!'], ['kdeze', 'Kdežeby! Prednosť máte vy!']] }, { ...ots(d, nc, 1, 3, 40), say: [['dano', 'Ako dlho tu takto stojíte?']] }, { ...ots(nc, d, 1, 4, 40), say: [['nechsa', 'Od stredy. Ale slušnosť je slušnosť.']] }, { ...ots(d, kd, -1, 3, 40), say: [['dano', 'Za vami stojí celé mesto!']] }, { ...ots(kd, d, -1, 4, 40), say: [['kdeze', 'To sú všetko slušní ľudia. Nikto nepredbehol.']] },
      { p: na(1097, -4.6, 4.2), q: na(1099, -4.4, 3.8), l: na(1114, -1.0, 0.8), t: 4.6, fov: 46, say: [['dano', 'A tí vľavo?'], ['nechsa', 'Tí idú dokola. Zaplatili si to.']] }], { keep: true });
    { const q = na(1108.9, 3.5); stand(q[0], q[2]); p.h.y = p.pos.y = q[1]; } nc.set('idle'); kd.set('idle');
    await conv(m, [['dano', 'Hľadám pani Margitu. Nesiem jej kvapky na tlak.'], ['susedka', 'Margitu? Tá odišla. Po kvapky. Do Šale.'], ['dano', 'Hádam nie cez most…'], ['susedka', 'V tom malom červenom aute. Práve volala, že jej po kapote behal nejaký blázon.'], ['dano', 'Toho blázna poznám.']], { keep: true }); void su; BOD.zapcha = 3;
  }

  /* ------------------------------------------------------------------ po vode späť ------------------------------------------------------------------ */
  {
    let L: Lod = null as any, la: Human = null as any; bezS(m, 'cln');
    await scene(m, () => { den(); if (p.lod) p.vystup(true); usek('rieka'); K.stred = 800; L = cln(m, 'cln', ...S.clnV, { farba: 0x2f6b9c, blip: 'Lanov čln' }); const [x, z, y] = S.lanoV; la = actor(m, 'lano', x, z, y, 'idle'); stand(x + Math.sin(y) * 2.1, z + Math.cos(y) * 2.1, x, z); m.free(); });
    await conv(m, [['lano', 'Na druhý breh? Nasadaj. Cesta trvá štyri minúty, kolóna štyri dni.'], ['dano', 'Prečo som nešiel rovno s tebou?'], ['lano', 'Lebo si sa nespýtal. Nikto sa nepýta, všetci pozerajú hore.'], ['lano', 'Vesluj ty. Ja som prievozník, nie motor.']]);
    la.ai.kind = 'free'; la.ai.mute = true; m.clean(() => { L.posadka.length = 0; }); L.posadka.push(la); m.obj('Nastúp do *Lanovho člna* [F]'); await m.until(() => p.lod === L); g.hud.help('*[W]* vesluje, *[A]* a *[D]* zatáčajú, *[S]* brzdí. Na druhom brehu priraz pomaly.', '', 9);
    chat(m, [['dano', 'Fandíš mostu, alebo rieke?'], ['lano', 'Most je len prievozník, čo zaspal.'], ['dano', 'A tí hore? Nechcú sa radšej previezť?'], ['lano', 'Kývajú mi. Ale vystúpiť nechcú. Prišli by o miesto v kolóne.']], 2.5);
    await plav(m, S.cln[0], S.cln[1], { r: 8, text: 'Prevesluj na *šaliansky breh*', lod: true, stop: true, name: 'Šaliansky breh' });
  }

  /* ------------------------------------------------------------------ kruh sa uzavrel ------------------------------------------------------------------ */
  let ma: Human = null as any, st: Human = null as any, pes = null as any as ReturnType<typeof pesMisia>;
  await scene(m, () => { if (p.lod) p.vystup(true); usek('rampa', (q) => q.prazdne.add('margita')); K.stred = 262; ma = kCeste(actor(m, 'margita', p.pos.x, p.pos.z, 0, 'idle'), 257.4, -4.3, VLAVO + 0.3, 'cross'); st = kCeste(actor(m, 'stojaci', p.pos.x, p.pos.z, 0, 'idle'), 260.7, -6.7, VLAVO + H - 0.5); const q = na(255.2, -5.0); stand(q[0], q[2], ma.x, ma.z); const b = na(262.4, -6.6); pes = pesMisia(m, b[0], b[2], osa(264).yaw + VLAVO + 0.4, b[1]); pes.mod = 'sed'; });
  const ks = kvapky(), kdr = nesie(m, p.h, ks); m.clean(kdr);
  await conv(m, [['margita', 'To ste vy! Ten blázon z kapoty!'], ['dano', 'Bežal som k vám. Cez vás.'], ['margita', 'Ja som tu celý čas! Za ten deň som sa posunula o tri autá.'], ['dano', 'Čiže som tie kvapky niesol cez celý most a späť.'], ['margita', 'Aspoň sa dobre pretrepali. Píšu to aj na fľaštičke.']], { wide: { p: na(249.5, -8.6, 2.5), q: na(250.6, -8.0, 2.3), l: na(258.5, -3.4, 1.1), t: 3.4, fov: 42 }, keep: true }); kdr();
  { const d = p.h; d.yaw = Math.atan2(st.x - d.x, st.z - d.z); st.yaw = Math.atan2(d.x - st.x, d.z - st.z); await m.cut([{ ...ots(d, st, 1, 4, 40), say: [['dano', 'Tak, a teraz oslava. Kde mám ten rezeň?']] }, { ...ots(st, d, 1, 5, 40), say: [['stojaci', 'Zjedol ho ten pes. Vravím to stále. Zo Šale ani pes neni dobrý.']] }, { p: na(260.2, -9.4, 0.8), q: na(260.6, -9.0, 0.76), l: na(262.5, -6.5, 0.6), t: 3.6, fov: 42, f: () => { pes.urazeny = true; const o = na(260, -9.6); pes.yaw = Math.atan2(pes.x - o[0], pes.z - o[2]); pes.ukaz('…', 3); g.snd.play('kvil', pes.x, pes.z, 0.7); } }, { ...ots(d, st, -1, 4, 40), say: [['dano', 'Ten sa tvári, že o rezni počuje prvýkrát.']] }]); }
  const q = na(256, -8.6); await m.fade(1, 0.4); stand(q[0], q[2]); p.yaw = p.h.yaw; K.off(); g.phys.stream(q[0], q[2], true); await m.wait(0.3); void g.hud.fade(0, 0.6);
} };
export const SAL1: Mission[] = [zapcha];
