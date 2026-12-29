import * as THREE from 'three';
import { CH, ChunkData, ckey, cof, town } from '../core/data';
import type { Gfx } from '../gfx/renderer';
import { Dialka, OBZOR } from '../gfx/dialka';
import { atlasMaterial, uberMaterial } from '../gfx/mat';
import { Ground, poolMaterial } from './ground';
import { POOL } from './thermal';
import { GeoBuf } from '../core/geobuf';
import { Out, building, layout } from './buildings';
import { facadeAtlas, fenceAtlas, signAtlas } from './facade';
import { chunkFences, cutVerges } from './fences';
import { Trees, leafDepth, leafMaterial, loadLeaves } from './trees';
import { patched } from '../gfx/mat';
import { Street, nameAtlas } from './street';
import { Grass, Reeds } from './grass';
import { cemetery, chunkCemetery } from './cemetery';
import { chunkLots, lots } from './lots';
import { streetGround } from './streets';
import { kempGround } from './kemp';
import { kosutyGround } from './kosuty';
import { worksGround } from './works';
import { chunkProps } from './props';
import { greenNear, loadGreen } from './surf';
import { loadFields } from './fields';
import { loadHalda } from './halda';
import { loadJazero } from './jazero';
import { Podvodou } from './podvodou';
import { chunkRoadside, guardrails, stredovyPas } from './roadside';
import { landmarkAtlas, LM } from './lmatlas';
import { buildKanal } from './kanal';
import { applyStyles, buildLandmarks } from './landmarks';
import { CELLS } from './buildings';

/** Svet: statický základ + detaily blokov streamované okolo hráča. */
export class World {
  ground = new Ground(); street = new Street(); grass: Grass; reeds: Reeds; podvodou: Podvodou; names: THREE.Material; glass = new THREE.MeshStandardMaterial({ color: 0xaebfc0, transparent: true, opacity: 0.3, roughness: 0.06, metalness: 0.4 }); trees: Trees; uber = uberMaterial(); atlas: THREE.Material; signs: THREE.Material; lmat: THREE.Material; fence: THREE.Material; fenceD: THREE.MeshDepthMaterial; leaf: THREE.Material; leafD: THREE.Material;
  far = new Map<number, THREE.Group>(); private domy = new Dialka(); private stavby = new Dialka(); near = new Map<number, THREE.Group>(); RN = 330; private job: { k: number; it: Generator; g: THREE.Group } | null = null; hooks: ((c: ChunkData, O: Out, ox: number, oz: number) => void)[] = []; onChunk: ((c: ChunkData, on: boolean) => void)[] = [];
  constructor(public gfx: Gfx) {}
  async load() { await Promise.all([this.ground.load(), loadLeaves(), loadGreen(), loadFields(), loadHalda(), loadJazero()]); const la = landmarkAtlas(); this.lmat = atlasMaterial(la.map, la.mask); CELLS[0] = LM; const nm = nameAtlas(); this.names = atlasMaterial(nm.map, nm.mask); const f = facadeAtlas(), s = signAtlas(), e = fenceAtlas(); this.atlas = atlasMaterial(f.map, f.mask); this.signs = atlasMaterial(s.map, s.mask); this.fence = atlasMaterial(e.map, e.mask, { alpha: true, side: THREE.DoubleSide }); (this.fence as any).shadowSide = THREE.DoubleSide; const fm = e.map; this.fenceD = patched(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, alphaTest: 0.45 }), 'fenceD', (q) => { q.uniforms.uMap2 = { value: fm }; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = uv;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMap2; varying vec2 vQ;').replace('#include <map_fragment>', 'diffuseColor.a = texture2D( uMap2, vQ ).a;'); }) as any; this.leaf = leafMaterial(); this.leafD = leafDepth(); this.trees = new Trees(); }
  *build() {
    const sc = this.gfx.scene; applyStyles(); buildLandmarks((O, x, z) => { this.stavby.daj(this.mesh(O, x, z, true), OBZOR); }); sc.add(this.stavby, this.domy); buildKanal((O, x, z) => { const g = this.mesh(O, x, z, true); g.visible = false; sc.add(g); return g; }, this.gfx); lots(); worksGround(); streetGround(); kempGround(); kosutyGround(); cemetery(); guardrails(); stredovyPas(); cutVerges(); yield; yield* this.ground.build(sc, this.gfx, 0); yield* this.ground.build(sc, this.gfx, 1); yield* this.ground.build(sc, this.gfx, 2); yield* this.ground.build(sc, this.gfx, 3); yield* this.ground.build(sc, this.gfx, 4); yield* this.trees.build(sc, this.gfx); this.street.build(sc, this.gfx, { uber: this.uber, fence: this.fence, fenceD: this.fenceD, names: this.names, glass: this.glass }); yield; this.grass = new Grass(sc, this.gfx); this.reeds = new Reeds(sc, this.gfx); this.podvodou = new Podvodou(sc); { const pm = poolMaterial(); for (const w of POOL.water) { const b = new GeoBuf(64), ring = w.ring.map((v, i) => v - (i % 2 ? POOL.z : POOL.x)); b.mat(0, 0xffffff); b.poly(ring, w.y); const m = new THREE.Mesh(b.geometry()!, pm); m.position.set(POOL.x, 0, POOL.z); m.renderOrder = 3; m.receiveShadow = true; sc.add(m); } } this.hooks.push(chunkProps, chunkLots, chunkCemetery, chunkRoadside); let n = 0;
    for (const [k, c] of town.chunks) { if (!c.b.length) continue; const O = new Out(), ox = c.cx * CH, oz = c.cz * CH; for (const b of c.b) building(b, O, ox, oz, false); const g = this.mesh(O, ox, oz, false); this.far.set(k, g); this.domy.daj(g, 2600, 5200); if (++n % 12 === 0) yield; }
  }
  mesh(O: Out, ox: number, oz: number, near: boolean) {
    const g = new THREE.Group(), add = (b: any, m: THREE.Material, sh = true, dep?: THREE.Material) => { const q = b.geometry(); if (!q) return; const o = new THREE.Mesh(q, m); o.castShadow = sh; o.receiveShadow = true; if (dep) o.customDepthMaterial = dep; o.layers.set(0); g.add(o); };
    add(O.u, this.uber); add(O.a, this.atlas, false); add(O.s, this.signs, false); add(O.l, this.lmat, false); add(O.f, this.fence, near, this.fenceD); add(O.leaf, this.leaf, near, this.leafD); g.position.set(ox, 0, oz); g.updateMatrixWorld(true); g.traverse((o) => { o.matrixAutoUpdate = false; }); return g;
  }
  private *detail(c: ChunkData, g: THREE.Group) { const O = new Out(), ox = c.cx * CH, oz = c.cz * CH; let i = 0; for (const b of c.b) { building(b, O, ox, oz, true); if (++i % 3 === 0) yield; } chunkFences(c, O, ox, oz); yield; for (const h of this.hooks) { h(c, O, ox, oz); yield; } const m = this.mesh(O, ox, oz, true); for (const o of m.children.slice()) g.add(o); g.position.copy(m.position); g.updateMatrixWorld(true); }
  /** budget v ms na snímku */
  update(p: THREE.Vector3, budget = 3, speed = 0) {
    if (Math.hypot(p.x - this.cull.x, p.z - this.cull.z) > 40 || Math.abs(p.y - this.cull.y) > 12) { this.cull.copy(p); this.ground.update(p); this.trees.block(p); this.street.bloky.update(p); this.stavby.update(p); this.domy.update(p); greenNear(p.x, p.z); }
    this.trees.update(p); this.grass.update(p, speed); this.reeds.update(p); this.podvodou.update(p); this.street.update(); const R = this.RN, t0 = performance.now();
    do {
      if (!this.job) { let best = 1e9, bk = 0, bc: ChunkData | null = null; const cx = cof(p.x), cz = cof(p.z); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const k = ckey(cx + i, cz + j); if (this.near.has(k)) continue; const c = town.chunks.get(k); if (!c || (!c.b.length && !c.fences.length && !c.edges.size && !c.signs.length)) continue; const d = this.cd(cx + i, cz + j, p); if (d < R && d < best) { best = d; bk = k; bc = c; } } if (!bc) break; const g = new THREE.Group(); this.job = { k: bk, it: this.detail(bc, g), g }; }
      if (this.job.it.next().done) { const { k, g } = this.job; this.job = null; this.near.set(k, g); this.gfx.scene.add(g); const f = this.far.get(k); if (f) f.visible = false; this.gfx.farDirty = true; for (const h of this.onChunk) h(town.chunks.get(k)!, true); }
    } while (performance.now() - t0 < budget);
    for (const [k, g] of this.near) { const cx = Math.floor(k / 1024) - 512, cz = (k % 1024) - 512; if (this.cd(cx, cz, p) > R + 130) { this.gfx.scene.remove(g); g.traverse((o: any) => o.geometry?.dispose()); this.near.delete(k); const f = this.far.get(k); if (f) f.visible = true; for (const h of this.onChunk) h(town.chunks.get(k)!, false); } }
  }
  private cull = new THREE.Vector3(1e9, 0, 0);
  busy() { return !!this.job; }
  private cd(cx: number, cz: number, p: THREE.Vector3) { const x = Math.max(cx * CH - p.x, 0, p.x - (cx + 1) * CH), z = Math.max(cz * CH - p.z, 0, p.z - (cz + 1) * CH); return Math.hypot(x, z); }
}
void layout;
