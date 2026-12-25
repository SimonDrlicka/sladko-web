import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { Goat } from '../actors/goat';
import type { Human, Mode } from '../actors/human';
import type { Car } from '../veh/vehicle';
import { Run } from './core';
import { actor } from './ai';
import { PITCH, arena, arenaSeen } from './autobal';
import { hose } from '../game/fire';
import { geo } from '../game/items';
import { sign, text } from './set';
import { hypot2 } from '../core/util';

/** Košúty mimo misií: kde kto stojí, cap, hasičské auto a zámok na kolieskach. */
const P = () => g.player, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
/** stále miesta: [x, z, natočenie] */
export const KM = { etela: [-146.9, -98.2, 2.27], bozka: [1413.6, 3400.5, 0.72], dodo: [1432.9, 3393.6, 0.57], grof: [1846.3, 3732.9, -1.45], cap: [1429.3, 3396.1, 0.7], jazero: [1832, 3716, -0.6], taterka: [1436.5, 3390.5, 0.57], zamok: [1850.5, 3731, 0.1], /** po finále: pobočka babky Irmy pri kultúrnom dome */ pobocka: [1352.5, 3523.6, -1.571], /** po finále: gróf s metlou pri capovi */ metla: [1426.8, 3397.8, 2.17] } as Record<string, [number, number, number]>;
/** pred krčmou: a metrov doprava pozdĺž priečelia od dverí, d metrov od steny */
export const pub = (a: number, d: number): [number, number] => [1409.4 + a * 0.75 + d * 0.66, 3401.6 - a * 0.66 + d * 0.75];
export const hotovo = (id: string) => g.mis.done.has(id);

/** postaví človeka na miesto, aj keď práve sedel v aute alebo ležal */
export function put(h: Human, x: number, z: number, yaw: number, mode: Mode = 'idle') { if (h.car) g.peds.unboard(h); h.rp = null; h.x = x; h.z = z; h.y = town.height(x, z); h.yaw = yaw; h.v = 0; h.visible = true; h.set(mode); if (h.ai) { h.ai.home = [x, z, yaw]; h.ai.mode = mode; } }
/** diváci: stoja, pozerajú sa na jedno miesto a po misii zostanú žiť */
export function crowd(m: Run, L: [number, number][], at: [number, number], modes: Mode[] = ['idle', 'cross', 'idle']) { return L.map(([x, z], i) => { const h = g.peds.make(x, z, 6400 + i * 37 + Math.round(x)); Object.assign(h.ai, { kind: 'free', keep: true, mute: true }); h.yaw = Math.atan2(at[0] - x, at[1] - z); h.set(modes[i % modes.length]); h.t = i * 0.41; g.peds.list.push(h); m.clean(() => { h.ai.keep = false; h.ai.mute = false; h.ai.kind = 'stand'; h.ai.mode = 'idle'; h.ai.t = 9999; }); return h; }); }
/** bránka domu podľa súpisného čísla; ulice v Košútoch mená nemajú */
export function gateOf(no: string) { const i = town.b.findIndex((b) => b.no === no && !b.street && b.z > 2850); for (const c of town.chunks.values()) for (const q of c.gates) if (q.b === i) return { x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2 }; const b = town.b[i]; return { x: b.x, z: b.z }; }

export const KOS = { cap: null as Goat | null, /** capa práve vodí misia */ mine: false, at: '', taterka: null as Car | null, zamok: null as Car | null, /** zámok po finále: lángošová pobočka */ pobocka: null as Car | null, /** kam sa dostalo sťahovanie: 0 začiatok, 1 zámok visí na háku, 2 za mostom */ bod: 0, t: 0 };
/** misia si vezme capa; po nej sa sám vráti domov */
export function capa(m: Run) { const G = KOS.cap!; KOS.mine = true; G.hold = false; G.onHit = G.onEat = null; m.clean(() => { KOS.mine = false; KOS.at = ''; G.hold = false; G.onHit = G.onEat = null; G.food = null; G.to = null; G.paper.visible = G.belt.visible = false; G.visible = true; G.car = null; }); return G; }
/** hasičské auto pred zbrojnicou: opravené, s plnou nádržou, pre misiu alebo pohotovosť */
export function taterka(m: Run, why = 'Hasičské auto dohorelo skôr než požiar.') { const [x, z, y] = KM.taterka; let c = KOS.taterka; if (c && (!g.fleet.cars.has(c) || c.dead)) { if (g.fleet.cars.has(c)) c.dispose(); c = null; } if (!c) c = KOS.taterka = g.fleet.spawn('hasic', x, z, y, { kin: true, dirt: 0.12, plate: 150 }); else if (c !== P().car && hypot2(c.pos.x - x, c.pos.z - z) > 3) c.teleport(x, z, y); c.repair(); hose.tank = 1; const T = c; T.owner = 'misia'; T.tag = 'm'; g.traffic.vip.add(T); m.clean(() => { g.traffic.vip.delete(T); T.tag = ''; T.owner = hotovo('hasici') ? 'hrac' : 'zamok'; }); m.on('tick', () => { if (T.dead && !m.dead) m.abort(why); }); return T; }
/** svetelná reťaz po obvode strechy karavanu */
export function retaz() { const B: [number, number, number][] = []; for (let i = 0; i <= 13; i++) for (const e of [-1, 1]) { const u = i / 13; B.push([e * 1.07, 2.3 + Math.sin(u * Math.PI * 4) * 0.05, -2.35 + u * 4.55]); } for (let i = 1; i < 6; i++) for (const z of [-2.42, 2.28]) B.push([-1.07 + (i / 6) * 2.14, 2.22, z]); const o = new THREE.Mesh(geo(...B.map(([x, y, z], i): any => [new THREE.SphereGeometry(0.036, 7, 5), [0xffd58a, 0xffc46a, 0xffe2b0][i % 3], x, y, z])), new THREE.MeshBasicMaterial({ vertexColors: true })); (o.material as THREE.MeshBasicMaterial).color.setScalar(5); o.layers.set(1); return o; }
const TEPLE = new THREE.Color(0.75, 0.5, 0.24), PULT = new THREE.Color(2.6, 1.95, 1.2);
/** teplé svetlo reťaze na zemi okolo karavanu; pobočka si svieti aj pred dverami */
export function ziara(Z: Car, dvere = false) { for (const a of [0.8, 2.35, -0.8, -2.35]) g.fleet.beam(Z.pos.x, Z.pos.z, Z.yaw + a, 9.5, 11, TEPLE); if (dvere) { const s = Math.sin(Z.yaw), c = Math.cos(Z.yaw); g.fleet.beam(Z.pos.x - c * 0.7 + s * 0.9, Z.pos.z + s * 0.7 + c * 0.9, Z.yaw - Math.PI / 2, 8, 9, PULT); } }
/** z grófovho zámku je lángošová pobočka: plachty s nápisom, tabuľa a svetielka */
export function pobocka(Z: Car) {
  const plachta = (e: number) => { const s = sign(2.76, 0.44, (k, X, Y) => { k.fillStyle = '#fdf3dc'; k.fillRect(0, 0, X, Y); k.strokeStyle = '#c0392b'; k.lineWidth = Y * 0.05; k.strokeRect(Y * 0.05, Y * 0.05, X - Y * 0.1, Y * 0.9); text(k, 'LÁNGOŠE U IRMY', X / 2, Y * 0.39, Y * 0.46, '#b3261e', { b: 900 }); text(k, 'pobočka Košúty · bývalý zámok', X / 2, Y * 0.78, Y * 0.2, '#4a3a2a', { b: 700 }); for (const x of [0.03, 0.97]) { k.fillStyle = '#8a7a5a'; k.beginPath(); k.arc(X * x * 0.985 + X * 0.0075, Y * 0.5, Y * 0.045, 0, 7); k.fill(); } }, 240, 0.1); s.position.set(1.135 * e, 2.0, e > 0 ? 0 : -0.5); s.rotation.y = (Math.PI / 2) * e; s.layers.set(1); Z.mesh.add(s); };
  plachta(1); plachta(-1); for (const q of [-1, 1]) { const a = sign(0.62, 0.92, (k, X, Y) => { k.fillStyle = '#2b2f2c'; k.fillRect(0, 0, X, Y); k.strokeStyle = '#a5753f'; k.lineWidth = X * 0.07; k.strokeRect(X * 0.035, X * 0.035, X * 0.93, Y - X * 0.07); text(k, 'LÁNGOŠ', X / 2, Y * 0.17, Y * 0.125, '#ffd35a', { b: 900 }); text(k, '2 €', X / 2, Y * 0.34, Y * 0.17, '#ffffff', { b: 900 }); for (const [i, t] of ['Irma je v meste.', 'Peniaze do krabice,', 'lángoš z chladničky,', 'cesnak podľa svedomia.'].entries()) text(k, t, X / 2, Y * (0.53 + i * 0.105), Y * 0.066, '#f0ece0', { b: 600 }); }, 420); a.position.set(-2.35 - q * 0.13, 0.44, 0.35); a.rotation.set(0, (-Math.PI / 2) * q, 0, 'YXZ'); a.rotateX(-0.2); a.layers.set(1); a.castShadow = true; Z.mesh.add(a); }
  Z.mesh.add(retaz());
}
/** metla v rukách grófa na verejných prácach: drží sa pravej ruky, konár pri rozhovore zvislo */
let mt: THREE.Mesh | null = null; const A0 = new THREE.Vector3(), B0 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function metla() {
  const h = g.peds.npcs.get('zavora')?.h; if (!h || !h.visible || h.rp) { if (mt) mt.visible = false; if (h) h.hand ??= new THREE.Matrix4(); return; } h.hand ??= new THREE.Matrix4();
  if (!mt) { const C = (a: number, b: number, l: number, n = 8) => new THREE.CylinderGeometry(a, b, l, n), P: any[] = [[C(0.014, 0.016, 1.3), 0xb08a58, 0, 0.93, 0], [C(0.03, 0.045, 0.16), 0x7d5a34, 0, 0.33, 0], [C(0.047, 0.047, 0.03), 0x9c2f2a, 0, 0.29, 0]]; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.012 + (i % 5) * 0.008, t = 0.1 + (i % 4) * 0.07; P.push([C(0.003, 0.0055, 0.34, 4), [0x8f6a35, 0xa98446, 0x75552a][i % 3], Math.cos(a) * (r + t * 0.17), 0.15, Math.sin(a) * (r + t * 0.17), Math.sin(a) * -t, 0, Math.cos(a) * t]); } mt = new THREE.Mesh(geo(...P), g.items.mat); mt.layers.set(1); mt.castShadow = true; g.gfx.scene.add(mt); }
  const e = h.hand.elements, s = Math.sin(h.yaw), c = Math.cos(h.yaw), q = Math.sin(h.t * 3), L = (x: number, y: number, z: number, o: THREE.Vector3) => o.set(h.x + x * c + z * s, h.y + y, h.z - x * s + z * c); mt.visible = !!e[13];
  if (h.mode === 'sweep') { A0.set(e[12], e[13], e[14]); L(0.62 + q * 0.3, 0.0, 0.72 - Math.abs(q) * 0.1, B0); } else { L(-0.42, 1.2, 0.16, A0); L(-0.42, 0, 0.12, B0); }
  mt.position.copy(B0); mt.quaternion.setFromUnitVectors(UP, A0.sub(B0).normalize());
}
/** každú snímku: svet v Košútoch podľa toho, kam sa príbeh dostal */
export function kosuty(dt: number) {
  const G = (KOS.cap ??= new Goat(KM.cap[0], KM.cap[1], KM.cap[2], 1.9)), id = g.mis.cur?.mi.id || '';
  if (!KOS.mine) { const w = hotovo('mostne') && !hotovo('cap') ? 'jazero' : 'cap'; if (w !== KOS.at && (!KOS.at || G.dist() > 50)) { const q = KM[w]; KOS.at = w; G.put(q[0], q[1], q[2], w === 'cap' ? 1.9 : 8); G.set('graze'); G.trust = hotovo('cap') ? 0.8 : 0; G.mean = true; G.crown.visible = hotovo('stahovanie'); } } G.update(dt); metla(); if (KOS.pobocka && g.night > 0.05 && near(KOS.pobocka.pos.x, KOS.pobocka.pos.z) < 190) ziara(KOS.pobocka, true);
  if ((KOS.t -= dt) > 0) return; KOS.t = 0.5; if (KOS.pobocka && id !== 'stahovanie') { KOS.pobocka.owner = 'zamok'; KOS.pobocka.tag = 'noenter'; }
  // hasičské auto pred zbrojnicou: po misii si ho hráč môže požičať, vždy sa vráti
  const c = KOS.taterka, [x, z, y] = KM.taterka, d = near(x, z); if (c && !g.fleet.cars.has(c)) KOS.taterka = null; else if (c && !['hasici', 'pohotovost', 'stahovanie'].includes(id) && c !== P().car && (c.dead || hypot2(c.pos.x - x, c.pos.z - z) > 4) && d > 90 && hypot2(c.pos.x - P().pos.x, c.pos.z - P().pos.z) > 90) { c.dispose(); KOS.taterka = null; } if (!KOS.taterka && id !== 'stahovanie' && d < 420 && (d > 60 || g.time < 6)) { const q = (KOS.taterka = g.fleet.spawn('hasic', x, z, y, { kin: true, dirt: 0.12, plate: 150 })); q.owner = hotovo('hasici') ? 'hrac' : 'zamok'; } else if (KOS.taterka && hotovo('hasici') && KOS.taterka.owner === 'zamok') KOS.taterka.owner = 'hrac';
  // zámok na kolieskach pri jazere, kým gróf vládne
  const K = KM.zamok, stoji = hotovo('dorucene') && !hotovo('stahovanie') && id !== 'stahovanie', k = near(K[0], K[1]); if (KOS.zamok && (!g.fleet.cars.has(KOS.zamok) || !stoji || k > 460)) { if (g.fleet.cars.has(KOS.zamok)) KOS.zamok.dispose(); KOS.zamok = null; } if (!KOS.zamok && stoji && k < 400) { const q = (KOS.zamok = g.fleet.spawn('karavan', K[0], K[1], K[2], { kin: true, dirt: 0.05 })); q.owner = 'zamok'; q.tag = 'noenter'; }
  // po finále: z karavanu je samoobslužná lángošová pobočka pri kultúrnom dome
  const B = KM.pobocka, b = near(B[0], B[1]); if (KOS.pobocka && (!g.fleet.cars.has(KOS.pobocka) || b > 460)) { if (g.fleet.cars.has(KOS.pobocka)) KOS.pobocka.dispose(); KOS.pobocka = null; } if (!KOS.pobocka && hotovo('stahovanie') && b < 400) { const q = (KOS.pobocka = g.fleet.spawn('karavan', B[0], B[1], B[2], { kin: true, dirt: 0.02 })); q.owner = 'zamok'; q.tag = 'noenter'; pobocka(q); }
  // AUTOBAL: slamená aréna stojí od vyhlásenia Božieho súdu
  const D = near(PITCH.x, PITCH.z); if ((hotovo('cap') || id === 'autobal') && D < 620) { arena(); arenaSeen(true); } else if (D > 700) arenaSeen(false);
}
/** stále postavy Košút */
export function ludia() { const A = (id: string, mode: Mode) => actor(null, id, ...KM[id], mode); A('etela', 'idle'); A('bozka', 'cross'); A('dodo', 'idle'); }
