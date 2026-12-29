import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { clamp, hypot2 } from '../core/util';
import type { Human } from '../actors/human';
import type { Train } from '../veh/train';
import { PM, PY, SCH, pd, pdS, pdyaw } from '../world/poldom';
import type { Mission, Run } from './core';
import { Guard, lane } from './ai';
import { call, conv, scene, wx } from './scene';
import { ensureCar } from './story1';
import { ukon } from './story3';
import { BOD, sebastianMisia } from './gal';
import { H, postav, rekvizita } from './galset';
import { drzi } from './lupk';
import { nesie, predBruchom, vRuke } from './sncset';
import { Pes, Vyzva, dukazy, hlavicka, klobasa, pilka, polfotky, polperina, trpaslik } from './polset';
import { D3, pole } from './pol1';

/** Výstraha: v noci na dvor, trpaslíkovi dolu hlavu a s ňou hore na vankúš. Zvieratá aj ľudia ostávajú celí. */
type P2 = [number, number]; type V3 = [number, number, number]; type Q = [number, number]; type Veta = [string, string];
const P = () => g.player, R = Math.random, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z), iny = <T>(a: T[]) => a[Math.floor(R() * a.length)];
/** bod v dome, výška od základov */
const W3 = (s: number, o: number, y: number): V3 => { const [x, z] = pd(s, o); return [x, y, z]; };
/** obchôdzka polobrata po pravej polovici dvora; na prvom bode sa bratia striedajú */
const WAY: Q[] = [[16.6, 3], [11.3, 3], [11.3, 12.8], [15.9, 15.3], [20.4, 14.6], [20.4, 8.2]], ODDYCH: Q = [17.9, 1.1];
/** hlava trpaslíka v náručí */
const vNaruci = (h: Human, o: THREE.Object3D) => predBruchom(h, o, 0.88, 0.33);
/** čo si povedia pri striedaní */
const ZMENA: Veta[][] = [
  [['edo', 'Moja polovica zmeny skončila.'], ['ivo', 'Moja sa ešte nezačala.'], ['edo', 'Tak kto teraz stráži?'], ['ivo', 'Nikto. Je prestávka.']],
  [['ivo', 'Požičaj mi tú bundu.'], ['edo', 'Bundu mám ja, ty máš nohavice. Tak sme sa dohodli.'], ['ivo', 'Ale mne je zima hore.'], ['edo', 'A mne dole.']],
  [['edo', 'Koľko nám šéf vlastne platí?'], ['ivo', 'Presne polovicu.'], ['edo', 'Z čoho?'], ['ivo', 'To nepovedal.']],
];
/** čo hovorí zo sna, keď prestane chrápať */
const SNY: Veta[] = [['polovica', 'Polovicu… ja chcem len polovic…'], ['polovica', 'Mami… a kde je druhá ponožk…'], ['polovica', 'Nie celú… to je na mňa vež…'], ['polovica', 'Pol koláča… a tú väčšiu pol…']];

export const vystraha: Mission = { id: 'vystraha', name: 'Výstraha', sub: 'Trpaslík nič neurobil', ico: 'Ď', npc: 'duri', req: ['tien'], rew: 360, run: async (m) => {
  const p = P(); if (!m.retry) BOD.vystraha = 0; const noc = () => { g.hour = 23.5; wx('jasno'); };
  if (!m.retry) await conv(m, [['duri', 'Nika volala. Vraj ideš v noci niekoho píliť.'], ['dano', 'Trpaslíka. Zlatého. Vydierač ho má radšej ako ľudí.'], ['duri', 'A to ako pomôže?'], ['dano', 'Poznáš ten film, kde sa pán zobudí vedľa konskej hlavy?'], ['duri', 'Dano! Na zvieratá sa nesiaha!'], ['dano', 'Veď preto trpaslík. Je zo sadry.'], ['duri', 'Tak to je iné. Tu máš pílku po otcovi. Chýba jej pár zubov. Presne tých istých ako jemu.'], ['dano', 'A tá klobása?'], ['duri', 'Pre psa. Na zvieratá sa nesiaha, zvieratá sa kŕmia. A píľ, len keď je hluk. Sadra škrípe ako moje kolená.']]);
  if (BOD.vystraha < 1) {
    await scene(m, () => { noc(); const s = lane(6978, 1236, 6800, 1330); ensureCar(m, 'fabka', s.x, s.z, s.yaw, { col: 4 }); }); const c = pd(31, 25.2); let vol = false;
    m.on('tick', () => { if (!vol && !g.freeze && near(...c) < 900) { vol = true; void m.talk([['nika', 'Dano, ten dvor strážia dvaja bratia. Každý na polovičný úväzok.'], ['dano', 'A druhú polovicu?'], ['nika', 'Vtedy sa striedajú a hádajú. Nestráži nikto.']]).catch(() => {}); } });
    await m.goto(c[0], c[1], { r: 6, stop: true, text: 'Choď k *polovičnému domu* na Bratislavskej a zastav obďaleč' }); BOD.vystraha = 1;
  }

  /* ------------------------------------------------------------------ nočný dvor ------------------------------------------------------------------ */
  const hlO = BOD.vystraha > 1; let T = null as any, po: Human = null as any, GU: Guard[] = [], pes: Pes = null as any, hv: THREE.Object3D = null as any; const [tx, tz] = pd(...PM.trpaslik), ty = town.height(tx, tz) + 0.63;
  await scene(m, () => {
    noc(); if (p.car) p.leave(true); const q = hlO ? pd(3.2, 11.6) : pd(30, 24.6); p.warp(q[0], q[1], hlO ? pdyaw(0, -1) : pdyaw(-1, 0)); p.yaw = p.h.yaw; sebastianMisia(m); g.trains.hold = true; m.clean(() => { g.trains.hold = false; }); for (const t of [...g.trains.list]) if (t.tr < 4) g.trains.remove(t);
    T = trpaslik(); T.hlava.visible = !hlO; rekvizita(m, T.o, tx, tz, pdyaw(0.12, 1), ty); const st = polfotky(10); st.scale.setScalar(0.42); st.position.y = 0.55; T.o.add(st);
    /* spiaci: hlavou k čelu postele, jedna noha pod perinou */
    const [px, pz] = pd(7.86, -2.84); po = pole(m, 'polovica', px, pz, pdyaw(1, 0), 'lie'); po.nazemi = true; m.clean(() => { po.nazemi = false; }); const pr = polperina(), [ex, ez] = pd(7.2, -2.62); rekvizita(m, pr, ex, ez, pdyaw(1, 0), 3.56); m.on('tick', () => { if (po.mode === 'lie') { po.x = px; po.z = pz; po.y = 3.5; po.v = 0; } pr.scale.y = 1 + 0.1 * Math.sin(m.t * 1.9); });
    const w = WAY.map((k) => pd(...k)), a = pole(m, 'edo', ...pd(17, 15.2), pdyaw(1, -0.2)), b = pole(m, 'ivo', ...pd(...ODDYCH), pdyaw(-0.35, 1), 'sed'); GU = [new Guard(m, w, a, hlO ? 10 : 9), new Guard(m, w, b, hlO ? 10 : 9)]; GU[0].k = 4; GU[1].k = 1; GU[1].vidi = false;
    m.car('polovicka', ...pd(13.55, 6.5), pdyaw(0, -1), { dirt: 0.05 }).tag = 'noenter'; pes = new Pes(...pd(9.3, 5.5), pdyaw(0.2, 1), hlO ? 'stoj' : 'spi').do(m);
  });
  const vz = new Vyzva(m), hw = pd(7, -3), dom = () => near(...hw), hore = () => p.pos.y > 2.6; let faza: 'dvor' | 'hlava' | 'koniec' = hlO ? 'hlava' : 'dvor', pop = false, bud = 0, chr = 3.8, dl = 3.8, spi = true, zv = 0, rec = false, pilim = false, vl: Train | null = null, ps: 'spi' | 'steka' | 'zere' | 'kamos' = hlO ? 'kamos' : 'spi', zobud = false; const bolo: Record<string, boolean> = {};
  const hovor = (L: Veta[], d = 0) => { if (rec || pop) return false; rec = true; (async () => { if (d) await m.wait(d); await m.talk(L); })().catch(() => {}).finally(() => { rec = false; }); return true; }, raz = (id: string, L: Veta[], d = 0) => { if (!bolo[id] && hovor(L, d)) bolo[id] = true; };
  const poplach = (why: string, h?: Human) => { if (pop || faza === 'koniec') return; pop = true; g.snd.ui('star'); if (h) g.snd.play('pistalka', h.x, h.z, 1.3); m.wait(1.2).then(() => m.abort(why)).catch(() => {}); };
  /** prekrýva hluk nákladný vlak? */
  const vlak = () => { if (!vl || !g.trains.list.includes(vl)) return false; const s = g.trains.near(vl.tr, tx, tz).s; return vl.s > s - 85 && vl.s - vl.len < s + 60; };

  /* ---------- chrápanie: každý hluk mimo neho budí ---------- */
  m.on('tick', (dt: number) => {
    if (g.freeze || pop || faza === 'koniec') { m.bar('Chrápe', -1); m.bar('TICHO!', -1); return; } const D = dom(), tu = D < 24, hl = vlak(); if (D > 230) { m.abort('Odišiel si. Sebastián má hlavu, vydierač má fotku.'); return; }
    chr -= dt; if (chr <= 0) { spi = !spi; chr = dl = spi ? 3.7 + R() * 1.7 : 1.7 + R() * 1.1; zv = 0; if (!spi && tu && R() < 0.4 && !pilim) hovor([iny(SNY)]); } if (spi && (zv -= dt) < 0) { zv = 1.75; g.snd.play('polchrap', po.x, po.z, 1.9); const q = W3(6.4, -2.9, 3.9); for (let i = 0; i < 3; i++) g.fx.add(8, q[0], q[1] + i * 0.14, q[2], 0.12 * (R() - 0.5), 0.35, 0.1, 1.6, 0.06 + i * 0.03, 0.14 + i * 0.06, 0xd8e4ff, 0.6, 0, 0.6); }
    if (spi && tu && D < 17) raz('chrape', [['dano', 'Chrápe len pri nádychu. Výdych si asi necháva na zajtra.']], 0.4);
    const v = hypot2(p.vel.x, p.vel.z), [s, o] = pdS(p.pos.x, p.pos.z), dnu = s > 0.2 && s < 7.2 && o < -0.2 && o > -8 && p.pos.y > 0.12; if (dnu && !spi && !hl && v > 0.5 && dl - chr > 0.35) { bud += dt * (v > 4.4 ? 0.95 : 0.5); if ((zv -= dt) < 0) { zv = 0.45; g.snd.play('vrzg', p.pos.x, p.pos.z, 0.9); } } else if (dnu && p.running && !hl) bud += dt * 0.22;
    bud = clamp(bud - (pilim ? 0.012 : 0.045) * dt); m.bar('Chrápe', tu && !hl && spi ? clamp(chr / dl) : -1); m.bar('TICHO!', tu && !hl && !spi ? clamp(chr / dl) : -1); m.bar('Budí sa', bud > 0.012 ? bud : -1); if (bud > 0.5) raz('skripe', [['edo', 'Počuješ? Niečo tu škrípe.'], ['ivo', 'To šéf. Škrípe zubami. Na jednej strane.']]);
    if (bud >= 1) poplach('Zobudil sa a zavolal políciu. Teda polku, ale prišla celá.');
  });

  /* ---------- polobratia: medzi zmenami nestráži nikto ---------- */
  let ak = 0, st = 0, nS = 0, boj = 0; m.on('tick', (dt: number) => {
    if (g.freeze || faza === 'koniec') return; const A = GU[ak], B = GU[1 - ak]; for (const q of GU) if (q.h.ai.out || q.h.rp || q.h.ai.kind !== 'free') { boj += dt; if (boj > 1.6) poplach('Štvrtina kričal na plný úväzok. Zobudil aj tú polovicu domu, čo nestojí.', q.h); return; }
    const kSebe = (h: Human, c: Human) => h.turn(Math.atan2(c.x - h.x, c.z - h.z), dt, 6), sadni = (h: Human) => { const [x, z] = pd(...ODDYCH); if (h.mode === 'sed') return; if (h.mode !== 'idle') h.set('idle'); if (g.peds.move(h, x, z, 1.25, dt) < 0.3) { h.v = 0; h.yaw = pdyaw(-0.35, 1); h.set('sed'); } };
    if (st > 0) { st -= dt; if (B.h.mode === 'sed') B.h.set('idle'); A.h.v = B.h.v = 0; kSebe(A.h, B.h); kSebe(B.h, A.h); if (st <= 0) { ak = 1 - ak; B.k = 1; B.vidi = true; B.see = 0; } return; }
    sadni(B.h); const k0 = A.k; let see = A.update(dt); if (p.pos.y > 1.7) see = A.see = 0; m.bar('Stráž', see > 0.02 ? see : -1); if (see > 0.35) vz.ukaz('VIDÍ ŤA!', 0.15); if (see >= 1) { poplach(iny(['Edo a Ivo ťa chytili. Každý za jednu ruku.', 'Stráž ťa zbadala. Na polovičný úväzok, ale zbadala.']), A.h); return; }
    if (k0 === 0 && A.k === 1) { A.vidi = false; A.see = 0; m.bar('Stráž', -1); st = 10.5; hovor(ZMENA[nS++ % ZMENA.length]); if (faza === 'dvor' && !bolo.zmena) { bolo.zmena = true; g.hud.toast('Polobratia sa striedajú. *Teraz* nestráži nikto.'); } }
    if (B.h.mode === 'sed' && near(B.h.x, B.h.z) < 3.4 && !hore()) { B.h.turn(Math.atan2(p.pos.x - B.h.x, p.pos.z - B.h.z), dt, 4); raz('volno', [[B.h === GU[0].h ? 'edo' : 'ivo', 'Ja vás nevidím. Mám voľnú polovicu zmeny.']]); }
  });

  /* ---------- jazvečík Polka ---------- */
  let ks = 0, kt = 0, kv = 0; const VYH: [number, number, number][] = [[3, 10, 0.8], [17.4, 11.2, 2.7], [9.4, 3.4, 0.85], [13.55, 6.5, 1.7]], K0 = ukon(m, 'Dať Polke klobásu', 2.1, () => (ps === 'spi' || ps === 'steka') && !g.freeze && !pilim && !pop, () => {
    ps = 'zere'; ks = 0; m.bar('Polka šteká', -1); pes.mod = 'sed'; pes.v = 0; pes.rad = 9; g.snd.play('jedlo', pes.x, pes.z, 1); const kl = klobasa(), y = pes.yaw, of = postav(kl, pes.x + Math.sin(y) * 0.42, pes.z + Math.cos(y) * 0.42, y, town.height(pes.x, pes.z) + 0.05); m.clean(of); m.wait(3.2).then(() => { of(); ps = 'kamos'; pes.mod = 'stoj'; }).catch(() => {}); hovor([['dano', 'Zjedla polovicu a druhú zahrabala. Celá po pánovi.']], 1.1); bolo.klob = true;
  });
  m.on('tick', (dt: number) => {
    if (g.freeze || !pes) return; K0.x = pes.x; K0.z = pes.z; const D = near(pes.x, pes.z), [s, o] = pdS(p.pos.x, p.pos.z), ziel = (): P2 => { let a = clamp(s, -6.3, 20), b = clamp(o, -7, 18.3); if (b < 0.7 && a < 7.6) a = 7.8; for (const [cs, co, r] of VYH) { const d = hypot2(a - cs, b - co); if (d < r) { a = cs + ((a - cs) / (d || 1)) * r; b = co + ((b - co) / (d || 1)) * r; } } return pd(a, b); }, kHracovi = () => { pes.v = 0; pes.yaw = Math.atan2(p.pos.x - pes.x, p.pos.z - pes.z); };
    const obid = () => { const [a, b] = pdS(pes.x, pes.z); for (const [cs, co, r] of VYH) { const d = hypot2(a - cs, b - co); if (d < r - 0.1) { const q = pd(cs + ((a - cs) / (d || 1)) * r, co + ((b - co) / (d || 1)) * r); pes.x = q[0]; pes.z = q[1]; } } };
    if (ps === 'spi') { if (D < 4.2 || (p.running && D < 9) || zobud) { ps = 'steka'; pes.mod = 'stoj'; pes.stekni(1.2); kt = 0.9; g.hud.toast('Polka sa zobudila! Daj jej *klobásu*.'); } return; }
    if (ps === 'steka') { const q = ziel(), d = hypot2(q[0] - pes.x, q[1] - pes.z); if (D > 1.35 && d > 0.3) { pes.chod(q[0], q[1], 3.9, dt); obid(); } else kHracovi(); if ((kt -= dt) < 0) { kt = 0.95 + R() * 0.3; pes.stekni(1.1); } ks = clamp(ks + dt / 13); m.bar('Polka šteká', ks); if (ks >= 1) poplach('Polka zobudila celý dom. Pol metra psa, meter hlasu.'); return; }
    if (ps === 'kamos') { const q = ziel(), d = hypot2(q[0] - pes.x, q[1] - pes.z), G = GU[ak], gd = near(G.h.x, G.h.z); if (d > 2.5 || (pes.v > 0 && d > 1.5)) { pes.chod(q[0], q[1], d > 6 ? 4.2 : 2.3, dt); obid(); } else if (pes.mod !== 'sed') { kHracovi(); pes.mod = 'sed'; pes.rad = 3; } kv -= dt; if (G.vidi && gd < 12.5 && kv < 0 && !hore() && D < 7) { kv = 3.4; g.snd.play('kvil', pes.x, pes.z, 0.9); if (!bolo.kvil) { bolo.kvil = true; g.hud.toast('Keď Polka *zakňučí*, blíži sa stráž.'); } } }
  });

  /* ------------------------------------------------------------------ pílenie ------------------------------------------------------------------ */
  const PS = nesie(m, p.h, pilka(), (h, o) => { vRuke(h, o, 0, 0, 0.05); o.rotation.set(0, h.yaw - (pilim ? 0.1 : 0), pilim ? H : 0); });
  if (faza === 'dvor') {
    await m.cut([{ p: D3(17.6, 17.4, 4.6), q: D3(15.2, 14.6, 3.9), l: D3(6, -2.6, 2.9), t: 4.6, fov: 46, say: [['dano', 'Spálňu má otvorenú do dvora. Na štvrtej stene ušetril.']] }, { p: W3(10.2, -5.0, 4.7), q: W3(9.7, -4.8, 4.5), l: W3(6.7, -2.9, 3.6), t: 3.4, fov: 40, say: [['polovica', 'Sebastián… nechoď po trávnik…']] }, { p: D3(11.9, 7.4, 0.7), q: D3(11.4, 7.1, 0.6), l: D3(9.3, 5.5, 0.2), t: 3.2, fov: 40, say: [['dano', 'Jazvečík. Pol metra psa, meter hlasu.']] }]);
    p.yaw = p.h.yaw; m.obj('Prejdi *otvorenou polovicou brány* k zlatému trpaslíkovi'); m.goal(tx, tz, 1.5, 1.7, 'Sebastián'); g.hud.help('Na mape vidíš, kam sa *stráž* pozerá. Vyhni sa svetlu baterky a psa nebuď behom.', '', 11);
    let k = 0, hot = false; const GP = (() => { const y = pdyaw(0, 1), f: P2 = [Math.sin(y), Math.cos(y)], r: P2 = [-Math.cos(y), Math.sin(y)]; return [tx - f[0] * 0.95 - r[0] * 0.2, tz - f[1] * 0.95 - r[1] * 0.2, y] as V3; })();
    const pil = async () => {
      if (pilim || hot) return; pilim = true; m.nogoal(); p.warp(GP[0], GP[1], GP[2]); p.lock = true; p.h.set('pili'); let ph = 0, pp = 0, odi = 0, tv = 0; const von = () => { if (!pilim) return; pilim = false; p.cine = null; p.lock = false; m.bar('Krk', -1); if (p.h.mode === 'pili') p.h.set('idle'); }; m.clean(von); m.obj('Drž *[E]* a píľ, *len keď Polovica chrápe*'); if (!bolo.pil) { bolo.pil = true; hovor([['dano', 'Prepáč, Sebastián. Nie je to nič osobné.']], 0.5); }
      p.cine = () => { const c = g.cam, q = D3(1.45, 12.05, 1.5 + Math.sin(m.t * 0.5) * 0.03), l = D3(3.25, 9.55, 1.42); c.position.set(...q); c.fov = 42; c.up.set(0, 1, 0); c.updateProjectionMatrix(); c.lookAt(...l); c.updateMatrixWorld(); g.gfx.fx.blur = 0; };
      await m.until((dt) => {
        if (pop) return true; if (p.h.mode !== 'pili') p.h.set('pili'); const hl = vlak(), d = drzi(), kry = hl || spi; vz.ukaz(hl ? 'VLAK! PÍĽ NAPLNO!' : spi ? 'CHRÁPE. PÍĽ!' : 'TICHO! NEPÍĽ!', 0.12, d === kry ? 0.55 : 1);
        if (d) { ph += dt * (hl ? 17 : 11); const q = Math.sin(ph); p.h.zoh = q; k += dt * (hl ? 0.135 : kry ? 0.062 : 0.03); if (!kry && dl - chr > 0.3) bud = clamp(bud + dt * 0.42); if (Math.sign(q) !== Math.sign(pp)) { g.snd.play('pil', tx, tz, kry ? 0.7 : 1.1); const c = Math.cos(GP[2]), s = Math.sin(GP[2]); for (let i = 0; i < 3; i++) g.fx.add(8, tx, ty + 0.61, tz, (R() - 0.5) * 0.7 + s * 0.3, 0.5 * R(), (R() - 0.5) * 0.7 + c * 0.3, 0.7, 0.02, 0.05, i ? 0xf4f0e6 : 0xf0c84a, 0.9, 5, 1); } pp = q; T.hlava.rotation.z = -0.13 * k + Math.sin(ph) * 0.012; T.hlava.rotation.x = Math.cos(ph * 0.5) * 0.01; } m.bar('Krk', clamp(k));
        if (k > 0.05 && ps === 'spi') zobud = true; if (ps === 'steka') { g.hud.toast('Najprv *Polka*. Potom krk.'); return true; } if (k > 0.3 && !vl && (tv += dt) > 0.4) { const s = g.trains.near(0, tx, tz).s; vl = g.trains.spawn(0, false, s - 85 - 19 * 7); hovor([['dano', 'Nákladný. Ten prehluší aj svedomie.']], 3.6); } if (k > 0.62) raz('krk', [['dano', 'Nedívaj sa na mňa tak. Už len kúsok.']]);
        odi = Math.abs(g.input.moveX()) + Math.abs(g.input.moveY()) > 0.5 && !d ? odi + dt : 0; return k >= 1 || odi > 0.35;
      }).finally(von);
      if (k >= 1) hot = true; else if (!pop) { m.obj(ps === 'steka' ? 'Upokoj *Polku* a píľ ďalej' : 'Vráť sa k *trpaslíkovi* a dopíľ ho'); m.goal(tx, tz, 1.5, 1.7, 'Sebastián'); }
    };
    const Z = ukon(m, 'Píliť', 1.75, () => !hot && !pilim && !g.freeze && !pop && ps !== 'steka' && ps !== 'zere', () => { void pil().catch(() => {}); }); Z.x = tx; Z.z = tz; await m.until(() => hot);
    /* hlava dolu a pozrieť dovnútra */
    faza = 'koniec'; for (const b of ['Chrápe', 'TICHO!', 'Budí sa', 'Stráž', 'Krk']) m.bar(b, -1); vz.zhasni(); PS(); g.snd.play('stone', tx, tz, 1); hv = hlavicka(); nesie(m, p.h, hv, vNaruci); p.h.nosi = true; m.clean(() => { p.h.nosi = false; }); T.hlava.visible = false; p.h.set('idle');
    await m.cut([{ p: D3(1.7, 11.5, 1.45), q: D3(1.9, 11.3, 1.42), l: D3(3.1, 9.3, 1.2), t: 3.2, fov: 40, say: [['dano', 'Mám ťa. Neboj sa, o chvíľu budeš v posteli.']] }, { p: D3(3.42, 10.62, 1.86), q: D3(3.3, 10.42, 1.76), l: D3(3, 10, 1.2), t: 2.6, fov: 34, say: [['dano', 'Je dutý. A plný cudzích tajomstiev.']] }], { keep: true });
    const du = dukazy(m); g.snd.ui('sms'); await m.cut([{ p: D3(3.3, 10.42, 1.76), l: D3(3, 10, 1.2), t: 5, fov: 34, say: [['dano', 'Pizza, kefka na batérie, krupica. Pol Galanty nosil v brušku.'], ['dano', 'Naša tu nie je. Tú si nechal pri sebe.']] }]); du.off(); T.o.children[T.o.children.length - 1].visible = false; BOD.vystraha = 2; faza = 'hlava'; bud = 0; GU.forEach((q) => { q.see = 0; q.R = 10; }); p.yaw = pdyaw(0.6, -1);
  } else { PS(); hv = hlavicka(); nesie(m, p.h, hv, vNaruci); p.h.nosi = true; m.clean(() => { p.h.nosi = false; }); }

  /* ------------------------------------------------------------------ hore po schodoch ------------------------------------------------------------------ */
  { const S = pd(7.9, -7), B = pd(5.9, -4.1); let bolH = false, sch = -1, pol = false; m.obj('Odnes hlavu po schodoch *hore do spálne* a polož ju na vankúš'); m.goal(S[0], S[1], 1, 1.6, 'Schody'); g.hud.help('V dome sa hýb, *len keď Polovica chrápe*. Keď stíchne, zastaň. Každý druhý schod vŕzga.', '', 11);
    m.on('tick', () => { if (g.freeze || pol) return; const h = hore(); if (h !== bolH) { bolH = h; if (h) { m.goal(B[0], B[1], 0.9, 1.3, 'Vankúš'); m.mk.set(B[0], B[1], 0.8, 1.3, PY.hore); } else m.goal(S[0], S[1], 1, 1.6, 'Schody'); } const [s, o] = pdS(p.pos.x, p.pos.z), i = p.pos.y > 0.14 && Math.abs(o - SCH.o) < 0.75 && s < SCH.s0 && s > SCH.s0 - SCH.n * SCH.t ? Math.floor((SCH.s0 - s) / SCH.t) : -1; if (i >= 0 && i !== sch && i % 2 === 0) { g.snd.play('vrzg', p.pos.x, p.pos.z, 0.55); if (!spi && !vlak()) bud = clamp(bud + 0.07); raz('schod', [['dano', 'Každý druhý schod je drevený. A práve ten vŕzga.']]); } sch = i; });
    const Z = ukon(m, 'Položiť hlavu na vankúš', 1.25, () => hore() && !pol && !g.freeze && !pop, async () => {
      if (pol) return; const [ax, az] = pd(6.1, -4.02); p.warp(ax, az, pdyaw(0.1, 1), PY.hore + 0.03); p.lock = true; p.h.nosi = false; p.h.set('work'); let k = 0; const von = () => { m.bar('Kladieš hlavu', -1); p.lock = false; if (p.h.mode === 'work') p.h.set('idle'); }; m.clean(von);
      await m.until((dt) => { if (pop) return true; const d = drzi(); vz.ukaz(spi ? 'CHRÁPE. KLAĎ!' : 'TICHO! NEHÝB SA!', 0.12, d === spi ? 0.55 : 1); if (d) { if (spi) k += dt / 2.6; else if (dl - chr > 0.3) bud = clamp(bud + dt * 0.5); } m.bar('Kladieš hlavu', clamp(k)); return k >= 1; }).finally(von); if (!pop) pol = true; else p.h.nosi = true;
    }); Z.x = B[0]; Z.z = B[1]; await m.until(() => pol); m.nogoal(); m.obj(''); }

  /* ------------------------------------------------------------------ dobrú noc a dobré ráno ------------------------------------------------------------------ */
  faza = 'koniec'; for (const b of ['Chrápe', 'TICHO!', 'Budí sa', 'Stráž', 'Kladieš hlavu']) m.bar(b, -1); vz.zhasni(); hv.visible = false; const nv = hlavicka(); m.on('tick', () => { hv.visible = false; }); { const [x, z] = pd(6.17, -3.3); nv.rotation.order = 'YXZ'; rekvizita(m, nv, x, z, pdyaw(1, 0), 3.56); nv.rotation.x = -H; } p.h.set('idle');
  await m.cut([{ p: W3(8.9, -5.1, 4.75), q: W3(8.5, -4.9, 4.6), l: W3(6.4, -3.1, 3.65), t: 4.6, fov: 38, say: [['polovica', 'Sebastián… dobrú noc, kamarát. Zajtra pôjdeme na výlet.']] }, { p: W3(6.0, -1.9, 4.45), q: W3(6.02, -2.1, 4.47), l: W3(6.1, -4.02, 4.42), t: 3.6, fov: 40, f: () => { p.h.yaw = pdyaw(0, 1); }, say: [['dano', 'Aj zo sna mu hovorí celé vety. Skoro mi je ho ľúto. Tak napoly.']] }], { keep: true });
  await m.fade(1, 0.5); const [ex, ez] = pd(31, 26), si = g.trains.near(0, tx, tz).s; for (const t of [...g.trains.list]) g.trains.remove(t); p.warp(ex, ez, pdyaw(-1, 0)); p.h.visible = false; m.clean(() => { p.h.visible = true; }); g.hour = 7.05; GU.forEach((q, i) => { q.vidi = false; const [x, z] = pd(9.7 + i * 1.9, 7.9 + i * 0.4); Object.assign(q.h, { x, z, y: town.height(x, z), v: 0, yaw: pdyaw(-0.35, -1) }); q.h.set(i ? 'cross' : 'lean'); }); { const [x, z] = pd(10.75, 7.1); pes.x = x; pes.z = z; pes.yaw = pdyaw(-0.4, -1); pes.mod = 'spi'; ps = 'zere'; } g.phys.stream(ex, ez, true); await m.wait(0.4);
  await m.cut([{ p: D3(30, 7, 4.2), q: D3(19.5, 2.6, 3.9), l: D3(6.6, -3.2, 3.3), t: 5.6, fov: 38 }, { p: W3(9.6, -1.7, 4.55), q: W3(9.0, -1.9, 4.4), l: W3(6.6, -3.0, 3.6), t: 4, fov: 36, say: [['polovica', 'Dobré ráno, Sebastián. Ty si dnes nejaký ľahký.']] }, { p: W3(7.1, -3.05, 4.9), q: W3(6.9, -3.05, 4.7), l: W3(6.25, -3.06, 3.5), t: 3.4, fov: 38, say: [['polovica', 'Zdalo sa mi, že ťa niekto píl… píli…']] },
    { p: W3(8.5, -3.6, 4.1), q: W3(8.2, -3.5, 4.08), l: W3(6.55, -3.0, 4.02), t: 2.2, fov: 34, f: () => { const [x, z] = pd(6.5, -2.86); po.x = x; po.z = z; po.y = 3.44; po.nosi = true; po.set('sed'); const [nx, nz] = pd(6.92, -2.9); nv.rotation.set(0, pdyaw(-1, 0.35), 0); nv.position.set(nx, 3.8, nz); g.snd.play('trubka', po.x, po.z, 1.5); }, say: [['polovica', 'Sebastián! Kde máš zvyšok?!']] },
    { p: D3(12.6, 13.6, 3.7), q: D3(14.3, 17.2, 4.7), l: D3(8.2, -6, 2.9), t: 5.4, fov: 46, f: () => { (g.trains.spawn(0, false, si - 95) as any).horn = 999; g.snd.play('trubka', po.x, po.z, 1.7); const c = W3(6, -4, 8.4); for (let i = 0; i < 26; i++) g.fx.add(8, c[0] + (R() - 0.5) * 6, c[1] + R(), c[2] + (R() - 0.5) * 4, (R() - 0.5) * 7, 3 + R() * 3, (R() - 0.5) * 7, 2.6, 0.12, 0.1, 0x2a2c30, 1, -0.6, 0.5); }, say: [['edo', 'Počul si to?'], ['ivo', 'Len polovicu. Druhú prehlušil vlak.']] }], { fadeIn: true, keep: true });
  await scene(m, () => { p.h.visible = true; m.free(); p.warp(ex, ez, pdyaw(1, 0)); p.yaw = p.h.yaw; }, 0.35);
  await call(m, [['polovica', 'Haló? Kto to spravil? Kto mu to urob…'], ['dano', 'Dobré ráno, pán Polovica. To bola výstraha.'], ['polovica', 'Sebastián nikomu nič neurobil! On len stál a počúval!'], ['dano', 'Fotky z jeho bruška už máme. Chýba tá naša.'], ['polovica', 'Tú nosím pri sebe! Odchádzam! Dnes, posledným spoj…'], ['dano', 'A kam pôjdete?'], ['polovica', 'Do Serede. Tam ju predám. A prvýkrát v živote za celú cen…'], ['dano', 'Zložil. V polovici slova.']]);
} };
