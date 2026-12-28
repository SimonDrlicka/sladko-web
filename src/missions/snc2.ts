import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { randomLook, type Human, type Mode } from '../actors/human';
import { GR, ig } from '../phys/phys';
import { Driver, Tape } from '../veh/traffic';
import type { Car } from '../veh/vehicle';
import type { Act, Mission, Run, Shot } from './core';
import { actor, chauffeur, tour } from './ai';
import { BOD } from './gal';
import { postav } from './galset';
import { chat, conv, scene, shoot, stand } from './scene';
import { ukon } from './story3';
import { SN, VL, smer } from './snc';
import { klas, kosik, lietajuce, nesie, predBruchom, vreceP } from './sncset';
import { Vlacik } from './vlacik';
import { clamp, hypot2 } from '../core/util';

/** Senec II: výletný vláčik ide za dodávkou s peniazmi. */
type P2 = [number, number]; type P3 = [number, number, number];
const P = () => g.player, R = Math.random, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
const daj = (h: Human, x: number, z: number, yaw: number, md: Mode = 'idle') => { h.x = x; h.z = z; h.y = town.height(x, z); h.yaw = yaw; if (h.ai) { h.ai.kind = 'npc'; h.ai.home = [x, z, yaw]; h.ai.mode = md; } h.v = 0; h.set(md); };
const trasa = (a: P2, b: P2) => Tape.route(town.route(a[0], a[1], b[0], b[1])!);

/** kamera z voľnej strany vozidla */
const bok = (c: Car, d: number, y = 2.3): P3 => { const M = ig(0xffff, GR.ST); let b: P3 = [0, 0, 0], bt = -1; for (const e of [1, -1]) { const q = c.world(e * d, y, 1.2), dx = q.x - c.pos.x, dz = q.z - c.pos.z, l = hypot2(dx, dz), h = g.phys.cast(c.pos.x, c.pos.y + y, c.pos.z, dx / l, 0, dz / l, l + 0.6, M), t = h ? h.t : 99; if (t > bt) { bt = t; const k = Math.min(1, (t - 0.5) / l); b = [c.pos.x + dx * k, c.pos.y + y, c.pos.z + dz * k]; } } return b; };
/** zastávky dodávky: kde stojí a ktorými dverami nosia vrecia */
const ST: { meno: string; x: number; z: number; dv: P2; cap: string }[] = [
  { meno: 'Delfín', x: -16838, z: -1901.5, dv: [-16836.5, -1896.6], cap: 'Delfín: 20 izieb, 40 vriec' },
  { meno: 'Úpal', x: -16512, z: -1988, dv: [-16510.6, -1982.8], cap: 'Úpal: bielizeň, ktorá šuští' },
  { meno: 'Záplata', x: -16132.5, z: -2047, dv: [-16130.8, -2037.4], cap: 'Záplata: od apríla zatvorená' },
];
const ZAC: P2 = [-17476, -1520], /** hotel, kde má inšpektorka dovolenku */ KON: P2 = [-15797, -1627.5];
/** čo povie Dano do mikrofónu a čo mu na to povedia vzadu: [x, z, výklad, kto, odpoveď] */
const VYK: [number, number, string, string, string][] = [
  [-17330, -1815, 'Vpravo máme amfiteáter. V lete sa v ňom spieva. V zime sa v ňom spomína, ako sa spievalo.', 'Turistka', 'A záchody sú kde? Na tie by som si spomenula aj ja.'],
  [-17070, -1862, 'Jazerá vznikli z jám po štrku. Od roku tisícosemstoštyridsaťpäť sa z neho stavala železnica.', 'Turista', 'Takže sa celý týždeň kúpeme v bagrovisku?'],
  [-16690, -1945, 'Senec má vyše dvetisíc hodín slnka ročne. Tieň sa účtuje zvlášť.', 'Turistka', 'My sme včera zaplatili aj za mrak!'],
  [-16330, -2031, 'Vľavo hotel, vpravo hotel. A pred nami dodávka. Tú si odfoťte, prosím, tá je historická.', 'Turista', 'Moja žena už má štyridsať fotiek jej zadku. Teda dodávky.'],
];
const HLASKY = ['Páľ do nich!', 'Do okna! Do okna!', 'Ešte jednu! So soľou!', 'Toto v Chorvátsku nemali!', 'Zásah! Dušan, videl si ten zásah?', 'Zľava! Zľava! Druhá zľava!'];

const dodavka: Mission = { id: 'dodavka', name: 'S odstupom', sub: 'Okruh s výkladom a s mafiou', ico: 'D', npc: 'berta', req: ['skuter'], rew: 350, run: async (m) => {
  const p = P(); if (!m.retry) BOD.dodavka = 0; let hotova = false;
  if (!m.retry) {
    const ku = actor(m, 'kukurica', -16960.8, -1303.2, 0, 'predaj'); const kO = nesie(m, ku, kosik(), (h, o) => predBruchom(h, o)); daj(ku, -16960.8, -1303.2, smer([-16960.8, -1303.2], [p.h.x, p.h.z]), 'predaj');
    await conv(m, [['berta', 'Chlapče, počítala som ich dodávky. Do hotela Delfín vozia každé ráno štyridsať vriec bielizne.'], ['dano', 'Tak majú veľa hostí.'], ['berta', 'Majú dvadsať izieb. A v novembri zatvorené. Vozili aj v novembri.'], ['dano', 'Treba ísť za nimi. Ale tak, aby si ma nikto nevšimol.'], ['berta', 'Čo prejde okolo jazier šesťkrát denne a každý sa radšej pozrie inam?'], ['kukurica', 'VÝLETNÝ VLÁČIK! Pardon. Výletný vláčik.'], ['dano', 'Mám sledovať mafiu na kolotoči?'], ['kukurica', 'Švagor má dnes voľno. Ešte o tom nevie. Len pozor, vzadu sedia turisti.'], ['berta', 'Zaplatili si okruh s výkladom. Tak im cestou niečo vykladaj. A všetko nafoťte!'], ['berta', 'Fotky potom zanes inšpektorke Bločkovej z finančnej kontroly. Má dovolenku v hoteli Kamarátstvo a kontroluje aj švédske stoly.'], ['kukurica', 'A tu máš na cestu kukuricu. Dá sa jesť. A dá sa aj hádzať.']]); kO();
  }
  /* ---------- vláčik, turisti a dodávka ---------- */
  const T1 = BOD.dodavka < 1 ? trasa(ZAC, [ST[0].x, ST[0].z]) : trasa([ST[1].x, ST[1].z], [ST[2].x, ST[2].z]); let L!: Car, Z!: Vlacik, V!: Car, dT!: Driver; let ko!: Human, ze!: Human;
  const usad = (c: Car, s: number, T: Tape) => { const q = T.at(s); c.teleport(q.x, q.z, Math.atan2(q.tx, q.tz)); };
  await scene(m, () => {
    if (p.car) p.leave(true); const s0 = BOD.dodavka < 1 ? 14 : Math.max(4, T1.L - 30), q = T1.at(s0), yaw = Math.atan2(q.tx, q.tz); L = m.car('vlacik', q.x, q.z, yaw, { keep: true, dirt: 0.05, blip: 'Vláčik Slniečko', vital: 'Z vláčika ostal komín. Turisti si ho odniesli ako suvenír.' }); g.traffic.vip.add(L); m.clean(() => g.traffic.vip.delete(L)); p.warp(q.x + 2, q.z, yaw); p.enter(L, true); p.yaw = yaw;
    Z = new Vlacik(L, 2); m.clean(() => { if (!hotova) { Z.off(); if (p.car === L) p.leave(true); if (g.fleet.cars.has(L)) L.dispose(); } else for (const k of Z.cest) if (k.h.car) { k.h.car = null; k.h.mount = null; } });
    for (let i = 0; i < 10; i++) { const w = i === 1 ? 'Turista' : i === 0 ? 'Turistka' : 'tur' + i, zena = i % 2 === 0; let l = randomLook(4100 + i * 13, 'plaz'); for (let k = 1; k < 40 && l.female !== zena; k++) l = randomLook(4100 + i * 13 + k * 101, 'plaz'); const h = m.npc(w, i ? (i === 1 ? 'Turista' : 'Cestujúci') : 'Turistka', l.look, q.x, q.z, yaw, 'sit', { mute: true, female: zena, old: i > 6, voice: (i % 5) / 5 }); Z.posad(h, i < 5 ? i : i + 1); }
    const v = BOD.dodavka < 1 ? T1.at(52) : T1.at(T1.L); V = m.car('bielapena', v.x, v.z, Math.atan2(v.tx, v.tz), { dirt: 0.04, blip: 'Dodávka BIELA PENA' }); chauffeur(V); g.traffic.vip.add(V); m.clean(() => g.traffic.vip.delete(V)); dT = new Driver(V); dT.latA = 3; dT.tape = T1; dT.s = BOD.dodavka < 1 ? 52 : T1.L; dT.done = BOD.dodavka >= 1;
    ko = actor(m, 'kolik', v.x, v.z, 0); ze = actor(m, 'zehlicka', v.x, v.z, 0); ko.visible = ze.visible = false; usad(V, dT.s, T1);
  });
  m.on('tick', (dt: number) => Z.tik(dt)); const poved = (i: number, s: string) => { const k = Z.cest[i % Z.cest.length]; g.peds.say(k.h, s, true); };
  /* spokojnosť turistov: zákruty, brzdenie a nárazy */
  let spok = 0.75, v0 = 0, y0 = L.yaw, hp0 = L.hp, stazn = 4, meraj = true, sledC = 0, von = 0; m.on('tick', (dt: number) => {
    if (g.freeze || !meraj || dt <= 0) return; const v = L.speed, yr = Math.abs(Math.atan2(Math.sin(L.yaw - y0), Math.cos(L.yaw - y0))) / dt, lat = yr * Math.abs(v), br = (Math.abs(v0) - Math.abs(v)) / dt; v0 = v; y0 = L.yaw; stazn -= dt; let u = 0; if (lat > 5.4) u += (lat - 5.4) * 0.035 * dt; if (br > 8.5) u += (br - 8.5) * 0.02 * dt; if (L.hp < hp0 - 0.5) { u += Math.min(0.16, (hp0 - L.hp) * 0.012); hp0 = L.hp; } hp0 = Math.min(hp0, L.hp); if (u) { spok -= u; if (stazn < 0 && u > 0.002) { stazn = 5; poved(Math.floor(R() * 10), ['Pomaly! Mám nové zuby!', 'Kto vám dal vodičák? Cukráreň?', 'Moja zmrzlina!', 'Toto v letáku nebolo!', 'Držte ma! Aj vás držím!'][Math.floor(R() * 5)]); } } spok = clamp(spok + dt * 0.004, -1, 1); m.bar('Nálada turistov', clamp(spok)); if (spok <= 0) m.abort('Turisti vystúpili. Peniaze chcú späť v eurách aj v nervoch.');
    if (p.car !== L && p.st !== 'in') { von += dt; if (von > 1) m.bar('Turisti čakajú', clamp(1 - von / 20)); if (von > 20) m.abort('Turisti odišli bez teba. Vláčik šoféruje Turistka. Vraj lepšie.'); } else if (von) { von = 0; m.bar('Turisti čakajú', -1); }
  });
  /* dodávka sa drží na dohľad, kým hráč nezaostane */
  let ide = false; m.on('tick', (dt: number) => { if (!V || !g.fleet.cars.has(V)) return; if (!ide || g.freeze) { V.ctl.thr = 0; V.ctl.brk = 1; return; } const d = near(V.pos.x, V.pos.z); if (!dT.done) { dT.max = clamp(11 + (34 - d) * 0.14, 5, 12.5); dT.follow(dt, dT.idle > 1.6 ? 99 : dT.pass(dt), 5); if (d > 150) { sledC += dt; m.bar('Dodávka mizne', clamp(1 - sledC / 14)); if (sledC > 14) m.abort('Dodávka ti ušla. Turisti si aspoň odfotili prach.'); } else if (sledC) { sledC = 0; m.bar('Dodávka mizne', -1); } } else { V.ctl.thr = 0; V.ctl.brk = 1; } });
  /* výklad do mikrofónu */
  const mam = new Set<number>(); VYK.forEach((k, i) => { const a: Act = ukon(m, 'Mikrofón: výklad', 30, () => p.car === L && !mam.has(i) && ide, () => { mam.add(i); spok = Math.min(1, spok + 0.18); chat(m, [['dano', k[2]], [k[3], k[4]]]); }, true); a.x = k[0]; a.z = k[1]; });

  if (BOD.dodavka < 1) {
    g.hud.help('*[W] [S]* plyn a brzda, *[H]* píšťala. Vláčik je dlhý, zákruty jazdi *zoširoka*. Turisti neznášajú prudké brzdenie.', '', 12); ide = true; m.obj('Choď za dodávkou *BIELA PENA*'); g.hud.guide([ST[0].x, ST[0].z]);
    chat(m, [['dano', 'Vážení, vitajte vo vláčiku Slniečko. Pásy nemáme. Máme držadlá a vieru.'], ['Turistka', 'A stihneme obed?'], ['dano', 'Závisí od mafie. Teda od premávky.']], 1.2); let tip = false; m.on('tick', () => { if (!tip && near(VYK[0][0], VYK[0][1]) < 42) { tip = true; g.hud.help('Pri zaujímavostiach stlač *[E]* a povedz niečo do mikrofónu. Turistom stúpne nálada.', '', 9); } });
    for (let i = 0; i < 3; i++) {
      const s = ST[i]; if (i) { dT.tape = trasa([V.pos.x, V.pos.z], [s.x, s.z]); dT.s = 0; dT.done = false; dT.idle = 0; ko.visible = ze.visible = false; ide = true; m.obj('Choď za dodávkou *BIELA PENA*'); g.hud.guide([s.x, s.z]); }
      const T = dT.tape!, zq = T.at(Math.max(2, T.L - 19)); await m.until(() => dT.done || near(zq.x, zq.z) < 60); m.goal(zq.x, zq.z, 3.4, 1.4, 'Zastávka'); m.obj(`Zastav na *zastávke* pri hoteli ${s.meno}, nech turisti dobre vidia`); await m.until(() => (dT.done || hypot2(V.pos.x - T.at(T.L).x, V.pos.z - T.at(T.L).z) < 5) && p.car === L && near(zq.x, zq.z) < 5.5 && Math.abs(L.speed) < 0.7); m.nogoal(); m.obj(''); ide = false; await hotel(i);
    }
    BOD.dodavka = 1;
  } else { ide = false; ko.visible = ze.visible = false; }

  /** pri hoteli: Kolík a Žehlička nosia vrecia, turisti fotia */
  async function hotel(i: number) {
    const s = ST[i], z = V.world(0, 0, -3.5), r: P2 = [z.x, z.z], K = [vreceP(), vreceP(i === 1)], off = K.map((o, k) => nesie(m, k ? ze : ko, o, (h, q) => { q.position.set(h.x + Math.sin(h.yaw) * 0.34, h.y + 0.72, h.z + Math.cos(h.yaw) * 0.34); q.rotation.y = h.yaw; q.visible = h.visible; })), kopa: (() => void)[] = []; for (let k = 0; k < 5 + i * 2; k++) kopa.push(postav(vreceP(k % 2 === 0), s.dv[0] + (k % 3 - 1) * 0.62, s.dv[1] + Math.floor(k / 3) * 0.6 * Math.sign(r[1] - s.dv[1]) * -0.4, k, town.height(...s.dv) + (k > 5 ? 0.5 : 0)));
    const yd = smer(r, s.dv); daj(ko, r[0] + (s.dv[0] - r[0]) * 0.35, r[1] + (s.dv[1] - r[1]) * 0.35, yd); daj(ze, r[0] + 0.5 * Math.cos(yd), r[1] - 0.5 * Math.sin(yd), yd + Math.PI); ko.visible = ze.visible = true; let chod = true; const cie = [1, 0]; m.on('tick', (dt: number) => { if (!chod) return; [ko, ze].forEach((h, k) => { const c = cie[k] ? s.dv : r, d = g.peds.move(h, c[0], c[1], 1.5, dt, false); if (h.ai) h.ai.home = [h.x, h.z, h.yaw]; if (d < 0.7) cie[k] = 1 - cie[k]; }); });
    /* kamera: z boku cesty, mierne zhora, aby bolo vidno dodávku, dvere aj vláčik */
    const mx = (r[0] + s.dv[0]) / 2, mz = (r[1] + s.dv[1]) / 2, a = Math.atan2(L.pos.x - mx, L.pos.z - mz), hl = Z.hlava(1), W = Z.V[0].pos; const ocami: P3 = [hl.x + (mx - hl.x) * 0.12, hl.y + 1.1, hl.z + (mz - hl.z) * 0.12], ciel: P3 = [mx, 0.9 + town.height(mx, mz), mz];
    const zab: Shot = { p: [mx + Math.sin(a + 0.55) * 7.5, 2.3, mz + Math.cos(a + 0.55) * 7.5], q: [mx + Math.sin(a + 0.4) * 6.6, 2.1, mz + Math.cos(a + 0.4) * 6.6], l: ciel, t: 7, fov: 50, ease: false }, lud: Shot = { p: bok(Z.V[0], 5.8), q: bok(Z.V[0], 5.2), l: [W.x, W.y + 1.5, W.z], t: 5, fov: 46, ease: false }, FO = clamp(2 * Math.atan(3.4 / hypot2(hl.x - mx, hl.z - mz)) * 57.3, 9, 44);
    if (i === 0) await m.cut([{ ...zab, say: [['kolik', 'Tridsaťosem. Tridsaťdeväť. Štyridsať vriec pre dvadsať izieb.'], ['zehlicka', 'Hostia veľa slintajú. Nos a nepočítaj nahlas.']] }, { ...lud, say: [['Turistka', 'Toto je tá pamiatka? To sú chlapi s vrecami.'], ['dano', 'Ľudová tradícia. Volá sa Nosenie bielizne. Foťte, prosím, všetci naraz!']] }]);
    if (i === 1) await m.cut([{ ...zab, say: [['kolik', 'Au! Pretrhlo sa mi vrece!']], f: () => { lietajuce(ko.x, 1.2, ko.z, 40, 3); g.snd.play('move', ko.x, ko.z, 1); m.on('tick', () => { if (chod && R() < 0.12) lietajuce(ko.x, 0.6, ko.z, 1, 1.6); }); } }, { ...lud, say: [['Turista', 'Z tých plachiet padajú päťdesiatky!'], ['Turistka', 'Aj ja chcem takú izbu! Dušan, prečo my nemáme takú izbu?']] }]);
    if (i === 2) {
      chod = false; await shoot(ocami, ciel, s.cap, 0, FO); const Q = V.world(1.3, 0, -4.4); daj(ko, Q.x, Q.z, smer([Q.x, Q.z], [L.pos.x, L.pos.z])); daj(ze, Q.x + 1.2, Q.z + 0.8, smer([Q.x + 1.2, Q.z + 0.8], [L.pos.x, L.pos.z])); const kx = (ko.x + ze.x) / 2, kz = (ko.z + ze.z) / 2, b = Math.atan2(L.pos.x - kx, L.pos.z - kz); off.forEach((f) => f());
      await m.cut([{ p: [kx + Math.sin(b + 0.3) * 3.2, 1.8, kz + Math.cos(b + 0.3) * 3.2], q: [kx + Math.sin(b + 0.2) * 2.7, 1.75, kz + Math.cos(b + 0.2) * 2.7], l: [kx, 1.5, kz], t: 14, fov: 44, say: [['zehlicka', 'Kolík, nezdá sa ti, že nás ten vláčik sleduje?'], ['kolik', 'Vláčik? To je náhoda. Videl som ho pri Delfíne. Aj pri Úpale. Aj… počkaj.'], ['zehlicka', 'Za volantom je ten bločkár!']] }, { ...lud, say: [['Turistka', 'Jéj, animátori!'], ['dano', 'Vážení, držte sa. Výlet pokračuje expresne.'], ['Turista', 'A je to v cene?']] }]); ko.visible = ze.visible = false; for (const f of kopa) f(); return;
    }
    await shoot(ocami, ciel, s.cap, 0, FO); chod = false; off.forEach((f) => f()); for (const f of kopa) f(); await m.wait(0.6);
  }

  /* ---------- najpomalšia naháňačka na svete ---------- */
  interface Hon { c: Car; d: Driver; n: number; sl: number; von: boolean; bok: number; t: number; tl: number; zle: number }
  spok = Math.max(spok, 0.6); g.hud.blips.delete('m:' + V.id); g.police.off = true; m.clean(() => (g.police.off = false)); const z0: P2 = [L.pos.x, L.pos.z], trat = () => tour([z0, KON]) /* všetci merajú po tej istej trase */, F = trat(), N: Hon[] = [], letia: { o: THREE.Object3D; a: THREE.Vector3; t: number; T: number; N: Hon }[] = []; m.clean(() => { for (const k of letia) k.o.removeFromParent(); });
  let s0 = 0, strana = 0; const vlna = (n: number, s: number, c0?: Car) => { for (let i = 0; i < n; i++) { const a = Math.max(2, s - i * 11), q = F.at(a), c = c0 ?? m.car('bielapena', q.x, q.z, Math.atan2(q.tx, q.tz), { dirt: 0.05 }); if (!c.driver) chauffeur(c); const d = new Driver(c); d.tape = trat(); d.latA = 5; d.max = 19; d.s = c0 ? d.tape.near(c.pos.x, c.pos.z, 0, 120).s : a; g.traffic.vip.add(c); const k = 'm:h' + c.id; N.push({ c, d, n: 0, sl: 0, von: false, bok: strana++ % 3 === 1 ? -2.3 : 2.9, t: 0, tl: 0, zle: 0 }); g.hud.blips.set(k, { x: 0, z: 0, c: '#e0523f', far: true, ref: () => (N.some((h) => h.c === c && !h.von) ? [c.pos.x, c.pos.z] : null) }); m.clean(() => { g.hud.blips.delete(k); g.traffic.vip.delete(c); }); } g.snd.play('alarm', L.pos.x, L.pos.z, 0.5); };
  let nab = 1.2, zl = 0, kt = 0; const cielik = () => { let b = null as Hon | null, bd = 18; for (const k of N) { if (k.von || k.sl) continue; const d = Z.dist(k.c.pos.x, k.c.pos.z); if (d < bd) { bd = d; b = k; } } return b; };
  const pal: Act = ukon(m, 'Kukurica, páľ!', 9, () => p.car === L && nab <= 0 && !!cielik(), () => { const c = cielik(); if (!c) return; nab = 1.3; Z.cest.map((_, i) => i).sort(() => R() - 0.5).slice(0, 3).forEach((i, j) => { const h = Z.hlava(i); Z.hod(i); const o = klas(1.7); g.gfx.scene.add(o); letia.push({ o, a: h.clone(), t: -j * 0.1, T: 0.62 + R() * 0.12, N: c }); }); if (kt <= 0) { kt = 3.2; poved(Math.floor(R() * 10), HLASKY[Math.floor(R() * HLASKY.length)]); } g.snd.play('swing', L.pos.x, L.pos.z, 0.8); }, true);
  const oko = new THREE.Vector3(); m.on('tick', (dt: number) => {
    if (g.freeze || hotova) return; nab -= dt; kt -= dt; pal.x = L.pos.x; pal.z = L.pos.z;
    for (const k of N) {
      const c = k.c; if (!g.fleet.cars.has(c)) continue; if (k.von) { c.ctl.thr = 0; c.ctl.brk = 1; continue; } if (k.sl > 0) { k.sl -= dt; c.ctl.brk = 0; c.ctl.thr = 0.35; c.ctl.steer = Math.sin(m.t * 7 + c.id) * 0.9; if (k.sl <= 0) { k.von = true; zl++; spok = Math.min(1, spok + 0.14); g.hud.toast(`Dodávka nevidí na cestu. *${zl}* ${zl === 1 ? 'je' : 'sú'} zo hry von.`); } continue; }
      if (c.dead || c.hp <= 4 || c.flipT > 2.5) { k.von = true; continue; } const ro = s0 - k.d.s; /* príde vedľa mašinky a potom do nej zíde */ if (Math.abs(ro) < 3) k.t += dt; if (k.t > 1.5) { k.t = -2.6; k.tl = 0.75; } k.tl -= dt; const cb = ro > 30 ? 0 : k.tl > 0 ? 0.2 : k.bok; k.d.side += clamp(cb - k.d.side, -dt * 4, dt * 4); k.d.follow(dt, clamp(Math.max(3, L.speed) + clamp((ro + 0.5) * 0.45, -5, 6), 5, 19), 6);
      k.zle = Math.abs(c.speed) < 1.5 && ro > 8 ? k.zle + dt : 0; if (k.zle > 5 || ro > 130) { k.zle = 0; const q = F.at(Math.max(2, s0 - 55)); if (hypot2(q.x - p.pos.x, q.z - p.pos.z) > 38) { c.teleport(q.x, q.z, Math.atan2(q.tx, q.tz)); k.d.s = Math.max(2, s0 - 55); k.d.idle = 0; } }
    }
    for (const k of [...letia]) { k.t += dt; if (k.t < 0) { k.o.visible = false; continue; } k.o.visible = true; const f = clamp(k.t / k.T), c = k.N.c; c.world(0, 1.5, c.s.wb / 2 + 0.1, oko); k.o.position.lerpVectors(k.a, oko, f); k.o.position.y += Math.sin(f * Math.PI) * 1.5; k.o.rotation.set(k.t * 14, k.t * 5, 0); if (f < 1) continue; letia.splice(letia.indexOf(k), 1); k.o.removeFromParent(); g.snd.play('puk', oko.x, oko.z, 1); for (let i = 0; i < 14; i++) g.fx.add(1, oko.x, oko.y, oko.z, (R() - 0.5) * 6, 1 + R() * 3.4, (R() - 0.5) * 6, 0.9, 0.09, 0.06, 0xf0c02a, 1, 9, 0.6); if (k.N.von || k.N.sl) continue; const zr = klas(1.15); zr.position.set((R() - 0.5) * 1.1, 1.42 + R() * 0.35, c.s.rf[0] + 0.42 - R() * 0.2); zr.rotation.set(0.6, 0, 1.2 + R()); c.mesh.add(zr); if (++k.N.n >= 8) { k.N.sl = 1.7; const d = c.driver; if (d) g.peds.say(d, ['Nič nevidím! Samé zrná!', 'Stierače! Kde sú stierače?', 'Šéfe, sme obložení!'][zl % 3], true); g.snd.play('pisk', c.pos.x, c.pos.z, 0.8); } }
  });
  m.obj('Doruč fotky inšpektorke Bločkovej do hotela *Kamarátstvo*. Turisti ťa bránia'); g.hud.help('Keď je dodávka blízko, stlač *[E]*: turisti ju zasypú *kukuricou*. Po troch dávkach šofér nič nevidí.', '', 12); let cak = 5; m.on('tick', (dt: number) => { if (cak > 0 && !g.freeze && (cak -= dt) <= 0) vlna(1, 2, V); }); chat(m, [['zehlicka', 'Za nimi! Je to vláčik, preboha! Ide tridsať!'], ['dano', 'Štyridsať! Z kopca!']], 1.5);
  const V2: [number, number][] = [[380, 1], [800, 2], [1300, 2]]; m.on('tick', () => { if (g.freeze || hotova) return; const n = F.near(L.pos.x, L.pos.z, s0, 60); if (n.d < 14) s0 = Math.max(s0, n.s); if (V2.length && s0 > V2[0][0]) { const [, k] = V2.shift()!; vlna(k, s0 - 58); chat(m, [V2.length === 1 ? ['kolik', 'Šéfe, došla nám voda do ostrekovačov!'] as [string, string] : V2.length ? ['Turistka', 'Ďalší animátori! Všetci si nabiť!'] : ['Turista', 'Toto je lepšie ako Viedeň!']], 1); } });
  m.goal(KON[0], KON[1], 4.5, 2.2, 'Hotel Kamarátstvo');
  await m.until(() => p.car === L && near(KON[0], KON[1]) < 8 && Math.abs(L.speed) < 1); m.nogoal(); m.obj(''); meraj = false; hotova = true; m.bar('Nálada turistov', -1);
  /* ---------- inšpektorka ---------- */
  const X: P2 = [-15797.5, -1636.3]; await scene(m, () => { for (const k of N) if (g.fleet.cars.has(k.c)) k.c.dispose();  stand(X[0], X[1], X[0] + 0.9, X[1] - 2.1); const bl = actor(m, 'blockova', X[0] + 0.9, X[1] - 2.1, 0, 'idle'); bl.yaw = smer([bl.x, bl.z], X); Z.vystup(0, X[0] - 2, X[1] + 0.6, smer([X[0] - 2, X[1] + 0.6], X)); Z.vystup(1, X[0] - 2.3, X[1] - 0.7, smer([X[0] - 2.3, X[1] - 0.7], X)); });
  await conv(m, [['blockova', 'Bločková, finančná kontrola. Som na dovolenke, ale raňajky už mám skontrolované.'], ['blockova', 'Vy ste šofér, alebo kukuričný granátnik?'], ['dano', 'Mám fotky. BIELA PENA vozí do hotelov vrecia peňazí a tvári sa, že je to posteľná bielizeň.'], ['blockova', 'Pekné fotky. Na tejto má niekto zavreté oči.'], ['dano', 'To je Kolík. Ale vidíte tie peniaze?'], ['blockova', 'Vidím. Lenže toto nie je dôkaz. Nemá to bloček.'], ['dano', 'A čo by bol dôkaz?'], ['blockova', 'Účtovná kniha. Tajná, čierna, s kávovým krúžkom. Prineste mi ju a zavriem im aj sušičku.']], { keep: true });
  await conv(m, [['Turistka', 'Mladý muž! Kedy ide ďalší okruh?'], ['dano', 'Vy chcete ísť znova?'], ['Turista', 'Žena si kúpila druhú kukuricu. Vraj má lepší dolet.']], { side: -1, keep: true });
  await scene(m, () => { VL.v = Z; m.free(); }); g.hud.help('Vláčik *Slniečko* ti ostáva. Keď ho opustíš, čaká pri stanici Senec.', '', 9);
} };
export const SNC2: Mission[] = [dodavka];
