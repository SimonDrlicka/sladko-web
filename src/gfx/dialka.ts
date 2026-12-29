import * as THREE from 'three';

interface Vec { o: THREE.Object3D; x: number; z: number; r: number; far: number; hi: number }
/** Skupina nehybných vecí z celej mapy. Three.js prechádza každú snímku všetky objekty scény, aj skryté a za obzorom, a pri tisícoch blokov to stojí viac než samotné kreslenie.
 *  Preto v `children` ostávajú len veci v dosahu a ostatné čakajú v zozname `vsetky`. */
export class Dialka extends THREE.Group {
  private vsetky: Vec[] = [];
  constructor() { super(); this.matrixAutoUpdate = false; }
  /** far = dohľad od okraja veci, hi = dohľad z výšky (z lietadla a z filmových záberov) */
  daj(o: THREE.Object3D, far: number, hi = far) {
    const b = new THREE.Sphere(), s = new THREE.Sphere(); b.makeEmpty(); o.updateMatrixWorld(true); o.traverse((m: any) => { if (!m.geometry) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); b.union(s.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)); });
    o.parent = this; this.vsetky.push({ o, x: b.center.x, z: b.center.z, r: Math.max(0, b.radius), far, hi }); return o;
  }
  update(p: THREE.Vector3, moze?: (o: THREE.Object3D) => boolean) { const C: THREE.Object3D[] = [], h = p.y > 60; for (const q of this.vsetky) if (Math.hypot(q.x - p.x, q.z - p.z) - q.r < (h ? q.hi : q.far) && (!moze || moze(q.o))) C.push(q.o); this.children = C; }
}
/** kamera ďalej než 6 500 m nevidí nič; rezerva je na posun medzi dvoma prepočtami */
export const OBZOR = 6600;
