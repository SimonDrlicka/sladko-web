import * as THREE from 'three';
import { g } from '../game/ctx';
import { canvas } from '../core/assets';
import { clamp, damp } from '../core/util';
import type { Run } from './core';
import { C, X, diel, postav } from './galset';
import { sign, text } from './set';

/** Číselník trezora. Otáča sa doľava a doprava, na správnom čísle zapadka zacvakne hlbšie. */
const N = 40, U = (Math.PI * 2) / N;
function kotuc() {
  const S = 512, c = canvas(S, S), k = c.getContext('2d')!; k.translate(S / 2, S / 2); k.fillStyle = '#15171a'; k.beginPath(); k.arc(0, 0, S / 2 - 1, 0, 7); k.fill(); k.strokeStyle = '#d9dde0'; k.lineWidth = 5; k.beginPath(); k.arc(0, 0, S / 2 - 8, 0, 7); k.stroke();
  for (let i = 0; i < N; i++) { k.save(); k.rotate(i * U); const v = i % 5 === 0; k.fillStyle = v ? '#ffd35a' : '#e6e9ea'; k.fillRect(v ? -4 : -2, -S / 2 + 16, v ? 8 : 4, v ? 34 : 20); if (v) { k.font = '700 44px Arial'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(String(i), 0, -S / 2 + 78); } k.restore(); }
  k.strokeStyle = '#3a3f46'; k.lineWidth = 3; k.beginPath(); k.arc(0, 0, S / 2 - 112, 0, 7); k.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** platňa s číselníkom, tromi kontrolkami a kľukou; čelo mieri v smere +z */
export function zamok(napis = 'KUFRÍK & SYN') {
  const o = new THREE.Group(); o.add(diel([[X(0.96, 0.62, 0.05), 0x59646c, 0, 0, 0.005], [X(0.9, 0.56, 0.03), 0x7d8a92, 0, 0, 0.022], [C(0.19, 0.2, 0.03, 40), 0xc9cdd0, -0.16, -0.02, 0.045, Math.PI / 2, 0, 0], [new THREE.ConeGeometry(0.022, 0.045, 3).scale(1, 1, 0.4), 0xe23b2a, -0.16, 0.19, 0.062, Math.PI, 0, 0], ...[-0.42, 0.42].flatMap((a) => [-0.25, 0.25].map((b) => [C(0.014, 0.014, 0.03, 8), 0x3a4248, a, b, 0.04, Math.PI / 2, 0, 0]))], 0.42, 0.35));
  const d = new THREE.Group(), f = new THREE.Mesh(new THREE.CircleGeometry(0.17, 48), new THREE.MeshStandardMaterial({ map: kotuc(), roughness: 0.5, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0.02 })); f.position.z = 0.013; d.add(diel([[C(0.17, 0.17, 0.024, 40), 0x22262a, 0, 0, 0, Math.PI / 2, 0, 0], [C(0.058, 0.064, 0.07, 20), 0xc9cdd0, 0, 0, 0.045, Math.PI / 2, 0, 0], [X(0.016, 0.1, 0.02), 0x8a9298, 0, 0, 0.082]], 0.35, 0.5), f); d.position.set(-0.16, -0.02, 0.062); o.add(d);
  const h = new THREE.Group(); h.add(diel([[C(0.035, 0.035, 0.08, 14), 0xc9cdd0, 0, 0, 0.03, Math.PI / 2, 0, 0], ...[0, 1, 2].flatMap((i) => { const a = (i / 3) * 6.283; return [[C(0.012, 0.012, 0.15, 8), 0xc9cdd0, -Math.sin(a) * 0.075, Math.cos(a) * 0.075, 0.055, 0, 0, a], [new THREE.SphereGeometry(0.022, 10, 8), 0x22262a, -Math.sin(a) * 0.155, Math.cos(a) * 0.155, 0.055]]; })], 0.35, 0.5)); h.position.set(0.26, -0.05, 0.03); o.add(h);
  const L = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 9), new THREE.MeshStandardMaterial({ color: 0x501010, emissive: 0xff2a1a, emissiveIntensity: 1.1 })); m.position.set(0.18 + i * 0.075, 0.2, 0.042); o.add(m); return m; }), s = sign(0.34, 0.05, (k, W, Q) => { k.fillStyle = '#23292d'; k.fillRect(0, 0, W, Q); text(k, napis, W / 2, Q * 0.54, Q * 0.62, '#ffd35a', { b: 800, w: W * 0.92 }); }, 700); s.position.set(-0.16, 0.252, 0.04); o.add(s); return { o, d, h, L };
}
export const kombinacia = (n = 3) => { const L: number[] = []; while (L.length < n) { const v = Math.floor(Math.random() * N); if (L.every((q) => Math.min(Math.abs(q - v), N - Math.abs(q - v)) > 6) && v > 2 && v < N - 2) L.push(v); } return L; };
/** Minihra: nájdi sluchom tri čísla. `hluk` 0–1 prekrýva cvakanie, `zle` sa zavolá pri zlom potvrdení. */
export async function odomkni(m: Run, q: { x: number; y: number; z: number; yaw: number }, o: { cisla?: number[]; /** rýchlosť otáčania číselníka, čiarok za sekundu */ toci?: (v: number) => void; hluk?: () => number; zle?: () => void; najde?: (k: number) => void; napis?: string; d?: number } = {}) {
  const p = g.player, I = g.input, Z = zamok(o.napis), T = o.cisla ?? kombinacia(), nx = Math.sin(q.yaw), nz = Math.cos(q.yaw), lk = p.lock, vis = p.h.visible, old = p.cine, D = o.d ?? 0.78, off = postav(Z.o, q.x, q.z, q.yaw, q.y); let ziv = true, pos = 0, pos0 = 0, cil = 0, v = 0, hold = 0, last = 0, k = 0, sh = 0, blk = 0, t = 0, sm = 0, kl = 0;
  const koniec = () => { if (!ziv) return; ziv = false; off(); p.lock = lk; p.h.visible = vis; p.cine = old; m.bar('Sluch', -1); m.count('Kombinácia', null); }; m.clean(koniec); p.lock = true; p.h.visible = false;
  p.cine = (dt: number) => { const c = g.cam; sh = damp(sh, 0, 9, dt); const a = Math.sin(t * 0.7) * 0.02, b = Math.sin(t * 1.1) * 0.012; c.up.set(0, 1, 0); c.position.set(q.x + nx * D + nz * (a + 0.03), q.y + 0.1 + b + sh * 0.02, q.z + nz * D - nx * (a + 0.03)); c.lookAt(q.x + (Math.random() - 0.5) * sh * 0.02, q.y + 0.01 + (Math.random() - 0.5) * sh * 0.02, q.z); if (Math.abs(c.fov - 46) > 0.05) { c.fov = 46; c.updateProjectionMatrix(); } c.updateMatrixWorld(); };
  const ukaz = () => m.count('Kombinácia', T.map((n, i) => (i < k ? String(n) : i === k ? '?' : '–')).join(' · ')); ukaz(); g.hud.help('Otáčaj číselník [A] a [D] alebo myšou. Pri správnom čísle *zacvakne hlbšie* a lišta Sluch vyskočí. Potvrď ho [E].', '', 14);
  const vzd = (a: number, b: number) => { const d = Math.abs((((a - b) % N) + N) % N); return Math.min(d, N - d); };
  await m.until((dt) => {
    t += dt; blk -= dt; const free = !g.freeze && !g.hud.phoneOn, mx = free && blk <= 0 ? -I.moveX() : 0, x = Math.abs(mx) > 0.3 ? Math.sign(mx) : 0, [lx] = free ? I.look(dt) : [0];
    /* ťuknutie posunie číselník presne o jednu čiarku, podržanie ho roztočí */ if (x) { if (!hold) cil = Math.round(pos) + x; hold += dt; if (hold > 0.26) { v = damp(v, x * Math.min(17, 5 + (hold - 0.26) * 12), 14, dt); pos += v * dt; cil = x > 0 ? Math.ceil(pos - 0.1) : Math.floor(pos + 0.1); } else pos += (cil - pos) * Math.min(1, dt * 16); } else { hold = v = 0; if (blk <= 0 && Math.abs(lx) > 0.0005) { pos -= lx * 9; cil = Math.round(pos); } else pos += (cil - pos) * Math.min(1, dt * 14); }
    o.toci?.(dt > 0 ? Math.abs(pos - pos0) / dt : 0); pos0 = pos; const c = ((Math.round(pos) % N) + N) % N, z = vzd(c, T[k]), hl = clamp(o.hluk?.() ?? 0), near = clamp(1 - z / 5) ** 2; if (c !== last) { last = c; g.snd.play('cvak', p.pos.x, p.pos.z, (0.16 + near * 0.5) * (1 - hl * 0.7)); if (!z) { g.snd.play('trezor', p.pos.x, p.pos.z, 0.3 * (1 - hl * 0.6)); sh = 0.6; } }
    sm = damp(sm, near * (1 - hl * 0.55) + hl * 0.5 * Math.random(), 14, dt); m.bar('Sluch', clamp(sm)); Z.d.rotation.z = pos * U; kl = damp(kl, (k / 3) * 0.9, 4, dt); Z.h.rotation.z = kl;
    if (free && blk <= 0 && (I.hit('KeyE', 'P2', 'Enter') || I.click(0))) { if (z <= 0) { const M = Z.L[k].material as THREE.MeshStandardMaterial; M.color.set(0x105018); M.emissive.set(0x2aff4a); g.snd.ui('check'); g.snd.play('metal', p.pos.x, p.pos.z, 0.5); sh = 1; o.najde?.(k); k++; blk = 0.25; ukaz(); } else { blk = 0.7; sh = 1.6; g.snd.play('pisk', p.pos.x, p.pos.z, 0.8); o.zle?.(); g.hud.toast(z < 3 ? 'Tesne vedľa. Vráť sa o kúsok.' : 'Tu nič nezacvaklo. Počúvaj a skús inde.'); } }
    return k >= T.length;
  });
  g.snd.play('trezor', p.pos.x, p.pos.z, 1); let e = 0; await m.until((dt) => { e += dt; Z.h.rotation.z = 0.9 + e * 5; sh = 0.4; return e > 0.9; }); koniec();
}
