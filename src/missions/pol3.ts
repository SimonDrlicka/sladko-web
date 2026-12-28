import { g } from '../game/ctx';
import { town } from '../core/data';
import { clamp, hypot2, lerp } from '../core/util';
import type { Human } from '../actors/human';
import type { Car } from '../veh/vehicle';
import type { Mission } from './core';
import { CAST, Runner, actor, chauffeur, rescue, tour } from './ai';
import { chat, conv, scene, stand, wx } from './scene';
import { ensureCar } from './story1';
import { ukon } from './story3';
import { BOD, robota } from './gal';
import { rekvizita } from './galset';
import { chod, drzi } from './lupk';
import { nesie } from './sncset';
import { Vyzva, palica, plachta, polDazdnik, polpohladnica, sebastian, stitok } from './polset';
import { pole, ukazFoto } from './pol1';
import { Strecha, type Supr } from './strecha';
import { TCH } from '../ui/touch';

/** Posledný spoj: pán Polovica uteká na streche nákladného vlaku. Nikto neskončí pod kolesami, len v repe. */
type P2 = [number, number]; type V3 = [number, number, number]; type Veta = [string, string];
const P = () => g.player, R = Math.random, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z), Y = (x: number, z: number, y: number): V3 => [x, town.height(x, z) + y, z];
/** trať Galanta – Sereď */
const TR = 2, /** kde vlak čaká na nástup */ PERON = 109.5, /** návestidlo pred Gáňou */ NAVEST = 5480;
const NAZOV = 'Odchod vlaku';

export const spoj: Mission = { id: 'spoj', name: 'Posledný spoj', sub: 'Konečne niečo dotiahne do konca', ico: 'A', npc: 'aranka', req: ['vystraha'], rew: 420, run: async (m) => {
  const p = P(); if (!m.retry) BOD.spoj = 0; let S: Strecha = null as any, V: Car | null = null; g.police.off = true; m.clean(() => { g.police.off = false; }); /** bod na vlaku: metre od konca, vpravo od osi, výška */ const W = (q: number, w: number, y: number): V3 => S.bod(q, w, y);
  if (!m.retry) await conv(m, [['aranka', 'Dano, ten tvoj polovičný pán bol ráno na stanici. Kúpil si lístok do Serede.'], ['dano', 'Na posledný spoj. Kedy to ide?'], ['aranka', 'O pol siedmej. Pýtal si polovičnú zľavu. Vraj je polodôchodca.'], ['dano', 'Tak si ho počkám pri osobáku.'], ['aranka', 'Osobák nejde. Je výluka. Majú náhradnú nákladnú dopravu.'], ['dano', 'Autobusovú, nie?'], ['aranka', 'Autobusy došli, synček. Ľudí posielajú s repou.'], ['dano', 'O pol siedmej? Veď to je o chvíľu!'], ['aranka', 'Tak bež. A dotiahni to do konca. On to určite nespraví.']]);

  /* ------------------------------------------------------------------ autom na stanicu ------------------------------------------------------------------ */
  if (BOD.spoj < 1) {
    const T = tour([[6323, 1489], [6009.3, 1954]]), na = (d: number, l = 0) => { const q = T.at(d); return { x: q.x + q.tz * l, z: q.z - q.tx * l, yaw: Math.atan2(q.tx, q.tz), y: T.yAt(d) + 0.05 }; }; let A: Car = null as any, B: Car = null as any;
    await scene(m, () => { g.hour = 18.2; wx('jasno'); if (p.car) p.leave(true); const a = na(62), b = na(24), c = na(24, -2.3); A = V = m.car('polovicka', a.x, a.z, a.yaw, { dirt: 0.05 }); A.owner = 'zamok'; A.tag = 'noenter'; chauffeur(A, CAST.polovica.look); B = ensureCar(m, 'fabka', b.x, b.z, b.yaw, { col: 4 }); stand(c.x, c.z, a.x, a.z); });
    const a = na(62), sx = Math.sin(a.yaw), sz = Math.cos(a.yaw); await m.cut([{ p: Y(a.x + sx * 5.4 - sz * 1.9, a.z + sz * 5.4 + sx * 1.9, 1.35), q: Y(a.x + sx * 4.8 - sz * 1.5, a.z + sz * 4.8 + sx * 1.5, 1.35), l: [a.x, a.y + 1.05, a.z], t: 3.4, fov: 36, say: [['Boris Polovica', 'Vy?! Nechajte ma! Stíham posledný sp…']] }, { p: [p.pos.x + sx * 2.2 - sz * 0.6, p.pos.y + 1.6, p.pos.z + sz * 2.2 + sx * 0.6], l: [p.pos.x, p.pos.y + 1.5, p.pos.z], t: 2.2, fov: 36, say: [['dano', 'Spoj. Posledný spoj. Ja viem.']] }]);
    A.ctl.thr = 0.9; g.snd.play('boom', A.pos.x, A.pos.z, 0.2); const U = new Runner(m, A, 14.5, [[6009.3, 1954]], 'Pán Polovica'); U.d.max = 9; m.on('tick', (dt: number) => { if (BOD.spoj || g.freeze) return; if (A.hp < 40) A.hp = 40; if (p.car) U.update(dt); else { U.d.max = 7; U.d.follow(dt, 7, 6); } });
    if (!p.car) await m.enter(B, 'Skoč do auta a choď za *pánom Polovicom*', true); const stop = rescue(m, B, () => U.behind(34)), tm = m.timer(NAZOV, 100, () => m.abort('Vlak odišiel presne na čas. Na tejto trati sa to stalo prvýkrát.')); chat(m, [['Boris Polovica', 'Neprenasledujte ma! Mám len polovicu bŕzd!'], ['dano', 'A polovicu rozumu! Zastavte!'], ['Boris Polovica', 'Nezastavím! Idem na pol plyn…']], 1.5);
    await m.goto(6003, 1945, { r: 10, text: 'Dostaň sa za *pánom Polovicom* na stanicu, kým nejde vlak' }); tm.stop(); stop(); g.hud.blips.delete('m:r'); BOD.spoj = 1;
  }

  /* ------------------------------------------------------------------ na peróne ------------------------------------------------------------------ */
  let po: Human = null as any, /** ako ďaleko po streche už pán Polovica dobehol */ bq = 60; const cas = () => { g.hour = 18.42; wx('jasno'); };
  if (BOD.spoj < 2) {
    let kr: () => void = () => {}, lez = -1, naV = false; const auto = Y(6004.6, 1942.4, 0.1);
    await scene(m, () => {
      bq = 0.5; cas(); if (p.car) p.leave(true); if (V && g.fleet.cars.has(V)) { if (V.driver) V.driver.visible = false; V.repair(); V.teleport(auto[0], auto[2], 0.62, auto[1]); V.ctl.thr = 0; V.ctl.brk = 1; } else V = m.car('polovicka', auto[0], auto[2], 0.62, { dirt: 0.05 }); V.tag = 'noenter';
      S = new Strecha(m, TR, PERON); p.warp(5993.6, 1957, 0); p.yaw = p.h.yaw; po = pole(m, 'polovica', 6014, 1986.6, 1.4);
    });
    m.on('tick', (dt: number) => { if (lez < 0) return; lez = Math.min(1, lez + dt / 2.6); const a = W(lez > 0.86 ? 0.5 : -0.44, -0.62 * (1 - clamp((lez - 0.8) / 0.2)), 0); po.x = a[0]; po.z = a[2]; po.y = lerp(0.45, 4.09, clamp(lez / 0.88)); po.yaw = S.yaw(0); po.v = 0; if (lez < 0.92) { if (po.mode !== 'rebrik') po.set('rebrik'); po.zoh = lez * 4.2; } else if (po.mode === 'rebrik') { po.zoh = 0; po.set('idle'); } if (lez >= 1) { bq = Math.min(S.plos('krytyz').a + 7.5, bq + 3.7 * dt); const b = W(bq, 0, Math.max(S.top(bq, 0), 3.9)), q = bq < S.plos('krytyz').a + 7.4; po.x = b[0]; po.y = b[1]; po.z = b[2]; po.v = q ? 3.7 : 0; po.yaw = S.yaw(bq) + (q ? 0 : Math.PI); } });
    const Z0 = W(-1.2, -0.62, 0);
    await m.cut([{ p: [6049, 6.4, 2008], q: [6043, 4.9, 2003.5], l: [5990, 2.4, 1988], t: 6, fov: 44, say: [['Staničný rozhlas', 'Vážení cestujúci, posledný spoj do Serede odchádza presne na čas. Za presnosť sa ospravedlňujeme.']] },
      { p: [Z0[0] + 5.6, 1.7, Z0[2] + 1.6], q: [Z0[0] + 4.7, 1.8, Z0[2] + 1.2], l: [Z0[0] - 7, 1.3, Z0[2] - 4], m: [Z0[0] - 0.6, 1.7, Z0[2] - 0.2], t: 3.8, fov: 46, f: () => { kr = chod(m, po, [[6025, 1988.6], [Z0[0] + 0.2, Z0[2] - 0.2]], 5.4, () => { lez = 0; g.snd.play('metal', Z0[0], Z0[2], 0.7); }); }, say: [['polovica', 'Stihol som to! Presne o pol siedm…']] },
      { p: [Z0[0] + 4.4, 2.6, Z0[2] - 2.6], q: [Z0[0] + 4.7, 3.0, Z0[2] - 2.8], l: [Z0[0] + 0.8, 2.3, Z0[2]], m: [Z0[0] + 0.6, 4.3, Z0[2]], t: 3.4, fov: 44, f: () => { if (lez < 0) { kr(); lez = 0; } }, say: [['dano', 'Na strechu? On vážne lezie na strechu.']] },
      { p: W(S.D + 8, -3.6, 1.6), q: W(S.D + 9.5, -3.4, 1.7), l: W(S.D - 5, 0, 2.2), t: 3.2, fov: 46, f: () => { lez = 1; g.snd.play('trubka', W(S.D, 0, 0)[0], W(S.D, 0, 0)[2], 1.6); S.t.vmax = 2.5; } }]);
    /* posledný vozeň prejde popri ňom, stačí dobehnúť k rebríku */
    p.yaw = p.h.yaw = 0; m.obj('Dobehni *posledný vozeň* a vylez po rebríku na strechu'); g.hud.help('Toto rob len v hre. *Na skutočné vlaky nikdy nelez*, prúd z troleja zabíja aj bez dotyku.', '', 11); const zad = (): P2 => { const a = W(-1.25, -0.62, 0); return [a[0], a[2]]; }, K = ukon(m, 'Vyliezť na strechu', 2.3, () => S.stav === 'von' && !naV && !g.freeze && !p.car, () => { naV = true; });
    g.hud.blips.set('m:vlak', { x: 0, z: 0, c: '#f5c518', big: true, far: true, name: 'Posledný vozeň', ref: zad }); m.clean(() => g.hud.blips.delete('m:vlak'));
    await m.until(() => { const [x, z] = zad(), s = S.t.s - S.D; K.x = x; K.z = z; m.mk.set(x, z, 0.9, 2.4, town.height(x, z)); S.t.vmax = s < 140 ? 2.5 : s < 330 ? 3.5 : 9; if (s > 340 && near(x, z) > 40) m.abort('Vlak ti ušiel. O pol vagóna.'); return naV; });
    m.mk.hide(); g.hud.blips.delete('m:vlak'); lez = -1; m.obj(''); void S.vylez().catch(() => {}); chat(m, [['dano', 'Výluka, drôty sú bez prúdu a ťahá nás diesel. Inak by som sem neliezol.']], 0.4); await m.until(() => S.stav === 'ide'); BOD.spoj = 2; S.t.vmax = 15;
  }

  /* ------------------------------------------------------------------ strecha ------------------------------------------------------------------ */
  /** po neúspechu rovno na strechu idúceho vlaku */
  const naVlak = async (s: number, kde: () => number) => { await m.fade(1, 0.4); cas(); if (p.car) p.leave(true); const a = g.trains.at(TR, s - 90), b = g.trains.at(TR, s - 88), l = hypot2(b.x - a.x, b.z - a.z) || 1; p.warp(a.x - ((b.z - a.z) / l) * 5, a.z + ((b.x - a.x) / l) * 5, 0); g.phys.stream(a.x, a.z, true); S = new Strecha(m, TR, s); S.t.v = S.t.vmax = 15; await m.wait(0.3); S.poloz(kde()); await m.wait(0.15); await m.fade(0, 0.5); };
  if (BOD.spoj < 4) {
    if (!S) await naVlak(BOD.spoj === 3 ? 2300 : 560, () => (BOD.spoj === 3 ? S.plos('cist').a + 0.8 : 0.9)); po ??= pole(m, 'polovica', p.pos.x, p.pos.z, 0); m.on('tick', () => { if (BOD.spoj < 4 && S.stav !== 'von') g.hour = 18.42 + 0.5 * clamp(S.t.s / 5600); });
    /* spadnutý hráč nesmie ostať uprostred poľa */ m.clean(() => { if (BOD.spoj < 4 && S && S.t.s > 700) { S.off(); p.warp(5996, 1949, 2.6); p.yaw = p.h.yaw; g.phys.stream(5996, 1949, true); } });
    const B = S.plos('krytyh', 1), C = S.plos('cist'), K = S.plos('krytyz'), bo: Supr = S.pridaj('polovica', po, Math.min(bq, K.a + 7.5), 0, { st: 'nic', hp: 6, mode: 'idle' }); po.set('idle'); /* reči za jazdy idú po jednej a strih na ne počká */ const Q: Veta[] = []; let rec = false; const hovor = (L: Veta[]) => { Q.push(...L); if (rec) return; rec = true; (async () => { while (Q.length) { const [w, s] = Q.shift()!; await m.say(w, s); } })().catch(() => {}).finally(() => { rec = false; }); };
    g.hud.blips.set('m:pol', { x: 0, z: 0, c: '#e8b01c', big: true, far: true, name: 'Pán Polovica', ref: () => (S.stav === 'von' ? null : [po.x, po.z]) }); m.clean(() => g.hud.blips.delete('m:pol')); S.gen = true;
    m.on('tick', (dt: number) => { if (bo.st !== 'nic' || bo.q >= K.a + 7.5 || S.stav === 'von' || BOD.spoj > 3) return; bo.q = Math.min(K.a + 7.5, bo.q + 3.7 * dt); bo.yaw = bo.q < K.a + 7.5 ? 0 : Math.PI; po.v = 3.7; });

    if (BOD.spoj < 3) {
      const eh = pole(m, 'edo', p.pos.x, p.pos.z, 0, 'cross'), ih = pole(m, 'ivo', p.pos.x, p.pos.z, 0, 'cross'), e = S.pridaj('edo', eh, B.a + 8.2, -0.42, { st: 'nic' }), i = S.pridaj('ivo', ih, B.a + 9.1, 0.45, { st: 'nic' }); S.max = B.b - 0.5; m.obj('Prejdi po strechách dopredu za *pánom Polovicom*'); g.hud.help('*[W]* ide dopredu, *[medzerník]* skočí cez medzeru, *[X]* čupne pod konárom. Drž sa *lávky v strede*.', '', 11);
      await m.until(() => S.stav === 'ide' && S.zem && S.q > B.a + 0.6);
      const y = S.y, na = { p: [B.a + 4.6, -1.25, y + 1.75] as V3, q: [B.a + 5.1, -1.15, y + 1.7] as V3, l: [e.q + 0.3, 0.02, y + 1.28] as V3, fov: 40 }, od = (): { p: V3; l: V3; fov: number } => ({ p: [e.q - 2.6, 0.95, y + 1.75], l: [S.q, S.w, y + 1.35], fov: 34 });
      await S.film([{ ...na, t: 4, say: [['edo', 'Dobrý večer, kontrola lístkov.'], ['ivo', 'Na streche platí príplatok.']] }, { ...od(), t: 2.4, say: [['dano', 'Vy ste predsa strážili dvor!']] }, { ...na, t: 4, say: [['edo', 'To len na polovičný úväzok. Na druhú polovicu sme sprievodcovia.'], ['ivo', 'Čiapku máme jednu. Dnes ju mám ja.']] }, { ...od(), t: 2, say: [['dano', 'Lístok nemám.']] }, { ...na, p: [e.q - 2.3, -0.9, y + 1.6], q: [e.q - 2.0, -0.8, y + 1.6], t: 3, say: [['edo', 'Tak to bude pol pokuty a pol facky.'], ['ivo', 'Od každého zvlášť.']] }]);
      for (const s of [e, i]) { s.h.set('idle'); s.st = 'caka'; s.vidi = 20; } S.riedko = 1.7; m.obj('Vybav *sprievodcov*. Majú len polovicu výdrže'); g.hud.help('Udieraj *ľavým tlačidlom myši*. Keď sa niektorý zaženie, čupni *[X]*.', '', 9);
      S.onKoniec = (s) => { s.w = s === e ? -0.82 : 0.82; s.yaw = s === e ? -Math.PI / 2 : Math.PI / 2; s.h.set('sed'); g.snd.play('thud', s.h.x, s.h.z, 0.8); }; await m.until(() => e.st === 'koniec' && i.st === 'koniec'); S.onKoniec = null; g.snd.ui('check'); BOD.spoj = 3; S.pady = 0; hovor([['edo', 'Mne skončil pracovný čas.'], ['ivo', 'Aj mne. Od pol siedmej máme voľno.']]);
    }

    /* ---------- repa letí ---------- */
    S.max = K.b - 0.5; S.riedko = 1.35; m.obj('Prebi sa k *pánovi Polovicovi*'); let hadze = false; await m.until(() => { if (!hadze && S.stav === 'ide' && S.q > C.a + 0.4) { hadze = true; bo.st = 'hadze'; bo.t = 1.1; g.hud.help('Červený kruh ukazuje, kam *repa* dopadne. Uhni alebo bež ďalej.', '', 9); hovor([['polovica', 'Stojte tam, lebo vám jednu hod…'], ['dano', 'Hodíte. To som si už všimol!'], ['polovica', 'Fotku nedám! Ani polov…'], ['dano', 'Prvú polovicu už mám!']]); } if (S.q > K.a - 4) Q.length = 0; return S.stav === 'ide' && S.zem && S.q > K.a + 0.7 && !rec; });

    /* ---------- súboj s polovicou dáždnika ---------- */
    bo.st = 'nic'; po.set('idle'); const da = polDazdnik(); let maD = false; nesie(m, po, da, (h, o) => { if (maD) palica(h, o, 1); else o.visible = false; }); { const y = S.y, D = K.a + 6.6, a = { l: [D + 0.1, 0, y + 1.4] as V3, p: [D - 2.5, -0.85, y + 1.65] as V3, q: [D - 2.2, -0.75, y + 1.62] as V3, fov: 36 }, b = (): { p: V3; l: V3; fov: number } => ({ p: [S.q + 2.5, 0.8, y + 1.7], l: [S.q, S.w, y + 1.4], fov: 34 }); bo.q = D; bo.w = 0; bo.yaw = Math.PI;
      await S.film([{ ...a, t: 3, say: [['polovica', 'Dobre. Tak si to vybavíme. Raz a navžd…']] }, { ...b(), t: 3, say: [['dano', 'Chcem len druhú polovicu tej fotky.']] }, { ...a, p: [D - 1.9, 0.7, y + 1.62], q: [D - 1.75, 0.65, y + 1.6], t: 3, say: [['polovica', 'Všetci chcete celé! A mne kto kedy dal cel…']] }, { ...b(), t: 2.4, f: () => { maD = true; g.snd.play('swing', po.x, po.z, 1); }, say: [['dano', 'Čo to máte v ruke?']] }, { ...a, p: [D - 3.4, -1.0, y + 1.5], q: [D - 3.1, -0.9, y + 1.5], t: 3.4, say: [['polovica', 'Dáždnik po otcovi. Druhú polovicu má br…']] }]); }
    Object.assign(bo, { sef: true, hp: 6, max: 6, st: 'caka', t: 0, vidi: 20, rany: 0, dy: 0 }); po.set('idle'); S.riedko = 1.8; m.obj('Zlož *pána Polovicu*. Udri, keď sa zadýcha'); g.hud.help('Vysoký švih *podlez* [X], nízky *preskoč* [medzerník]. Udieraj, keď sa *zadýcha*.', '', 11);
    S.onZasah = (s) => { if (s !== bo) return; if (s.hp === 3) { S.krik(s, ['Pol života preč! Teraz som vo svojej kož…']); S.prekazka('pas', S.t.s + 250); } }; await m.until(() => { m.bar('Pán Polovica', bo.st === 'koniec' ? -1 : (0.5 * bo.hp) / bo.max); return bo.st === 'koniec' && S.stav === 'ide' && S.zem; }); S.onZasah = null; m.bar('Rovnováha', -1); m.obj('');

    /* ---------- brzdíme ---------- */
    { const E = K.b, y = K.top(0) + 0.12, qr = S.D - S.t.u[1].o; let le = -1, dop = false; const zak = (q: number) => { const v = S.top(q, 0); return v > 0 ? v : 3.92; }, dopad = () => { if (dop) return; dop = true; le = 1; bo.q = qr - 2.2; bo.w = -0.1; bo.dy = 2.78 - 3.92; po.pitch = 0; maD = false; po.set('hands'); const a = W(bo.q, 0, 3.6); g.snd.play('body', a[0], a[2], 1.2); g.snd.play('pot', a[0], a[2], 1); g.fx.bits(26, a[0], a[1], a[2], 7, 0xffffff, 3, 0.16, 1.2); };
      m.on('tick', (dt: number) => { if (le < 0 || dop) return; le += dt / 0.95; if (le >= 1) { dopad(); return; } bo.q = lerp(E - 0.7, qr - 2.2, le); bo.dy = lerp(y, 2.9, le) + Math.sin(le * Math.PI) * 1.1 - zak(bo.q); po.pitch = -le * Math.PI * 2; });
      await S.film([{ p: [E - 3.3, -1.0, y + 1.7], q: [E - 3.0, -0.9, y + 1.65], l: [E - 0.7, 0, y + 1.3], t: 3.2, fov: 40, f: () => { bo.q = E - 0.7; bo.w = 0; bo.dy = 0; bo.yaw = Math.PI; po.roll = 0; po.set('lean'); S.q = E - 3.6; S.w = 0.3; S.fyaw = 0; }, say: [['polovica', 'Dobre, dobre! Dohodneme sa na polov…']] }, { p: [E - 1.1, 0.85, y + 1.7], l: [E - 3.6, 0.3, y + 1.4], t: 3, fov: 34, say: [['dano', 'Pán Polovica, držte sa niečoho. Brzdíme.']] }, { p: [E - 2.4, 0.6, y + 1.6], q: [E - 2.2, 0.55, y + 1.6], l: [E - 0.7, 0, y + 1.45], t: 2.8, fov: 36, f: () => { po.set('cross'); }, say: [['polovica', 'Mne nikto nebude hovoriť, čoho sa mám drž…']] },
        { p: [E + 2.4, -6.4, y + 1.4], q: [E + 3.6, -6.0, y + 1.0], l: [E - 0.4, 0, y + 0.8], m: [qr - 2, 0, y - 0.2], t: 2.3, fov: 50, f: () => { le = 0; po.set('hands'); S.t.vmax = 0; S.t.v = Math.min(S.t.v, 8); const h = W(S.D, 0, 0); g.snd.play('pisk', h[0], h[2], 1.6); g.snd.play('trubka', h[0], h[2], 1); p.h.set('cower'); for (const u of S.t.u) for (const e of [-1, 1]) g.fx.sparks(u.m.position.x + e * 0.7, 0.4, u.m.position.z, 10, 3); } }, { p: [qr - 4.6, -1.2, 5.7], q: [qr - 4.3, -1.1, 5.6], l: [qr - 2.2, 0, 3.9], t: 3, fov: 42, f: () => { dopad(); p.h.set('idle'); }, say: [['polovica', 'Som v repe! Po pás! Teda do pol pás…']] }, { p: [E + 0.9, 0.7, y + 1.3], l: [E - 0.9, 0.2, y + 1.45], t: 3, fov: 38, f: () => { S.q = E - 0.9; S.w = 0.2; }, say: [['dano', 'Do pol pása. Ako inak.'], ['dano', 'A fotka ostala tu hore. Druhá polovica je moja.']] }], true); }
    BOD.spoj = 4;
  }

  /* ------------------------------------------------------------------ návestidlo pred Gáňou ------------------------------------------------------------------ */
  if (BOD.spoj < 5) {
    await m.fade(1, 0.5); S?.off(); g.hud.blips.delete('m:pol'); { const a = g.trains.at(TR, NAVEST - 40); p.warp(a.x - 6, a.z, 0); g.phys.stream(a.x, a.z, true); } if (p.car) p.leave(true); g.freeze = false; g.hud.cine(false); g.hour = 18.75; wx('jasno'); S = new Strecha(m, TR, NAVEST); await m.wait(0.3);
    const qr = S.D - S.t.u[1].o, H2 = (q: number, w: number): P2 => { const a = W(q, w, 0); return [a[0], a[2]]; }, G3 = (q: number, w: number, y: number): V3 => { const [x, z] = H2(q, w); return Y(x, z, y); }, ny = S.yaw(qr); po ??= pole(m, 'polovica', p.pos.x, p.pos.z, 0); po.pitch = po.roll = 0; po.naVlaku = true;
    { const [x, z] = H2(qr + 5.6, -3.6); p.warp(x, z, ny - Math.PI / 2); p.yaw = p.h.yaw; } const kl = actor(m, 'klapka', ...H2(qr - 30, -24), ny), ed = pole(m, 'edo', ...H2(qr - 9.5, -7.2), ny - 1.9, 'sed'), iv = pole(m, 'ivo', ...H2(qr - 11, -6.4), ny - 2.6, 'sed'); ed.naVlaku = iv.naVlaku = true; ed.y = town.height(ed.x, ed.z); iv.y = town.height(iv.x, iv.z); ed.pitch = iv.pitch = ed.roll = iv.roll = 0;
    let kk = 0, vonku = true; const T = plachta(S.t); let st = stitok(S.t, 0); m.clean(() => { T.off(); st(); po.naVlaku = false; }); m.on('tick', (dt: number) => { const a = W(qr + 0.4, -0.45, 2.78); po.x = a[0]; po.y = a[1]; po.z = a[2]; po.v = 0; if (!g.freeze || po.mode !== 'talk') po.yaw = S.yaw(qr) + Math.PI / 2; po.visible = vonku && kk < 0.42; if (kk > 0.5) T.tik(dt); }); po.set('hands'); const vz = new Vyzva(m);
    await m.fade(0, 0.6);
    await m.cut([{ p: G3(qr + 17, -13, 3.4), q: G3(qr + 13, -11, 3.0), l: G3(qr - 1, 0, 2.6), t: 4.4, fov: 46, say: [['dano', 'Červená pred Gáňou. Akurát čas na papierovanie.']] }, { p: G3(qr + 1.8, -4.4, 4.7), q: G3(qr + 1.5, -4.0, 4.6), l: W(qr + 0.4, -0.45, 4.15), t: 3.4, fov: 40, say: [['polovica', 'Vytiahni ma! Dám ti polovicu všetkéh…']] }, { p: G3(qr + 4.6, -2.3, 1.75), l: [p.pos.x, p.pos.y + 1.5, p.pos.z], t: 2.6, fov: 38, say: [['dano', 'Ďakujem. Radšej celý pokoj.']] }]);

    /* ---------- plachta ---------- */
    { const [x, z] = H2(qr + 5.9, -2.35); m.obj('Zatiahni *plachtu* nad repou'); m.goal(x, z, 0.9, 1.6, 'Kľuka plachty'); let robi = false; const kluka = async () => { if (robi) return; robi = true; m.nogoal(); p.warp(x, z, ny - Math.PI / 2); p.yaw = p.h.yaw; p.lock = true; { const a = G3(qr + 12.6, -8.6, 4.5), b = G3(qr + 3.0, -1.5, 2.15); p.cine = () => { const c = g.cam; c.position.set(...a); c.fov = 46; c.up.set(0, 1, 0); c.updateProjectionMatrix(); c.lookAt(...b); c.updateMatrixWorld(); g.gfx.fx.blur = 0; }; } const von = () => { if (vonku) p.cine = null; p.lock = false; m.bar('Plachta', -1); if (p.h.mode === 'work') p.h.set('idle'); }; m.clean(von); let zv = 0, r1 = false; await m.until((dt) => { const d = drzi(); if (d && p.h.mode !== 'work') p.h.set('work'); if (!d && p.h.mode === 'work') p.h.set('idle'); vz.ukaz('TOČ KĽUKOU!' + (TCH ? '' : ' [E]'), 0.12, d ? 0.35 : 1); if (d) { kk = Math.min(1, kk + dt / 7.5); T.set(kk); if ((zv -= dt) < 0) { zv = 0.34; g.snd.play('cvak', x, z, 0.7); } if (!r1) { r1 = true; chat(m, [['polovica', 'Čo to robíš? Veď tu bude tm…'], ['dano', 'Len pološero. Vodu máš, deku máš, aj pol rožka.'], ['polovica', 'Prečo len polovicu?!']], 0.2); } } m.bar('Plachta', kk); return kk >= 1; }).finally(von); vonku = false; };
      const K = ukon(m, 'Točiť kľukou', 1.7, () => !robi && !g.freeze, () => { void kluka().catch(() => {}); }); K.x = x; K.z = z; await m.until(() => kk >= 1); g.snd.play('thud', x, z, 0.7); g.snd.ui('check'); vz.zhasni(); }

    /* ---------- štítok ---------- */
    { const [x, z] = H2(qr - 4.1, -2.5); let hot = false, robi = false; m.obj('Prepíš *štítok* na vozni'); m.goal(x, z, 0.9, 1.6, 'Štítok'); const K = ukon(m, 'Prepísať štítok', 1.7, () => !robi && !g.freeze, async () => { robi = true; m.nogoal(); p.warp(x, z, ny - Math.PI / 2); p.yaw = p.h.yaw; try { await robota(m, 'Prepisuješ štítok', 2.6, { mode: 'work', snd: 'click', yaw: ny - Math.PI / 2 }); st(); st = stitok(S.t, 1); hot = true; } catch { /* misia skončila */ } }); K.x = x; K.z = z; await m.until(() => hot); m.obj(''); }
    const cakaj = chod(m, kl, [H2(qr - 12, -12), H2(qr - 2.6, -5.6)], 3.4), rus = pole(m, 'masinfira', ...H2(qr + 9.6, -3.2), ny + Math.PI);
    await m.cut([{ p: G3(qr - 4.5, -4.6, 2.2), q: G3(qr - 4.3, -3.7, 2.25), l: W(qr - 4.1, -1.5, 2.3), t: 4.2, fov: 38, say: [['dano', 'Čierna nad Tisou. Ďalej to už po Slovensku nejde.']] }, { p: G3(qr + 7.2, -4.4, 1.8), q: G3(qr + 7.5, -4.2, 1.75), l: [rus.x, rus.y + 1.5, rus.z], t: 3, fov: 38, f: () => { const [x, z] = H2(qr + 4.6, -3.4); p.warp(x, z, ny); }, say: [['masinfira', 'Hej! Čo mi tam píšete?']] }, { p: G3(qr + 7.6, -2.5, 1.8), l: G3(qr + 4.6, -3.4, 1.5), t: 3, fov: 36, say: [['dano', 'Zmena trasy. Táto repa ide na druhý koniec republiky.']] }, { p: G3(qr + 7.2, -4.4, 1.8), l: [rus.x, rus.y + 1.5, rus.z], t: 3, fov: 36, say: [['masinfira', 'Cez celé Slovensko? S jedným vozňom repy?']] }, { p: G3(qr + 7.6, -2.5, 1.8), l: G3(qr + 4.6, -3.4, 1.5), t: 2.6, fov: 36, say: [['dano', 'Náhradná nákladná doprava.']] }, { p: G3(qr + 7.2, -4.4, 1.8), l: [rus.x, rus.y + 1.5, rus.z], t: 3, fov: 36, say: [['masinfira', 'Aha. Tak to hej. Tomu nerozumie nikto.']] }], { keep: true });
    cakaj(); { const [x, z] = H2(qr - 0.6, -5.4), [a, b] = H2(qr + 1.7, -4.7); kl.x = x; kl.z = z; kl.y = town.height(x, z); kl.set('idle'); p.warp(a, b, Math.atan2(x - a, z - b)); kl.yaw = Math.atan2(a - x, b - z); rus.visible = false; }
    await conv(m, [['klapka', 'Strih! Nádhera! Bitka na vlaku, a bez jediného kaskadéra!'], ['dano', 'Pán režisér, to nebol film.'], ['klapka', 'Presne! Vôbec to nepôsobilo ako film! To je dnes vzácne!'], ['dano', 'Máte to natočené?'], ['klapka', 'Polovicu. Potom došla baterka.']], { keep: true, turn: false });
    await m.cut([{ p: G3(qr - 16.5, -10.2, 1.7), q: G3(qr - 17.5, -10.8, 2.7), l: G3(qr + 4, -2.6, 1.9), m: G3(qr + 16, -2.2, 2.2), t: 9, fov: 48, f: () => { S.t.vmax = 13; const h = W(S.D, 0, 0); g.snd.play('trubka', h[0], h[2], 1.8); ed.yaw = iv.yaw = ny; }, say: [['polovica', 'Haló! Kam to ideme? Ja vystupujem v polov…'], ['ivo', 'Mávaj mu, Edo.'], ['edo', 'Mám mávať jednou rukou, alebo oboma?']] }], { keep: true });

    await m.fade(1, 0.6); S.off(); T.off(); BOD.spoj = 5;
  }
  /* ------------------------------------------------------------------ celá fotka a pol pohľadnice ------------------------------------------------------------------ */
  await m.fade(1, 0.3); m.free(); g.hour = 10.4; wx('jasno'); rekvizita(m, sebastian(), 6284.9, 1489.1, 0.4 + 0.15); const ni = actor(m, 'nika', 6282.6, 1492.9, 0), ar = actor(m, 'aranka', 6280.2, 1490.4, 0); p.warp(6281.0, 1492.4, 0); { const c: P2 = [6281.9, 1491.2]; for (const h of [ni, ar]) h.yaw = Math.atan2(c[0] - h.x, c[1] - h.z); } g.phys.stream(6281, 1492.4, true); await m.wait(0.5); void g.hud.fade(0, 0.7);
  await conv(m, [['nika', 'Tak ukáž tú druhú polovicu. Nech vieme, čo na nás mal.'], ['dano', 'Nech sa páči. Teraz je fotka konečne celá.']], { keep: true }); const fo = ukazFoto(m, null, 1, true); g.snd.ui('sms');
  await conv(m, [['nika', 'Veď to je palec.'], ['dano', 'Celý čas nás vydieral palcom?'], ['aranka', 'Aspoň že bol jeho. Ukradol by aj ten.']], { keep: true, turn: false }); fo.off();
  await conv(m, [['aranka', 'Ostatné polovice som rozniesla. Pizzár plakal, riaditeľ svoju hneď umyl a Protein povedal, že Protein ďakuje.'], ['nika', 'A čo Polka?'], ['dano', 'Býva u Ďuriho. Zjedla mu polovicu gauča.']], { keep: true, turn: false });
  await m.cut([{ p: Y(6286.6, 1492.2, 1.45), q: Y(6286.2, 1491.6, 1.35), l: Y(6284.5, 1488.9, 1.15), t: 4.6, fov: 44, say: [['dano', 'A Sebastián má hlavu späť. Ďuri ju lepil dvakrát, prvýkrát pozeral dozadu.']] }], { keep: true });
  await m.fade(1, 0.6); g.hour = 9.3; await m.wait(0.5); void g.hud.fade(0, 0.7); g.hud.big('O DVA TÝŽDNE', '', 'name', 2.6); await conv(m, [['aranka', 'Dano, prišla ti pohľadnica. Teda polovica.']], { keep: true, turn: false }); const ph = polpohladnica(m); g.snd.ui('sms');
  await conv(m, [['dano', '„Vážený pán vodič, mám sa tu polov… Penzia je len pol…“'], ['nika', 'Takže dorazil až na konečnú.'], ['aranka', 'Vidíš, synček. Konečne niečo dotiahol do konca.']], { turn: false }); ph.off();
} };
