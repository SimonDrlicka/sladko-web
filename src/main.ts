import { NEBO } from './missions/gymhry2';
import * as PLES from './missions/gym3'; import * as DOMA from './missions/gymdoma'; import * as ROV from './missions/gym4';
import { Draha } from './missions/voda'; import { DRAHA } from './world/gympel';
import * as GYM from './missions/gym'; import { ZASK } from './missions/gym1'; import { gyS } from './world/gympel';
import './ui/style.css';
import * as THREE from 'three';
import { AIR } from './missions/story2';
import { loadArrays } from './core/assets';
import { UNDER, obec } from './core/area';
import { town } from './core/data';
import { HOLES, KANAL, POKLOP, ROOMS, SPLAV, TUN, inRoom, kanalFrame } from './world/kanal';
import { dole, hore, podzemie } from './missions/podzemie';
import { Gfx } from './gfx/renderer';
import { G } from './gfx/shaders';
import { WEATHER } from './gfx/sky';
import { World } from './world/world';
import { Phys } from './phys/phys';
import { Fleet } from './veh/vehicle';
import { SPECS } from './veh/specs';
import { Driver, Tape, Traffic } from './veh/traffic';
import { Trains } from './veh/train';
import { Flotila } from './veh/lode';
import { CAST, tour } from './missions/ai';
import { Crowd, FILL } from './actors/body';
import { Player } from './actors/player';
import { Peds } from './actors/peds';
import { Plaz } from './actors/plaz';
import * as M5 from './missions/snc5';
import * as HL from './missions/hlbina';
import * as MU from './missions/muzeum'; import * as TB from './missions/tobogan';
import * as KY from './missions/kysnute'; import * as M8 from './missions/snc8'; import * as M9 from './missions/snc9'; import * as EX from './missions/expres'; import * as M6 from './missions/snc6'; import * as PO from './missions/poklady'; import * as HR from './missions/snchry'; import * as VO from './missions/voda'; import * as SN from './missions/snc';
import * as SJ from './world/senecjaz';
import * as SS from './world/senec';
import * as SA from './world/senecaqua';
import * as SL from './world/landmarks';
import * as SQ from './core/jaz';
import { Goat } from './actors/goat';
import { KM, KOS } from './missions/kos';
import { Bot, PITCH, arena, match } from './missions/autobal';
import { Police } from './actors/police';
import { g } from './game/ctx';
import { edge } from './game/edge';
import { Input } from './game/input';
import { Fx } from './game/fx';
import { Items } from './game/items';
import { carFx, flushImpact, initImpact } from './game/impact';
import { fires, hose, ignite, initFire } from './game/fire';
import { StreetView } from './game/streetview';
import { OPT, doSave, loadOpt, loadSave } from './game/save';
import { Hud } from './ui/hud';
import { applyOpt, close, isOpen, loading, pause, title } from './ui/menu';
import { TCH, touchUi } from './ui/touch';
import { Sound } from './audio/audio';
import { Missions } from './missions/core';
import { SPOT, billboards, conts, hangars } from './world/landmarks';
import { surfAt } from './world/surf';
import { HJ, hlbka, odBrehu } from './core/jaz';
import { podVodou } from './world/jazero';
import * as side from './missions/side';
import * as side3 from './missions/side3';
import { initStory } from './missions/story';
import { Hunter, Runner } from './missions/ai';
import { BOD } from './missions/gal';
import * as jazda from './missions/jazda';
import * as lupk from './missions/lupk';
import { clamp, damp, hypot2, nextFrame } from './core/util';

const Q = new URLSearchParams(location.search), dev = Q.has('dev');
/** poradie počasia; mení sa každých pár herných hodín */
const WX = ['jasno', 'polojasno', 'jasno', 'oblacno', 'polojasno', 'dazd', 'oblacno', 'jasno', 'hmla', 'polojasno'];
async function boot() {
  const ui = document.getElementById('ui')!; g.hud = new Hud(); const L = loading(); loadOpt(); let p = 0; const T0 = performance.now(), T = (s: string) => dev && console.log(s, Math.round(performance.now() - T0));
  try {
    await Promise.all([loadArrays(() => L.set((p = Math.min(0.32, p + 0.01)))), town.load()]); T('data'); L.set(0.34); await nextFrame(); g.gfx = new Gfx(document.getElementById('c') as HTMLCanvasElement); g.cam = g.gfx.cam; g.world = new World(g.gfx); await g.world.load(); T('atlas'); L.set(0.45); let i = 0, tb = performance.now(); for (const _ of g.world.build()) { i++; if (performance.now() - tb < 30) continue; /* na snímku sa čaká len občas, inak by čakanie trvalo dlhšie než stavba */ L.set(0.45 + 0.35 * (1 - Math.exp(-i / 60))); await nextFrame(); tb = performance.now(); } T('world'); g.phys = new Phys(g.world); await g.phys.init(); T('phys'); L.set(0.84); await nextFrame();
    g.time = 0; g.day = 1; g.hour = 10; g.slow = 1; g.night = 0; g.rain = 0; g.stats = {}; g.every = []; g.humans = new Set(); g.busy = false; g.freeze = false; g.paused = true; g.save = null; g.opt = OPT; g.input = new Input(g.gfx.canvas); g.snd = new Sound(); g.fleet = new Fleet(g.gfx, g.phys); g.fx = new Fx(g.gfx); g.crowd = new Crowd(g.gfx.scene); g.items = new Items(); g.lode = new Flotila(); g.traffic = new Traffic(); g.traffic.init(); g.trains = new Trains(); g.peds = new Peds(); g.plaz = new Plaz(); g.police = new Police(); g.mis = new Missions(); T('systems'); L.set(0.92); await nextFrame();
    const s = SPOT.stanica; g.player = new Player(s[0], s[1], 2.4); g.phys.pre.push((dt) => { g.traffic.step(dt); for (const c of g.fleet.cars) c.step(dt); g.player.step(dt); g.trains.step(dt); }); g.phys.post.push(() => { for (const c of g.fleet.cars) c.after(); }); initImpact(); initFire(); g.items.scatter(); side.initSide(); initStory(); g.mis.save = () => doSave(); touchUi(); applyOpt(); g.gfx.sky.hour = 17.6; g.gfx.sky.update(0, g.gfx.scene, true); T('ready');
  } catch (e) { console.error(e); L.fail('Hra sa nenačítala. Potrebuje prehliadač s WebGL 2 a WebAssembly. Skús aktuálny Chrome, Edge, Firefox alebo Safari.'); return; }
  const sv = new StreetView(); (window as any).__sv = () => sv.open(); let last = performance.now(), frames = 0, ft = 8, ms = 0, playing = false, tt = 0, ftT = 0; let wxT = 200, wx = 0; const cam = g.cam;
  // titulná obrazovka: prelet nad mestom
  const FLY: [number, number, number, number, number, number][] = [[40, 46, -20, 200, 12, -260], [-16918, 26, -1352, -16842, 7, -1417], [360, 30, -240, 270, 9, -350], [17880, 60, 4560, 17560, 8, 4900], [-120, 60, 700, -110, 12, 560], [-1040, 34, 900, -900, 6, 790], [560, 50, 120, 560, 16, -60], [1412, 44, 3560, 1318, 9, 3470], [6905, 34, 1300, 7000, 10, 1205], [7200, 38, -9330, 7120, 14, -9230], [14600, 34, 2420, 14484, 7, 2316], [7250, 62, -7080, 7390, 34, -7265], [-16800, 30, -2085, -16852, 9, -2185], [70, 5, -190, 180, 7, -248]]; let fly = 0; const flyCam = (dt: number) => { tt += dt; const F = FLY[fly], a = tt * 0.02; if (tt > 11) { tt = 0; fly = (fly + 1) % FLY.length; g.gfx.farDirty = true; } const dx = F[0] - F[3], dz = F[2] - F[5], c = Math.cos(a), k = Math.sin(a); cam.position.set(F[3] + dx * c - dz * k, F[1], F[5] + dx * k + dz * c); cam.fov = 52; cam.updateProjectionMatrix(); cam.lookAt(F[3], F[4], F[5]); cam.updateMatrixWorld(); g.gfx.fx.fade = tt < 0.8 ? 1 - tt / 0.8 : tt > 10.3 ? (tt - 10.3) / 0.7 : 0; };
  const start = async (cont: boolean) => {
    playing = true; const s = cont ? loadSave() : null, P = g.player; g.save = s || { cubes: [], flags: {}, own: [] }; g.gfx.fx.fade = 1; if (s) { P.money = s.money; Object.assign(P.inv, s.inv); Object.assign(P.has, s.has); g.mis.done = new Set(s.done); g.hour = s.hour; g.day = s.day || 1; g.stats = s.stats || {}; g.peds.rep = s.rep || 0; P.warp(s.x, s.z, 0, s.y); } g.mis.fire('load', !!s); g.phys.stream(P.pos.x, P.pos.z, true); P.warp(P.pos.x, P.pos.z, P.h.yaw, s?.y); for (let i = 0; i < 60 && (g.world.busy() || i < 6); i++) { g.world.update(P.pos, 24); if (i % 6 === 0) await nextFrame(); } g.paused = false; g.time = 0; if (!matchMedia('(pointer:coarse)').matches) { g.input.wantLock = true; g.input.lock(); } g.hud.show(true); g.hud.weapon(); if (TCH && innerHeight > innerWidth) setTimeout(() => g.hud.toast('Na šírku sa hrá lepšie. Otoč telefón.'), 3500); if (!s && !dev) void g.mis.start('navrat'); else { await g.hud.fade(0, 1); if (s) g.hud.toast(`Vitaj späť v ${{ sl: 'Sládkovičove', kos: 'Košútoch', gal: 'Galante', gan: 'Gáni', ser: 'Seredi', snc: 'Senci', sal: 'Šali' }[obec(P.pos.x, P.pos.z)]}.`); }
  };
  g.input.onLock = (l) => { if (l || !playing || g.paused || g.hud.mapOn || isOpen() || g.hud.shopOn || document.hidden) return; if (g.hud.phoneOn) { g.hud.phone(false); return; } pause(true); };
  addEventListener('keydown', (e) => { if (!playing || e.repeat) return; if (e.code === 'KeyN') { g.snd.muted = !g.snd.muted; g.snd.volume(); if (g.snd.muted) g.snd.hush(); } if (sv.on || g.hud.shopOn) return; if (e.code === 'KeyM' && !isOpen()) { const on = !g.hud.mapOn; g.hud.map(on); g.paused = on; if (!on) { g.input.end(); g.input.lock(); } return; } if (g.hud.mapOn && e.code === 'Escape') { g.hud.map(false); g.paused = false; g.input.lock(); return; } if ((e.code === 'KeyP' || e.code === 'Escape') && !g.hud.mapOn && !g.hud.phoneOn && !(g.busy && e.code === 'Escape')) { if (isOpen()) pause(false); else if (!g.paused) pause(true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing && !g.paused && !dev) pause(true); });
  /** jeden krok sveta bez kreslenia */
  const sim = (dt: number, after = () => {}) => { const P = g.player; g.time += dt; g.dt = dt; if (!g.freeze) { g.hour += dt / 90; if (g.hour >= 24) { g.hour -= 24; g.day++; } } P.update(dt); g.lode.tick(dt); g.phys.stream(P.pos.x, P.pos.z); g.phys.step(dt); flushImpact(); g.traffic.update(dt); g.trains.update(dt); g.peds.update(dt); g.plaz.update(dt); g.police.update(dt); g.items.update(dt); for (const f of [...g.every]) f(dt); P.camera(dt); after(); edge(); g.mis.update(dt); carFx(dt); const d = hypot2(P.vel.x, P.vel.z) * dt; if (P.car && !P.seat) { g.stats.km = (g.stats.km || 0) + d; g.stats.max = Math.max(g.stats.max || 0, P.car.kmh); } else if (P.st === 'foot') g.stats.pesi = (g.stats.pesi || 0) + d; };
  let underWas = false;
  const loop = (now: number) => {
    requestAnimationFrame(loop); const raw = Math.min(0.1, (now - last) / 1000); last = now; frames++; const t0 = performance.now(), P = g.player, I = g.input; ft = ft * 0.95 + raw * 1000 * 0.05; I.poll();
    if (!playing) { flyCam(raw); g.world.update(cam.position, 5); g.gfx.sky.update(raw, g.gfx.scene); g.fx.update(raw, 0); g.gfx.render(raw, new THREE.Vector3(FLY[fly][3], 0, FLY[fly][5])); I.end(); return; }
    let dt = g.paused ? 0 : raw * g.slow; if (sv.on) { sv.update(raw); g.gfx.sky.update(raw, g.gfx.scene); g.fleet.render(1, cam.position, g.night); g.peds.render(raw); g.world.update(cam.position, 6); g.gfx.render(raw, cam.position); I.end(); g.snd.update(raw); return; }
    if (!g.paused) {
      if (!g.busy && !g.hud.phoneOn && !P.lock && !P.dead) { if (I.hit('KeyV', 'P13')) { if (UNDER.on) g.hud.toast('Do kanálov Gúgl nechodí. Raz tam poslali brigádnika a dal výpoveď.'); else if (hypot2(P.vel.x, P.vel.z) < 6 || !P.car) sv.open(); else g.hud.toast('Najprv spomaľ. Gúgl fotí maximálne štyridsiatkou.'); } if (I.hit('KeyT', 'P9')) { if (UNDER.on) g.hud.toast('Pod zemou nie je signál. Konečne pokoj od Zoliho.'); else g.hud.phone(true); I.end(); } if (P.car && !P.seat) { if (I.hit('KeyQ', 'P15')) { const r = g.snd.radio(1); g.hud.carName(`${r.name} · ${r.sub}`); } if (I.hit('KeyZ', 'KeyY', 'P14')) { const r = g.snd.radio(-1); g.hud.carName(`${r.name} · ${r.sub}`); } } }
      P.lock = P.lock || false; const lk = P.lock; if (g.busy || g.hud.phoneOn) P.lock = true; sim(dt, () => { P.lock = lk; });
      // počasie
      wxT -= dt; if (wxT < 0) { wxT = 190 + Math.random() * 160; wx = (wx + 1) % WX.length; g.gfx.sky.target = WEATHER[WX[wx]]; } g.rain = clamp((g.gfx.sky.w.rain - 0.35) * 1.8); G.uWet.value = damp(G.uWet.value, g.rain > 0.2 ? 1 : 0, g.rain > 0.2 ? 0.06 : 0.02, dt);
    }
    g.gfx.fx.red = Math.max(0, g.gfx.fx.red - raw * 0.9); if (!(FILL as any).test) FILL.value = damp(FILL.value, (g.freeze || g.busy ? 0.4 : 0.14) * (1 - 0.8 * g.night), 5, raw); g.gfx.sky.hour = UNDER.on ? 0 : g.hour; g.gfx.sky.under = UNDER.on; g.gfx.sky.voda = !UNDER.on && podVodou(cam.position.x, cam.position.y, cam.position.z) ? HJ - cam.position.y : 0; g.gfx.sky.update(raw, g.gfx.scene, underWas !== UNDER.on); underWas = UNDER.on; kanalFrame(g.gfx, P.pos.x, P.pos.z, P.car || g.busy ? P.h.yaw : P.yaw); g.night = G.uNight.value; G.uLampY.value = UNDER.on ? 0 : town.podl(cam.position.x, cam.position.z, cam.position.y) || Math.max(0, town.height(cam.position.x, cam.position.z)); g.fx.update(dt, UNDER.on || g.vnutri ? 0 : g.rain); { const q = (g.world.podvodou.plasi[0] ??= { x: 0, y: 0, z: 0, r: 2.1 }); q.x = P.pos.x; q.y = P.pos.y + 0.8; q.z = P.pos.z; } g.world.update(cam.position, 3, P.speed); g.fleet.render(g.phys.alpha, cam.position, g.night); g.peds.render(dt); g.hud.update(raw); g.snd.update(raw); ms = ms * 0.95 + (performance.now() - t0) * 0.05; g.gfx.render(raw, P.pos); I.end(); if (OPT.auto && !g.paused) g.gfx.adapt(raw * 1000); ftT += raw; if (OPT.fps && ftT > 0.4) { ftT = 0; document.getElementById('fps')!.textContent = `${Math.round(1000 / ft)} fps · ${ms.toFixed(1)} ms · ${g.gfx.w}×${g.gfx.h}`; } D.ft = ft; D.ms = ms; D.frames = frames;
  };
  const D: any = { snc: { J: SJ, S: SS, A: SA, L: SL, Q: SQ, M5, HL, M6, MU, TB, KY, M8, M9, EX, PO, HR, VO, SN, CA: CAST }, BOD, lupk, g, gfx: g.gfx, town, world: g.world, THREE, G, SPECS, SPOT, WEATHER, sv, frames: 0, ft: 0, ms: 0, start, wx: (n: string) => { g.gfx.sky.target = WEATHER[n]; g.gfx.sky.w = { ...WEATHER[n] }; wxT = 1e9; G.uWet.value = WEATHER[n].rain; }, view(x: number, y: number, z: number, lx: number, ly: number, lz: number, fov = 55) { g.player.cine = () => { cam.position.set(x, y, z); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(lx, ly, lz); cam.updateMatrixWorld(); }; for (let i = 0; i < 60; i++) g.world.update(new THREE.Vector3(x, y, z), 200); return 'ok'; }, unview() { g.player.cine = null; } }; if (dev) { D.gm = { ...GYM, gyS }; D.zask = ZASK; D.bod = BOD; D.ples = PLES; D.doma = DOMA; D.rov = ROV; D.nebo = NEBO; D.draha = new Draha([...DRAHA].reverse().map(([x, y]) => [x, -y]), true); D.jaz = { HJ, hlbka, odBrehu }; D.jazda = jazda; D.lm = { conts, hangars, billboards }; D.surfAt = surfAt; D.sim = sim; D.FILL = FILL; D.evDev = side.evDev; D.side = side; D.side3 = side3; D.tour = tour; D.AIR = AIR; D.Runner = Runner; D.Hunter = Hunter; D.Driver = Driver; D.Tape = Tape; D.fire = { fires, hose, ignite }; D.Goat = Goat; D.kos = { KM, KOS, PITCH, arena, match, Bot }; D.kan = { HOLES, KANAL, POKLOP, SPLAV, ROOMS, TUN, inRoom, dole, hore, podzemie, UNDER }; /* pohľad zhora s mriežkou súradníc */ D.top = (x: number, z: number, h = 70, step = 10) => { D.view(x, h, z + 0.01, x, 0, z, 50); document.getElementById('grd')?.remove(); const d = document.createElement('div'); d.id = 'grd'; d.style.cssText = 'position:fixed;inset:0;z-index:99;pointer-events:none;font:700 11px Arial;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000'; cam.position.set(x, h, z + 0.01); cam.fov = 50; cam.updateProjectionMatrix(); cam.lookAt(x, 0, z); cam.updateMatrixWorld(); const R = h * 0.95; for (let i = Math.ceil((x - R) / step) * step; i < x + R; i += step) for (let j = Math.ceil((z - R * 0.55) / step) * step; j < z + R * 0.55; j += step) { const v = new THREE.Vector3(i, 0, j).project(cam); const e = document.createElement('span'); e.style.cssText = `position:absolute;left:${(v.x * 0.5 + 0.5) * innerWidth}px;top:${(0.5 - v.y * 0.5) * innerHeight}px`; e.textContent = `·${i},${j}`; d.append(e); } document.body.append(d); g.hud.show(false); return 'ok'; }; (window as any).__g = D; }
  L.set(1); await nextFrame(); requestAnimationFrame(loop); L.done(); if (dev) { close(); await start(Q.has('cont')); } else { g.hud.show(false); title((c) => void start(c)); } void ui;
}
void boot();
