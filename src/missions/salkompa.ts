import * as THREE from 'three';
import { Human } from '../actors/human';
import { g } from '../game/ctx';
import { clamp, damp, hypot2, lerp } from '../core/util';
import { HJ } from '../core/jaz';
import type { Car } from '../veh/vehicle';
import { type Run, uhol } from './core';
import { CAST } from './ai';
import { hotovo } from './gal';
import { postav, H } from './galset';
import { sikmo, solid } from './set';
import { type Dobry, PES } from './dobry';
import { Lano, PAL, U0, U1, YK, k3, kk, kol, kompa } from './sal6set';

/** Lanova kompa mimo misie: kto na nej zaparkuje, toho odvezie na druhý breh. Na prázdno príde sama tam, kde na ňu Dano čaká. */
type P2 = [number, number]; type Veta = [string, string];
/** čo na palube stojí: auto a jeho miesto v osiach kompy */
interface Kus { c: Car; x: number; z: number; yaw: number }
const DECK = HJ + PAL.y, _v = new THREE.Vector3();
let K: ReturnType<typeof kompa> | null = null, L: Lano[] = [], la: Human | null = null, T: (() => void)[] = [], u = U0, v = 0, ciel = U0, t = 0, rmp = 1, naklad: Kus[] = [], plavi = false, vitT = 0;
/** Dano na palube, keď nejde autom, a pes, ktorý ide s ním */ let dv: Human | null = null, pesik: Dobry | null = null;

/** ako sa ozve, keď sa pri ňom Dano zastaví */
export const VITAJ = ['Nalož sa! Autá do stredu, starosti na kraj.', 'Kompa ide, keď je plná. Dnes stačíš aj ty.', 'Poď, poď. Voda nečaká, tá tečie.', 'Vypni motor, zapni trpezlivosť.'];
/** o čom sa hovorí na vode; druhá položka je misia, po ktorej to dáva zmysel */
export const PLAVBA: [Veta[], string?][] = [
  [[['dano', 'Koľko áut si už previezol?'], ['lano', 'Toľko, že mi most poslal pohľadnicu.'], ['dano', 'Čo v nej písal?'], ['lano', 'Že stojí.']]],
  [[['lano', 'Počuješ to chrápanie?'], ['dano', 'To je motor.'], ['lano', 'To je sumec. Na lane motor nemám.']]],
  [[['dano', 'A čo keď sa lano pretrhne?'], ['lano', 'Potom sa budem volať inak.']]],
  [[['dano', 'Prečo ideme šikmo?'], ['lano', 'Aby sme došli rovno. Platí to aj v živote, len tam nie je lano.']]],
  [[['lano', 'Hlboko je tu šesť metrov.'], ['dano', 'To nie je veľa.'], ['lano', 'Stačí. Viac telefónov sa tam už nezmestí.']]],
  [[['lano', 'Raz som viezol kombajn, svadobnú kapelu a hus.'], ['dano', 'A ako to dopadlo?'], ['lano', 'Hus hrala najčistejšie.']]],
  [[['dano', 'Vieš vôbec plávať?'], ['lano', 'Prievozník, ktorý pláva, robí niečo zle.']]],
  [[['lano', 'Výletníci sa ma pýtali, kde je tu signál.'], ['dano', 'A čo si povedal?'], ['lano', 'Že pod kompou. Išli sa pozrieť.']]],
  [[['lano', 'Rampa sa pýtal, či nechcem na kompu reklamu.'], ['dano', 'A chceš?'], ['lano', 'Povedal som, že máme plno. Vody.']]],
  [[['dano', 'Nebojíš sa búrky?'], ['lano', 'Búrka je len voda, čo prišla z druhej strany.']]],
  [[['lano', 'Drž sa. Teraz príde vlna.'], ['dano', 'Aká vlna?'], ['lano', 'Tá, čo už prešla. Zabudol som povedať.']]],
  [[['lano', 'Chceš kormidlovať?'], ['dano', 'A smiem?'], ['lano', 'Nie. Ale pekne si sa potešil.']]],
  [[['lano', 'Dedo tu vozil kone, otec svadby. Ja vozím ľudí, čo nechcú stáť.'], ['dano', 'A koho bude voziť Matej?'], ['lano', 'Jednu. Na bicykli. A stále tú istú.']], 'mat'],
  [[['lano', 'Tam hore je most. Počuješ ho?'], ['dano', 'Nepočujem nič.'], ['lano', 'Práve. Odkedy je obchvat, nemá na ňom kto trúbiť.']], 'skok'],
];

const svet = (x: number, z: number, y = PAL.y): [number, number, number] => { K!.o.localToWorld(_v.set(x, y, z)); return [_v.x, _v.y, _v.z]; };
/** poloha voči stredu paluby: pozdĺž a naprieč */
const lok = (x: number, z: number): P2 => { const q = kk(u), a = x - q[0], b = z - q[1], s = Math.sin(YK), c = Math.cos(YK); return [a * c - b * s, a * s + b * c]; };
const naPalube = (x: number, z: number) => { const q = lok(x, z); return Math.abs(q[0]) < PAL.w && Math.abs(q[1]) < PAL.l + 0.4; };
/** auto stojí na palube celé */
const cele = (c: Car) => { const q = lok(c.pos.x, c.pos.z), d = Math.abs(Math.cos(c.yaw - YK)) * c.geo.half[2] + Math.abs(Math.sin(c.yaw - YK)) * c.geo.half[0]; return Math.abs(q[1]) + d < PAL.l - 0.05 && Math.abs(q[0]) < PAL.w; };

/** keď kompa stojí pri brehu, dá sa na ňu vojsť */
function telesa(on: boolean) {
  T.forEach((f) => f()); T = []; if (!on) return; const V = u > (U0 + U1) / 2, e = V ? 1 : -1, q = (a: number, b = 0) => kk(u + a, b), S = (a: number, b: number, y: number, hx: number, hy: number, hz: number, low = false) => { const w = q(a, b); T.push(solid(w[0], y, w[1], hx, hy, hz, YK, low)); };
  S(0, 0, DECK - 0.5, PAL.w + 0.1, 0.5, PAL.l); for (const b of [-1, 1]) S(0, b * PAL.w, DECK + 0.55, 0.05, 0.55, PAL.l - 0.2, true); S(-e * (PAL.l + 0.05), 0, DECK + 0.6, PAL.w, 0.6, 0.08, true); S(1.2, 2.72 * -1, DECK + 0.6, 0.24, 0.6, 0.24, true);
  /* rampa na breh: horná hrana ide z paluby na zem */ const w = q(e * (PAL.l + 1.24)); T.push(sikmo(w[0], DECK - 0.02 - 0.057 - 0.25, w[1], 2.6, 0.25, 1.28, YK, -e * 0.047));
}
/** postaví kompu do sveta; vráti upratanie */
export function stavKompu() {
  const C: (() => void)[] = [], m = { clean: (f: () => void) => { C.push(f); } } as unknown as Run; K = kompa(); g.gfx.scene.add(K.o); L = [0, 1, 2, 3].map((i) => new Lano(m, i < 2 ? 0.032 : 0.024)); for (const [a, s] of [[-4.5, 'PRIEVOZ ŠAĽA'], [138.5, 'PRIEVOZ VEČA']] as [number, string][]) { const q = kk(a, 9.5); C.push(postav(kol(s), q[0], q[1], YK + (a < 0 ? Math.PI : 0)), solid(q[0], 1.6, q[1], 0.18, 1.6, 0.18, 0, true)); }
  la = new Human({ ...CAST.lano.look } as any, ...kk(u)); la.name = CAST.lano.n; la.hlas = 'lano'; Object.assign(la, CAST.lano.o); la.ai = { kind: 'free' }; g.humans.add(la); v = 0; u = ciel; plavi = false; naklad = []; umiestni(0.001); telesa(true);
  return () => { if (plavi) pristan(); telesa(false); C.forEach((f) => f()); if (K) g.gfx.scene.remove(K.o); if (la) g.humans.delete(la); K = null; la = null; L = []; };
}
/** poloha kompy, lán a všetkého, čo na nej stojí */
function umiestni(dt: number) {
  const o = K!.o, s = kk(u), al = clamp(v / 7.5, -1, 1) * 0.42; o.position.set(s[0], HJ + (plavi ? Math.sin(t * 1.1) * 0.035 : 0), s[1]); o.rotation.set(plavi ? Math.sin(t * 0.9) * 0.006 : 0, YK - al * 0.55, plavi ? Math.sin(t * 0.7) * 0.012 : 0); o.updateMatrixWorld(true); K!.kol.rotation.z = al * 7;
  rmp = damp(rmp, plavi ? 0 : 1, 2.6, dt); const V = u > (U0 + U1) / 2; K!.R[0].rotation.x = lerp(-0.95, 0.045, V ? rmp : 0); K!.R[1].rotation.x = lerp(0.95, -0.045, V ? 0 : rmp);
  for (const b of naklad) if (g.fleet.cars.has(b.c)) { const q = svet(b.x, b.z); b.c.moveKin(q[0], q[1] + 0.02, q[2], o.rotation.y + b.yaw, 0, o.rotation.x, o.rotation.z); }
  if (la) { const q = svet(2.2, 2.0); la.x = q[0]; la.y = q[1]; la.z = q[2]; la.yaw = o.rotation.y + (dv ? -2.15 : plavi && Math.abs(v) > 1 ? -H * 0.4 : -H * 0.9); la.visible = hypot2(g.player.pos.x - s[0], g.player.pos.z - s[1]) < 190; }
  if (dv) { const q = svet(0.5, -0.4); dv.x = q[0]; dv.y = q[1]; dv.z = q[2]; dv.yaw = o.rotation.y + 0.62; if (la) { la.lookAt = { x: q[0], y: q[1] + 1.55, z: q[2] }; dv.lookAt = { x: la.x, y: la.y + 1.55, z: la.z }; } } else if (la) la.lookAt = null;
  if (pesik) { const q = svet(0.75, 1.15); pesik.x = q[0]; pesik.z = q[2]; pesik.y = pesik.drziY = q[1]; pesik.yaw = o.rotation.y - 1.9; pesik.v = 0; pesik.mod = 'sed'; }
  const pk = kk(u + v * 0.35, 8.2), kp = [pk[0], 2.1, pk[1]]; L[0].daj(k3(-4.5, 9.5, 3.3), kp); L[1].daj(kp, k3(138.5, 9.5, 3.3)); L[2].daj(kp, svet(PAL.w, 7, PAL.y + 0.4)); L[3].daj(kp, svet(PAL.w, -7, PAL.y + 0.4));
}
/** odrazí sa od brehu a naloží, čo na palube stojí */
function vyraz(kam: number) {
  ciel = kam; plavi = true; telesa(false); naklad = []; for (const c of g.fleet.cars) if (!c.dead && naPalube(c.pos.x, c.pos.z) && Math.abs(c.pos.y - DECK) < 2.2) { const q = lok(c.pos.x, c.pos.z); c.ctl.thr = c.ctl.brk = c.ctl.steer = 0; c.setKin(true); naklad.push({ c, x: clamp(q[0], -2, 2), z: clamp(q[1], -PAL.l + c.geo.half[2], PAL.l - c.geo.half[2]), yaw: c.yaw - YK }); }
}
/** pristane: paluba je znova pevná a autá sa vrátia do sveta */
function pristan() {
  u = ciel; v = 0; plavi = false; umiestni(0.001); telesa(true); for (const b of naklad) if (g.fleet.cars.has(b.c)) { const q = svet(b.x, b.z); b.c.setKin(false); b.c.teleport(q[0], q[2], YK + b.yaw, q[1] + 0.06); } naklad = []; g.snd.play('wood', ...kk(u + (u > 60 ? 8 : -8)), 0.8);
}
const breh = (k: number) => kk(k === U0 ? -9 : 145), dal = (k: number) => { const q = breh(k); return hypot2(g.player.pos.x - q[0], g.player.pos.z - q[1]); };
/** každú snímku, keď kompa v meste stojí */
export function kompaTik(dt: number) {
  if (!K || !hotovo('kompa')) return; t += dt; const p = g.player;
  /* príde na breh, pri ktorom Dano čaká */ if (!plavi && !g.mis.cur && !naPalube(p.pos.x, p.pos.z)) { const druhy = ciel === U0 ? U1 : U0; if (dal(druhy) < 62 && dal(ciel) > 70) { vyraz(druhy); g.snd.play('zvon', ...breh(druhy), 0.7); } }
  if (plavi) { const d = ciel - u, c = clamp(d * 0.5, -7.6, 7.6); v += clamp(c - v, -2.6 * dt, 2.6 * dt); u += v * dt; if (Math.abs(ciel - u) < 0.12 && Math.abs(v) < 0.6) pristan(); }
  umiestni(dt); if (plavi || g.mis.cur || g.freeze || g.busy || !la) return; const w = kk(u); if (hypot2(p.pos.x - w[0], p.pos.z - w[1]) < 24) { g.hud.help('Lanova *kompa* vozí aj autá. Zaparkuj na palube, stlač *[E]* a vypláva.', 'kompaA', 9); if ((vitT -= dt) < 0) { vitT = 46; g.peds.say(la, VITAJ[Math.floor(Math.random() * VITAJ.length)], true); } } else vitT = Math.min(vitT, 2);
}
/** kamera na plavbe: z brehu, popri kompe a nakoniec zhora na druhý breh */
function kamera(od: number, kam: number) {
  const s = Math.sign(kam - od); return () => { const c = g.cam, f = clamp((u - od) / (kam - od)), uz = c.aspect < 1; let P: [number, number, number], Q: [number, number, number], F = 50; if (f < 0.26) { P = k3(od - s * 15, -10, 2.7); Q = k3(u, 0, 0.9); F = 46; } else if (f < 0.72 && dv) { P = svet(uz ? -2.9 : -2.7, uz ? 6.4 : 4.2 - f * 0.9, PAL.y + 1.8); Q = svet(1.35, 0.7, PAL.y + (uz ? 0.9 : 1.05)); F = 47; } else if (f < 0.72) { P = k3(u + s * (7 - f * 10), uz ? -19 : -12.5, 2.9); Q = k3(u, 0, 1.0); F = 48; } else { P = k3(u + s * 20, -13, 7.5); Q = k3(u, 0, 0.4); F = 52; } c.position.set(...P); c.up.set(0, 1, 0); c.fov = uhol(F); c.updateProjectionMatrix(); c.lookAt(Q[0], Q[1], Q[2]); c.updateMatrixWorld(); g.gfx.fx.blur = 0; };
}
/** plavba s Danom */
async function plavba() {
  const p = g.player, c = p.car, n = g.save?.flags?.kompaN || 0, cena = c ? 5 : 2, zadarmo = n % 10 === 9; if (g.police.stars) { g.hud.toast('Lano krúti hlavou: *S majákmi za chrbtom nevozím.*'); return; } if (!zadarmo && !p.pay(cena, 'kompa')) { g.hud.toast(`Lano ukazuje ${c ? 'päť prstov. Päť eur za auto.' : 'dva prsty. Dve eurá za hlavu.'}`); return; } if (g.save) (g.save.flags ??= {}).kompaN = n + 1; if (zadarmo) g.hud.toast('Desiata plavba je *zadarmo*. Tak to robil už dedo.');
  const od = u, kam = u === U0 ? U1 : U0, pes = PES.d?.rob === 'za' ? PES.d : null; if (pes) PES.misia = true; await g.mis.job({ id: 'kompaA', name: 'Kompa', sub: kam === U1 ? 'Smer Veča' : 'Smer Šaľa', ico: '', req: [], rew: 0, run: async (m) => {
    const d = p.h; p.lock = true; g.hud.cine(true); if (!c) { dv = new Human({ ...d.look }, p.pos.x, p.pos.z); dv.ai = { kind: 'free' }; g.humans.add(dv); d.visible = false; if (pes) { pesik = pes; pes.zahod(); pes.pusti(); pes.rob = 'nic'; pes.pozri = null; } } m.clean(() => { if (dv) g.humans.delete(dv); dv = null; pesik = null; d.visible = true; PES.misia = false; if (pes) { pes.drziY = null; pes.rob = 'za'; pes.mod = 'stoj'; } if (plavi) pristan(); vitT = 30; });
    vyraz(kam); p.cine = kamera(od, kam); g.snd.play('splash', ...kk(u), 0.6); const V = PLAVBA.filter((q) => !q[1] || hotovo(q[1])), R = V[n % V.length][0]; let hov = true, sk = false; void (async () => { try { await m.wait(1.6); for (const [w, s] of R) { if (sk) return; dv?.set(w === 'dano' ? 'talk' : 'idle'); la?.set(w === 'dano' ? 'idle' : 'talk'); await m.say(w === 'dano' ? 'dano' : 'lano', s, { tu: true }); } } catch { /* koniec plavby */ } dv?.set('idle'); la?.set('idle'); hov = false; })();
    let cas = 0; const I = g.input; await m.until((dt) => { cas += dt; if (cas > 0.9 && (I.raw('Space', 'Enter', 'KeyE', 'P0') || I.click(0))) { sk = true; return true; } return !plavi && (!hov || cas > 40); });
    if (sk) { g.snd.hush(); g.hud.wipe(); await m.fade(1, 0.25); pristan(); } const q = svet(-0.6, kam === U1 ? 5.4 : -5.4); await m.wait(0.12); if (!c) { const y = kam === U1 ? YK : YK + Math.PI; p.warp(q[0], q[2], y, q[1] + 0.05); p.yaw = y; d.visible = true; if (pes) { const w = svet(1.0, kam === U1 ? 4.6 : -4.6); pesik = null; pes.drziY = null; pes.poloz(w[0], w[2], y, w[1]); } } if (sk) void g.hud.fade(0, 0.4);
  } }); g.hud.toast(kam === U1 ? 'Si vo *Veči*. Rampa je spustená.' : 'Si v *Šali*. Rampa je spustená.');
}
/** miesta na palube, kde sa dá odísť; volá sa raz po štarte hry */
export function initKompa() {
  let bl = false; g.every.push(() => { if (bl || !hotovo('kompa')) return; bl = true; for (const [k, a, n, c] of [['s:kompaS', -8, 'Kompa do Veče', 'Veče'], ['s:kompaV', 144, 'Kompa do Šale', 'Šale']] as [string, number, string, string][]) { const q = kk(a); g.hud.blips.set(k, { x: q[0], z: q[1], c: '#bfe3f2', l: 'K', name: n, w: () => [{ t: `Preprava auta do ${c} (5 €)`, p: 5, f: () => {} }, { t: `Prievoz do ${c} pešo (2 €)`, p: 2, f: () => {} }] }); } });
  for (const car of [true, false]) { const S = { x: 0, z: 0, y: 0, r: car ? 7.4 : 6.5, car, label: '', on: () => { if (!K || plavi || g.mis.cur || !hotovo('kompa')) return false; const w = kk(u), p = g.player, c = p.car; S.x = w[0]; S.z = w[1]; S.y = 0; if (car ? !c || !cele(c) || Math.abs(c.speed) > 1.4 : !naPalube(p.pos.x, p.pos.z)) return false; S.label = `Kompa do ${u === U0 ? 'Veče' : 'Šale'} (${car ? 5 : 2} €)`; return true; }, f: () => void plavba() }; g.mis.spot(S as any); }
}
