import CLIPS from './clips.json';
import { g } from '../game/ctx';
import { speaker, STREET, vkey } from './vkey';

/** Nahrané repliky (vyrobí ich `npm run voice:make`). Kým nahrávka chýba, hra použije hlas zo systému. */
const urls = import.meta.glob('../assets/voice/*.mp3', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const LEN = CLIPS as Record<string, number>, cast = new Set(Object.keys(LEN).map((k) => k.slice(0, k.lastIndexOf('-'))));
const cache = new Map<string, Promise<AudioBuffer | null>>();

/** kto z ľudí na ulici hovorí */
function whoIs(h: any): string {
  if (!h) return ''; if (h === g.player.h) return 'dano'; if (h.hlas) return h.hlas; if (h.tag && g.peds.npcs.get(h.tag)?.h === h && cast.has(speaker(h.tag))) return h.tag;
  if (h.ai?.cop) return 'policajt'; if (h.ai?.foe) return 'gauner'; return chodec(h);
}
function chodec(h: any) { const L = STREET[h.female ? 'zena' : 'muz'], w = L[Math.abs(Math.trunc(h.id || 0)) % 3]; return cast.has(w) ? w : L[0]; }
const hotova = (k: string) => { const t = LEN[k]; return t && urls[`../assets/voice/${k}.mp3`] ? { k, t } : null; };
/** nahrávka vety; keď postava nemá vlastnú (bežné výkriky z ulice), požičia si hlas chodca */
export function clip(s: string, h: any, who = ''): { k: string; t: number } | null { return hotova(vkey(who || whoIs(h) || 'muz', s)) || (h && !who && h !== g.player.h ? hotova(vkey(chodec(h), s)) : null); }

async function load(c: AudioContext, k: string) {
  try {
    const u = urls[`../assets/voice/${k}.mp3`]; let a: ArrayBuffer;
    if (u.startsWith('data:')) a = Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), (q) => q.charCodeAt(0)).buffer; else { const r = await fetch(u); if (!r.ok) return null; a = await r.arrayBuffer(); }
    return await c.decodeAudioData(a);
  } catch { return null; }
}
export function buffer(c: AudioContext, k: string) { let p = cache.get(k); if (!p) { p = load(c, k); cache.set(k, p); if (cache.size > 60) cache.delete(cache.keys().next().value!); p.then((b) => { if (!b) cache.delete(k); }); } return p; }
/** vyrovná hlasitosť rôznych hlasov */
export function level(b: AudioBuffer) { const d = b.getChannelData(0); let e = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const v = d[i] * d[i]; if (v > 1e-4) { e += v; n++; } } return n ? Math.min(3, Math.max(0.4, 0.13 / Math.sqrt(e / n))) : 1; }
