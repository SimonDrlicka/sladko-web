import { L, json } from './assets';
import { EAST, SALA, UNDER, WEST, outside, sever } from './area';
import { HJ, hlbka, odBrehu } from './jaz';
import { NAD, type Nad, type NadHit, nadHits, nadSurf, podMostom, nadAt, nadLoad, nadY } from './nad';
import { clamp, hash2, hypot2, pointInRing, segDist, triangulate } from './util';

export const CH = 200;
export const ckey = (cx: number, cz: number) => (cx + 512) * 1024 + (cz + 512);
export const cof = (v: number) => Math.floor(v / CH);

export interface Bld { i: number; type: number; st: number; h: number; rt: number; mat: number; col: number; f: number; no: string; street: number; name: string; rd: number; ring: Float32Array; pw: number; wings: number[][]; id: number; holes: Float32Array[]; x: number; z: number; r: number; seed: number; gone?: boolean; wallH?: number; top?: number }
export interface Edge { i: number; a: number; b: number; cls: number; name: number; w: number; flags: number; ms: number; p: Float32Array; s: Float32Array; len: number; /** miesto, kde sa dve autá neobídu */ narrow?: boolean; /** v skutočnosti neprejazdné */ blocked?: boolean; /** číslo cesty III. triedy */ ref?: string; /** cesta na nadjazde: ktorý, vzdialenosť jej začiatku a konca po osi */ nad?: [Nad, number, number]; /** ide po moste */ most?: boolean }
export interface Tree { x: number; z: number; r: number; h: number; L: number; ex: number; br: number; rg: number; sp?: number; tint?: number[]; hh?: number }

export interface Poly { ring: Float32Array; holes: Float32Array[] }
/** betón zo snímky je v ostrom slnku svetlejší než v skutočnosti */
const dim = (c: number) => (Math.round((c >> 16) * 0.9) << 16) | (Math.round(((c >> 8) & 255) * 0.9) << 8) | Math.round((c & 255) * 0.9);
export class ChunkData { b: Bld[] = []; surf: { m: number; ring: Float32Array; holes: Float32Array[]; y?: number; c?: number; l?: number; q?: number }[] = []; trees: Tree[] = []; fences: any[] = []; side: any[] = []; gates: any[] = []; hedges: any[] = []; kerb: any[] = []; verge: any[] = []; marks: any[] = []; cross: any[] = []; signs: any[] = []; rails: any[] = []; walls: any[] = []; gnd: Poly[] | null = null; slope: { ring: Float32Array; holes: Float32Array[]; h: Float32Array[] }[] = []; deck: (Poly & { y?: number })[] = []; wat: (Poly & { k: number })[] = []; hg: Float32Array | null = null; edges: Set<number> = new Set(); constructor(public cx: number, public cz: number) {} }

export class Town {
  names: string[]; nodes: Float32Array; edges: Edge[] = []; adj: { e: number; dir: 1 | -1; to: number }[][] = [];
  graves: number[][] = []; b: Bld[] = []; chunks = new Map<number, ChunkData>(); lu: any[] = []; poles: any[] = []; opoles: any[] = []; plines: any[] = []; rails: any[] = []; railmain: Float32Array[] = []; plat: Float32Array[] = []; lc: any[] = []; bus: any[] = []; signs: any[] = []; cross: any[] = []; trees: Tree[] = []; ms: { pave: any[]; bol: number[][]; cars: number[][]; mk: number[][]; trees: any[] } = { pave: [], bol: [], cars: [], mk: [], trees: [] };
  private eg = new Map<number, number[]>();
  chunk(cx: number, cz: number) { const k = ckey(cx, cz); let c = this.chunks.get(k); if (!c) this.chunks.set(k, (c = new ChunkData(cx, cz))); return c; }
  at(x: number, z: number) { return this.chunk(cof(x), cof(z)); }

  async load() {
    const [d, east, ser, sen, sal] = await Promise.all([json('data/town.json'), json('data/galanta.json'), json('data/sered.json'), json('data/senec.json'), json('data/sala.json')]); join(d, east); join(d, ser); join(d, sen); join(d, sal); const P = (a: number[], o = 0) => { const r = new Float32Array(a.length - o); for (let i = o; i < a.length; i += 2) { r[i - o] = a[i] / 100; r[i - o + 1] = -a[i + 1] / 100; } return r; };
    this.names = d.names; this.nodes = P(d.nodes);
    d.edges.forEach((e: any, i: number) => {
      const p = P(e[7]), s = new Float32Array(p.length / 2); for (let k = 1; k < s.length; k++) s[k] = s[k - 1] + Math.hypot(p[k * 2] - p[k * 2 - 2], p[k * 2 + 1] - p[k * 2 - 1]);
      this.edges.push({ i, a: e[0], b: e[1], cls: e[2], name: e[3], w: e[4] / 100, flags: e[5], ms: e[6], p, s, len: s[s.length - 1] }); this.indexuj(this.edges[i]);
    });
    nadLoad(d.nad || []); (d.nad || []).forEach((q: any, k: number) => { const N = NAD[k]; for (const [i, a, b] of q.e) { const e = this.edges[i]; e.nad = [N, a / 100, b / 100]; e.most = Math.max(a, b) / 100 > N.s[N.b0] + 1 && Math.min(a, b) / 100 < N.s[N.b1] - 1; } });
    for (const [n, ...l] of (d.refs || []) as [string, ...number[]][]) for (const i of l) this.edges[i].ref = n;
    this.adj = Array.from({ length: this.nodes.length / 2 }, () => []);
    for (const e of this.edges) { this.adj[e.a].push({ e: e.i, dir: 1, to: e.b }); if (!(e.flags & 1)) this.adj[e.b].push({ e: e.i, dir: -1, to: e.a }); }
    d.b.forEach((b: any, i: number) => {
      const ring = P(b[11]); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < ring.length; k += 2) { x0 = Math.min(x0, ring[k]); x1 = Math.max(x1, ring[k]); z0 = Math.min(z0, ring[k + 1]); z1 = Math.max(z1, ring[k + 1]); }
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      const o: Bld = { i, type: b[0], st: b[1], h: b[2] / 100, rt: b[3], mat: b[4], col: b[5], f: b[6], no: b[7], street: b[8], name: b[9] ? d.names[b[9]] : '', rd: b[10] / 100, ring, pw: b[12], wings: b[13].map((w: number[]) => [w[0] / 100, -w[1] / 100, w[2], -w[3], w[4] / 100, w[5] / 100]), id: b[14], holes: b[15].map((h: number[]) => P(h)), x, z, r: Math.hypot(x1 - x0, z1 - z0) / 2, seed: b[14] % 2147483647 };
      this.b.push(o); this.at(x, z).b.push(o);
    });
    const T = d.trees; for (let i = 0; i < T.length; i += 8) { const t: Tree = { x: T[i] / 10, z: -T[i + 1] / 10, r: T[i + 2] / 10, h: T[i + 3] / 10, L: T[i + 4], ex: (T[i + 5] - 50) / 500, br: T[i + 6] / 100, rg: T[i + 7] / 100 }; const q = this.nearest(t.x, t.z, 4.6, (e) => e.cls < 4 || !!(e.flags & 16)); if (q && q.d < q.e.w / 2 + (q.e.cls < 4 ? 0.3 : -0.2)) continue; /* koruna z leteckej snímky presahuje, kmeň na vozovke nestojí */ if (q && q.e.cls > 3 && q.d < q.e.w / 2 + 1.2) { /* ani tesne pri poľnej ceste, dodávka by sa oň zachytila */ const k = q.e.w / 2 + 1.2 - q.d; t.x += ((t.x - q.x) / q.d) * k; t.z += ((t.z - q.z) / q.d) * k; } this.at(t.x, t.z).trees.push(t); }
    for (const s of d.hard || []) this.chunk(s[2], -s[3] - 1).surf.push({ m: [1, 2, 5][s[0]], c: s[0] === 1 ? dim(s[1]) : s[1], l: [L.asphalt, L.concreteRoad, L.gravel][s[0]], y: 0.0095, q: 1, ring: P(s[4]), holes: s.slice(5).map((h: number[]) => P(h)) }); // spevnené dvory zo snímky, pod cestami a chodníkmi
    for (const s of d.surf) this.chunk(s[1], -s[2] - 1).surf.push({ m: s[0], ring: P(s[3]), holes: s.slice(4).map((h: number[]) => P(h)) });
    // krátke čiary do chunkov, dlhé rozseknúť
    const split = (key: 'kerb' | 'verge', a: number[]) => { const p = P(a, 1); let cur: number[] = [], ck: ChunkData | null = null; const flush = () => { if (ck && cur.length >= 4) ck[key].push({ left: a[0], p: new Float32Array(cur) }); }; for (let i = 0; i + 3 < p.length; i += 2) { const c = this.at((p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); if (c !== ck) { flush(); ck = c; cur = [p[i], p[i + 1]]; } cur.push(p[i + 2], p[i + 3]); } flush(); };
    for (const k of d.kerb) split('kerb', k); for (const k of d.verge) split('verge', k);
    for (const m of d.marks) { const p = P(m, 4); { const k = (p.length >> 2) * 2, q = this.nearest(p[k], p[k + 1], 8, (e) => e.cls < 3), n = q ? d.names[q.e.name] : ''; if (q && q.e.cls && p[k] < EAST && p[k] > WEST && !sever(p[k], p[k + 1]) && (/^Sere/.test(n) || q.e.i === 59 || (!m[2] && (n === 'Dánoš' || (n === 'Abrahámska' && p[k + 1] < -560) || (!n && q.e.w > 6.5) || n === 'Veľkoúľanská')))) continue; } /* cesty III. triedy nemajú krajnice, betónová Sereďská nemá čiary vôbec */ this.at(p[0], p[1]).marks.push({ k: m[0], w: m[1] / 100, dash: m[2] / 100, gap: m[3] / 100, p }); }
    this.cross = d.cross.map((c: any) => ({ x: c[0] / 100, z: -c[1] / 100, dx: c[2], dz: -c[3], w: c[4] / 100, zebra: c[5], cls: c[6] })); for (const c of this.cross) this.at(c.x, c.z).cross.push(c);
    this.signs = d.signs.map((s: any) => ({ t: s[0], x: s[1] / 100, z: -s[2] / 100, dx: s[3], dz: -s[4], w: s[5] / 100, ex: s[6] }));
    for (const f of d.fences) { const p = P(f, 2); for (const q of f[1] === 2 ? [p] : this.cut(p)) this.at(q[0], q[1]).fences.push({ b: f[0], k: f[1], p: q }); }
    for (const f of d.side) for (const q of this.cut(P(f, 1))) this.at(q[0], q[1]).side.push({ b: f[0], p: q });
    for (const g of d.gates) { const o = { x0: g[0] / 100, z0: -g[1] / 100, x1: g[2] / 100, z1: -g[3] / 100, b: g[4], nx: g[5], nz: -g[6], depth: g[7], e0: g[8] || 0, ms: !!g[9] }; this.at(o.x0, o.z0).gates.push(o); }
    for (const h of d.hedges) for (const q of this.cut(P(h, 2))) this.at(q[0], q[1]).hedges.push({ h: h[0] / 100, w: h[1] / 100, p: q }); if (d.ms) this.ms = d.ms; this.graves = d.graves || [];
    this.poles = d.poles.map((r: any) => ({ street: r[0], cls: r[1], p: r[2].map((q: number[]) => [q[0] / 100, -q[1] / 100, q[2], -q[3]]) }));
    this.rails = d.rails.map((r: any) => ({ kind: r[0], main: r[1], ref: r[2], p: P(r, 3) })); this.railmain = d.railmain.map((r: number[]) => P(r)); this.plat = d.plat.map((r: number[]) => P(r)); this.lc = d.lc.map((p: number[]) => [p[0] / 100, -p[1] / 100]);
    const py = (r: number[][]): Poly => ({ ring: P(r[0]), holes: r.slice(1).map((h) => P(h)) });
    for (const g of d.gnd) this.chunk(g[0], -g[1] - 1).gnd = g.slice(2).map(py);
    for (const q of d.slope) { const r = q.slice(2), hh = (a: number[]) => Float32Array.from(a, (v) => v / 100); this.chunk(q[0], -q[1] - 1).slope.push({ ring: P(r[0][0]), holes: r.slice(1).map((h: any) => P(h[0])), h: r.map((h: any) => hh(h[1])) }); }
    for (const q of d.deck) this.chunk(q[0], -q[1] - 1).deck.push(py(q.slice(2))); for (const q of d.wat) this.chunk(q[0], -q[1] - 1).wat.push({ k: q[2], ...py(q.slice(3)) });
    // popod tieto dve „budovy“ sa v skutočnosti prechádza (umyváreň, vstup do Vincovho lesa); obslužná cesta cez predajňu pumpy je chyba mapy, cez stojany sa nejazdí
    for (const [x, y] of [[-391.3, 97], [2022.6, 456.6]]) { const b = this.b.find((q) => Math.hypot(q.x - x, q.z + y) < 4); if (b) b.type = 8; }
    for (const [x, z] of [[-399.7, -65.5], [-409.7, -57.8]]) { const q = this.nearest(x, z, 6, (e) => e.cls === 3 && !e.blocked); if (q) q.e.narrow = q.e.blocked = true; }
    this.squeeze(); this.through();
    this.banks(); // nízka zeleň pri vode je v skutočnosti trstina a burina, nie stromy
    this.lu = d.lu.map((l: any) => ({ kind: l[0], sport: l[1], name: l[2], ring: P(l[3]) })); this.woods(); this.kriky(); this.clearRails();
    for (const w of d.walls) if (hypot2(w[2] / 100 - 7312, w[3] / 100 + 700) > 26) /* mapový múr uprostred termálneho bazéna */ for (const q of this.cut(this.kraj(P(w, 2)))) for (let i = 0; i + 3 < q.length; i += 2) { const l = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]), n = Math.max(1, Math.round(l / 48)); /* po kúskoch, nech dlhá stena nepatrí celá do jedného bloku */ for (let k = 0; k < n; k++) { const f = (t: number) => [q[i] + (q[i + 2] - q[i]) * t, q[i + 1] + (q[i + 3] - q[i + 1]) * t], a = f(k / n), b = f((k + 1) / n); this.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).walls.push({ kind: w[0], h: w[1], p: Float32Array.from([...a, ...b]) }); } }
    this.bus = d.bus.map((b: any) => ({ x: b[0] / 100, z: -b[1] / 100, name: b[2], dir: b[3] })); this.opoles = d.opoles.map((p: number[]) => ({ x: p[0] / 100, z: -p[1] / 100, tower: p[2] })); this.plines = d.plines.map((l: any) => ({ major: l[0], p: P(l, 1) }));
  }

  /** krovie na násypoch cesty I/75 a pri zvodidlách pod nimi; na snímke zhora splýva s korunami, vidno ho v pohľade z ulice */
  private kriky() {
    for (const n of NAD) { if (n.cls || n.b1 <= n.b0) continue; const hit: NadHit[] = [], m = [n.b0, n.b1], G = 2.3;
      for (const b of m) { const X = n.x[b], Z = n.z[b]; for (let gx = Math.ceil((X - 75) / G); gx * G < X + 75; gx++) for (let gz = Math.ceil((Z - 75) / G); gz * G < Z + 75; gz++) {
        const q = hash2(gx * 5 + 2, gz * 3), w = hash2(gx, gz * 9 + 4), x = gx * G + (q - 0.5) * 1.6, z = gz * G + (w - 0.5) * 1.6, d = Math.hypot(x - X, z - Z); if (d > 75 || m.some((k) => k !== b && Math.hypot(x - n.x[k], z - n.z[k]) < d)) continue;
        const L = nadHits(x, z, hit), S = L.length ? nadSurf(x, z) : -2; let svah = false; if (L.length) { if (L.length > 1 || S !== 0 || L[0].i < 2) continue; const h = L[0], W = h.o > 0 ? n.wl[h.i] : n.wr[h.i]; if (Math.abs(h.o) < W + 2.1) continue; svah = true; }
        const c = this.nearest(x, z, 12, (e) => !e.nad); if (c && c.d < c.e.w / 2 + 2.6) continue; if (!svah && !(c && c.d < c.e.w / 2 + 5.4 && c.e.cls === 0)) continue; if (Math.sin(x * 0.11 + z * 0.05) + Math.sin(x * 0.04 - z * 0.13) + w * 1.6 < (svah ? 0.1 : 0.75) || podMostom(x, z)) continue;
        const C = this.at(x, z); if (C.surf.some((s) => pointInRing(x, z, s.ring)) || C.trees.some((t) => Math.hypot(t.x - x, t.z - z) < t.r * 0.45 + 0.8)) continue; C.trees.push({ x, z, r: 1.05 + q * 0.75, h: 1.6, L: 60 + w * 20, ex: 0.16, br: 1, rg: 0.8, sp: 7 }); } }
    }
  }
  /** na používaných koľajach nič nerastie (na zrušených vlečkách krovie ostáva) */
  private clearRails() {
    for (const r of this.rails) { if (r.kind > 1) continue; const p = r.p as Float32Array, R = r.kind ? 2.5 : 3.3; for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, l2 = dx * dx + dz * dz || 1; for (let cx = cof(Math.min(ax, ax + dx) - R); cx <= cof(Math.max(ax, ax + dx) + R); cx++) for (let cz = cof(Math.min(az, az + dz) - R); cz <= cof(Math.max(az, az + dz) + R); cz++) { const c = this.chunks.get(ckey(cx, cz)); if (c) c.trees = c.trees.filter((t) => { const k = Math.max(0, Math.min(1, ((t.x - ax) * dx + (t.z - az) * dz) / l2)); return hypot2(ax + dx * k - t.x, az + dz * k - t.z) > R; }); } } }
  }
  /** lesy mimo častí prečítaných z leteckej snímky: okraj husto, vnútro riedko (dovnútra aj tak nevidno) */
  private woods() {
    // hustý pás mladého lesa hneď pri ceste (Veľkoúľanská, južná strana)
    const BELT = [-2492, 1007, -2350, 996, -2100, 980, -1900, 966, -1700, 953, -1700, 985, -1862, 992, -1890, 1046, -1975, 1010, -2040, 1060, -2492, 1060];
    for (let cx = cof(-2500); cx <= cof(-1700); cx++) for (let cz = cof(950); cz <= cof(1060); cz++) { const c = this.chunk(cx, cz); c.trees = c.trees.filter((t) => !pointInRing(t.x, t.z, BELT)); }
    for (let gx = Math.ceil(-2492 / 2.5); gx * 2.5 < -1700; gx++) for (let gz = Math.ceil(953 / 2.5); gz * 2.5 < 1020; gz++) { const q = hash2(gx * 13 + 1, gz * 5), w = hash2(gx * 7, gz * 3 + 2), x = gx * 2.5 + (q - 0.5) * 1.7, z = gz * 2.5 + (w - 0.5) * 1.7, n = this.nearest(x, z, 10, (r) => r.cls < 4); if (!n || n.d < 5.3 || n.d > 8.7 || !pointInRing(x, z, BELT)) continue; this.at(x, z).trees.push({ x, z, r: 1.35 + q * 0.75, h: 2, L: 62 + w * 16, ex: 0.16, br: 1, rg: 0.8, sp: 7 }); }
    for (let gx = Math.ceil(-2492 / 4.4); gx * 4.4 < -1700; gx++) for (let gz = Math.ceil(953 / 4.4); gz * 4.4 < 1060; gz++) { const q = hash2(gx * 3 + 1, gz * 7), w = hash2(gx * 5, gz * 11 + 2), x = gx * 4.4 + (q - 0.5) * 3, z = gz * 4.4 + (w - 0.5) * 3; if (!pointInRing(x, z, BELT)) continue; const n = this.nearest(x, z, 26, (r) => r.cls < 4), d = n ? n.d : 26; if (d < 5.9 || (d > 19 && hash2(gx, gz) > 0.36)) continue; this.at(x, z).trees.push({ x, z, r: 1.9 + q * 1.2, h: d < 8.5 ? 4 + w * 2.6 : 6.2 + w * 3.8, L: 60 + hash2(gx + 9, gz) * 22, ex: 0.16, br: 1.05, rg: 0.5 }); }
    const KNOWN = [[-1750, -1150, -300, -100], [-300, -1150, 1150, -100], [-1750, -100, -300, 950], [-300, -100, 1150, 950], [1900, 50, 2750, 950], [-750, 1700, 800, 2600], [-3850, 750, -2950, 1750], [300, -4500, 2250, -2600], [4400, -3000, 9250, 800], [5050, 800, 7000, 4050], [3340, -2650, 4450, -450], /* Sereď a okolie: stromy zo snímky */ [5100, 8000, 6500, 9950], [6100, 8300, 7950, 11700], [6380, 6600, 7750, 8400], [7400, 6150, 8900, 8200], [7950, 8150, 9000, 9500], [7750, 9250, 8500, 10050], [4700, 8000, 5400, 9250], [2700, 3550, 4850, 5350], [4700, 5000, 5200, 5900], [4000, 3600, 4900, 4350], /* Senec, jazerá, D1 a pás pri ceste I/62 */ [-19800, -700, -15000, 3600], [-21200, 2800, -16600, 5600], [-16200, -1200, -12800, 2400], [-12900, -200, -9900, 500], [-10100, -500, -7900, 300], [-8100, -800, -5900, 100], [-6100, -1250, -3900, -150], /* Šaľa, Veča, Kajal, Topoľnica, Kráľová, Dlhá, priehrada a chemička */ [15600, -7200, 19500, -2500], [9200, -3000, 13200, -1900], [9700, -2500, 12000, -1300], [10300, -4800, 11900, -2700], [12900, -5200, 15700, -1000], [19400, -6800, 20700, -2200], [20500, -4800, 23300, -1100], [15600, -2600, 17000, -1700]], G = 9, occ = new Set<number>(), key = (x: number, z: number) => Math.floor(x / 7) * 4096 + Math.floor(z / 7);
    for (const c of this.chunks.values()) for (const t of c.trees) occ.add(key(t.x, t.z));
    for (const l of this.lu) if (l.kind === 'forest') {
      const R = l.ring as Float32Array, n = R.length / 2; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, R[i * 2]); x1 = Math.max(x1, R[i * 2]); z0 = Math.min(z0, R[i * 2 + 1]); z1 = Math.max(z1, R[i * 2 + 1]); }
      for (let gx = Math.ceil(Math.max(x0, -21190) / G); gx * G < Math.min(x1, 23190); gx++) for (let gz = Math.ceil(Math.max(z0, -11790) / G); gz * G < Math.min(z1, 7390); gz++) {
        const q = hash2(gx * 3 + 1, gz * 7), w = hash2(gx * 5, gz * 11 + 2), x = gx * G + (q - 0.5) * 6.4, z = gz * G + (w - 0.5) * 6.4; if (outside(x, z) > -9 || KNOWN.some((k) => x > k[0] && x < k[2] && -z > k[1] && -z < k[3])) continue;
        let inn = false, e = 1e9; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = R[j * 2], az = R[j * 2 + 1], bx = R[i * 2], bz = R[i * 2 + 1]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inn = !inn; e = Math.min(e, segDist(x, z, ax, az, bx, bz).d); }
        if (!inn || (e > 40 && hash2(gx, gz) > 0.3)) continue; const k = key(x, z); if (occ.has(k) || occ.has(k + 1) || occ.has(k - 1) || occ.has(k + 4096) || occ.has(k - 4096)) continue;
        if (this.nearest(x, z, 6, (r) => r.cls < 4 || !!(r.flags & 16)) || this.at(x, z).b.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + 1)) continue;
        this.at(x, z).trees.push({ x, z, r: 3.7 + q * 1.9, h: 9 + w * 6, L: 62 + hash2(gx + 9, gz) * 22, ex: 0.16, br: 1.05, rg: 0.5 });
      }
    }
  }

  /** plot, múr ani živý plot nesmie pretínať cestu či chodník: v mieste križovania vznikne medzera */
  private cut(p: Float32Array): Float32Array[] {
    const n = p.length / 2, S = new Float32Array(n), gap: [number, number][] = []; for (let i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
    for (let i = 0; i + 1 < n; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], dx = p[i * 2 + 2] - ax, dz = p[i * 2 + 3] - az, l = S[i + 1] - S[i]; if (l < 0.05) continue; const E = new Set<number>(), m = Math.ceil(l / 40);
      for (let q = 0; q <= m; q++) { const cx = Math.floor((ax + (dx * q) / m) / 50), cz = Math.floor((az + (dz * q) / m) / 50); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const e of this.eg.get(ckey(cx + u, cz + v)) || []) E.add(e); }
      for (const k of E) { const e = this.edges[k]; if (e.most) continue; /* most nad plotom či stenou medzeru nerobí */ for (let j = 0; j + 1 < e.s.length; j++) { const cx = e.p[j * 2], cz = e.p[j * 2 + 1], ex = e.p[j * 2 + 2] - cx, ez = e.p[j * 2 + 3] - cz, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue; const t = ((cx - ax) * ez - (cz - az) * ex) / den, w = ((cx - ax) * dz - (cz - az) * dx) / den; if (t < 0 || t > 1 || w < 0 || w > 1) continue; const g = (e.cls > 3 && !(e.flags & 16) ? 0.95 : e.w / 2 + 0.8) / Math.max(0.35, Math.abs(den) / (l * (e.s[j + 1] - e.s[j]))); gap.push([S[i] + t * l - g, S[i] + t * l + g]); } }
    }
    if (!gap.length) return [p]; gap.sort((a, b) => a[0] - b[0]); const L = S[n - 1], out: Float32Array[] = [], at = (s: number) => { let i = 0; while (i + 2 < n && S[i + 1] < s) i++; const f = (s - S[i]) / (S[i + 1] - S[i] || 1); return [p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * f, p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * f]; };
    const add = (a: number, b: number) => { if (b - a < 0.6) return; const o = at(a); for (let i = 0; i < n; i++) if (S[i] > a + 0.01 && S[i] < b - 0.01) o.push(p[i * 2], p[i * 2 + 1]); o.push(...at(b)); out.push(new Float32Array(o)); };
    let c = 0; for (const [a, b] of gap) { if (a > c) add(c, a); c = Math.max(c, b); } if (c < L) add(c, L); return out;
  }
  /** účelové cesty vedené cez budovu a zvyšky odrezané od siete: navigácia ani policajti po nich nejazdia */
  private through() {
    const P = { x: 0, z: 0, tx: 1, tz: 0 }, inside = (x: number, z: number) => { const cx = cof(x), cz = cof(z); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of this.chunks.get(ckey(cx + i, cz + j))?.b || []) if (b.type !== 8 && Math.abs(b.x - x) < b.r && Math.abs(b.z - z) < b.r && pointInRing(x, z, b.ring)) return true; return false; };
    for (const e of this.edges) { if (e.cls !== 3 || e.blocked) continue; let n = 0; for (let s = 0.6; s < e.len && n < 2; s += 1.2) { this.point(e, s, P); n = inside(P.x, P.z) ? n + 1 : 0; } if (n >= 2) e.blocked = true; }
    // zvyšky odrezané od siete ciest by navigáciu zaviedli do slepej uličky
    const comp = new Int32Array(this.nodes.length / 2).fill(-1), len: number[] = []; const L: number[][] = Array.from(comp, () => []); for (const e of this.edges) if (!e.blocked && (e.cls < 4 || e.flags & 16)) { L[e.a].push(e.i); L[e.b].push(e.i); }
    for (let n = 0; n < comp.length; n++) { if (comp[n] >= 0 || !L[n].length) continue; const c = len.length, st = [n]; comp[n] = c; let l = 0; while (st.length) for (const i of L[st.pop()!]) { const e = this.edges[i]; l += e.len / 2; for (const m of [e.a, e.b]) if (comp[m] < 0) { comp[m] = c; st.push(m); } } len.push(l); }
    const main = len.indexOf(Math.max(...len)); for (const e of this.edges) if (!e.blocked && e.cls === 3 && comp[e.a] !== main) e.blocked = true;
  }
  /** os cesty tesne pri rohu budovy sa posunie do stredu voľného miesta (kostolná veža), premávka sa takému miestu vyhne; stĺpy nalepené na dome sa vynechajú */
  private squeeze() {
    const hit = new Map<Edge, number[][]>(); for (const b of this.b) if (b.type !== 8) for (let i = 0; i < b.ring.length; i += 2) { const q = this.nearest(b.ring[i], b.ring[i + 1], 1.5, (e) => e.cls <= 2); if (q) { let l = hit.get(q.e); if (!l) hit.set(q.e, (l = [])); l.push([b.ring[i], b.ring[i + 1]]); } }
    for (const [e, V] of hit) {
      const n = Math.max(2, Math.ceil(e.len / 2)), p = new Float32Array((n + 1) * 2); for (let i = 0; i <= n; i++) { const q = this.point(e, (e.len * i) / n); p[i * 2] = q.x; p[i * 2 + 1] = q.z; }
      for (let it = 0; it < 6; it++) for (const [vx, vz] of V) { let bd = 1e9, bi = 0; for (let i = 0; i <= n; i++) { const d = Math.hypot(p[i * 2] - vx, p[i * 2 + 1] - vz); if (d < bd) { bd = d; bi = i; } } if (bd >= 2.55 || bd < 0.01) continue; const ux = (p[bi * 2] - vx) / bd, uz = (p[bi * 2 + 1] - vz) / bd; for (let i = 1; i < n; i++) { const f = Math.max(0, 1 - Math.abs(i - bi) / 7), k = f * f * (3 - 2 * f) * (2.6 - bd); p[i * 2] += ux * k; p[i * 2 + 1] += uz * k; } }
      const s = new Float32Array(n + 1); for (let i = 1; i <= n; i++) s[i] = s[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); e.p = p; e.s = s; e.len = s[n]; e.narrow = true;
    }
    const wall = (x: number, z: number) => { let d = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of this.chunks.get(ckey(cof(x) + i, cof(z) + j))?.b || []) { if (b.type === 8 || Math.abs(b.x - x) > b.r + 3 || Math.abs(b.z - z) > b.r + 3) continue; const r = b.ring, n = r.length / 2; for (let k = 0; k < n; k++) { const q = (k + 1) % n; d = Math.min(d, segDist(x, z, r[k * 2], r[k * 2 + 1], r[q * 2], r[q * 2 + 1]).d); } } return d; };
    for (const R of this.poles) R.p = R.p.filter((q: number[], i: number) => wall(q[0], q[1]) > (i === 0 || i === R.p.length - 1 ? 1.6 : 0.5));
    this.poles = this.poles.filter((R) => R.p.length > 1);
  }
  /** brehy riek: [x, z, nx, nz, dĺžka] po úsekoch, normála na súš */
  shore = new Map<number, number[][]>();
  private banks() {
    for (const [k, c] of this.chunks) for (const w of c.wat) { if (w.k) continue; [w.ring, ...w.holes].forEach((r, h) => { let A = 0; const n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; } const sg = (A > 0 ? 1 : -1) * (h ? -1 : 1);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.2) continue; const on = (a: number, b: number) => Math.abs(a - b) < 0.02 && Math.abs(a / CH - Math.round(a / CH)) < 1e-4; if (on(ax, bx) || on(az, bz)) continue; let L = this.shore.get(k); if (!L) this.shore.set(k, (L = [])); L.push([ax, az, (bx - ax) / l, (bz - az) / l, l, ((bz - az) / l) * sg, (-(bx - ax) / l) * sg]); } }); }
    for (const [k, L] of this.shore) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = this.chunks.get(ckey(Math.floor(k / 1024) - 512 + i, (k % 1024) - 512 + j)); if (!c) continue; c.trees = c.trees.filter((t) => { if (t.h > 6.5) return true; for (const s of L) { const u = Math.max(0, Math.min(s[4], (t.x - s[0]) * s[2] + (t.z - s[1]) * s[3])); if (Math.hypot(t.x - s[0] - s[2] * u, t.z - s[1] - s[3] * u) < 4.2) return false; } return true; }); }
  }
  /** všetky hrany v uzle bez ohľadu na jednosmerky */
  edgesAt(n: number) { if (!this.inc) { this.inc = Array.from({ length: this.nodes.length / 2 }, () => []); for (const e of this.edges) { this.inc[e.a].push(e); if (e.b !== e.a) this.inc[e.b].push(e); } } return this.inc[n]; }
  private inc: Edge[][] | null = null;
  /** vyvýšené stavby, po ktorých sa chodí (kúpalisko); f vráti −99 mimo stavby */
  tops: { x: number; z: number; r: number; f: (x: number, z: number) => number }[] = [];
  /** obývané podlažia vežiakov: kto je vo výške okolo y, stojí na tejto podlahe; ostatní pod ním chodia po zemi */
  floors: { y: number; /** pokiaľ nad podlahou ešte platí */ h?: number; in: (x: number, z: number) => boolean }[] = [];
  podl(x: number, z: number, y?: number) { if (y === undefined || y < 9) return 0; for (const f of this.floors) if (Math.abs(y - f.y) < (y > f.y ? f.h ?? 3.4 : 3.4) && f.in(x, z)) return f.y; return 0; }
  /** výška terénu (brehy, hrádze, mosty); všade inde 0 */
  /** podlaha pod hráčom: povrch, alebo kanál, kým je v ňom */
  height(x: number, z: number, y?: number) { return UNDER.on ? UNDER.floor(x, z) : this.ground(x, z, y); }
  /** jeden je na nadjazde a druhý pod ním: priamo sa k sebe nedostanú, treba ísť po ceste */
  inde(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) { return Math.abs(a.y - b.y) > 2.5 && (nadY(a.x, a.z, a.y) > 2.5 || nadY(b.x, b.z, b.y) > 2.5 || this.podl(a.x, a.z, a.y) > 0 || this.podl(b.x, b.z, b.y) > 0); }
  /** výška v bode cesty e: na nadjazde mostovka, inde spodná úroveň */
  levelY(e: Edge | null | undefined, x: number, z: number) { return e?.nad ? Math.max(0, nadY(x, z, 99)) : this.ground(x, z); }
  /** výška vozovky na ceste; 0 všade okrem nadjazdov */
  roadY(e: Edge | null | undefined, s: number) { const q = e?.nad; return q ? nadAt(q[0], q[1] + ((q[2] - q[1]) * s) / e!.len) : 0; }
  /** výška povrchu bez ohľadu na to, kde je hráč (svet, autá, tráva) */
  ground(x: number, z: number, /** vlastná výška pýtajúceho sa: na moste rozhodne, či je hore, alebo pod ním */ y?: number) {
    { const h = nadY(x, z, y) || this.podl(x, z, y); if (h > 0) return h; }
    for (const t of this.tops) if (Math.abs(x - t.x) < t.r && Math.abs(z - t.z) < t.r) { const h = t.f(x, z); if (h > -9) return h; }
    const c = this.chunks.get(ckey(cof(x), cof(z))); if (!c || !c.gnd) return 0; /* po moste sa chodí po mostovke, nie po dne */ for (const d of c.deck) { const q = d.ring; let k = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) k = !k; if (k) return d.y || 0; } const N = 101;
    if (!c.hg) { c.hg = new Float32Array(N * N); const ox = c.cx * CH, oz = c.cz * CH; const fill = (ring: Float32Array, holes: Float32Array[], hf: (i: number) => number) => { const all: number[] = []; const hs: number[] = []; let k = 0; for (const r of [ring, ...holes]) for (let i = 0; i < r.length; i += 2) { all.push(r[i] - ox, r[i + 1] - oz); hs.push(hf(k++)); } const tr = triangulate(ring, holes); for (let t = 0; t < tr.length; t += 3) { const [a, b, d] = [tr[t], tr[t + 1], tr[t + 2]], ax = all[a * 2], az = all[a * 2 + 1], bx = all[b * 2], bz = all[b * 2 + 1], dx = all[d * 2], dz = all[d * 2 + 1], ar = (bx - ax) * (dz - az) - (bz - az) * (dx - ax); if (Math.abs(ar) < 1e-6) continue; const x0 = Math.max(0, Math.floor(Math.min(ax, bx, dx) / 2)), x1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx, dx) / 2)), z0 = Math.max(0, Math.floor(Math.min(az, bz, dz) / 2)), z1 = Math.min(N - 1, Math.ceil(Math.max(az, bz, dz) / 2)); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const px = i * 2, pz = j * 2, u = ((bx - px) * (dz - pz) - (bz - pz) * (dx - px)) / ar, v = ((dx - px) * (az - pz) - (dz - pz) * (ax - px)) / ar, w = 1 - u - v; if (u >= -0.01 && v >= -0.01 && w >= -0.01) c.hg![j * N + i] = u * hs[a] + v * hs[b] + w * hs[d]; } } };
      for (const s of c.slope) { const f = Float32Array.from(s.h.flatMap((h) => [...h])); fill(s.ring, s.holes, (i) => f[i]); } for (const w of c.wat) fill(w.ring, w.holes, () => (w.k ? HJ : -1.7));
      if (c.wat.some((w) => w.k === 2)) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = hlbka(ox + i * 2, oz + j * 2); if (h > 0) c.hg[j * N + i] = Math.min(c.hg[j * N + i], HJ - h); } /* dno veľkých jazier */ }
    const u = (x - c.cx * CH) / 2, v = (z - c.cz * CH) / 2, i = Math.min(N - 2, Math.floor(u)), j = Math.min(N - 2, Math.floor(v)), a = u - i, b = v - j, H = c.hg; return (H[j * N + i] * (1 - a) + H[j * N + i + 1] * a) * (1 - b) + (H[(j + 1) * N + i] * (1 - a) + H[(j + 1) * N + i + 1] * a) * b;
  }
  /** cesty v hre sú o kúsok širšie než v skutočnosti: zábradlie pri ulici odsunie na okraj vozovky */
  private kraj<T extends Float32Array | number[]>(p: T) { if (p[0] > EAST || p[0] < WEST || sever(p[0], p[1])) for (let i = 0; i < p.length; i += 2) for (let k = 0; k < 2; k++) { const q = this.nearest(p[i], p[i + 1], 6, (e) => e.cls <= 2 && !e.most), o = q ? q.e.w / 2 + 0.35 - q.d : 0; if (!q || o <= 0 || o > 1.7) break; const dx = p[i] - q.x, dz = p[i + 1] - q.z, l = Math.hypot(dx, dz) || 1; p[i] += (dx / l) * o; p[i + 1] += (dz / l) * o; } return p; }
  private velke: Bld[] = []; private velkeN = -1;
  /** prejde domy, ktoré môžu byť do R od bodu (|dx| aj |dz| najviac R + polomer domu); f vráti true = stačí hľadať */
  okolo(x: number, z: number, R: number, f: (b: Bld) => boolean | void) {
    if (this.velkeN !== this.b.length) { this.velkeN = this.b.length; this.velke = this.b.filter((b) => b.r > 60); } for (const b of this.velke) if (f(b)) return true;
    const q = R + 60, x1 = cof(x + q), z1 = cof(z + q); for (let i = cof(x - q); i <= x1; i++) for (let j = cof(z - q); j <= z1; j++) { const c = this.chunks.get(ckey(i, j)); if (c) for (const b of c.b) if (b.r <= 60 && f(b)) return true; } return false;
  }
  /** najbližšia cesta */
  nearest(x: number, z: number, max = 60, filter?: (e: Edge) => boolean, /** vlastná výška: pri nadjazde vyberie cestu na tej istej úrovni */ y?: number) {
    const hore = y !== undefined && nadY(x, z, y) > 3;
    let best = max, r: { e: Edge; s: number; d: number; x: number; z: number; tx: number; tz: number; side: number } | null = null; const n = Math.ceil(max / 50), gx = Math.floor(x / 50), gz = Math.floor(z / 50);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const ei of this.eg.get(ckey(gx + i, gz + j)) || []) {
      const e = this.edges[ei]; if ((filter && !filter(e)) || (hore && !e.nad)) continue; const p = e.p, uroven = y !== undefined && !!e.nad;
      for (let k = 0; k + 3 < p.length; k += 2) { /* najprv lacný odhad bez odmocniny, väčšina úsekov je ďaleko */ const ax = p[k], az = p[k + 1], dx = p[k + 2] - ax, dz = p[k + 3] - az, l2 = dx * dx + dz * dz, u = l2 ? clamp(((x - ax) * dx + (z - az) * dz) / l2) : 0, ex = x - ax - dx * u, ez = z - az - dz * u; if (ex * ex + ez * ez > best * best + 1e-6) continue; const q = { d: Math.hypot(ex, ez), t: u }; if (q.d < best && !(uroven && Math.abs(this.roadY(e, e.s[k / 2] + (e.s[k / 2 + 1] - e.s[k / 2]) * q.t) - y!) > 3)) { best = q.d; const l = e.s[k / 2 + 1] - e.s[k / 2] || 1, tx = (p[k + 2] - p[k]) / l, tz = (p[k + 3] - p[k + 1]) / l, px = p[k] + (p[k + 2] - p[k]) * q.t, pz = p[k + 1] + (p[k + 3] - p[k + 1]) * q.t; r = { e, s: e.s[k / 2] + l * q.t, d: q.d, x: px, z: pz, tx, tz, side: (x - px) * -tz + (z - pz) * tx }; } }
    }
    return r;
  }
  /** bod na hrane vo vzdialenosti s (metre od začiatku) */
  point(e: Edge, s: number, out = { x: 0, z: 0, tx: 1, tz: 0 }) {
    s = clamp(s, 0, e.len); const S = e.s; let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const l = S[hi] - S[lo] || 1, t = (s - S[lo]) / l, p = e.p; out.x = p[lo * 2] + (p[hi * 2] - p[lo * 2]) * t; out.z = p[lo * 2 + 1] + (p[hi * 2 + 1] - p[lo * 2 + 1]) * t; out.tx = (p[hi * 2] - p[lo * 2]) / l; out.tz = (p[hi * 2 + 1] - p[lo * 2 + 1]) / l; return out;
  }
  /** priestorový index hrany po 50 m */
  private indexuj(e: Edge) { const { i, p, s } = e; for (let k = 0; k < s.length - 1; k++) { const n = Math.ceil((s[k + 1] - s[k]) / 25) + 1; for (let q = 0; q <= n; q++) { const x = p[k * 2] + ((p[k * 2 + 2] - p[k * 2]) * q) / n, z = p[k * 2 + 1] + ((p[k * 2 + 3] - p[k * 2 + 1]) * q) / n; const key = ckey(Math.floor(x / 50), Math.floor(z / 50)); let l = this.eg.get(key); if (!l) this.eg.set(key, (l = [])); if (!l.includes(i)) l.push(i); this.at(x, z).edges.add(i); } } }
  /** cesta postavená až počas hry: ide na koniec zoznamu, poradie starých sa nemení */
  pridajHranu(a: number, b: number, o: { cls: number; w: number; ms: number; name: number; nad?: [Nad, number, number] }) { const N = this.nodes, p = Float32Array.of(N[a * 2], N[a * 2 + 1], N[b * 2], N[b * 2 + 1]), len = Math.hypot(p[2] - p[0], p[3] - p[1]), e: Edge = { i: this.edges.length, a, b, cls: o.cls, name: o.name, w: o.w, flags: 0, ms: o.ms, p, s: Float32Array.of(0, len), len }; if (o.nad) { e.nad = o.nad; e.most = true; } this.edges.push(e); this.indexuj(e); this.smery(e); return e; }
  /** znova zapíše, ktorými smermi sa po hrane dá ísť (po zmene jednosmerky) */
  smery(e: Edge) { for (const n of [e.a, e.b]) this.adj[n] = this.adj[n].filter((q) => q.e !== e.i); this.adj[e.a].push({ e: e.i, dir: 1, to: e.b }); if (!(e.flags & 1)) this.adj[e.b].push({ e: e.i, dir: -1, to: e.a }); this.inc = undefined; }
  /** A* po cestách: vráti zoznam {e,dir} */
  route(x0: number, z0: number, x1: number, z1: number, foot = false, loose = false, y0?: number, y1?: number): { path: { e: number; dir: number }[]; s0: number; s1: number; A: any; B: any } | null {
    const ok = (e: Edge) => !e.blocked && (foot || e.cls < 4 || !!(e.flags & 16)), A = this.nearest(x0, z0, 700, ok, y0), B = this.nearest(x1, z1, 700, ok, y1); if (!A || !B) return null;
    const N = this.nodes, tgt = B.e, g = new Map<number, number>(), from = new Map<number, { n: number; e: number; dir: number }>(), open: [number, number][] = [], hx = (n: number) => Math.hypot(N[n * 2] - B.x, N[n * 2 + 1] - B.z);
    const push = (n: number, c: number, f: any) => { if (c < (g.get(n) ?? 1e18)) { g.set(n, c); if (f) from.set(n, f); else from.delete(n); const k = c + hx(n); let i = open.length; open.push([k, n]); while (i > 0) { const p = (i - 1) >> 1; if (open[p][0] <= open[i][0]) break; [open[p], open[i]] = [open[i], open[p]]; i = p; } } };
    const pop = () => { const r = open[0], l = open.pop()!; if (open.length) { open[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[c][0] >= open[i][0]) break; [open[c], open[i]] = [open[i], open[c]]; i = c; } } return r[1]; };
    if (A.e === B.e) return { path: [{ e: A.e.i, dir: B.s >= A.s ? 1 : -1 }], s0: A.s, s1: B.s, A, B };
    if (!(A.e.flags & 1) || foot) push(A.e.a, A.s, null); push(A.e.b, A.e.len - A.s, null); const first = new Map<number, number>([[A.e.a, -1], [A.e.b, 1]]); let best = 1e18, end = -1, edir = 1; const done = new Set<number>(); let it = 0;
    while (open.length && it++ < 40000) {
      const n = pop(); if (done.has(n)) continue; done.add(n); const c = g.get(n)!; if (c >= best) break;
      if (n === tgt.a && c + B.s < best) { best = c + B.s; end = n; edir = 1; } if (n === tgt.b && (!(tgt.flags & 1) || foot || loose) && c + tgt.len - B.s < best) { best = c + tgt.len - B.s; end = n; edir = -1; }
      for (const l of this.adj[n]) { const e = this.edges[l.e]; if (!ok(e)) continue; push(l.to, c + e.len * (foot ? 1 : [0.8, 0.85, 1, 1.6, 2.5][e.cls]), { n, e: l.e, dir: l.dir }); }
    }
    if (end < 0) return foot || loose ? null : this.route(x0, z0, x1, z1, false, true); /* cieľ na jednosmernom výjazde: radšej kúsok v protismere než žiadna trasa */ const path = [{ e: tgt.i, dir: edir }]; let n = end; while (from.has(n)) { const f = from.get(n)!; path.unshift({ e: f.e, dir: f.dir }); n = f.n; } path.unshift({ e: A.e.i, dir: first.get(n) ?? 1 }); return { path, s0: A.s, s1: B.s, A, B };
  }
  /** dĺžka cesty autom v metroch; bez trasy odhad zo vzdušnej čiary */
  roadLen(x0: number, z0: number, x1: number, z1: number) { const r = this.route(x0, z0, x1, z1); if (!r) return Math.hypot(x1 - x0, z1 - z0) * 1.4; const p = [x0, z0, ...this.routePts(r), x1, z1]; let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return l; }
  /** polyline trasy ako body */
  routePts(r: NonNullable<ReturnType<Town['route']>>) {
    const o: number[] = []; r.path.forEach((q, i) => { const e = this.edges[q.e], n = e.s.length, a = i === 0 ? r.s0 : q.dir > 0 ? 0 : e.len, b = i === r.path.length - 1 ? r.s1 : q.dir > 0 ? e.len : 0; const P = this.point(e, a); o.push(P.x, P.z); if (q.dir > 0) { for (let k = 0; k < n; k++) if (e.s[k] > a && e.s[k] < b) o.push(e.p[k * 2], e.p[k * 2 + 1]); } else for (let k = n - 1; k >= 0; k--) if (e.s[k] < a && e.s[k] > b) o.push(e.p[k * 2], e.p[k * 2 + 1]); if (i === r.path.length - 1) { const Q = this.point(e, b); o.push(Q.x, Q.z); } }); return o;
  }
  /** obec alebo miesto podľa polohy */
  place(x: number, z: number) { if (x < WEST) return sncPlace(x, z); if (x >= SALA) return salPlace(x, z); if (sever(x, z)) return serPlace(x, z); if (x > EAST) return eastPlace(x, z); return z > 4980 && x > 150 && x < 1500 ? 'Čierny Brod' : z > 4380 && x < -3100 ? 'Veľké Úľany' : z > 2620 ? (x > 250 && x < 2350 && z < 4560 ? 'Košúty' : 'Polia pri Košútoch') : x > 1700 ? (z < 1100 ? 'Vincov les' : 'Polia pri Košútoch') : z < -1650 ? 'Malá Mača' : x < -2900 ? 'Nový Dvor' : Math.hypot(x + 589, z - 1529) < 420 ? 'Letisko' : 'Sládkovičovo'; }
  /** názov ulice; kde nie je, číslo cesty (Košúty názvy ulíc nemajú, len súpisné čísla) */
  where(x: number, z: number, y?: number) { const A = this.address(x, z, y), q = A.street ? null : this.nearest(x, z, 45, (e) => e.cls < 4, y); return { no: A.no, street: A.street || (q?.e.ref ? 'Cesta ' + q.e.ref : q && q.e.cls < 3 && /^(Košúty|Gáň|Brakoň|Veľká Mača|Dolná Streda|Šintava|Kráľová pri Senci|Nový Svet|Kajal|Topoľnica)$/.test(this.place(x, z)) ? 'Ulica bez mena' : '') }; }
  address(x: number, z: number, y?: number) { const n = this.nearest(x, z, 70, (e) => e.name > 0, y) || this.nearest(x, z, 200, (e) => e.name > 0); let best: Bld | null = null, bd = 45; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of this.chunks.get(ckey(cof(x) + i, cof(z) + j))?.b || []) if (b.no) { const d = Math.hypot(b.x - x, b.z - z) - b.r * 0.7; if (d < bd && (!n || !b.street || this.names[b.street] === this.names[n.e.name])) { bd = d; best = b; } } return { street: n ? this.names[n.e.name] : best?.street ? this.names[best.street] : '', no: best?.no || '' }; }
}
/** miesta vo východnej časti: [x0, z0, x1, z1, názov], prvé platné vyhráva */
const EASTP: [number, number, number, number, string][] = [[5050, -3780, 6180, -2700, 'Gáň'], [5880, -2700, 6480, -2380, 'Brakoň'], [5300, -2320, 6750, -1420, 'Nebojsa'], [4750, -470, 5420, 230, 'Hody'], [8250, -280, 9000, 640, 'Kolónia'], [4850, -1050, 8250, 2680, 'Galanta'], [5500, -3990, 7000, -2350, 'Priemyselný park'], [4850, -2700, 7400, -1400, 'Polia pri Gáni']];
const eastPlace = (x: number, z: number) => EASTP.find((k) => x > k[0] && x < k[2] && z > k[1] && z < k[3])?.[4] || 'Polia pri Galante';
/** miesta na severnej mape, prvé platné vyhráva */
const SERP: [number, number, number, number, string][] = [[2600, -5060, 4600, -3400, 'Veľká Mača'], [6440, -7560, 7030, -6800, 'Halda niklovky'], [6560, -8000, 7720, -6980, 'Niklovka'], [7960, -9330, 9000, -8330, 'Šintava'], [8600, -9800, 9000, -9330, 'Šintava'], [7560, -8200, 9000, -6260, 'Dolná Streda'], [7490, -9560, 7710, -9300, 'Zámocký park'], [7400, -11800, 9000, -9400, 'Lužný les pri Váhu'], [7760, -9560, 8100, -9100, 'Váh'], [5600, -11300, 7960, -7560, 'Sereď'], [4400, -9600, 5600, -7400, 'Priemyselný park Sereď'], [2600, -5400, 5000, -1400, 'Polia pri Veľkej Mači']];
const serPlace = (x: number, z: number) => SERP.find((k) => x > k[0] && x < k[2] && z > k[1] && z < k[3])?.[4] || 'Polia pri Seredi';
/** miesta na západnej mape, prvé platné vyhráva */
const SNCP: [number, number, number, number, string][] = [[-17330, -2230, -15180, -1235, 'Slnečné jazerá'], [-16260, -1235, -15180, -440, 'Čiernovodské jazero'], [-14950, -140, -13250, 1180, 'Kráľová pri Senci'], [-14000, -2000, -13650, -1600, 'Zastávka Reca'], [-12420, -1650, -11500, -900, 'Nový Svet'], [-7560, -800, -7100, -420, 'Zastávka Pusté Úľany'], [-19000, -5300, -17950, -4720, 'Červený majer'], [-21200, -5600, -20150, -3950, 'Priemyselný park Senec'], [-17500, -1080, -16500, -150, 'Priemyselný park Senec'], [-19950, -3380, -16900, -1080, 'Senec'], [-19400, -1080, -17500, 420, 'Senec'], [-21200, -5600, -16200, -3380, 'Pri diaľnici D1'], [-12800, -2400, -9000, 1200, 'Polia pri Reci'], [-9000, -1600, -4000, 1400, 'Cesta do Senca']];
const sncPlace = (x: number, z: number) => SNCP.find((k) => x > k[0] && x < k[2] && z > k[1] && z < k[3])?.[4] || 'Polia pri Senci';
/** miesta na mape Šale, prvé platné vyhráva; rieka má prednosť */
const SALP: [number, number, number, number, string][] = [[20600, 1200, 23200, 3800, 'Chemička'], [17830, 4930, 17980, 5050, 'Veľká pláž'], [18690, 4990, 19000, 5180, 'Lodenica Veča'], [13450, 600, 14350, 1950, 'Priehrada Kráľová'], [9400, 1250, 11900, 2650, 'Kajal'], [10300, 2700, 12000, 5000, 'Topoľnica'], [13900, 3050, 15900, 4950, 'Kráľová nad Váhom'], [15400, 2750, 16900, 4020, 'Dlhá nad Váhom'], [17050, 3300, 19400, 4420, 'Veča'], [17650, 4420, 19400, 4720, 'Veča'], [18050, 4720, 19400, 5000, 'Veča'], [17250, 4420, 17650, 4540, 'Veča'], [18250, 5000, 18850, 5150, 'Veča'], [15850, 4350, 18850, 7400, 'Šaľa'], [9200, 1200, 13900, 3400, 'Cesta do Šale'], [18850, 4900, 20600, 6600, 'Pri Trnovci']];
const salPlace = (x: number, z: number) => (odBrehu(x, z) > 2 ? 'Váh' : SALP.find((k) => x > k[0] && x < k[2] && z > k[1] && z < k[3])?.[4] || 'Polia pri Šali');
/** Nová mapa (Galanta, Sereď, Senec, potom Šaľa) nadväzuje na starú. Čísla starých uzlov, ciest a domov sa nemenia: misie aj uložené hry s nimi počítajú. */
function join(d: any, q: any) {
  d.names.push(...q.names); for (const v of q.nodes) d.nodes.push(v); const E = d.edges, rest: any[] = [], tail = new Map<number, number[]>();
  for (const i in q.split) { const [first, ...more] = q.split[i], o = E[i], piece = (s: any) => [s[0], s[1], o[2], o[3], o[4], o[5], o[6], s[2]]; for (const s of more) { const l = tail.get(+i) || []; l.push(E.length + rest.length); tail.set(+i, l); rest.push(piece(s)); } E[i] = piece(first); } // rozdelená cesta: prvý kus ostáva na svojom čísle
  E.push(...rest); for (const r of d.refs || []) for (const i of r.slice(1)) for (const k of tail.get(i) || []) r.push(k); const n = E.length; for (const e of q.edges) E.push(e); d.refs = [...(d.refs || []), ...q.refs.map((r: any) => [r[0], ...r.slice(1).map((i: number) => i + n)])];
  for (const k of ['b', 'surf', 'kerb', 'verge', 'marks', 'cross', 'signs', 'trees', 'fences', 'side', 'gates', 'hedges', 'poles', 'rails', 'plat', 'lc', 'lu', 'walls', 'bus', 'opoles', 'plines', 'gnd', 'slope', 'deck', 'wat', 'hard']) { const a = (d[k] ??= []); for (const v of q[k] || []) a.push(v); } d.railmain = q.railmain;
  /* vjazd do dvora letného kina zo Šaľskej: plot sa preruší medzi stĺpmi brány */ { const i = q.walls.some((w: any[]) => w[2] === 717617 && w[3] === -102920) ? d.walls.findIndex((w: any[]) => w[2] === 717617 && w[3] === -102920) : -1; if (i >= 0) { const w = d.walls[i]; d.walls[i] = [...w.slice(0, 12), 719400, -104290]; d.walls.push(['fence', '', 720320, -104409, ...w.slice(12)]); } }
  d.nad = [...(d.nad || []), ...(q.nad || []).map((k: any) => ({ ...k, e: k.e.map((e: number[]) => [e[0] + n, e[1], e[2]]) }))]; EASTD.basin.push(...q.basin); EASTD.sem.push(...q.sem); EASTD.park.push(...q.park);
}
/** čo majú len nové mapy: nádrže čističiek, semafory, parkoviská */
export const EASTD: { basin: number[][]; sem: number[][]; park: any[] } = { basin: [], sem: [], park: [] };
export const town = new Town();
export const noise1 = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (hash2(xi, yi) * (1 - s) + hash2(xi + 1, yi) * s) * (1 - t) + (hash2(xi, yi + 1) * (1 - s) + hash2(xi + 1, yi + 1) * s) * t; };
