import { g } from './ctx';
import { town } from '../core/data';
import { AREA, EAST, SALA, WEST, mapa, outside, sever } from '../core/area';
import { clamp } from '../core/util';

/** Kraj sveta: za hranicou mapy sú už len polia. Najprv upozornenie, o kus ďalej návrat na najbližšiu cestu. */
const EDGE = { x0: -4000, z0: -2800, x1: 3400, z1: 5200 };
/** kam sa hráč otočí a ako sa volá najbližšie mesto: Sládkovičovo, Galanta, Sereď, Senec, Šaľa */
const STRED: [number, number, string][] = [[0, 1200, 'Sládkovičovo'], [6400, 1200, 'Galanta'], [7100, -9200, 'Sereď'], [-18180, -1880, 'Senec'], [17280, 5740, 'Šaľa']];
export const stred = (x: number, z: number) => STRED[mapa(x, z)];
const TXT: Record<string, string> = { v: 'Ďalej je *Trnovec nad Váhom* a za ním Nitra. Radšej sa otoč, kým stojí most.', d: 'Ďalej sú *Diakovce* a teplá voda. Bez plaviek ťa tam nepustia.', e: 'Ďalej je *Tešedíkovo* a potom Nové Zámky. Kým prejdeš závory, bude večer.', h: 'Ďalej je už len *priehrada* a voda až po Šoporňu. Autom sa po nej nejazdí.', z: 'Ďalej je *Bratislava*. Tam sa chodí za robotou a naspäť v kolóne. Radšej sa otoč.', p: 'Ďalej je *Pezinok*. Samé vínne pivnice, dnes by si sa už nevrátil.', m: 'Ďalej je *Šamorín* a za ním Dunaj. Radšej sa otoč.', w: 'Ďalej sú už len *vinice* a burčiakové stánky. Radšej sa otoč.', s: 'Ďalej sú už len *polia*. A za nimi ďalšie polia.', l: 'Ďalej je *Leopoldov*. Tam sa chodí na dlhšie a s doprovodom.', n: 'Ďalej je *Nitra*. Kým by si tam došiel, bude z teba starý rodák.', t: 'Ďalej je *Trnava*. Malý Rím, veľká zápcha. Radšej sa otoč.', o: 'Ďalej je *Šoporňa*. Tam sa bez pozvania nechodí.', k: 'Ďalej je už len *kukurica*. Smrad z Galanty končí presne tu.', j: 'Ďalej na juh je už len *kukurica* a potom Maďarsko. Radšej sa otoč.' };
let told = false, busy = false;
const over = (x: number, z: number, o = 0): [number, string] => { const d = outside(x, z); if (x < WEST) return [d, x < (z < -3600 ? -21200 : z < -2400 ? -21200 : -19800) + o ? 'z' : z < -5600 + o ? 'p' : z < -1600 && x > -16400 ? 'w' : z > -200 ? 'm' : z < -2400 && x < -16200 ? 'w' : 's']; if (x >= SALA - 400 && (x >= SALA || z > 1000)) return [d, z < 600 + o && x < 15700 && x > 12700 ? 'h' : x > 20600 - o && z > 3700 ? 'v' : x > 23200 - o ? 'v' : z > 7200 - o && x > 16700 ? 'e' : z > 4900 - o && x < 16900 ? 'd' : 's']; if (z < -11800 + o) return [d, 'l']; if (sever(x, z)) return [d, x > 9000 - o ? 'n' : x < (z < -5400 ? 4400 : 2600) + o || z < -5400 + o ? 't' : 's']; if (x > EAST + 60) return [d, x > 7400 - o && z < -1400 + o ? 'o' : 'k']; const D: [number, string][] = [[x - EDGE.x1, z > 3000 ? 'j' : 's'], [EDGE.x0 - x, 'z'], [EDGE.z0 - z, 's'], [z - EDGE.z1, 'j']]; return [d, D.reduce((a, q) => (q[0] > a[0] ? q : a))[1]]; };
/** čo je za najbližším krajom mapy; o = ako ďaleko pred krajom sa to pýtame */
export const kraj = (x: number, z: number, o = 0) => ({ v: 'Trnovec nad Váhom', d: 'Diakovce', e: 'Tešedíkovo', h: 'priehrada', z: 'Bratislava', p: 'Pezinok', m: 'Šamorín', w: 'vinice', s: 'pole', l: 'Leopoldov', n: 'Nitra', t: 'Trnava', o: 'Šoporňa', k: 'kukurica', j: 'Maďarsko' })[over(x, z, o)[1]];
export function edge() {
  const p = g.player; if (busy || p.dead || p.busted || g.freeze || g.busy || p.st === 'seat' || p.seat) return; const [d, k] = over(p.pos.x, p.pos.z);
  if (d < -60) told = false; if (d > 25 && !told) { told = true; g.hud.toast(TXT[k]); } if (d > 330) void back();
}
async function back() {
  const p = g.player, c = p.car; busy = true; p.lock = true;
  try {
    await g.hud.fade(1, 0.7); let nx = p.pos.x, nz = p.pos.z, bd = 1e9; for (const [a, b, c, d] of AREA) { const x = clamp(p.pos.x, a + 160, c - 160), z = clamp(p.pos.z, b + 160, d - 160), k = Math.hypot(x - p.pos.x, z - p.pos.z); if (k < bd) { bd = k; nx = x; nz = z; } } const q = town.nearest(nx, nz, 900, (e) => e.cls <= 3 && !(e.flags & 8)); if (!q) return;
    const [hx, hz, mesto] = stred(q.x, q.z), s = q.tx * (hx - q.x) + q.tz * (hz - q.z) > 0 ? 1 : -1, tx = q.tx * s, tz = q.tz * s, o = Math.min(1.8, q.e.w / 4), x = q.x - tz * o, z = q.z + tx * o, yaw = Math.atan2(tx, tz); /* pravý pruh, smerom do mesta */
    g.phys.stream(x, z, true); if (c && p.car === c) { c.teleport(x, z, yaw); if (c.trailer) c.placeTrailer(c.trailer); } else p.warp(x, z, yaw); p.yaw = yaw; g.hour = (g.hour + 0.5) % 24;
    g.hud.toast(`Pol hodiny si blúdil v kukurici a vyšiel si tam, kde si začal. Mapa končí, *${mesto}* nie.`);
  } finally { p.lock = false; busy = false; await g.hud.fade(0, 0.7); }
}
