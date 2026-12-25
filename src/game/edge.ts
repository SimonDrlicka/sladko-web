import { g } from './ctx';
import { town } from '../core/data';
import { clamp } from '../core/util';

/** Kraj sveta: za hranicou mapy sú už len polia. Najprv upozornenie, o kus ďalej návrat na najbližšiu cestu. */
export const EDGE = { x0: -4000, z0: -2800, x1: 3400, z1: 5200 };
const TXT: Record<string, string> = { v: 'Ďalej je už len *Galanta*. Dano tam nemá čo robiť a Galanta je tomu rada.', z: 'Ďalej je *Senec* a za ním kolóna až do Bratislavy. Radšej sa otoč.', s: 'Ďalej sú už len *polia*. A za nimi ďalšie polia.', j: 'Ďalej na juh je už len *kukurica* a potom Maďarsko. Radšej sa otoč.' };
let told = false, busy = false;
const over = (x: number, z: number): [number, string] => { const D: [number, string][] = [[x - EDGE.x1, 'v'], [EDGE.x0 - x, 'z'], [EDGE.z0 - z, 's'], [z - EDGE.z1, 'j']]; return D.reduce((a, q) => (q[0] > a[0] ? q : a)); };
export function edge() {
  const p = g.player; if (busy || p.dead || p.busted || g.freeze || g.busy || p.st === 'seat' || p.seat) return; const [d, k] = over(p.pos.x, p.pos.z);
  if (d < -60) told = false; if (d > 25 && !told) { told = true; g.hud.toast(TXT[k]); } if (d > 330) void back();
}
async function back() {
  const p = g.player, c = p.car; busy = true; p.lock = true;
  try {
    await g.hud.fade(1, 0.7); const q = town.nearest(clamp(p.pos.x, EDGE.x0 + 160, EDGE.x1 - 160), clamp(p.pos.z, EDGE.z0 + 160, EDGE.z1 - 160), 900, (e) => e.cls <= 3 && !(e.flags & 8)); if (!q) return;
    const s = q.tx * -q.x + q.tz * (1200 - q.z) > 0 ? 1 : -1, tx = q.tx * s, tz = q.tz * s, o = Math.min(1.8, q.e.w / 4), x = q.x - tz * o, z = q.z + tx * o, yaw = Math.atan2(tx, tz); /* pravý pruh, smerom do mesta */
    g.phys.stream(x, z, true); if (c && p.car === c) { c.teleport(x, z, yaw); if (c.trailer) c.placeTrailer(c.trailer); } else p.warp(x, z, yaw); p.yaw = yaw; g.hour = (g.hour + 0.5) % 24;
    g.hud.toast('Pol hodiny si blúdil v kukurici a vyšiel si tam, kde si začal. Mapa končí, *Sládkovičovo* nie.');
  } finally { p.lock = false; busy = false; await g.hud.fade(0, 0.7); }
}
