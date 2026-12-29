import * as THREE from 'three';
import { g } from '../game/ctx';
import { type Mission, type Run, type Shot } from './core'; import type { Human } from '../actors/human'; import type { Car } from '../veh/vehicle'; import type { Lod } from '../veh/lode'; import { SPECS } from '../veh/specs'; import { ckey, cof, town } from '../core/data'; import { HJ } from '../core/jaz';
import { chat, conv, ots, scene, stand, wx } from './scene';
import { BOD } from './gal';
import { rekvizita, H } from './galset';
import { type Dobry, pesMisia } from './dobry';
import { type P2 } from './dvor';
import { na, YAW, type V3 } from './kolik';
import { motorest } from './sal8set';
import { kolik24, kolikZblizka } from './sal10set';
import { DV, Ja, Zahrada } from './pesja';
import { bezS, vezmiPsa } from './sal'; import { Reci } from './vecjazda'; import { actor } from './ai'; import { osoba } from './ser1'; import { bod, osa } from './kolona'; import { drziV } from './vecbyty'; import { krikac, nasad } from './kolik'; import { chod } from './lupk'; import { kompa, PAL } from './sal6set'; import { sign, text } from './set'; import { dw, m24, mb } from './most24'; import { type Bremeno, ZE_POMOC, Zeriav } from './zeriav'; import { balonK, bilbord, boky, brana20, dietatko, dlazbaP, dvereC, kocik, matrika, nosidla, ohnostroj, paskaM, plosinaL, podiumK, sachD, skruz, tabulaMesta, terc, tortaK, zosity } from './sal10stav';
import { TCH } from '../ui/touch';
import { clamp, damp, hypot2, smooth } from '../core/util'; import { Let, RZ, rozbeh } from './rozbeh'; import { otvorObchvat, stavMost } from './most24'; import { P as MA } from '../actors/body'; import { srdcia } from './story3';

type Veta = [string, string];
/** Dvadsaťštyri metrov: pes ukradne späť pravé kolíky, obe strany postavia nájazd a sanitka preskočí medzeru, ktorú má nedostavaný obchvat. Motorest, oslava aj skok sú vymyslené a so skutočnou stavbou nemajú nič spoločné. */
const P = () => g.player;


/* ------------------------------------------------------------------ záhrada ------------------------------------------------------------------ */
/** čo si Rampa skúša na oslavu; každý riadok na jednom zastavení */
const RECI: Veta[][] = [
  [['rampa', 'Vážení stojaci! Dvadsať rokov stojíme spolu!'], ['krik1', 'Krásne, šéfe!'], ['rampa', 'Kríky netlieskajú! Kríky šumia!']],
  [['rampa', 'Dnes večer je starý most môj. Pódium, torta a nikto sa nepohne!']],
  [['rampa', 'Kompu som prenajal na ohňostroj. Nech si oddýchne aj rieka!']],
  [['rampa', 'A potom slávnostne ukrojím prvé auto z kolóny!']],
  [['rampa', 'A keby niekto potreboval na druhú stranu? Nech sa zaradí!']],
  [['rampa', 'Malinovka bude od piatej! Kto sa predbieha, ide na koniec!']],
  [['krik4', 'Šéfe, a kedy si môžeme sadnúť?'], ['rampa', 'Krík, čo sedí, je len tráva!']],
];
const CHVALA = ['Pozrite sa! Pes, a čaká. Z toho si berte príklad!', 'Ešte stále čaká. Ten to u mňa dotiahne ďaleko.', 'Toho psa zamestnám.'];

async function zahrada(m: Run, pes0?: Dobry) {
  const p = P(), d = p.h; let Z: Zahrada = null as any, J: Ja = null as any, pes: Dobry = pes0 as any; const rec = new Reci(m); rec.pauza = 1.2; rec.on = false; const krikni = (x: Veta[]) => rec.pridaj(x), hned = (x: Veta[]) => rec.hned(...x);
  await scene(m, () => {
    m.free(); g.hour = 16.8; wx('jasno'); g.peds.density = g.traffic.density = 0; const c = na(DV.s, DV.w); rekvizita(m, motorest(), ...na(177.5, -31), YAW, 0); pes = pesMisia(m, c[0], c[1], YAW); pes.obojok(true); Z = new Zahrada(m, pes); J = new Ja(Z, pes); Z.stoj = true; const a = Z.w(DV.HU + 1.95, DV.dz + 1.15); stand(a[0], a[1], ...Z.w(DV.HU, DV.dz)); d.set('cower'); const b = Z.w(...Z.doma); pes.poloz(b[0], b[1], Z.smer(-1, 0), 0);
  }, 0.6);
  const W = (u: number, v: number, y: number) => Z.w3(u, v, y), R = Z.R.h, vlez = () => { m.free(); g.peds.density = g.traffic.density = 0; d.set('cower'); Z.stoj = false; J.zapni(true); rec.on = true; };
  if (!m.retry) {
    Z.R.zmen(Z.smer(1, 0.1), 'idle'); await m.cut([
      { p: W(20.4, 5.8, 2.5), q: W(18.6, 5.2, 2.1), l: W(DV.HU, DV.dz - 0.6, 1.0), t: 4.4, fov: 48, say: [['dano', 'Zákaz vstupu. Aj vám.']] },
      { p: W(2.6, 3.0, 2.1), q: W(1.2, 2.6, 2.0), l: W(-8.4, 0.8, 1.6), t: 4.8, fov: 46, f: () => { R.set('rytier'); }, say: [['rampa', 'Dnes je skúška maskovania! Kto sa pohne, ten nemá večeru!']] },
      { p: W(-0.6, -5.0, 1.5), q: W(-1.0, -5.0, 1.45), l: W(-4.3, -5.3, 1.25), t: 3.6, fov: 42, say: [['krik3', 'Šéfe, mňa štípe komár.']] },
      { p: W(-6.2, 1.55, 1.85), q: W(-6.4, 1.5, 1.8), l: W(-8.2, 1.25, 1.66), t: 4, fov: 40, say: [['rampa', 'Kríky nemajú komáre! Kríky majú vtáky!']] },
      { p: W(8.4, -6.4, 1.35), q: W(7.4, -7.0, 1.0), l: W(5.2, -8.8, 0.62), t: 4.6, fov: 40, say: [['dano', 'On si naše kolíky dal k paradajkám!']] },
      { p: W(DV.HU + 3.4, 2.7, 1.0), q: W(DV.HU + 3.2, 2.9, 0.95), l: W(DV.HU + 1.6, 4.75, 0.62), t: 8, fov: 46, f: () => { pes.pozri = { x: p.pos.x, y: 0.9, z: p.pos.z }; }, say: [['dano', 'Rozhryzni uzly a kolíky dotiahni sem.'], ['dano', 'Keď sa pozrie, sadni si. Kto čaká, toho má rád.']] },
    ], { keep: true }); pes.pozri = null;
  }
  Z.R.reset(1); R.set('idle'); vlez(); m.obj('Pes odnesie k diere *tri zväzky* kolíkov'); m.count('Zväzky', '0 z 3'); g.hud.help(TCH ? 'Páčkou vedieš psa. *[ZUBY]* podrž pri uzle. *[SADNI]* podrž, keď sa Rampa pozerá. *[NOS]* ukáže cestu, *[HAF]* Rampu odláka.' : '*[W] [A] [S] [D]* vedú psa, *[Shift]* beží. *[E]* podrž pri uzle. *[medzerník]* podrž, keď sa Rampa pozerá. *[Q]* nos ukáže cestu, *[F]* štek Rampu odláka.', '', 20);
  /* Rampova skúška reči a čo na to kríky */ let ri = 0, tich = 3, chv = 0, pada = 0, lezi: number[] = [], pol = false, bn = 0; m.on('tick', (dt: number) => { if (!J.on || g.freeze) return; tich -= dt; const S = Z.R; if (S.stav !== 'obch' || S.pod > 0.1 || Z.unik || rec.hovori) return; if (lezi.length) { const i = lezi[0], A = Z.Z[i]; if (hypot2(R.x - Z.w(A.u, A.v)[0], R.z - Z.w(A.u, A.v)[1]) < 5.2 && tich < 0) { lezi.shift(); tich = 6; if (pada++ === 0) hned([['rampa', 'Prečo mi ležia paradajky?'], ['krik2', 'Unavili sa, šéfe. Zo státia.']]); else if (pada === 2) hned([['rampa', 'Aj tieto? Vstávať! U mňa sa stojí!']]); return; } } if (tich < 0 && R.v < 0.05) { tich = 7.5; const L = RECI[ri++ % RECI.length]; if (ri <= RECI.length) krikni(L); } });
  Z.onPad = (i) => { lezi.push(i); if (!pol) { pol = true; g.hud.toast('Zväzok leží pri záhone. *Chyť ho do zubov* a ťahaj k diere.'); } }; Z.onChval = () => { if (chv < CHVALA.length) { tich = 5; hned([['rampa', CHVALA[chv++]]]); } }; Z.onRada = () => { tich = 7; hned([['rampa', 'Sedem, osem. Včera ich bolo sedem. Rad rastie, výborne!']]); };
  J.onBonk = () => { if (++bn === 1) hned([['dano', 'Nakloň hlavu! Nabok!']]); if (bn < 3) g.hud.toast(TCH ? 'Kolíky neprejdú naprieč. Podrž *[ZUBY]* a choď do diery.' : 'Kolíky neprejdú naprieč. Podrž *[E]* a choď do diery.'); }; Z.onChyt = () => { Z.vratZvazok(); }; Z.onVon = () => { pes.rob = 'nic'; pes.mod = 'stoj'; const b = Z.w(...Z.doma); pes.poloz(b[0], b[1], Z.smer(-1, 0), 0); J.yaw = pes.yaw; if (Z.chytili >= 3) m.abort('Dobrého vyhodili tri razy. Rampa zapchal dieru trpaslíkom.'); else hned([Z.chytili === 1 ? ['dano', 'Nič si z toho nerob. Aj mňa odtiaľto vyhodili.'] : ['dano', 'Keď sa pozrie, sadni si. Kto čaká, toho má rád.']]); };
  Z.onZvazok = (n) => { m.count('Zväzky', `${n} z 3`); g.snd.ui('check'); hned([n === 1 ? ['dano', 'Prvý zväzok! Takto rýchlo na tej stavbe ešte nikto nerobil.'] : n === 2 ? ['dano', 'Druhý! Ešte jeden a máš u mňa rezeň.'] : ['dano', 'Tretí! Poď von, rátame.']]); };
  await m.until(() => Z.von >= 3); await m.wait(1.2); rec.on = false; rec.zmaz(); await rec.ticho(); J.zapni(false); Z.stoj = true; m.count('Zväzky', null); m.obj('');
  /* rátanie za plotom a kto má posledný kolík */ const zk: V3 = [0, 0, 0], zl: V3 = [0, 0, 1], a = Z.w(DV.HU + 2.2, DV.dz + 0.3), b = Z.w(DV.HU + 1.5, DV.dz + 1.3); await m.cut([
    { p: W(DV.HU + 4.4, 5.6, 1.5), q: W(DV.HU + 4.0, 5.2, 1.4), l: W(DV.HU + 1.2, 2.9, 0.4), t: 6, fov: 44, f: () => { p.warp(a[0], a[1], Z.smer(-0.8, -1)); d.set('work'); pes.poloz(b[0], b[1], Z.smer(-0.6, -1), 0); pes.mod = 'sed'; }, say: [['dano', 'Dvadsaťjeden, dvadsaťdva, dvadsaťtri. Jeden chýba.']] },
    { p: W(-8.6, 3.4, 1.75), q: W(-9.1, 3.1, 1.75), l: W(-11.6, 0.6, 1.5), t: 5, fov: 42, f: () => { const q = Z.w(-11.7, 0.7); R.x = q[0]; R.z = q[1]; R.v = 0; R.yaw = Z.smer(1, 0.7); R.set('rytier'); }, say: [['rampa', 'Nakladať tortu! O šiestej stojíme všetci na moste!']] },
    { p: zk, q: zk, l: zl, t: 3.8, fov: 30, f: () => { const v = Z.zv24.getObjectByName('24')!.getWorldPosition(new THREE.Vector3()), a = R.yaw + 0.25; zl.splice(0, 3, v.x, v.y - 0.03, v.z); zk.splice(0, 3, v.x + Math.sin(a) * 1.05, v.y + 0.12, v.z + Math.cos(a) * 1.05); }, say: [['dano', 'Dvadsiaty štvrtý. Má ho v ruke.']] },
  ], { keep: true });
  return { Z, pes };
}

/* ------------------------------------------------------------------ oslava na starom moste ------------------------------------------------------------------ */
/** stred oslavy na osi starého mosta a plocha pre vrtuľník pod ním */ const SO = 806;
async function oslava(m: Run) {
  const p = P(), d = p.h, k = (s: number, w: number, y = 0): V3 => bod(SO + s, w, y), /* plocha pre vrtuľník na lúke pri starom moste (vymyslená) */ hq = bod(911, 88), HELI: P2 = [hq[0], hq[2]], YB = osa(SO).yaw, na2 = (s: number, w: number): P2 => { const q = k(s, w); return [q[0], q[2]]; }, svadba = g.mis.done.has('nocna'); let ra: Human = null as any, kr: Human = null as any, ze: Human = null as any, sa: Car = null as any, pes: Dobry = null as any, sv = 0, ss = 62; const y0 = k(0, 0)[1];
  await scene(m, () => {
    m.free(); g.hour = 17.75; wx('jasno'); g.peds.density = g.traffic.density = 0; const R1 = (o: THREE.Object3D, s: number, w: number, a = 0, y = 0) => { const q = k(s, w, y); return rekvizita(m, o, q[0], q[2], YB + a, q[1]); }; p.warp(...na2(3.3, -2.5), Math.atan2(na2(1, 0.8)[0] - na2(3.3, -2.5)[0], na2(1, 0.8)[1] - na2(3.3, -2.5)[1]), y0); p.h.set('idle'); bezS(m, 'konZ', 'konV');
    R1(brana20(), -4, 0); R1(podiumK(), -2.2, -2.9, 0.3); R1(tortaK(), 1.2, 0.7); ra = actor(m, 'rampa', ...na2(0.35, 1.0), YB, 'idle'); ra.y = y0; ra.ai.kind = 'free'; ra.ai.mute = true; drziV(m, ra, kolik24(), new THREE.Matrix4().makeRotationX(1.9).setPosition(0, -0.05, 0.22));
    /* rad na tortu, čašníci v kríkoch a autá, ktoré už nikam nejdú */ for (let i = 0; i < 7; i++) { const q = na2(-0.6 - i * 1.15, 2.9 + (i % 2) * 0.12), h = osoba(m, `hosť${i}`, q[0], q[1], YB + (i % 3 - 1) * 0.12, i % 3 === 1 ? 'cross' : 'idle', 'free', 300 + i * 7); h.y = y0; h.ai.mute = true; } for (const [i, s, w, a] of [[1, 0.5, -1.6, 0.2], [2, 2.2, 3.3, -1.2]] as [number, number, number, number][]) { const q = na2(s, w), h = krikac(m, i, q[0], q[1], YB + a, 'idle'); h.y = y0; h.ai.kind = 'free'; h.ai.mute = true; nasad(m, h, 0.6); }
    for (const [i, id, s, w] of [[0, 'fabka', -10, -2], [1, 'felda', -16.5, -1.8], [2, 'dodavka', -10.5, 1.4], [3, 'fabka', -23, -2]] as [number, string, number, number][]) { const q = k(s, w); if (SPECS[id]) { const c = m.car(id, q[0], q[2], YB, { kin: true }); c.moveKin(q[0], q[1], q[2], YB, 0); c.lights = i > 0; } }
    pes = pesMisia(m, ...na2(3.0, -1.5), YB + Math.PI - 0.5); pes.obojok(true); pes.y = y0; const q = k(ss, -2); sa = m.car('sanitka', q[0], q[2], YB + Math.PI, { kin: true }); sa.moveKin(q[0], q[1], q[2], YB + Math.PI, 0);
    kr = actor(m, 'kristina', ...na2(7.0, -0.4), YB + Math.PI, 'idle'); ze = actor(m, 'zenichk', ...na2(7.6, 0.9), YB + Math.PI - 0.3, 'idle'); for (const h of [kr, ze]) { h.y = y0; h.ai.kind = 'free'; h.ai.mute = true; h.visible = false; }
    /* kompa s ohňostrojom na vode a balón na ploche pre vrtuľník */ const v = k(4, 24); rekvizita(m, kompa().o, v[0], v[2], YB + 0.5, HJ); rekvizita(m, ohnostroj(), v[0], v[2], YB + 0.5, HJ + PAL.y); const o = new THREE.Group(), c = new THREE.Mesh(new THREE.CircleGeometry(6, 40).rotateX(-H), new THREE.MeshStandardMaterial({ color: 0x8f938f, roughness: 0.95 })); c.position.y = 0.04; c.receiveShadow = true; const hs = sign(5.2, 5.2, (q, W, V) => { q.clearRect(0, 0, W, V); q.strokeStyle = '#f4f2ea'; q.lineWidth = W * 0.05; q.beginPath(); q.arc(W / 2, V / 2, W * 0.45, 0, 7); q.stroke(); text(q, 'H', W / 2, V * 0.53, V * 0.6, '#f4f2ea', { b: 900 }); }, 60); (hs.material as THREE.MeshStandardMaterial).transparent = true; hs.rotation.x = -H; hs.position.set(0, 0.06, 0); o.add(c, hs); const bl = balonK(), kq = bod(885, 73); bl.position.set(1.2, 0, -0.6); bl.rotation.y = Math.atan2(HELI[1] - kq[2], kq[0] - HELI[0]) - YB; o.add(bl); rekvizita(m, o, ...HELI, YB); const st: [Set<any>, any][] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of town.chunks.get(ckey(cof(HELI[0]) + i, cof(HELI[1]) + j))?.trees ?? []) if (hypot2(t.x - HELI[0], t.z - HELI[1]) < 14) { g.world.trees.cut.add(t); st.push([g.world.trees.cut, t]); } m.clean(() => st.forEach(([S, t]) => S.delete(t)));
  }, 0.6);
  /* sanitka príde s majákom a zabrzdí pred tortou */ m.on('tick', (dt: number) => { if (!sv || !g.fleet.cars.has(sa)) return; const L = ss - 10.2, v = Math.min(17, Math.sqrt(Math.max(0, 2 * 6.5 * L))); ss -= v * dt; const q = k(ss, -1.7); sa.moveKin(q[0], q[1], q[2], YB + Math.PI, v); }); const trub = (n: number) => { for (let i = 0; i < n; i++) m.wait(0.2 + i * 0.24).then(() => g.snd.play('cvak', ...na2(-10, 0), 0.4)).catch(() => {}); };
  await m.cut([
    { p: k(14.5, 3.6, 3.5), q: k(11.5, 3.0, 3.0), l: k(-1, 0, 2.3), t: 5, fov: 50, f: () => { ra.set('rytier'); trub(5); }, say: [['rampa', 'Vážení stojaci! Dvadsať rokov sme spolu a nepohli sme sa ani o meter!']] },
    { p: k(3.9, 2.7, 1.9), q: k(3.5, 2.3, 1.72), l: k(1.0, 0.6, 1.12), t: 4.2, fov: 42, say: [['rampa', 'Prvé auto ukrojím ja. Ostatné počkajú, ako vždy.']] },
    { p: k(1.85, 0.45, 1.3), q: k(1.95, 0.3, 1.25), l: k(3.3, -2.1, 1.1), t: 3.2, fov: 47, f: () => { pes.pozri = { x: ra.x, y: y0 + 1.2, z: ra.z }; pes.ukaz('!', 1.2); }, say: [['dano', 'To je náš kolík! Krája ním tortu!']] },
    { p: k(3.4, 1.9, 1.25), q: k(3.4, 1.7, 1.35), l: k(30, -2, 1.2), m: k(13, -1.7, 1.3), t: 4.6, fov: 44, f: () => { sv = 1; sa.siren = true; g.snd.play('horn', ...na2(20, -2), 1); }, say: [] as Veta[] as any },
    { p: k(4.2, 1.5, 1.6), q: k(4.4, 1.3, 1.58), l: k(7.1, -0.4, 1.4), t: 4, fov: 42, f: () => { kr.visible = ze.visible = true; ss = Math.min(ss, 10.3); }, say: [['kristina', 'Uhnite! Vzadu mám rodičku a nemocnica je na druhom brehu!']] },
    { p: k(3.1, -0.4, 1.65), q: k(2.9, -0.2, 1.62), l: k(0.4, 0.95, 1.5), t: 3.4, fov: 38, say: [['rampa', 'Gratulujem! Zaraďte sa za tortu.']] },
    { p: k(4.7, 1.5, 1.6), q: k(4.9, 1.4, 1.58), l: k(7.5, 0.55, 1.45), t: 5, fov: 38, say: svadba ? [['dano', 'Veď ste sa brali minulý týždeň!'], ['zenichk', 'V tej kolóne sme stáli deväť mesiacov.']] : [['dano', 'Veď ste sa ešte ani nezobrali!'], ['zenichk', 'Keď sme do tej kolóny vošli, išli sme sa len brať.']] },
    { p: k(5.4, 5.4, 4.4), q: k(5.0, 5.6, 4.6), l: k(4, 24, -4.6), t: 4.4, fov: 46, say: [['dano', 'A kompa?'], ['rampa', 'Na kompe je môj ohňostroj.']] },
    { p: ((q) => [q[0], 9.5, q[2]] as V3)(bod(882, 70)), q: ((q) => [q[0], 8.6, q[2]] as V3)(bod(885, 73)), l: [HELI[0], 6.6, HELI[1]], t: 4.4, fov: 48, say: [['kristina', 'Tak nech priletí vrtuľník!'], ['rampa', 'Na jeho mieste pristál môj balón.']] },
    { p: k(3.9, 0.9, 1.64), q: k(3.95, 0.7, 1.62), l: k(6.3, -1.1, 1.42), t: 6, fov: 40, uz: { l: k(6.45, -0.85, 1.42), fov: 48 }, f: () => { /* na výšku stoja bližšie pri sebe */ const q = g.cam.aspect < 1 ? na2(5.9, -1.3) : na2(5.4, -1.9); p.warp(...q, Math.atan2(kr.x - q[0], kr.z - q[1]), y0); kr.yaw = Math.atan2(q[0] - kr.x, q[1] - kr.z); }, say: [['kristina', 'Ostáva už len jeden most.'], ['dano', 'Ten, čo nie je?'], ['kristina', 'Ten, čo skoro je.']] },
  ].map((q: any) => (q.say && !q.say.length ? { ...q, say: undefined } : q)), { keep: true });
}

/* ------------------------------------------------------------------ stavba nájazdu ------------------------------------------------------------------ */
/** os nájazdu na moste a jeho výška nad vozovkou */ export const NW = 1.6, naj = (d: number) => 1.4 * (1 - d / 10); const SKL = Math.atan(0.14);
/** z čoho je nájazd: podpery a tri diely plochy */
function kusy(m: Run, ludia: Bremeno['ludia'], HLv: number): Bremeno[] {
  const nocna = g.mis.done.has('nocna'), Y = m24(0).y; void m;
  return [
    { id: 'skruz', o: skruz(), hh: 1.1, a: 0.8, b: 0.8, od: [22.5, 2.8, 0], kam: [1.25, NW, 0] },
    { id: nocna ? 'zosity' : 'dlazba', o: nocna ? zosity() : dlazbaP(), hh: 0.56, a: 0.62, b: 0.98, od: [27, -0.4, 0], kam: [5.0, NW, 0] },
    { id: 'plosina', o: plosinaL(5), hh: 0.14, a: 2.5, b: 1.7, od: [8.5, 13.6, HLv - Y + 0.62], kam: [7.5, NW, naj(7.5) - 0.12], sklon: SKL, vlny: (t) => [Math.sin(t * 0.5) * 0.22, Math.sin(t * 0.8) * 0.3, Math.sin(t * 1.3) * 0.16] },
    { id: 'dvere', o: dvereC(2.7), hh: 0.14, a: 1.35, b: 1.7, od: [30, 2.6, 0], kam: [3.65, NW, naj(3.65) - 0.12], sklon: SKL, ludia },
    { id: 'bilbord', o: bilbord(2.65), hh: 0.14, a: 1.33, b: 1.7, od: [32.5, -2, 0], kam: [0.975, NW, naj(0.975) - 0.12], sklon: SKL, vietor: 1.9 },
  ];
}
interface Stav { Z: Zeriav; sa: Car; L: Lod; rec: Reci; H: Record<'ondrej' | 'nina' | 'olivia' | 'kristina' | 'zenichk' | 'hmla' | 'dymo' | 'semafor' | 'lano', Human>; su: Human[]; stoj: (h: Human, a: number, b: number, yaw: number, mode?: any) => Human; cas: { k: number } }
/** drží hodinu: svetlo sa mení plynule s príbehom, nie s hodinami mesta */ const cas = (m: Run, od: number) => { const q = { k: od }; let c = od; m.on('tick', (dt: number) => { c = Math.abs(q.k - c) > 1.5 ? q.k : damp(c, q.k, 0.3, dt); g.hour = c; }); return q; };
/** vec, ktorú postava drží oboma rukami pred sebou */ const pred = (m: Run, h: Human, o: THREE.Object3D, f = 0.33, y = 1.22, a = 0, r = 0) => { g.gfx.scene.add(o); let on = true; const off = () => { on = false; o.removeFromParent(); }; m.clean(off); m.on('tick', () => { if (!on) return; const s = Math.sin(h.yaw), c = Math.cos(h.yaw); o.visible = h.visible; o.position.set(h.x + s * f - c * r, h.y + y, h.z + c * f + s * r); o.rotation.set(a, h.yaw + (o.userData.ot ?? 0), 0, 'YXZ'); }); return off; };
/** čo sa ozve od sanitky medzi jednotlivými kusmi */ const MEDZI: Veta[][] = [[], [['kristina', 'Už sú každé tri minúty! Makajte!']], [['kristina', 'Zhlboka dýchajte! Nie vy, ona!'], ['zenichk', 'Ja jej len ukazujem ako!']], [['zenichk', 'Už vidím svetlo!'], ['kristina', 'To je reflektor na žeriave. Sadnite si.']], []];
/** kulisy stavby, ktoré o mesiac už na moste nie sú */ const KUL: THREE.Object3D[] = [], kul = <Q extends THREE.Object3D>(o: Q) => { KUL.push(o); return o; };
/** dosky po bokoch a šachovnica pod hranou */ function hotovyNajazd(m: Run, sach?: { off: () => void } | null) { const q = m24(5, NW), YW = m24(0).yaw; kul(rekvizita(m, boky(g.mis.done.has('osoby')), q.x, q.z, YW, q.y)); if (!sach) { polozSach(m); return; } const off = sach.off; sach.off = () => { off(); polozSach(m); }; }
const polozSach = (m: Run) => { const q = m24(0.12, 2.85); kul(rekvizita(m, sachD(), q.x, q.z, m24(0).yaw + 0.05, q.y + 1.27)).rotation.x = -SKL; };
async function stavba(m: Run, B0: number): Promise<Stav> {
  const p = P(), d = p.h; let Z: Zeriav = null as any, K: Bremeno[] = [], ni: Human = null as any, on: Human = null as any, ol: Human = null as any, kr: Human = null as any, ze: Human = null as any, hm: Human = null as any, dy: Human = null as any, se: Human = null as any, la: Human = null as any, sa: Car = null as any, L: Lod = null as any; const su: Human[] = [], cs = cas(m, B0 >= 2 ? 18.35 : 17.9); const w2 = (a: number, b: number): P2 => { const q = m24(a, b); return [q.x, q.z]; }, YW = m24(0).yaw, Y = m24(0).y, znam = g.mis.done.has('osoby') || g.mis.done.has('nocna') || g.mis.done.has('mat'), nocna = g.mis.done.has('nocna');
  const stoj = (h: Human, a: number, b: number, yaw: number, mode: any = 'idle') => { const q = m24(a, b); h.x = q.x; h.z = q.z; h.y = q.y; h.yaw = yaw; h.ai.kind = 'free'; h.ai.mute = true; h.lookAt = null; h.set(mode); return h; };
  await scene(m, () => {
    m.free(); wx('jasno'); g.peds.density = g.traffic.density = 0; bezS(m, 'konZ', 'konV'); const a = w2(20, -0.5); stand(a[0], a[1], ...w2(10, 0)); p.warp(a[0], a[1], YW, Y); Z = new Zeriav(m); Z.HL = HJ; const ak = (id: string, x: number, w: number, yaw: number, mode: any = 'idle') => stoj(actor(m, id, ...w2(x, w), yaw, mode), x, w, yaw, mode); on = ak('ondrej', 11.2, -1.3, YW); ni = ak('nina', 9.4, 4.9, YW + 0.5); ol = ak('olivia', 11.4, 5.3, YW + 0.2, 'cross'); kr = ak('kristina', 43, -3.6, YW); ze = ak('zenichk', 42, 0.4, YW); hm = ak('hmla', 30, 3.2, YW, 'sit'); dy = ak('dymo', 30, 2.0, YW, 'sit');
    const s = m24(47, -1.6); sa = m.car('sanitka', s.x, s.z, s.yaw, { kin: true }); sa.moveKin(s.x, s.y, s.z, s.yaw, 0); K = kusy(m, [[hm, -0.5, -0.75, 0.14, 0.7], [dy, 0.45, 0.7, 0.14, -2.3]], HJ); const lq = m24(8.5, 13.6); L = g.lode.daj('cln', lq.x, lq.z, lq.yaw, { farba: 0x2f6b9c, tag: 'noenter', drz: true }); la = actor(m, 'lano', lq.x, lq.z, 0, 'idle'); la.ai.kind = 'free'; la.ai.mute = true; L.posad(la, 0); m.clean(() => g.lode.zober(L));
    /* susedia z oboch brehov */ for (const [i, x, w, a2, mo] of [[0, 37, 4.6, 0.3, 'idle'], [1, 38.2, 5.4, -0.2, 'cross'], [2, 36.2, -5.2, 0.1, 'idle'], [3, 39.5, 3.4, 0.4, 'hands'], [4, 35, 5.6, 0.2, 'cross'], [5, -31, 2.8, 3.0, 'idle'], [6, -32.4, 0.6, 3.3, 'cross'], [7, -30.6, -2.6, 3.1, 'idle']] as [number, number, number, number, any][]) { const h = osoba(m, `sused${i}`, ...w2(x, w), YW + a2, mo, 'free', 520 + i * 11); su.push(stoj(h, x, w, YW + a2, mo)); } se = ak('semafor', -28.4, 0.8, YW + Math.PI, 'regul'); for (const b of K) Z.daj(b); Z.bez();
    if (B0 >= 2) { for (const b of K) { b.ludia = undefined; Z.hned(b); } stoj(hm, 13.5, 4.4, YW + 0.8); stoj(dy, 13.9, 3.3, YW + 1.2); hotovyNajazd(m); }
  }, 0.6);
  const rec = new Reci(m), S: Stav = { Z, sa, L, rec, H: { ondrej: on, nina: ni, olivia: ol, kristina: kr, zenichk: ze, hmla: hm, dymo: dy, semafor: se, lano: la }, su, stoj, cas: cs }; rec.pauza = 0.8; rec.on = false; if (B0 >= 2) { Z.zaparkuj(); return S; }
  const W = (a: number, b: number, y = 0): V3 => mb(a, b, y);
  const uzky = g.cam.aspect < 1, kNine = () => { p.warp(...w2(10.4, 2.7), YW - 0.8, Y); ni.yaw = Math.atan2(p.pos.x - ni.x, p.pos.z - ni.z); }; if (uzky) kNine();
  if (!m.retry || B0 < 1) await m.cut([
    { p: W(-14, 16, 9), q: W(-8, 13, 7.4), l: W(16, 0, 1.5), t: 5, fov: 52, f: () => chod(m, ze, [w2(42, 0.4), w2(42, 3.4), w2(41, 0.6)], 1.7, () => {}), say: [['nina', 'Potrebujem rampu.']] },
    ...(uzky ? [{ ...ots(p.h, ni, 1, 2.2, 38), say: [['dano', 'Tá práve krája tortu.']] }, { ...ots(ni, p.h, -1, 2.2, 38), say: [['nina', 'Nie tú. Nájazdovú.']] }] as Shot[] : [{ p: W(6.7, 2.7, 1.72), q: W(6.95, 2.85, 1.68), l: W(10, 3.95, 1.42), t: 4.6, fov: 38, f: kNine, say: [['dano', 'Tá práve krája tortu.'], ['nina', 'Nie tú. Nájazdovú.']] }] as Shot[]),
    ...(znam ? [] : [{ p: W(8.6, 2.2, 1.65), q: W(8.8, 2.3, 1.62), l: W(11.2, 4.4, 1.45), t: 4, fov: 42, say: [['olivia', 'To je Nina, statička. Má vždy pravdu a nerada ju opakuje.']] as Veta[] }]),
    { p: W(4.4, -3.4, 2.1), q: W(3.2, -2.6, 2.3), l: W(-6, 2.4, 0.4), m: W(-22, 1, 0.8), t: 6, fov: 50, say: [['nina', 'Dvadsaťštyri metrov. Sanitka ich preletí, ak dostane kopec a poriadny rozbeh.']] },
    { p: W(24, -1.4, 2.0), q: W(26, -1.0, 2.0), l: W(31, 1.4, 0.7), t: 5, fov: 54, say: [['dano', 'A z čoho postavíme kopec?'], ['ondrej', 'Z toho, čo kto našiel doma.']] },
    { p: W(9.4, 0.9, 1.75), q: W(9.2, 0.7, 1.72), l: W(11.4, -1.5, 1.55), t: 6, fov: 42, f: () => { on.yaw = Math.atan2(p.pos.x - on.x, p.pos.z - on.z); }, say: [['ondrej', 'Tridsať rokov som týmto žeriavom dvíhal rúry. Teraz mi neslúži rameno.'], ['ondrej', 'Páky sú na tebe. Ja budem ukazovať.']] },
    { p: W(38.6, -1.5, 1.7), q: W(38.9, -1.5, 1.68), l: W(43.5, -1.65, 1.3), t: 4.6, fov: 44, uz: { p: W(35.6, -1.45, 1.9), q: W(36.0, -1.45, 1.85), l: W(43.5, -1.45, 1.3), fov: 50 }, f: () => { stoj(ze, 42.4, 0.3, YW + 0.25, 'hands'); stoj(kr, 42.6, -3.2, YW - 0.2, 'talk'); }, say: [['kristina', 'Pohnite si! Sťahy má každých päť minút!'], ['zenichk', 'A ja každé dve!']] },
  ] as Shot[], { keep: true });
  m.free(); g.peds.density = g.traffic.density = 0; stoj(on, 11.2, -1.3, YW, 'regul'); stoj(ni, 11.8, 5.2, YW + 0.3); Z.ukazuje = on; Z.zapni(true); rec.on = true; g.hud.help(ZE_POMOC, '', 22); let sk = 0; const TX: Record<string, { ber: string; vis: Veta[]; hot: Veta[]; kam: string }> = {
    skruz: { ber: 'Zaves *betónovú skruž* na hák', kam: 'Polož skruž na *zelené miesto* pri hrane', vis: [['ondrej', 'Skruž pôjde pod hranu. Studňa v Selici počká.']], hot: [['nina', 'Sedí. Betón mám rada, ten sa neháda.']] },
    zosity: { ber: 'Zaves *Kukátkovej zošity* na hák', kam: 'Polož zošity do *stredu nájazdu*', vis: [['kukatkova', 'Opatrne! Je tam všetko, čo som kedy videla!'], ['nina', 'Preto je to také ťažké.']], hot: [['kukatkova', 'Dvadsať rokov píšem a prvý raz to niekoho podržalo.']] },
    dlazba: { ber: 'Zaves *paletu dlažby* na hák', kam: 'Polož dlažbu do *stredu nájazdu*', vis: [['ondrej', 'Dlažba z môjho dvora. Žena sa ma pýta, kedy ju položím.']], hot: [['ondrej', 'Tak. Doma poviem, že je položená.']] },
    plosina: { ber: 'Z Lanovho člna vytiahni *nájazdovú plošinu*', kam: 'Zdvihni plošinu *cez zábradlie* a polož ju na začiatok nájazdu', vis: [['lano', 'Berieš mi z kompy rampu! Čo poviem rieke?'], ['dano', 'Že sa jej vráti most.']], hot: [['nina', 'Začiatok máme. Teraz už len to horšie.']] },
    dvere: { ber: 'Zaves *bránu čajovne* aj s hosťami', kam: 'Prenes bránu *bez hojdania* a polož ju na podpery', vis: [['hmla', 'Dymo, my sa vznášame.'], ['dymo', 'Mne to pripadá ako obyčajný utorok.']], hot: [['hmla', 'Už sme na konci vesmíru?'], ['nina', 'Na konci mosta. Zosadnite, prosím.']] },
    bilbord: { ber: 'Zaves *Rampovu reklamu*', kam: 'Polož reklamu na *hranu nájazdu*. Keď fúka vietor, počkaj', vis: [['olivia', 'Rampova reklama. Konečne bude stáť pri nás.'], ['nina', 'Pozor, je to plachta! V závane počkaj!']], hot: [['ondrej', 'Aj po Rampovi sa dá raz niekam dostať.']] },
  };
  let hoj = 0, vet = 0; Z.onKyv = (q) => { if (Z.b?.id === 'dvere' && q > 1.5 && (hoj -= 0.016) < 0) { hoj = 7; rec.hned(vet++ % 2 ? ['dymo', 'Kapitán, na palube je príliv!'] : ['hmla', 'Pozor, čaj má vlny!']); } }; let zav = 0; Z.onVietor = (f) => { m.count('Vietor', f ? 'fúka, počkaj' : 'utíchol'); if (f && zav++ === 1) rec.hned(['nina', 'Teraz nie! Nech prefúka!']); }; Z.vsmer = YW + 1.9;
  for (let i = 0; i < K.length; i++) {
    const b = K[i], T = TX[b.id]; m.count('Nájazd', `${i} z 5`); m.count('Sťahy', i < 4 ? `každých ${5 - i} min`.replace('každých 4', 'každé 4').replace('každých 3', 'každé 3').replace('každých 2', 'každé 2') : 'každú minútu'); m.obj(T.ber); if (b.id === 'zosity') { const ku = actor(m, 'kukatkova', ...w2(28.6, 1.6), YW + 0.6, 'idle'); stoj(ku, 28.6, 1.6, YW + 2.4); } Z.daj(b); let polozene = -1; Z.onVis = () => { m.obj(T.kam); rec.hned(...T.vis); }; Z.onPoloz = (e) => { polozene = e; }; await m.until(() => polozene >= 0); const q = clamp(1 - (polozene - 0.12) / 0.83); sk += q; g.snd.ui('check'); g.hud.toast(`Presnosť *${Math.round(60 + q * 40)} %*`); m.count('Vietor', null); if (b.id === 'dvere') { stoj(hm, 13.5, 4.4, YW + 0.8); stoj(dy, 13.9, 3.3, YW + 1.2); b.ludia = undefined; } rec.hned(...T.hot, ...(MEDZI[i] ?? [])); cs.k += 0.07; await m.wait(0.9);
  }
  BOD.skokQ = sk / K.length; await rec.ticho(); await m.wait(0.6); await rec.ticho(); rec.on = false; m.count('Nájazd', null); m.count('Sťahy', null); m.obj('');
  /* posledné tri centimetre a dosky od ľudí z oboch brehov */ cs.k = 18.3; const hlad = (h: Human, a: number, b: number) => { const q = m24(a, b); h.yaw = Math.atan2(q.x - h.x, q.z - h.z); }; let sach: ReturnType<typeof drziV> | null = null;
  await scene(m, () => { Z.zaparkuj(); stoj(ni, 0.9, 4.35, YW, 'idle'); hlad(ni, 0.3, 2.4); stoj(on, 2.5, 4.7, YW, 'idle'); hlad(on, 0.8, 4.2); stoj(ol, 3.6, 5.5, YW, 'cross'); hlad(ol, 1, 3); p.warp(...w2(4.6, 4.9), YW, Y); stoj(kr, 43, -3.2, YW, 'idle'); stoj(ze, 42.6, 0.2, YW, 'idle'); sach = drziV(m, on, sachD(), new THREE.Matrix4().makeRotationZ(1.2).setPosition(0.02, -0.12, 0.16)); hotovyNajazd(m, sach);
    for (const [i, x, w] of [[0, 27, 4.7], [1, 30, 5.3], [3, 33, 4.5]] as [number, number, number][]) { stoj(su[i], x, w, YW, 'idle'); const D = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 2.3), new THREE.MeshStandardMaterial({ color: [0xa5865c, 0x6e5033, 0x8f7a5a][i % 3], roughness: 0.9 })); D.castShadow = true; drziV(m, su[i], D, new THREE.Matrix4().makeRotationX(H * 0.98).setPosition(0, -0.06, 0.1)); chod(m, su[i], [w2(x - 19, w - 0.1)], 1.5); } }, 0.4);
  await m.cut([
    { p: W(2.0, 5.95, 1.7), q: W(1.85, 5.85, 1.64), l: W(0.55, 3.5, 1.2), t: 3.4, fov: 46, say: [['nina', 'Hrane chýbajú tri centimetre.']] },
    { p: W(0.2, 5.9, 1.68), q: W(0.3, 5.75, 1.64), l: W(2.3, 4.5, 1.35), t: 6.4, fov: 40, f: () => on.set('podaj'), say: [['ondrej', 'Moja šachovnica má presne tri.'], ['nina', 'Oci, na tej hráš tridsať rokov.'], ['ondrej', 'Tak nech aj ona raz niekam ide.']] },
    { p: W(-1.7, 4.4, 1.55), q: W(-1.5, 4.1, 1.5), l: W(0.1, 2.9, 1.12), t: 2.4, fov: 34, f: () => { sach!.off(); g.snd.play('wood', ...w2(0, 3), 1.2); } },
    { p: W(19, 5.6, 2.5), q: W(17.5, 5.2, 2.2), l: W(4, 1.8, 0.8), t: 5, fov: 50, f: () => { hlad(ni, 4.6, 4.9); }, say: [['dano', 'A udrží to sanitku?'], ['nina', 'Podľa výpočtu áno. Raz.']] },
    { p: W(38.6, -1.5, 1.7), q: W(38.9, -1.5, 1.68), l: W(43.5, -1.65, 1.3), t: 6, fov: 44, uz: { p: W(34.9, -1.4, 1.9), q: W(35.2, -1.4, 1.85), l: W(43.5, -1.5, 1.3) }, f: () => { p.warp(...w2(40.8, -1.3), YW + Math.PI, Y); hlad(d, 43, -1.6); }, say: [['kristina', 'Kto bude šoférovať?'], ['zenichk', 'Ja nemôžem! Ja rodím!'], ['kristina', 'Vy nerodíte.'], ['dano', 'Dajte mi kľúče.']] },
  ] as Shot[], { keep: true });
  return S;
}

/* ------------------------------------------------------------------ rozbeh, skok a záver ------------------------------------------------------------------ */
/** ľudia uvoľnia cestu: kto kde čaká, keď ide sanitka */
function rozostav(S: Stav) { const { H: h, su, stoj } = S, YW = m24(0).yaw, k = (q: Human, a: number, b: number, mo: any = 'idle') => stoj(q, a, b, YW + Math.PI + (b > 0 ? 0.5 : -0.5), mo); k(h.ondrej, 1.8, -1.6); k(h.nina, 1.5, -2.9, 'phone'); k(h.olivia, 1.7, -4.2, 'cross'); k(h.hmla, 2.4, 4.5); k(h.dymo, 3.4, 5.3); k(su[0], 4.4, -1.9); k(su[1], 5.2, -3.4, 'cross'); k(su[2], 3.6, -5.4); k(su[3], 5.4, 4.7, 'hands'); k(su[4], 6.6, 5.5); stoj(h.semafor, -41.5, -4.6, YW + Math.PI, 'idle'); stoj(su[5], -34, 5.5, YW + Math.PI + 0.3, 'idle'); stoj(su[6], -36.2, 5.7, YW + Math.PI + 0.3, 'cross'); stoj(su[7], -35, -5.6, YW + Math.PI - 0.3, 'idle'); const ku = g.peds.get('kukatkova'); if (ku && hypot2(ku.x - m24(5).x, ku.z - m24(5).z) < 80) k(ku, 2.9, -4.9); }
async function jazda(m: Run, S: Stav, znova: boolean) {
  const { sa, H: h, rec } = S, q = (a: number, b: number, y = 0): V3 => mb(a, b, y); await scene(m, () => { m.free(); g.peds.density = g.traffic.density = 0; S.cas.k = 18.6; h.kristina.visible = false; g.peds.board(h.zenichk, sa); rozostav(S); const a = m24(znova ? RZ.znova : RZ.od, RZ.w); sa.setKin(true); sa.moveKin(a.x, a.y + 0.05, a.z, a.yaw, 0); P().enter(sa, true); P().lock = true; }, 0.4);
  if (!znova) await m.cut([{ p: q(RZ.od + 11, 4.6, 3.4), q: q(RZ.od + 8, 4.0, 2.7), l: q(RZ.od - 30, 0, 0.6), t: 5, fov: 46, f: () => { sa.siren = true; }, say: [['nina', 'Počúvaj ma vo vysielačke. Zelená je dobrá, všetko ostatné je Váh.']] }, { p: q(RZ.od - 5.5, 3.2, 1.5), q: q(RZ.od - 5, 2.6, 1.5), l: q(RZ.od, 1.5, 1.3), t: 3, fov: 40, say: [['kristina', 'Ide to na svet! Šliapnite na to!']] }], { keep: true });
  m.free(); g.hud.help(TCH ? 'V *zelenom* poli je správna rýchlosť. Kríky a ľudí odoženieš tlačidlom *TRÚB*.' : 'V *zelenom* poli je správna rýchlosť. *[W]* pridáva, *[S]* brzdí, *[H]* trúbi na kríky.', '', 11); rec.on = true; rec.pauza = 0.6; const pom = ['osoby', 'nocna', 'mat'].filter((k) => g.mis.done.has(k)).length; return await rozbeh(m, { sa, q: BOD.skokQ ?? 0.6, pom, rec, znova });
}
async function preskok(m: Run, S: Stav, v: number) {
  const { sa, H: h, rec, L: cln, su } = S, YW = m24(0).yaw, Y = m24(0).y; rec.zmaz(); rec.on = false; S.cas.k = 18.95; sa.siren = false; sa.hush = true; { const q = m24(-7, 15); cln.presun(q.x, q.z, YW - H * 0.8); } const T = new Let(m, sa, v, dw(sa.pos.x, sa.pos.z)[1]), HW = HJ - Y; h.lano.set('sit'); (h.semafor as any).cv = 1; h.semafor.set('regul'); for (const q of su) if (q.mode === 'cross') q.set('idle'); const tl = (r: number) => { const a = T.bod(-2.6, 0, 0.2); for (const e of [-0.8, 0.8]) g.fx.dust(a[0] + e, a[1], a[2], 0xb8b0a0, r); };
  await T.film([
    { d: [80, 9.5], t: 70.5 / T.v, kam: (q) => ({ p: mb(6.4, 5.2, 0.5), l: q.bod(1.5, 0, 0.9), fov: 34 }), f: () => { void m.say('nina', 'Teraz už len rovno!', { nowait: true, tu: true }).catch(() => {}); g.snd.play('nitro', sa.pos.x, sa.pos.z, 0.8); } },
    { d: [9.5, 1.3], t: 0.5, kam: (q) => ({ p: mb(-6.2, 4.9, 0.1), l: q.bod(1, 0, 0.8), fov: 46 }), f: () => g.snd.play('wood', ...((q) => [q[0], q[2]] as [number, number])(mb(5, NW)), 1.4) },
    { u: [0, 0.2], t: 1.9, kam: (q) => ({ p: mb(-6.2, 4.9, 0.1), l: q.bod(1, 0, 0.8), fov: 46 }), f: () => { tl(1.6); g.snd.play('vietor', sa.pos.x, sa.pos.z, 1.2); } },
    { u: [0.2, 0.42], t: 3.2, kam: (q) => ({ p: mb(-8.5, 19.5, HW + 2.5), l: q.bod(0, 0.6, -0.6), fov: 50 }), say: [['lano', 'Hej! A kto mi zaplatí za prevoz?']] },
    { u: [0.42, 0.62], t: 5, kam: (q, k) => ({ p: q.bod(4.4 - k * 0.8, 6.6, 2.2), l: q.bod(1.6, 1.3, 1.4), fov: 42 }), f: () => { T.boci = true; }, say: [['zenichk', 'Čo tu robí ten bocian?'], ['dano', 'Je tu služobne.']] },
    { u: [0.62, 0.76], t: 3.4, kam: (q, k) => ({ p: q.bod(6.4, -2.4 + k * 0.8, 0.5), l: q.bod(0.6, 0, 1.25), fov: 42 }), f: () => { T.boci = false; g.snd.play('dieta', sa.pos.x, sa.pos.z, 1.4); }, say: [['kristina', 'Už je tu! Je to dievča!']] },
    { u: [0.76, 0.96], t: 3.4, kam: (q) => ({ p: mb(-45.6, -5.3, 1.75), l: ((a) => [a[0], a[1] - 0.4, a[2]] as V3)(q.bod(0, -0.5, 0.5)), fov: 40 }), say: [['semafor', 'Voľno! Celé nebo máte voľné!']] },
    { u: [0.96, 1], t: 0.12, kam: (q) => ({ p: mb(-39, 5.4, 0.5), l: q.bod(0.5, 0, 0.9), fov: 44 }) },
    { z: [0, 44], t: 3.4, ease: (k) => 1 - (1 - clamp(k)) ** 2, kam: (q, k) => ({ p: mb(-39 - k * 9, 5.4, 0.5 + k * 0.5), l: q.bod(0.5, 0, 0.9), fov: 44 }), f: () => { g.snd.play('crash', sa.pos.x, sa.pos.z, 0.9); g.snd.play('pisk', sa.pos.x, sa.pos.z, 1); for (const e of [-0.8, 0.8]) { const a = T.bod(-1.6, e, 0.1); g.fx.sparks(a[0], a[1], a[2], 14); g.fx.dust(a[0], a[1], a[2], 0xb8b0a0, 2); } } },
  ]); return T;
}
/** oba brehy sa prvý raz rozprávajú cez medzeru */
async function zaver(m: Run, S: Stav, ZD: number) {
  const { sa, H: h, su, stoj } = S, p = P(), d = p.h, YW = m24(0).yaw, Y = m24(0).y, W = (a: number, b: number, y = 0): V3 => mb(a, b, y), w2 = (a: number, b: number): P2 => { const q = m24(a, b); return [q.x, q.z]; }, hlad = (q: Human, a: number, b: number) => { const c = m24(a, b); q.yaw = Math.atan2(c.x - q.x, c.z - q.z); }, plac = () => g.snd.play('dieta', ...w2(-27.8, 0.4), 1.2), jasot = () => { for (const [a, b] of [[2, -3], [-29, 2]]) { const q = m24(a, b); g.snd.play('plac', q.x, q.z, 1.2); } for (const q of su) if (q.mode !== 'hands') q.set('hands'); };
  let ne: Human = null as any, ma: Human = null as any, ra: Human = null as any, ku: Human = null as any, pes: Dobry = null as any;
  const pri = () => { sa.lights = true; stoj(h.kristina, ZD + 4.1, -0.9, YW); h.kristina.visible = true; hlad(h.kristina, ZD + 9, 1.5); stoj(h.zenichk, ZD + 4.6, 1.7, YW); hlad(h.zenichk, ZD + 10, 2.6); p.warp(...w2(ZD + 0.6, 2.7), YW + Math.PI, m24(ZD).y); hlad(d, ZD + 8, 3); };
  await scene(m, () => { g.fx.dust(sa.pos.x, sa.pos.y, sa.pos.z, 0xd8d4cc, 2); p.leave(true); g.peds.unboard(h.zenichk); pri(); S.cas.k = 19.0; }, 0.25);
  await m.cut([{ p: W(ZD + 9.4, 3.7, 1.35), q: W(ZD + 8.9, 3.3, 1.3), l: W(ZD + 3, 0.7, 1.15), t: 5, fov: 42, say: [['zenichk', 'Moja dcéra sa narodila vo vzduchu!']] }, { p: W(ZD + 9.0, 1.6, 0.9), q: W(ZD + 8.6, 1.3, 0.95), l: W(ZD + 4.4, 0.5, 0.75), t: 4.4, fov: 44, f: () => { h.zenichk.nazemi = true; h.zenichk.set('lie'); g.snd.play('body', h.zenichk.x, h.zenichk.z, 1); }, say: [['kristina', 'Mama aj dcéra sú v poriadku. Otec menej.']] }], { keep: true });
  /* o chvíľu: pri hrane stoja obe strany */
  await scene(m, () => {
    S.cas.k = 19.08; h.zenichk.nazemi = false; h.zenichk.set('idle'); h.hmla.set('idle'); const YV = YW + Math.PI; ne = actor(m, 'nevestak', ...w2(-30.4, -0.7), YV, 'idle'); ne.ai.mute = true; ma = osoba(m, 'Pani matrikárka', ...w2(-28.8, -2.0), YV, 'idle', 'free', 31, { skin: 0xf0c8ac, top: 0x5a2f56, bottom: 0x5a2f56, shoes: 0x1c1c20, hair: 0x8a4a2a, extra: 0xe0c060, face: 24, mask: MA.BUN | MA.SKIRT | MA.GLASS, h: 0.95, wide: 1.08 }); ku = actor(m, 'kukatkova', ...w2(2.9, -5.0), YW, 'idle');
    const q = m24(-24.75, 0); kul(rekvizita(m, paskaM(), q.x, q.z, YW, q.y)); const n = m24(-30.4, -0.7); kul(rekvizita(m, nosidla(), n.x, n.z, YV + H, n.y)); stoj(ne, -30.28, -0.7, YV, 'sit'); ne.y += 0.16; stoj(h.kristina, -28.0, 0.4, YV, 'kolis'); pred(m, h.kristina, dietatko(), 0.27, 1.215, 0, 0.02); stoj(ma, -28.6, -2.1, YV, 'noviny'); hlad(ma, -27, 0.4); pred(m, ma, matrika(), 0.36, 1.2, 0.5); stoj(h.semafor, -28.3, 2.7, YV); stoj(h.zenichk, -31.2, -1.6, YV - 0.2); stoj(su[5], -29.0, 4.6, YV); stoj(su[6], -28.6, -4.0, YV); stoj(su[7], -28.0, -5.3, YV); p.warp(...w2(-28.8, 1.5), YV, m24(-28.8).y); stoj(h.ondrej, 1.6, -1.3, YW); stoj(h.nina, 1.3, -2.5, YW); stoj(h.olivia, 1.5, -3.7, YW); stoj(ku, 2.4, -5.0, YW); stoj(h.hmla, 2.0, 4.4, YW); stoj(h.dymo, 2.9, 5.3, YW); stoj(su[0], 3.6, -1.8, YW); stoj(su[1], 4.0, -3.2, YW); stoj(su[2], 4.4, -5.4, YW); stoj(su[3], 4.6, 4.6, YW); stoj(su[4], 5.8, 5.5, YW);
    ra = actor(m, 'rampa', ...w2(-58, 0.5), YV, 'idle'); ra.ai.kind = 'free'; ra.ai.mute = true; ra.y = m24(-58).y; pes = pesMisia(m, ...w2(-52, 1.4), YV); pes.obojok(true); pes.y = m24(-52).y; pes.vezmi(kolik24());
  }, 0.4);
  await m.cut([
    { p: W(-26.3, 1.1, 1.72), q: W(-26.7, 0.95, 1.66), l: W(-28.0, 0.36, 1.36), t: 3.6, fov: 36, f: () => { plac(); }, say: [['kristina', 'Máme dievča! Počujete ma?']] },
    { p: W(-13, 21, 3.4), q: W(-12, 17.5, 3.0), l: W(-12, 0, 0.9), t: 3.4, fov: 62, f: () => { jasot(); }, uz: { p: W(-13, 47, 7), q: W(-12, 43, 6) } },
    { p: W(-0.6, -5.7, 1.65), q: W(-0.4, -5.5, 1.62), l: W(2.4, -4.4, 1.35), t: 4.4, fov: 40, f: () => { ku.set('noviny'); }, say: [['kukatkova', 'Píšem! Obchvatom prešla prvá osoba. Váži tri kilá a kričí.']] },
    { p: W(-26.0, -0.4, 1.62), q: W(-26.1, -0.6, 1.6), l: W(-28.8, -1.5, 1.38), t: 4, fov: 44, f: () => { for (const q of su) q.set('idle'); }, say: [['Pani matrikárka', 'A ku ktorému brehu ju mám zapísať?']] },
    { p: W(-1.0, -0.5, 1.6), q: W(-0.8, -0.6, 1.6), l: W(1.7, -1.9, 1.42), t: 3.2, fov: 40, say: [['ondrej', 'K nášmu! Tu sa odrazila!']] },
    { p: W(-26.2, 1.6, 1.62), q: W(-26.3, 1.7, 1.6), l: W(-28.5, 2.6, 1.42), t: 3.2, fov: 40, f: () => { h.semafor.set('hands'); }, say: [['semafor', 'K nášmu! Tu dopadla!']] },
    { p: W(-12, 14.5, 2.2), q: W(-12, 13.5, 2.2), l: W(-12, 0, 0.9), t: 2.4, fov: 66, uz: { p: W(-12, 45, 6), q: W(-12, 43, 6) }, f: () => { plac(); for (const q of su) q.set('hands'); } },
    { p: W(-1.2, -3.4, 1.62), q: W(-1.0, -3.4, 1.6), l: W(1.4, -3.2, 1.42), t: 4, fov: 40, f: () => { for (const q of su) q.set('idle'); }, say: [['olivia', 'Napíšte Šaľa-Veča. S pomlčkou.']] },
    { p: W(-26.2, -0.9, 1.62), q: W(-26.3, -1.0, 1.6), l: W(-28.6, -2.0, 1.4), t: 3.6, fov: 38, say: [['Pani matrikárka', 'A aká dlhá má byť tá pomlčka?']] },
    { p: W(-12, -0.6, 30), q: W(-12, -0.6, 38), l: W(-12, 0, 0), t: 6, fov: 56, f: () => { g.hud.big('ŠAĽA – VEČA', 'dvadsaťštyri metrov', 'pass', 5.4); }, say: [['nina', 'Dvadsaťštyri metrov.']] },
    { p: W(-27.6, 1.6, 1.5), q: W(-27.8, 1.4, 1.46), l: W(-30.4, -0.3, 1.18), t: 6, fov: 42, f: () => { hlad(d, -30.4, -0.7); hlad(h.kristina, -30.4, -0.7); }, say: [['nevestak', 'Bude sa volať Dobromila.'], ['dano', 'Po babke?'], ['nevestak', 'Po psovi. Ten to celé vyňuchal.']] },
  ] as Shot[], { keep: true });
  /* Rampa beží za psom, pes nesie posledný kolík */
  const beh = chod(m, ra, [w2(-34.2, 1.9)], 5.4, () => { ra.set('idle'); }); pes.daj([{ p: w2(-32.2, 2.4), v: 5.2 }, { sed: 9 }]); for (const q of [d, h.kristina, h.semafor, h.zenichk, ma, su[5], su[6], su[7]]) hlad(q, -36, 1.6); void beh;
  await m.cut([
    { p: W(-28.4, 4.2, 1.5), q: W(-28.6, 4.0, 1.45), l: W(-44, 1.0, 0.9), m: W(-34, 1.9, 1.1), t: 5, fov: 44, say: [['rampa', 'Zlodej! Vráť mi ten kolík! Stáť!']] },
    { p: W(-31.6, 0.2, 1.62), q: W(-31.8, 0.5, 1.6), l: W(-34.3, 2.0, 1.42), t: 7, fov: 40, f: () => { ra.set('idle'); hlad(ra, -30, 1.4); }, say: [['rampa', 'Dvadsať rokov budujem kolónu a vy ju preletíte!'], ['rampa', 'Zo Šale ani pes neni dobrý!']] },
    { p: W(-33.2, 4.9, 0.95), q: W(-33.2, 4.5, 0.9), l: W(-33.3, 2.0, 0.55), t: 4.6, fov: 42, f: () => { pes.daj([{ p: w2(-33.4, 2.0), v: 1.3, r: 0.25 }, { f: () => { const o = pes.pusti(true); if (o) { kul(o); o.rotation.set(H, YW + 0.4, 0); m.clean(() => o.removeFromParent()); } g.snd.play('wood', pes.x, pes.z, 0.8); } }, { sed: 9 }] as any); hlad(ra, -33.2, 2.1); } },
    { p: W(-0.9, -0.2, 1.6), q: W(-0.7, -0.3, 1.58), l: W(1.6, -1.6, 1.42), t: 3.6, fov: 36, say: [['ondrej', 'Ale je. Volá sa tak.']] },
    { p: W(-31.2, 3.5, 1.25), q: W(-31.4, 3.3, 1.2), l: W(-34, 1.9, 0.95), t: 2.6, fov: 42, f: () => { srdcia(pes.x, pes.y + 0.9, pes.z, 6); g.snd.play('stek', pes.x, pes.z, 1); } },
    { p: W(-31.4, 0.4, 1.62), q: W(-31.6, 0.5, 1.6), l: W(-33.7, 2.6, 1.38), t: 12, fov: 46, uz: { p: W(-31.4, 4.1, 1.62), q: W(-31.5, 4.2, 1.6), l: W(-33.6, 2.7, 1.38) }, f: () => { stoj(h.semafor, -32.9, 3.4, YW, 'idle'); hlad(h.semafor, -34.2, 1.9); hlad(ra, -32.9, 3.4); }, say: [['semafor', 'Dvadsaťštyri kolíkov, dvadsaťštyri pokút, pán Rampa.'], ['rampa', 'A v čom sa platí?'], ['semafor', 'V metroch. Jeden za každú noc.']] },
    { p: W(-31.0, 0.9, 1.6), q: W(-31.1, 1.0, 1.58), l: W(-28.2, 0.6, 1.4), t: 5, fov: 42, uz: { l: W(-28, 0.2, 1.4) }, f: () => { hlad(h.kristina, -33.6, 1.8); hlad(d, -33.6, 1.8); }, say: [['rampa', 'A čo budú robiť moji stojaci?'], ['kristina', 'Stáť budeme my. Vy budete robiť.']] },
    { p: W(-15, 24, 7), q: W(-14, 28, 9.5), l: W(-12, 0, 0.4), t: 6.4, fov: 58, uz: { p: W(-14, 44, 9), q: W(-13, 52, 13) }, f: () => { jasot(); }, say: [['olivia', 'Zajtra o siedmej! Kto má dosku, nech ju prinesie!']] },
  ] as Shot[], { keep: true });
}
/** o mesiac: provizórny most stojí a Rampa na ňom púšťa autá */
async function epilog(m: Run, S: Stav) {
  const { H: h, su, stoj, sa } = S, p = P(), d = p.h, YW = m24(0).yaw, W = (a: number, b: number, y = 0): V3 => mb(a, b, y), w2 = (a: number, b: number): P2 => { const q = m24(a, b); return [q.x, q.z]; }; let ra: Human = null as any, ku: Human = null as any, ne: Human = null as any, pes: Dobry = null as any, off: (() => void) | null = null, chodte = false; const na3 = (q: Human, a: number, b: number) => { const c = m24(a, b); q.y = c.y; };
  await scene(m, () => {
    otvorObchvat(true); off = stavMost(); m.clean(() => off?.()); S.cas.k = 9.4; S.Z.von(); sa.moveKin(...((q) => [q.x, q.y - 40, q.z] as V3)(m24(-120, 0)), 0, 0); for (const o of KUL) o.visible = false; ra = actor(m, 'rampa', ...w2(3.2, 4.7), YW, 'idle'); stoj(ra, 3.2, 4.7, YW + H, 'podaj'); const te = terc(); pred(m, ra, te, 0.36, 1.12, 0, 0.17); let ot = 0; m.on('tick', (dt: number) => { ot = damp(ot, chodte ? Math.PI : 0, 7, dt); te.userData.ot = ot; }); ku = actor(m, 'kukatkova', ...w2(-27, -4.9), YW, 'idle'); stoj(ku, -27, -4.9, YW + Math.PI - 0.6, 'noviny'); { const z = matrika(); z.scale.setScalar(0.62); pred(m, ku, z, 0.34, 1.12, 0.5); } ne = actor(m, 'nevestak', ...w2(-2, 0.4), YW, 'idle'); stoj(ne, -1.4, -2.2, YW); stoj(h.zenichk, -1.6, -3.2, YW); pred(m, h.zenichk, kocik(), 0.98, 0); for (const [q, a, b, y] of [[h.ondrej, -29, 4.6, -H], [h.nina, 14, 4.8, H], [h.hmla, 22, -4.8, -H], [h.dymo, 23.2, -4.7, -H], [h.semafor, -46, -4.8, -H], [h.kristina, 20, 5, H], [su[0], -50, 4.9, -H], [su[1], 30, 4.7, H], [su[2], -52, -4.6, H], [su[3], 40, -4.6, H], [su[4], -60, 4.4, H], [su[5], 26, -1.4, 0], [su[6], -58, -3.9, 0], [su[7], 9, -2.4, 0]] as [Human, number, number, number][]) stoj(q, a, b, YW + y, 'idle'); /* chodci idú po ľavej strane, aby neprešli pred kamerou */ chod(m, su[5], [w2(-20, -1.6)], 1.4); chod(m, su[6], [w2(12, -3.9)], 1.3); chod(m, h.zenichk, [w2(-22, -3.2)], 1.15); chod(m, ne, [w2(-21.8, -2.2)], 1.15);
    pes = pesMisia(m, ...w2(-11.2, 3.1), YW); pes.obojok(true); pes.mod = 'sed'; pes.y = m24(-11).y; stoj(h.olivia, -12.6, 4.1, YW + H, 'cross'); p.warp(...w2(-11.4, 4.2), YW + H, m24(-11).y + 0.05); const t = m24(-34, 5.4); rekvizita(m, tabulaMesta(), t.x, t.z, YW + Math.PI, t.y); void na3; void d;
  }, 0.7);
  m.clean(() => {}); g.hud.big('O mesiac', 'Provizórny most. Dočasne. Navždy.', 'pass', 4.2);
  await m.cut([
    { p: W(6, 30, 9), q: W(-4, 26, 7), l: W(-12, 0, 0.6), t: 6.5, fov: 52, uz: { p: W(5, 46, 13), q: W(-5, 42, 11) } },
    { p: W(-24.2, -2.2, 1.7), q: W(-24.4, -2.6, 1.66), l: W(-27.2, -4.7, 1.32), t: 5, fov: 42, say: [['kukatkova', 'Deň prvý. Všetci prešli. Nemám si čo písať.']] },
    { p: W(0.2, 2.4, 1.6), q: W(0.4, 2.7, 1.58), l: W(3.2, 4.7, 1.4), t: 5.4, fov: 40, f: () => { ra.yaw = Math.atan2(m24(0.4, 2.7).x - ra.x, m24(0.4, 2.7).z - ra.z); m.wait(0.9).then(() => { chodte = true; g.snd.play('swing', ra.x, ra.z, 0.7); }).catch(() => {}); }, say: [['rampa', 'Choďte. Prosím vás, choďte. Ani neviete, ako ma to bolí.']] },
    { p: W(-12.4, -0.6, 1.7), q: W(-12.2, 0.2, 1.62), l: W(-12, 4.6, 1.05), t: 8, fov: 44, say: [['olivia', 'Na papieri má povolenie na pol roka.'], ['dano', 'A naozaj?'], ['olivia', 'Provizórne veci tu vydržia najdlhšie.']] },
    { p: W(-30.4, 2.5, 1.05), q: W(-31.0, 2.9, 1.0), l: W(-34, 5.2, 1.2), t: 5, fov: 46, f: () => { pes.poloz(...w2(-34.4, 4.6), YW - H * 0.4, m24(-34).y); pes.mod = 'noha'; pes.rad = 1; } },
  ] as Shot[], { keep: true });
}

const skok: Mission = { id: 'skok', name: 'Dvadsaťštyri metrov', sub: 'Stojíme pri sebe', ico: 'D', npc: 'olivia', req: ['povest'], rew: 1000, run: async (m) => {
  const p = P(), d = p.h, hu = g.traffic.density, pe = g.peds.density; m.clean(() => { g.traffic.density = hu; g.peds.density = pe; }); KUL.length = 0; if (!m.retry) BOD.skok = 0; const B0 = BOD.skok ?? 0; let pes: Dobry = null as any;
  if (B0 < 0.5) {
    if (!m.retry) {
      const [ox, oz] = [g.peds.get('olivia')!.x, g.peds.get('olivia')!.z]; await scene(m, () => { if (g.hour < 9 || g.hour > 16.5) g.hour = 15.8; wx('jasno'); stand(ox + 2.1, oz + 0.7, ox, oz); pes = pesMisia(m, ox + 1.5, oz + 2.0, Math.atan2(-1, -1.2)); pes.obojok(true); pes.mod = 'sed'; });
      const ol = g.peds.get('olivia')!; await conv(m, [['olivia', 'Premerala som to znova. Stále chýba dvadsaťštyri metrov.'], ['dano', 'Tak ich dostavajme.'], ['olivia', 'Nemám podľa čoho. Kolíky v poli sú falošné. Dvadsaťštyri pravých niekto odniesol.'], ['dano', 'A ako sa spozná pravý?'], ['olivia', 'Má na hlave moju pečiatku. A vonia ako moja taška.']], { keep: true });
      const kz = kolikZblizka(), [kx, kk] = [ox + 1.0, oz + 1.55]; rekvizita(m, kz, kx, kk, 0.6); await m.cut([{ p: [kx + 0.24, 0.98, kk + 0.34], q: [kx + 0.2, 0.93, kk + 0.28], l: [kx, 0.63, kk], t: 3.4, fov: 34, f: () => { pes.poloz(kx + 0.1, kk + 0.62, Math.atan2(-0.1, -0.62)); pes.mod = 'cuch'; pes.rad = 3; g.snd.play('cuch', kx, kk, 1); } }, { ...ots(d, ol, 1, 4, 40), say: [['dano', 'Dobrý, privoňaj. Teraz si na rade ty.']] }, { p: [kx + 2.4, 0.9, kk + 3.0], q: [kx + 2.2, 0.95, kk + 2.6], l: [kx + 3.5, 0.6, kk - 3], m: [kx + 12, 1.2, kk - 9], t: 4.6, fov: 50, f: () => { pes.ukaz('!', 1); pes.daj([{ stek: 1 }, { p: [kx + 30, kk - 18], v: 7.6 }]); }, say: [['olivia', 'Beží rovno k motorestu.']] }], { keep: true });
    }
    await zahrada(m, pes); BOD.skok = 0.5;
  }
  if (B0 < 1) { pes?.off(); await oslava(m); BOD.skok = 1; }
  const S = await stavba(m, B0); if (B0 < 2) BOD.skok = 2; const v = await jazda(m, S, B0 >= 2), T = await preskok(m, S, v); await zaver(m, S, T.d); await epilog(m, S);
  await m.fade(1, 0.6); const z = m24(-62, 3); vezmiPsa(true); m.free(); stand(z.x, z.z); p.warp(z.x, z.z, z.yaw + Math.PI, z.y); await m.wait(0.3); void g.hud.fade(0, 0.8); void chat;
} };

export const SAL10 = [skok];
