import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Car } from '../veh/vehicle';
import { Driver, Tape } from '../veh/traffic';
import type { Run } from './core';
import { chauffeur } from './ai';
import { scene, stand } from './scene';
import { KOS, hotovo } from './kos';
import { hladaj, srdcia } from './story3';
import { pick } from '../actors/lines';
import { hypot2 } from '../core/util';
import { SPOT } from '../world/landmarks';
import { ROZH } from '../world/galkraj';
import { UNDER } from '../core/area';

/** Košúty mimo príbehu: listy naslepo, autobus a cap, ktorý si pamätá, kto ho kŕmi. */
const P = () => g.player, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
const job = (id: string, name: string, sub: string, run: (m: Run) => Promise<void>) => g.mis.job({ id, name, sub, ico: '', req: [], rew: 0, run });

// ---------- listy naslepo ----------
let DOM: { x: number; z: number; no: string }[] = [];
/** domy v Košútoch, ktoré majú číslo aj bránku pri ceste */
const domy = () => { if (!DOM.length) for (const c of town.chunks.values()) for (const q of c.gates) { const b = town.b[q.b]; if (!b || !b.no || b.street || b.z < 2850 || b.z > 4400) continue; const x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; if (town.nearest(x, z, 14, (e) => e.cls <= 2)) DOM.push({ x, z, no: b.no }); } return DOM; };
/** štyri domy len podľa čísla, na každý je čas; pošta platí za rýchlosť */
export async function naslepo() {
  const p = P(), was = new Set<string>(); let n = 0, sum = 0; const ok = await job('naslepo', 'Listy naslepo', 'Štyri čísla, žiadna ulica', async (m) => {
    if (near(1410, 3420) > 1500) { await m.goto(1424, 3405, { r: 60, h: 0.1, text: 'Príď s listami do *Košút*' }); await m.wait(0.6); }
    for (; n < 4; n++) {
      const L = domy().filter((q) => { const d = near(q.x, q.z); return !was.has(q.no) && d > 170 && d < 620; }), D = L.length ? pick(L) : pick(domy()); was.add(D.no); const len = town.roadLen(p.pos.x, p.pos.z, D.x, D.z), t = m.timer('Schránku zamknú o', Math.round(48 + len / 9), () => m.abort(`Schránky sú zamknuté. Doručené listy: ${n}, zárobok ${sum} €.`));
      const tip = await hladaj(m, D, D.no, `List ${n + 1} z 4: nájdi dom *č. ${D.no}*`, Math.random() * 6.28, 38); const e = Math.round(tip ? 5 : 9 + t.left() * 0.22 + n); t.stop(); p.earn(e, tip ? 'doručené s nápovedou' : 'doručené naslepo'); sum += e; g.stats.listy = (g.stats.listy || 0) + 1; m.obj(''); await m.wait(1);
    }
  }); if (ok) { p.earn(25, 'taška je prázdna'); g.hud.big('DORUČENÉ', `Spolu ${sum + 25} €. Etela ti dala sýkorku na pamiatku`, 'pass', 3.4); g.snd.ui('pass'); g.peds.karma(2); }
}

// ---------- autobus ----------
/** zastávky: námestie v meste, krčma v Košútoch, autobusová stanica v Galante, úrad v Gáni, stanica v Seredi, pošta v Dolnej Strede a stanica v Senci; [lx, lz] je na ceste, [hx, hz] kam sa človek po vystúpení pozerá */
const ZAST: { n: string; do: string; x: number; z: number; lx: number; lz: number; hx: number; hz: number }[] = [{ n: 'Sládkovičovo, námestie', do: 'Sládkovičova', x: 147.2, z: -241.9, lx: 156, lz: -240, hx: 160, hz: -252 }, { n: 'Košúty, krčma', do: 'Košút', x: 1413.8, z: 3410.6, lx: 1420, lz: 3412, hx: 1432, hz: 3398.5 }, { n: 'Galanta, autobusová stanica', do: 'Galanty', x: 6066, z: 1936, lx: 6079.9, lz: 1956.8, hx: 6078, hz: 1928 }, { n: 'Gáň, obecný úrad', do: 'Gáne', x: 5692.8, z: -3080.4, lx: 5687.2, lz: -3085.2, hx: 5704, hz: -3090 }, { n: 'Sereď, autobusová stanica', do: 'Serede', x: 7347.7, z: -9218.3, lx: 7340.2, lz: -9224.6, hx: 7354.4, hz: -9225.7 }, { n: 'Dolná Streda, pošta', do: 'Dolnej Stredy', x: 8064.2, z: -7368, lx: 8060.4, lz: -7368.7, hx: 8066.2, hz: -7378 }, { n: 'Senec, autobusová stanica', do: 'Senca', x: -18218.2, z: -2026.6, lx: -18217, lz: -2030.4, hx: -18204, hz: -2031 }, { n: 'Šaľa, autobusová stanica', do: 'Šale', x: 16300, z: 6140, lx: 16300, lz: 6150, hx: 16320, hz: 6170 }];
/** do Košút sa jazdí, až keď ich hráč spozná v príbehu */
const jazdi = (i: number) => i !== 1 || hotovo('dorucene');
async function zastavka(i: number) { const L = ZAST.map((_, j) => j).filter((j) => j !== i && jazdi(j)), k = await g.hud.dialog('Šofér autobusu', pick(['Kam to bude? Meškáme všade rovnako.', 'Nastupovať! Aj tak čakáme na vodiča. Aha, to som ja.', 'Dve eurá, a drobné ideálne ani nedávaj, zbytočne cinkajú.']), [...L.map((j) => `${ZAST[j].n} (2 €)`), 'Nikam, len sa tu ohrievam.'], null, []); if (k < L.length) await autobus(i, L[k]); }
const REC = ['Meškal len osem minút. Šofér sa ospravedlnil v mene počasia.', 'Dve eurá, tvrdé sedadlo a babka, ktorá ti povedala všetko o svojom kolene.', 'Autobus prišiel načas. Šofér sa tváril, že je to omyl.', 'Celou cestou hrala dychovka. Šofér tvrdí, že rádio nemá.'];
export async function autobus(i: number, j = i ? 0 : 1) {
  const p = P(), Z = ZAST[j]; if (g.police.stars) { g.hud.toast('Šofér zavrel dvere: „S hviezdami nevozím. Ani s tými na plecu.“'); return; } if (!p.pay(2, 'cestovný lístok')) { g.hud.toast('Šofér: „Bez lístka? Tak pekná prechádzka.“'); return; }
  let B: Car | null = null; await job('autobus', `Linka do ${Z.do}`, 'Dve eurá a miesto pri okne', async (m) => {
    const T = Tape.route(town.route(ZAST[i].lx, ZAST[i].lz, Z.lx, Z.lz)!), stare = i + j === 1; let s0 = T.L * (stare && i ? 0.42 : i === 4 && j === 5 ? 0.54 : 0.5); if (i === 6 || j === 6) { /* do Senca sa ide po ceste 62, záber je v poliach za Sládkovičovom */ let D = 1e9; for (let s = 0; s < T.L; s += 20) { const q = T.at(s), e = hypot2(q.x + 8113, q.z - 176); if (e < D) { D = e; s0 = s; } } } const /* miesto záberu bez plotov pred kamerou */ a = T.at(s0), b = T.at(s0 + 34), c = T.at(s0 + 78), sd = stare && !i ? -1 : 1; let d!: Driver;
    await scene(m, () => { B = m.car('bus', a.x, a.z, Math.atan2(a.tx, a.tz), { dirt: 0.2 }); B.owner = 'misia'; B.tag = 'noenter'; chauffeur(B); d = new Driver(B); d.tape = T; d.s = s0; d.max = 15; p.ride(B, 1); B.body.setLinvel({ x: a.tx * 13, y: 0, z: a.tz * 13 }, true); });
    m.on('tick', (dt: number) => { if (dt > 0) d.follow(dt, 15, 5); }); const o = 7.5 * sd; await m.cut([{ p: [b.x - b.tz * o, 1.5, b.z + b.tx * o], l: [a.x, 1.8, a.z], m: [c.x, 1.6, c.z], t: 4.6, fov: 50, ease: false }], { keep: true });
    await scene(m, () => { p.leave(true); stand(Z.x, Z.z, Z.hx, Z.hz); p.yaw = Math.atan2(Z.hx - Z.x, Z.hz - Z.z); g.hour = (g.hour + 0.4) % 24; g.gfx.farDirty = true; });
  }); g.hud.toast(pick(REC)); g.stats.autobus = (g.stats.autobus || 0) + 1;
}

// ---------- vlak ----------
/** stanice: kde sa nastupuje, kam sa po vystúpení pozerá, názov pre lístok */
const STAN: { n: string; do: string; x: number; z: number; hx: number; hz: number }[] = [{ n: 'Sládkovičovo', do: 'Sládkovičova', x: -912.5, z: 807.5, hx: -921, hz: 795 }, { n: 'Galanta', do: 'Galanty', x: 6026.2, z: 1983.4, hx: 6009, hz: 1954 }, { n: 'Gáň, zastávka', do: 'Gáne', x: 6023.5, z: -3408, hx: 6000, hz: -3412 }, { n: 'Sereď', do: 'Serede', x: 6323.3, z: -9660, hx: 6309, hz: -9664 }, { n: 'Senec', do: 'Senca', x: -16902.8, z: -1192.6, hx: -16888, hz: -1196 }, { n: 'Topoľnica, zastávka', do: 'Topoľnice', x: 11359.6, z: 4053.6, hx: 11350, hz: 4046 }, { n: 'Šaľa', do: 'Šale', x: 16324.1, z: 6204.3, hx: 16328.4, hz: 6194.6 }];
/** stanice na hlavnej trati od západu na východ; ostatné sú na odbočke z Galanty */
const HLAV = [4, 0, 1, 5, 6];
/** kde na trati je záber na vlak zo Senca a do Senca (x, z): otvorené pole bez stromov pred kamerou */
const VZAB = [[-11197.7, -1406.8], [-6057.8, -297.3]];
const VREC = ['Vlak prišiel načas. Sprievodca sa išiel odfotiť s hodinami.', 'Jedno euro a výhľad na všetky polia okresu.', 'Vedľa teba sedel pán so štipcom na nose. „Prevencia,“ povedal.', 'Rozhlas hlásil meškanie iného vlaku. Celý vozeň zatlieskal.'];
/** Gáň aj Sereď sú na odbočke z Galanty, zo Sládkovičova a zo Senca sa k nim prestupuje */
export async function vlak(i: number, j: number) {
  const p = P(), Z = STAN[j], pres = prestup(i, j), od = pres && HLAV.includes(i) ? 1 : i, kam = pres && HLAV.includes(j) ? 1 : j; if (g.police.stars) { g.hud.toast('Sprievodca: „Hľadané osoby len s miestenkou.“'); return; } if (!p.pay(1, 'lístok na vlak')) return;
  await job('vlak', `Osobný vlak do ${Z.do}`, pres ? 'S prestupom v Galante, bez záruky' : 'Jedno euro, sedadlo podľa šťastia', async (m) => {
    const N = g.trains, tr = HLAV.includes(od) && HLAV.includes(kam) ? (HLAV.indexOf(kam) > HLAV.indexOf(od) ? 0 : 1) : kam > od ? 2 : 3, a = N.near(tr, STAN[od].x, STAN[od].z).s, b = N.near(tr, STAN[kam].x, STAN[kam].z).s, s0 = od === 4 || kam === 4 ? N.near(tr, VZAB[tr][0], VZAB[tr][1]).s : od === 6 || kam === 6 ? N.near(tr, tr ? 15775 : 15610, tr ? 5979 : 5912).s /* pred Šaľou, kde je les ďalej od trate */ : a + (b - a) * 0.5; let t!: ReturnType<typeof N.spawn>; const was = N.hold;
    N.hold = true; m.clean(() => { N.hold = was; p.h.visible = true; if (t && N.list.includes(t)) N.remove(t); });
    const at = (s: number, l: number): [number, number] => { const q = N.at(tr, s), e = N.at(tr, s + 4), d = hypot2(e.x - q.x, e.z - q.z) || 1; return [q.x - ((e.z - q.z) / d) * l, q.z + ((e.x - q.x) / d) * l]; }, o = tr % 2 ? 9 : -9, k = at(s0 + 60, o), l0 = at(s0 + 6, 0), l1 = at(s0 + 95, 0);
    await scene(m, () => { for (const q of [...N.list]) N.remove(q); t = N.spawn(tr, true, s0, ['loko', 'vozen', 'vozen']); t.v = 27; t.stop = 2; p.warp(k[0], k[1]); p.h.visible = false; p.lock = true; });
    m.on('tick', () => { p.h.visible = false; }); await m.cut([{ p: [k[0], 2.1, k[1]], l: [l0[0], 2.4, l0[1]], m: [l1[0], 2.3, l1[1]], t: 4.2, fov: 52, ease: false }], { keep: true });
    await scene(m, () => { N.remove(t); p.h.visible = true; stand(Z.x, Z.z, Z.hx, Z.hz); p.yaw = Math.atan2(Z.hx - Z.x, Z.hz - Z.z); g.hour = (g.hour + (pres ? 0.7 : 0.35)) % 24; g.gfx.farDirty = true; });
  }); g.hud.toast(pick(VREC)); g.stats.vlak = (g.stats.vlak || 0) + 1;
}
const prestup = (i: number, j: number) => i !== 1 && j !== 1 && HLAV.includes(i) !== HLAV.includes(j);
async function stanica(i: number) { const L = STAN.map((_, j) => j).filter((j) => j !== i), k = await g.hud.dialog('Pokladnica', pick(['Lístok za euro. Meškanie v cene.', 'Najbližší vlak ide hneď. Teda železničné hneď.']), [...L.map((j) => `${STAN[j].n}${prestup(i, j) ? ', s prestupom' : ''} (1 €)`), 'Len sa pozerám na vlaky.'], null, []); if (k < L.length) await vlak(i, L[k]); }
/** rozhľadňa pri jazere: hore po schodoch, dole tiež */
function rozhladna() {
  const hop = async (hore: boolean) => { const p = P(); p.lock = true; await g.hud.fade(1, 0.4); if (hore) p.warp(ROZH.x + 1.5, ROZH.z + 1.5, 0.4, ROZH.y + 0.05); else p.warp(SPOT.grozh[0], SPOT.grozh[1], 1.2); g.phys.stream(p.pos.x, p.pos.z, true); await new Promise((r) => setTimeout(r, 200)); p.lock = false; void g.hud.fade(0, 0.5); if (hore && !g.save.flags.rozh) { g.save.flags.rozh = 1; g.hud.toast('Odtiaľto vidno Galantu, Gáň aj koniec mesiaca.'); } };
  g.mis.spot({ x: SPOT.grozh[0], z: SPOT.grozh[1], r: 2.4, ring: true, label: 'Vyjsť na rozhľadňu', f: () => hop(true) }); g.mis.spot({ x: ROZH.x, z: ROZH.z, r: 4, y: ROZH.y, label: 'Zísť dole', f: () => hop(false) });
}

// ---------- cap ----------
const HLADI = ['Košút prižmúril oči. U neho je to úsmev.', 'Košút ti oblizol rukáv. Kúsok si nechal.', 'Košút zamečal. Vraj to znamená „môžeš pokračovať“.', 'Košút dovolil tri pohladenia. Štvrté by bolo za repu.'];
export function initKos() {
  for (const [i, z] of ZAST.entries()) { g.mis.spot({ x: z.x, z: z.z, r: 2.2, ring: true, label: 'Autobus (2 €)', on: () => jazdi(i) && !g.mis.cur, f: () => zastavka(i) }); }
  STAN.forEach((z, i) => { g.mis.spot({ x: z.x, z: z.z, r: 2.4, ring: true, label: 'Vlak (1 €)', on: () => !g.mis.cur && !UNDER.on, f: () => stanica(i) }); g.hud.blips.set('s:vlak' + i, { x: z.x, z: z.z, c: '#fbf7ee', l: 'V', name: `Vlaková stanica: ${z.n}` }); }); rozhladna();
  let nk = 0; const a = g.mis.spot({ x: 0, z: 0, r: 2.3, label: '', on: () => { const G = KOS.cap; return !!G && hotovo('cap') && !KOS.mine && !g.mis.cur && (G.mode === 'graze' || G.mode === 'stay') && !G.food; }, f: () => {
    const G = KOS.cap!, p = P(), n = p.inv.repa || 0, d = Math.max(0.6, G.dist()), sx = (G.x - p.pos.x) / d, sz = (G.z - p.pos.z) / d; p.h.yaw = Math.atan2(sx, sz); G.calm();
    if (!n) { p.h.set('talk'); G.say(0.8); srdcia(G.x, G.y + 1.2, G.z, 4); g.stats.hladkany = (g.stats.hladkany || 0) + 1; g.hud.toast(pick(HLADI)); setTimeout(() => { if (p.h.mode === 'talk') p.h.set('idle'); }, 1200); return; }
    p.inv.repa--; g.hud.weapon(); G.set('stay'); const it = g.items.add('repa', p.pos.x + sx * d * 0.62, p.pos.y + 0.5, p.pos.z + sz * d * 0.62, { life: 40, tag: 'mis' }); setTimeout(() => { if (it.dead || KOS.mine) return; G.food = it; G.set('eat'); G.onEat = () => { G.onEat = null; nk++; srdcia(G.x, G.y + 1.3, G.z); g.stats.repycap = (g.stats.repycap || 0) + 1; if (nk % 5 === 0) { p.earn(5, 'Košút vykašľal grófovu mincu'); G.say(1.2); } }; }, 350);
  } });
  const bus = ZAST.map(() => false); g.every.push(() => { ZAST.forEach((z, i) => { if (bus[i] || !jazdi(i)) return; bus[i] = true; g.hud.blips.set('s:bus' + i, { x: z.x, z: z.z, c: '#fbf7ee', l: 'A', name: `Autobus: ${z.n}` }); }); const G = KOS.cap; if (!G) return; a.x = G.x; a.z = G.z; const n = P().inv.repa || 0; a.label = n ? `Dať Košútovi repu (${n})` : 'Pohladkať Košúta'; });
}
