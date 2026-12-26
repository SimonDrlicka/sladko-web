import * as THREE from 'three';
import { UNDER } from '../core/area';
import { clamp, hypot2 } from '../core/util';
import { g } from '../game/ctx';
import { FL, HOLES, Hole, KANAL, POKLOP, ROOMS, TUN } from '../world/kanal';
import { solid } from './set';

/** Kanály pod Galantou v hre: schádzanie poklopmi, zápach nad ulicou, potkany a únik pred políciou. */
export const F = (): Record<string, any> => (g.save.flags ??= {});
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const hole = (id: string): Hole => HOLES.find((h) => h.id === id)!;
/** prepne svet medzi povrchom a podzemím; hráča presúva volajúci */
export function podzemie(on: boolean) { if (UNDER.on === on) return; UNDER.on = on; (g.player as any).cc?.enableAutostep(on ? 0.68 : 0.42, 0.12, true); g.peds.near = null; for (const h of [...g.peds.list]) if (!h.ai.keep) g.peds.kill(h); g.snd.flood = 0; }
let busy = false;
/** bezpečný prechod: stmavenie, presun, nahranie okolia, rozsvietenie */
async function prechod(on: boolean, x: number, z: number, yaw: number, y?: number) { const p = g.player; if (busy || p.car || p.dead) return false; busy = true; const lk = p.lock; p.lock = true; try { await g.hud.fade(1, 0.35); podzemie(on); p.warp(x, z, yaw, y); g.phys.stream(x, z, true); await wait(260); void g.hud.fade(0, 0.55); } finally { p.lock = lk; busy = false; } return true; }
export async function dole(id: string) { const h = hole(id); g.snd.play('metal', h.x, h.z, 0.7); g.snd.play('trezor', h.x, h.z, 0.25); const ok = await prechod(true, h.ux, h.uz, h.uyaw, FL + 0.05); if (ok) g.snd.play('splash', h.ux, h.uz, 0.4); return ok; }
export async function hore(id: string) { const h = hole(id); g.snd.play('metal', h.ux, h.uz, 0.6); const a = von(h); return prechod(false, a[0], a[1], a[2]); }
/** vedľa poklopu, čelom od neho */
const von = (h: Hole): [number, number, number] => [h.x + Math.sin(h.yaw) * 0.9, h.z + Math.cos(h.yaw) * 0.9, h.yaw];
/** najbližší poklop v chodbe */
export const najblizsi = (x: number, z: number) => HOLES.reduce((a, b) => (hypot2(b.ux - x, b.uz - z) < hypot2(a.ux - x, a.uz - z) ? b : a));

/* potkany */
interface Rat { m: THREE.Group; t: string; s: number; w: number; v: number; d: number; on: boolean; c: number }
let rats: Rat[] = [];
function ratMesh() { const o = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x5a4d44, roughness: 0.95 }), q = new THREE.MeshStandardMaterial({ color: 0xb98a80, roughness: 0.8 }), add = (g0: THREE.BufferGeometry, a: THREE.Material, x: number, y: number, z: number, rx = 0) => { const e = new THREE.Mesh(g0, a); e.position.set(x, y, z); e.rotation.x = rx; o.add(e); return e; }; add(new THREE.SphereGeometry(0.07, 10, 8).scale(0.8, 0.8, 1.7), m, 0, 0.07, 0); add(new THREE.ConeGeometry(0.045, 0.12, 8), m, 0, 0.075, 0.15, Math.PI / 2); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.022, 6, 5), q, 0.03 * s, 0.12, 0.09); add(new THREE.CylinderGeometry(0.008, 0.003, 0.24, 5), q, 0, 0.05, -0.22, Math.PI / 2 - 0.15); return o; }
function potkany(dt: number) {
  const p = g.player.pos; if (!UNDER.on) { for (const r of rats) if (r.on) { r.on = false; r.m.visible = false; } return; }
  if (!rats.length) rats = Array.from({ length: 7 }, () => { const m = ratMesh(); m.visible = false; g.gfx.scene.add(m); return { m, t: '', s: 0, w: 0, v: 0, d: 1, on: false, c: 0 }; });
  for (const r of rats) {
    if (!r.on) { if (Math.random() > dt * 0.5) continue; let b = '', bd = 9, bs = 0; for (const k in TUN) { const q = TUN[k].near(p.x, p.z); if (q.d < bd) { bd = q.d; bs = q.s; b = k; } } if (!b) continue; const T = TUN[b], dir = Math.random() < 0.5 ? 1 : -1, s = bs + dir * (14 + Math.random() * 16); if (s < 2 || s > T.L - 2) continue; Object.assign(r, { on: true, t: b, s, w: (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 0.8), v: 0, d: dir, c: Math.random() * 3 }); r.m.visible = true; }
    const T = TUN[r.t], q = T.at(r.s, r.w), d = hypot2(q.x - p.x, q.z - p.z); r.c -= dt; if (d < 6 && r.v < 2) { r.v = 3.4 + Math.random(); r.d = (q.x - p.x) * q.tx + (q.z - p.z) * q.tz > 0 ? 1 : -1; g.snd.play('pisk', q.x, q.z, 0.8); } else if (r.c < 0 && d > 7) { r.c = 1 + Math.random() * 3; r.v = Math.random() < 0.55 ? 0 : 0.8 + Math.random(); if (Math.random() < 0.4) r.d = -r.d; }
    r.s += r.v * r.d * dt; if (r.s < 1 || r.s > T.L - 1 || d > 42) { r.on = false; r.m.visible = false; continue; } r.m.position.set(q.x, FL + Math.abs(Math.sin(g.time * 22)) * (r.v > 2 ? 0.025 : 0), q.z); r.m.rotation.y = Math.atan2(q.tx * r.d, q.tz * r.d);
  }
}

/** zápach nad poklopmi; sila stúpa s teplom a dennou hodinou, po dažďi slabne */
let stT = 0; const okolo: [number, number][] = []; let okT = 0;
function zapach(dt: number) {
  const p = g.player.pos; if (UNDER.on || p.x < 5600) return; okT -= dt; if (okT < 0) { okT = 1.2; okolo.length = 0; for (const q of POKLOP) if (Math.abs(q[0] - p.x) < 55 && Math.abs(q[1] - p.z) < 55) okolo.push(q); } if (!okolo.length || g.rain > 0.5) return; stT -= dt; if (stT > 0) return; stT = 0.5 / Math.min(8, okolo.length) + Math.random() * 0.12; const q = okolo[Math.floor(Math.random() * okolo.length)], R = Math.random; g.fx.add(0, q[0] + (R() - 0.5) * 0.4, 0.12, q[1] + (R() - 0.5) * 0.4, (R() - 0.5) * 0.3 + 0.15, 0.45 + R() * 0.4, (R() - 0.5) * 0.3, 2.2 + R() * 1.6, 0.35, 1.7, 0xa3b04e, 0.2);
}
/** ako veľmi to tu smrdí, 0–1 (najbližší poklop) */
export const smrad = (x: number, z: number) => { let d = 1e9; for (const q of POKLOP) d = Math.min(d, hypot2(q[0] - x, q[1] - z)); return clamp(1 - d / 30); };

export function initKanal() {
  UNDER.exit = (x, z) => { const q = von(najblizsi(x, z)); return [q[0], q[1]]; };
  const free = () => !g.mis.cur || !!F().kanalvolny;
  for (const h of HOLES) {
    g.mis.spot({ x: h.x, z: h.z, r: 1.7, label: 'Zliezť do kanála', on: () => !UNDER.on && !!F().kanal && free(), f: async () => { const st = g.police.stars; if (await dole(h.id)) { if (st) g.hud.toast('Do kanála za tebou nikto nepolezie. *Počkaj, kým ťa prestanú hľadať.*'); else if (!F().kanalrada) { F().kanalrada = 1; g.hud.toast('Zberač vedie od čističky cez námestie až ku kaštieľu. Vylezieš ktorýmkoľvek rebríkom.'); } } } });
    g.mis.spot({ x: h.ux, z: h.uz, r: 1.5, y: FL, label: `Vyliezť: ${h.name}`, on: () => UNDER.on && free(), f: () => void hore(h.id) });
  }
  /* múr pri trezore a jeho dvere sú pevné, kým ich niekto neotvorí */ const pevne: Record<string, (() => void) | null> = {}, T = ROOMS.trezor, ty = Math.atan2(-T.uz, T.ux); g.every.push((dt) => { potkany(dt); zapach(dt); for (const k of ['stena', 'dvere']) { const q = KANAL.parts[k], on = UNDER.on && !!q?.userData.on && !q.userData.volne /* práve sa otvárajú */; if (on && !pevne[k]) pevne[k] = k === 'stena' ? solid(q.position.x, FL + 1.55, q.position.z, 2.15, 1.55, 0.25, ty) : solid(q.position.x, FL + 1.35, q.position.z, 0.15, 1.35, 1.3, ty); else if (!on && pevne[k]) { pevne[k]!(); pevne[k] = null; } } });
}
