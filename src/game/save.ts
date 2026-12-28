import { UNDER } from '../core/area';
import { town } from '../core/data';
import { VCHOD, vByte } from '../world/byt';
import { g } from './ctx';
const K = 'gta-sladkovicovo-1', O = 'gta-sladkovicovo-nastavenia';
const get = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, put = (k: string, v: any) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* úložisko zakázané */ } };
export const loadSave = () => get(K); export const wipe = () => { try { localStorage.removeItem(K); } catch { /* nič */ } };
export function doSave(note = false) { const p = g.player; if (!p || p.dead) return; /* z bytu na deviatom poschodí sa hra načíta pred vchodom */ const [x, z] = UNDER.on ? UNDER.exit(p.pos.x, p.pos.z) : p.pos.y > 20 && vByte(p.pos.x, p.pos.z) ? VCHOD.p : [p.pos.x, p.pos.z], /* na moste si zapamätá výšku, inak by sa hra načítala pod ním vo vode */ most = UNDER.on ? 0 : town.height(x, z, 99), y = !UNDER.on && Math.abs(most - p.pos.y) < 2 && most > town.height(x, z) + 1.5 ? most + 0.05 : undefined, s = { v: 1, x, z, y, money: p.money, inv: p.inv, has: p.has, done: [...g.mis.done], hour: g.hour, day: g.day, stats: g.stats, rep: g.peds.rep, cubes: g.save?.cubes || [], flags: g.save?.flags || {}, own: g.save?.own || [] }; g.save = s; put(K, s); if (note) g.hud.toast('Hra uložená.'); }
export const OPT = { q: 'vysoka', auto: true, all: 0.8, mus: 0.55, voice: 0.9, tts: true, sens: 1, invY: false, traffic: 1, peds: 1, fps: false };
export const loadOpt = () => Object.assign(OPT, get(O) || {}); export const saveOpt = () => put(O, OPT);
