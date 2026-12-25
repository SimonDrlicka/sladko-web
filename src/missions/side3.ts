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
/** zastávky: na námestí v meste a pred krčmou v Košútoch; [lx, lz] je na ceste, [hx, hz] kam sa človek po vystúpení pozerá */
const ZAST: { x: number; z: number; lx: number; lz: number; hx: number; hz: number; do: string }[] = [{ x: 147.2, z: -241.9, lx: 156, lz: -240, hx: 160, hz: -252, do: 'Košút' }, { x: 1413.8, z: 3410.6, lx: 1420, lz: 3412, hx: 1432, hz: 3398.5, do: 'Sládkovičova' }];
const REC = ['Meškal len osem minút. Šofér sa ospravedlnil v mene počasia.', 'Dve eurá, tvrdé sedadlo a babka, ktorá ti povedala všetko o svojom kolene.', 'Autobus prišiel načas. Šofér sa tváril, že je to omyl.', 'Celou cestou hrala dychovka. Šofér tvrdí, že rádio nemá.'];
export async function autobus(i: number) {
  const p = P(), Z = ZAST[1 - i]; if (g.police.stars) { g.hud.toast('Šofér zavrel dvere: „S hviezdami nevozím. Ani s tými na plecu.“'); return; } if (!p.pay(2, 'cestovný lístok')) { g.hud.toast('Šofér: „Bez lístka? Tak pekná prechádzka.“'); return; }
  let B: Car | null = null; await job('autobus', `Linka do ${ZAST[i].do}`, 'Dve eurá a miesto pri okne', async (m) => {
    const T = Tape.route(town.route(ZAST[i].lx, ZAST[i].lz, Z.lx, Z.lz)!), s0 = i ? T.L * 0.42 : T.L * 0.5, a = T.at(s0), b = T.at(s0 + 34), c = T.at(s0 + 78), sd = i ? 1 : -1; let d!: Driver;
    await scene(m, () => { B = m.car('bus', a.x, a.z, Math.atan2(a.tx, a.tz), { dirt: 0.2 }); B.owner = 'misia'; B.tag = 'noenter'; chauffeur(B); d = new Driver(B); d.tape = T; d.s = s0; d.max = 15; p.ride(B, 1); B.body.setLinvel({ x: a.tx * 13, y: 0, z: a.tz * 13 }, true); });
    m.on('tick', (dt: number) => { if (dt > 0) d.follow(dt, 15, 5); }); const o = 7.5 * sd; await m.cut([{ p: [b.x - b.tz * o, 1.5, b.z + b.tx * o], l: [a.x, 1.8, a.z], m: [c.x, 1.6, c.z], t: 4.6, fov: 50, ease: false }], { keep: true });
    await scene(m, () => { p.leave(true); stand(Z.x, Z.z, Z.hx, Z.hz); p.yaw = Math.atan2(Z.hx - Z.x, Z.hz - Z.z); g.hour = (g.hour + 0.4) % 24; g.gfx.farDirty = true; });
  }); g.hud.toast(pick(REC)); g.stats.autobus = (g.stats.autobus || 0) + 1;
}

// ---------- cap ----------
const HLADI = ['Košút prižmúril oči. U neho je to úsmev.', 'Košút ti oblizol rukáv. Kúsok si nechal.', 'Košút zamečal. Vraj to znamená „môžeš pokračovať“.', 'Košút dovolil tri pohladenia. Štvrté by bolo za repu.'];
export function initKos() {
  for (const [i, z] of ZAST.entries()) { g.mis.spot({ x: z.x, z: z.z, r: 2.2, ring: true, label: `Autobus do ${z.do} (2 €)`, on: () => hotovo('dorucene') && !g.mis.cur, f: () => autobus(i) }); }
  let nk = 0; const a = g.mis.spot({ x: 0, z: 0, r: 2.3, label: '', on: () => { const G = KOS.cap; return !!G && hotovo('cap') && !KOS.mine && !g.mis.cur && (G.mode === 'graze' || G.mode === 'stay') && !G.food; }, f: () => {
    const G = KOS.cap!, p = P(), n = p.inv.repa || 0, d = Math.max(0.6, G.dist()), sx = (G.x - p.pos.x) / d, sz = (G.z - p.pos.z) / d; p.h.yaw = Math.atan2(sx, sz); G.calm();
    if (!n) { p.h.set('talk'); G.say(0.8); srdcia(G.x, G.y + 1.2, G.z, 4); g.stats.hladkany = (g.stats.hladkany || 0) + 1; g.hud.toast(pick(HLADI)); setTimeout(() => { if (p.h.mode === 'talk') p.h.set('idle'); }, 1200); return; }
    p.inv.repa--; g.hud.weapon(); G.set('stay'); const it = g.items.add('repa', p.pos.x + sx * d * 0.62, p.pos.y + 0.5, p.pos.z + sz * d * 0.62, { life: 40, tag: 'mis' }); setTimeout(() => { if (it.dead || KOS.mine) return; G.food = it; G.set('eat'); G.onEat = () => { G.onEat = null; nk++; srdcia(G.x, G.y + 1.3, G.z); g.stats.repycap = (g.stats.repycap || 0) + 1; if (nk % 5 === 0) { p.earn(5, 'Košút vykašľal grófovu mincu'); G.say(1.2); } }; }, 350);
  } });
  let bus = false; g.every.push(() => { if (!bus && hotovo('dorucene')) { bus = true; ZAST.forEach((z, i) => g.hud.blips.set('s:bus' + i, { x: z.x, z: z.z, c: '#fbf7ee', l: 'A', name: 'Autobus' })); } const G = KOS.cap; if (!G) return; a.x = G.x; a.z = G.z; const n = P().inv.repa || 0; a.label = n ? `Dať Košútovi repu (${n})` : 'Pohladkať Košúta'; });
}
