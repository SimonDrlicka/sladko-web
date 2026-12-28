import { dnoSiet } from '../core/jaz';
import RAPIER from '@dimforge/rapier3d-compat';
import { CH, ChunkData, ckey, cof, town } from '../core/data';
import { GeoBuf } from '../core/geobuf';
import { mapa } from '../core/area';
import { clamp, pointInRing } from '../core/util';
import { layout } from '../world/buildings';
import { fenceStyle } from '../world/fences';
import { SPECIES, speciesOf } from '../world/trees';
import { SOLIDS, billboards, conts, hangars, rails } from '../world/landmarks';
import { POOL } from '../world/thermal';
import type { World as GWorld } from '../world/world';

export { RAPIER };
/** skupiny: 1 statika, 2 vozidlá, 4 ľudia, 8 rekvizity, 16 hráč, 32 ploty */
export const GR = { ST: 1, VEH: 2, PED: 4, PROP: 8, PL: 16, LOW: 32, CAM: 64 };
export const ig = (m: number, f: number) => ((m << 16) | f) >>> 0;
export interface Own { k: string; o?: any }
export interface Hit { x: number; y: number; z: number; nx: number; ny: number; nz: number; t: number; own?: Own; c: RAPIER.Collider }
export const qY = (ux: number, uz: number) => { const a = Math.atan2(-uz, ux) / 2; return { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }; };

/** obdĺžniky krídel niekde presahujú obrys domu (zrezané rohy hál) alebo ho nezakryjú; vtedy je teleso presne podľa obrysu */
function nesedi(b: any) {
  if (b.obrys !== undefined) return b.obrys as boolean; b.obrys = false; if (b.custom || mapa(b.x, b.z) < 2) return false; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < b.ring.length; i += 2) { x0 = Math.min(x0, b.ring[i]); x1 = Math.max(x1, b.ring[i]); z0 = Math.min(z0, b.ring[i + 1]); z1 = Math.max(z1, b.ring[i + 1]); }
  x0 -= 5; z0 -= 5; x1 += 5; z1 += 5; const q = Math.max(0.7, Math.sqrt(((x1 - x0) * (z1 - z0)) / 500)); let a = 0, o = 0, u = 0; for (let x = x0; x < x1; x += q) for (let z = z0; z < z1; z += q) { const I = pointInRing(x, z, b.ring), W = b.wings.some((w: number[]) => { const dx = x - w[0], dz = z - w[1]; return Math.abs(dx * w[2] + dz * w[3]) < w[4] / 2 && Math.abs(dz * w[2] - dx * w[3]) < w[5] / 2; }); if (I) a++; if (W && !I) o++; if (I && !W) u++; }
  const m = Math.max(12, a * q * q * 0.05); return (b.obrys = o * q * q > m || u * q * q > m);
}

export class Phys {
  w: RAPIER.World; ev: RAPIER.EventQueue; own = new Map<number, Own>(); private st = new Map<number, { b: RAPIER.RigidBody; h: number[] }>(); private acc = 0; alpha = 0; readonly dt = 1 / 60; pre: ((dt: number) => void)[] = []; post: (() => void)[] = []; onForce: ((a: Own | undefined, b: Own | undefined, f: number, c1: number, c2: number) => void)[] = [];
  private ray: RAPIER.Ray; private poleC = new Map<number, number[][]>(); private signC = new Map<number, any[]>(); private extra = new Map<number, number[][]>(); private solid = new Map<number, GeoBuf[]>();
  constructor(private g: GWorld) {}
  async init() {
    await RAPIER.init(); const w = (this.w = new RAPIER.World({ x: 0, y: -11.5, z: 0 })); this.w.timestep = this.dt;
    /* odstrániť niečo, čo už odstránené je, by natrvalo zastavilo celú fyziku; preto sa to radšej preskočí */ const rb = w.removeRigidBody.bind(w), rc = w.removeCollider.bind(w); w.removeRigidBody = (b) => { if (w.bodies.get(b.handle) === b) rb(b); }; w.removeCollider = (c, wake) => { if (w.colliders.get(c.handle) === c) rc(c, wake); };
    this.ev = new RAPIER.EventQueue(true); this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
    const put = (m: Map<number, any[]>, x: number, z: number, v: any) => { const k = ckey(cof(x), cof(z)); let l = m.get(k); if (!l) m.set(k, (l = [])); l.push(v); };
    for (const p of this.g.street.poles) put(this.poleC, p[0], p[1], p); for (const s of this.g.street.signs) put(this.signC, s.x, s.z, s);
    for (const c of conts) put(this.extra, c[0], c[1], [c[0], c[1], c[2], c[3], 6.1, 1.3 * c[4], 1.22]); for (const h of hangars) put(this.extra, h[0], h[1], [h[0], h[1], h[2], h[3], 9, 3, 7.6]); for (const b of billboards) for (const s of [-1.7, 1.7]) put(this.extra, b[0], b[1], [b[0] + b[2] * s, b[1] + b[3] * s, 1, 0, 0.12, 2.3, 0.12]); for (const r of rails) put(this.extra, r[0], r[1], r); if (POOL.solid) SOLIDS.push([POOL.x, POOL.z, POOL.solid]); for (const [x, z, q] of SOLIDS) put(this.solid as Map<number, any[]>, x, z, q);
  }
  /** telesá blokov okolo bodu (max. 1 blok za volanie, all = všetky) */
  stream(x: number, z: number, all = false, R = 170) {
    const cx = cof(x), cz = cof(z); let made = 0;
    const L: [number, number, number][] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const X = cx + i, Z = cz + j, dx = Math.max(X * CH - x, 0, x - (X + 1) * CH), dz = Math.max(Z * CH - z, 0, z - (Z + 1) * CH), d = Math.hypot(dx, dz); if (d < R && !this.st.has(ckey(X, Z))) L.push([d, X, Z]); } L.sort((a, b) => a[0] - b[0]);
    for (const [d, X, Z] of L) { if (made && !all && d > 60) break; this.build(X, Z); made++; }
    for (const [k, s] of this.st) { const X = Math.floor(k / 1024) - 512, Z = (k % 1024) - 512; if (Math.abs(X - cx) > 2 || Math.abs(Z - cz) > 2) { for (const h of s.h) this.own.delete(h); this.w.removeRigidBody(s.b); this.st.delete(k); } }
  }
  ready(x: number, z: number) { return this.st.has(ckey(cof(x), cof(z))); }
  private build(cx: number, cz: number) {
    const k = ckey(cx, cz), W = this.w, b = W.createRigidBody(RAPIER.RigidBodyDesc.fixed()), hs: number[] = [], c = town.chunks.get(k) as ChunkData | undefined, G = ig(GR.ST, 0xffff), F = ig(GR.LOW, 0xffff), FC = ig(GR.LOW | GR.CAM, 0xffff), CO = ig(GR.CAM, GR.CAM); /* CO: nepriehľadné časti, ktoré zastavia len kameru */ this.st.set(k, { b, h: hs });
    const add = (d: RAPIER.ColliderDesc, own?: Own, g = G, fr = 0.6) => { d.setCollisionGroups(g).setFriction(fr).setRestitution(0.05); const q = W.createCollider(d, b); if (own) { this.own.set(q.handle, own); hs.push(q.handle); } return q; };
    const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, ux: number, uz: number, own?: Own, g = G) => add(RAPIER.ColliderDesc.cuboid(Math.max(0.03, hx), Math.max(0.03, hy), Math.max(0.03, hz)).setTranslation(x, y, z).setRotation(qY(ux, uz)), own, g);
    const seg = (ax: number, az: number, bx: number, bz: number, h: number, t = 0.09, own?: Own, gr = F) => { const l = Math.hypot(bx - ax, bz - az); if (l > 0.1) box((ax + bx) / 2, h / 2, (az + bz) / 2, l / 2, h / 2, t, (bx - ax) / l, (bz - az) / l, own, gr); }, full = (q: string) => (q === 'wall' || q === 'panel' || q === 'sheet' || q === 'wood' ? FC : F);
    const ground: Own = { k: 'ground' };
    if (!c || !c.gnd) add(RAPIER.ColliderDesc.cuboid(CH / 2, 2, CH / 2).setTranslation(cx * CH + CH / 2, -2, cz * CH + CH / 2), ground, G, 0.9);
    else { const t = new GeoBuf(512); for (const p of c.gnd) t.poly(p.ring, 0, p.holes); for (const s of c.slope) { let i = 0; const h = s.h.flatMap((q) => [...q]); t.poly(s.ring, () => h[i++], s.holes); } for (const w of c.wat) if (w.k !== 2) t.poly(w.ring, w.k ? -0.8 : -1.7, w.holes); if (c.wat.some((w) => w.k === 2)) dnoSiet(cx, cz, t); for (const d of c.deck) t.poly(d.ring, 0.01, d.holes); if (t.i) add(RAPIER.ColliderDesc.trimesh(t.p.slice(0, t.n * 3), t.ix.slice(0, t.i), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES), ground, G, 0.9); }
    if (c) {
      for (const q of c.b) { if (q.gone) continue; const Y = layout(q), H = q.type === 8 ? 0 : (q.wallH ?? Y.H); if (H < 0.5) continue; const o: Own = { k: 'bld', o: q }; if (nesedi(q)) { const t = new GeoBuf(256); for (const r of [q.ring, ...q.holes]) for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; t.wall(r[i], r[i + 1], r[j], r[j + 1], 0, H); } t.poly(q.ring, H, q.holes); add(RAPIER.ColliderDesc.trimesh(t.p.slice(0, t.n * 3), t.ix.slice(0, t.i)), o); continue; } for (const w of q.wings) box(w[0], H / 2, w[1], w[4] / 2, H / 2, w[5] / 2, w[2], w[3], o); }
      const nf = (i: number) => !!(town.b[i] as any)?.nf;
      for (const f of c.fences) { if (nf(f.b)) continue; const fs = fenceStyle(f.b), h = f.k === 2 ? 1.6 : fs.h; for (let i = 0; i + 3 < f.p.length; i += 2) seg(f.p[i], f.p[i + 1], f.p[i + 2], f.p[i + 3], h, 0.12, ground, f.k === 2 ? F : full(fs.k)); } for (const g of c.gates) if (!nf(g.b)) seg(g.x0, g.z0, g.x1, g.z1, fenceStyle(g.b).gh, 0.08, { k: 'gate', o: g }, full(fenceStyle(g.b).gate)); for (const f of c.side) if (!nf(f.b)) for (let i = 0; i + 3 < f.p.length; i += 2) seg(f.p[i], f.p[i + 1], f.p[i + 2], f.p[i + 3], 1.45, 0.06);
      for (const w of c.walls) for (let i = 0; i + 3 < w.p.length; i += 2) seg(w.p[i], w.p[i + 1], w.p[i + 2], w.p[i + 3], w.h === 'noise_barrier' ? 3.9 : 1.7, 0.12, undefined, FC); for (const w of c.walls as any[]) { const top = w.fs?.h ?? 2.15; if (w.h === 'noise_barrier' || (w.fs ? full(w.fs.k) === F : w.kind !== 'wall') || top < 1.8) continue; for (let i = 0; i + 3 < w.p.length; i += 2) seg(w.p[i], w.p[i + 1], w.p[i + 2], w.p[i + 3], top, 0.1, undefined, CO); } for (const q of c.hedges) if (q.h > 1.3) for (let i = 0; i + 3 < q.p.length; i += 2) seg(q.p[i], q.p[i + 1], q.p[i + 2], q.p[i + 3], q.h, q.w / 2, undefined, CO);
      for (const t of c.trees) { speciesOf(t); const n = SPECIES[t.sp!].name; if (n === 'krik' || this.g.trees.cut.has(t) || (t.L > 70 && t.h < 1.6)) continue; const r = n === 'tuja' ? 0.32 : clamp(t.h * 0.019, 0.08, 0.36); add(RAPIER.ColliderDesc.cylinder(1.8, r).setTranslation(t.x, 1.7 + town.height(t.x, t.z), t.z), { k: 'tree', o: t }); }
    }
    for (const p of this.poleC.get(k) || []) add(RAPIER.ColliderDesc.cylinder(3, 0.16).setTranslation(p[0], 3, p[1]), { k: 'pole', o: p });
    for (const s of this.signC.get(k) || []) if (!s.down) { const q = add(RAPIER.ColliderDesc.cylinder(1.1, 0.06).setTranslation(s.x, 1.1, s.z).setSensor(true).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), { k: 'sign', o: s }); s.col = q; }
    for (const t of this.solid.get(k) || []) add(RAPIER.ColliderDesc.trimesh(t.p.slice(0, t.n * 3), t.ix.slice(0, t.i), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES), ground, G, 0.8);
    for (const e of this.extra.get(k) || []) box(e[0], e[5] + (e[8] || 0), e[1], e[4], e[5], e[6], e[2], e[3], undefined, e[7] ? F : G); /* e[8] = výška spodnej hrany */
  }
  /** odstráni jeden statický prvok (zlomený strom) */
  drop(h: number) { const c = this.w.getCollider(h); this.own.delete(h); if (c) this.w.removeCollider(c, false); }
  rebuild(x: number, z: number) { const k = ckey(cof(x), cof(z)), s = this.st.get(k); if (s) { for (const h of s.h) this.own.delete(h); this.w.removeRigidBody(s.b); this.st.delete(k); this.build(cof(x), cof(z)); } }
  cast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, groups = ig(0xffff, GR.ST | GR.LOW | GR.VEH), ex?: RAPIER.RigidBody, /** druhé vynechané teleso, napríklad príves */ ex2?: RAPIER.RigidBody): Hit | null {
    const r = this.ray; r.origin.x = ox; r.origin.y = oy; r.origin.z = oz; r.dir.x = dx; r.dir.y = dy; r.dir.z = dz; const h = this.w.castRayAndGetNormal(r, max, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups, undefined, ex, ex2 ? (c) => c.parent()?.handle !== ex2.handle : undefined); if (!h) return null; const t = h.timeOfImpact; return { x: ox + dx * t, y: oy + dy * t, z: oz + dz * t, nx: h.normal.x, ny: h.normal.y, nz: h.normal.z, t, own: this.own.get(h.collider.handle), c: h.collider };
  }
  /** zmestí sa sem auto tak, že nezasahuje do plotu, múru, stromu ani stĺpa? */
  volne(x: number, z: number, yaw: number, hw: number, hl: number) { const s = Math.sin(yaw / 2), c = Math.cos(yaw / 2); return !this.w.intersectionWithShape({ x, y: town.ground(x, z) + 0.75, z }, { x: 0, y: s, z: 0, w: c }, new RAPIER.Cuboid(hw, 0.42, hl), RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, ig(0xffff, GR.ST | GR.LOW)); }
  onSense: ((a: Own, b: Own | undefined, c1: number, c2: number) => void)[] = [];
  step(dt: number) {
    this.acc = Math.min(this.acc + dt, 0.07); let n = 0;
    while (this.acc >= this.dt) { this.acc -= this.dt; n++; for (const f of this.pre) f(this.dt); this.w.step(this.ev); for (const f of this.post) f(); this.ev.drainContactForceEvents((e) => { const a = e.collider1(), b = e.collider2(), f = e.totalForceMagnitude(); for (const h of this.onForce) h(this.own.get(a), this.own.get(b), f, a, b); }); this.ev.drainCollisionEvents((a, b, on) => { if (!on) return; const A = this.own.get(a), B = this.own.get(b); if (A?.k === 'sign') for (const h of this.onSense) h(A, B, a, b); else if (B?.k === 'sign') for (const h of this.onSense) h(B, A, b, a); }); }
    this.alpha = this.acc / this.dt; return n;
  }
  /** bod dotyku dvojice */
  contact(c1: number, c2: number) { const a = this.w.getCollider(c1), b = this.w.getCollider(c2); if (!a || !b) return null; let r: { x: number; y: number; z: number; nx: number; nz: number } | null = null; this.w.contactPair(a, b, (m) => { if (r || !m.numSolverContacts()) return; const p = m.solverContactPoint(0), n = m.normal(); if (p) r = { x: p.x, y: p.y, z: p.z, nx: n.x, nz: n.z }; }); return r as { x: number; y: number; z: number; nx: number; nz: number } | null; }
}
