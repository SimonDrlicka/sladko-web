import * as THREE from 'three';
import { g } from '../game/ctx';
import { type Mission, type Run } from './core';
import { chat, conv, ots, scene, stand, wx } from './scene';
import { BOD } from './gal';
import { rekvizita, H } from './galset';
import { type Dobry, pesMisia } from './dobry';
import { type P2 } from './dvor';
import { na, YAW, type V3 } from './kolik';
import { motorest } from './sal8set';
import { kolikZblizka } from './sal10set';
import { DV, Ja, Zahrada } from './pesja';
import { vezmiPsa } from './sal'; import { Reci } from './vecjazda';
import { TCH } from '../ui/touch';
import { hypot2 } from '../core/util';

type Veta = [string, string];
/** Dvadsaťštyri metrov: pes ukradne späť pravé kolíky, obe strany postavia nájazd a sanitka preskočí medzeru, ktorú má nedostavaný obchvat. Motorest, oslava aj skok sú vymyslené a so skutočnou stavbou nemajú nič spoločné. */
const P = () => g.player;

/* ------------------------------------------------------------------ záhrada ------------------------------------------------------------------ */
/** čo si Rampa skúša na oslavu; každý riadok na jednom zastavení */
const RECI: Veta[][] = [
  [['rampa', 'Vážení stojaci! Dvadsať rokov stojíme spolu!'], ['krik1', 'Krásne, šéfe!'], ['rampa', 'Kríky netlieskajú! Kríky šumia!']],
  [['rampa', 'Dnes večer je starý most môj. Pódium, torta a nikto sa nepohne!']],
  [['rampa', 'Kompu som prenajal na ohňostroj. Nech si oddýchne aj rieka!']],
  [['rampa', 'A potom slávnostne ukrojím prvé auto z kolóny!']],
  [['rampa', 'A keby niekto potreboval na druhú stranu? Nech sa zaradí!']],
  [['rampa', 'Malinovka bude od piatej! Kto sa predbieha, ide na koniec!']],
  [['krik4', 'Šéfe, a kedy si môžeme sadnúť?'], ['rampa', 'Krík, čo sedí, je len tráva!']],
];
const CHVALA = ['Pozrite sa! Pes, a čaká. Z toho si berte príklad!', 'Ešte stále čaká. Ten to u mňa dotiahne ďaleko.', 'Toho psa zamestnám.'];

async function zahrada(m: Run, pes0?: Dobry) {
  const p = P(), d = p.h; let Z: Zahrada = null as any, J: Ja = null as any, pes: Dobry = pes0 as any; const rec = new Reci(m); rec.pauza = 1.2; rec.on = false; const krikni = (x: Veta[]) => rec.pridaj(x), hned = (x: Veta[]) => rec.hned(...x);
  await scene(m, () => {
    m.free(); g.hour = 16.8; wx('jasno'); g.peds.density = g.traffic.density = 0; const c = na(DV.s, DV.w); rekvizita(m, motorest(), ...na(177.5, -31), YAW, 0); pes = pesMisia(m, c[0], c[1], YAW); pes.obojok(true); Z = new Zahrada(m, pes); J = new Ja(Z, pes); Z.stoj = true; const a = Z.w(DV.HU + 1.95, DV.dz + 1.15); stand(a[0], a[1], ...Z.w(DV.HU, DV.dz)); d.set('cower'); const b = Z.w(...Z.doma); pes.poloz(b[0], b[1], Z.smer(-1, 0), 0);
  }, 0.6);
  const W = (u: number, v: number, y: number) => Z.w3(u, v, y), R = Z.R.h, vlez = () => { m.free(); g.peds.density = g.traffic.density = 0; d.set('cower'); Z.stoj = false; J.zapni(true); rec.on = true; };
  if (!m.retry) {
    Z.R.zmen(Z.smer(1, 0.1), 'idle'); await m.cut([
      { p: W(20.4, 5.8, 2.5), q: W(18.6, 5.2, 2.1), l: W(DV.HU, DV.dz - 0.6, 1.0), t: 4.4, fov: 48, say: [['dano', 'Zákaz vstupu. Aj vám.']] },
      { p: W(2.6, 3.0, 2.1), q: W(1.2, 2.6, 2.0), l: W(-8.4, 0.8, 1.6), t: 4.8, fov: 46, f: () => { R.set('rytier'); }, say: [['rampa', 'Dnes je skúška maskovania! Kto sa pohne, ten nemá večeru!']] },
      { p: W(-0.6, -5.0, 1.5), q: W(-1.0, -5.0, 1.45), l: W(-4.3, -5.3, 1.25), t: 3.6, fov: 42, say: [['krik3', 'Šéfe, mňa štípe komár.']] },
      { p: W(-6.2, 1.55, 1.85), q: W(-6.4, 1.5, 1.8), l: W(-8.2, 1.25, 1.66), t: 4, fov: 40, say: [['rampa', 'Kríky nemajú komáre! Kríky majú vtáky!']] },
      { p: W(8.4, -6.4, 1.35), q: W(7.4, -7.0, 1.0), l: W(5.2, -8.8, 0.62), t: 4.6, fov: 40, say: [['dano', 'On si naše kolíky dal k paradajkám!']] },
      { p: W(DV.HU + 3.4, 2.7, 1.0), q: W(DV.HU + 3.2, 2.9, 0.95), l: W(DV.HU + 1.6, 4.75, 0.62), t: 8, fov: 46, f: () => { pes.pozri = { x: p.pos.x, y: 0.9, z: p.pos.z }; }, say: [['dano', 'Rozhryzni uzly a kolíky dotiahni sem.'], ['dano', 'Keď sa pozrie, sadni si. Kto čaká, toho má rád.']] },
    ], { keep: true }); pes.pozri = null;
  }
  Z.R.reset(1); R.set('idle'); vlez(); m.obj('Pes odnesie k diere *tri zväzky* kolíkov'); m.count('Zväzky', '0 z 3'); g.hud.help(TCH ? 'Páčkou vedieš psa. *[ZUBY]* podrž pri uzle. *[SADNI]* podrž, keď sa Rampa pozerá. *[NOS]* ukáže cestu, *[HAF]* Rampu odláka.' : '*[W] [A] [S] [D]* vedú psa, *[Shift]* beží. *[E]* podrž pri uzle. *[medzerník]* podrž, keď sa Rampa pozerá. *[Q]* nos ukáže cestu, *[F]* štek Rampu odláka.', '', 20);
  /* Rampova skúška reči a čo na to kríky */ let ri = 0, tich = 3, chv = 0, pada = 0, lezi: number[] = [], pol = false, bn = 0; m.on('tick', (dt: number) => { if (!J.on || g.freeze) return; tich -= dt; const S = Z.R; if (S.stav !== 'obch' || S.pod > 0.1 || Z.unik || rec.hovori) return; if (lezi.length) { const i = lezi[0], A = Z.Z[i]; if (hypot2(R.x - Z.w(A.u, A.v)[0], R.z - Z.w(A.u, A.v)[1]) < 5.2 && tich < 0) { lezi.shift(); tich = 6; if (pada++ === 0) hned([['rampa', 'Prečo mi ležia paradajky?'], ['krik2', 'Unavili sa, šéfe. Zo státia.']]); else if (pada === 2) hned([['rampa', 'Aj tieto? Vstávať! U mňa sa stojí!']]); return; } } if (tich < 0 && R.v < 0.05) { tich = 7.5; const L = RECI[ri++ % RECI.length]; if (ri <= RECI.length) krikni(L); } });
  Z.onPad = (i) => { lezi.push(i); if (!pol) { pol = true; g.hud.toast('Zväzok leží pri záhone. *Chyť ho do zubov* a ťahaj k diere.'); } }; Z.onChval = () => { if (chv < CHVALA.length) { tich = 5; hned([['rampa', CHVALA[chv++]]]); } }; Z.onRada = () => { tich = 7; hned([['rampa', 'Sedem, osem. Včera ich bolo sedem. Rad rastie, výborne!']]); };
  J.onBonk = () => { if (++bn === 1) hned([['dano', 'Nakloň hlavu! Nabok!']]); if (bn < 3) g.hud.toast(TCH ? 'Kolíky neprejdú naprieč. Podrž *[ZUBY]* a choď do diery.' : 'Kolíky neprejdú naprieč. Podrž *[E]* a choď do diery.'); }; Z.onChyt = () => { Z.vratZvazok(); }; Z.onVon = () => { pes.rob = 'nic'; pes.mod = 'stoj'; const b = Z.w(...Z.doma); pes.poloz(b[0], b[1], Z.smer(-1, 0), 0); J.yaw = pes.yaw; if (Z.chytili >= 3) m.abort('Dobrého vyhodili tri razy. Rampa zapchal dieru trpaslíkom.'); else hned([Z.chytili === 1 ? ['dano', 'Nič si z toho nerob. Aj mňa odtiaľto vyhodili.'] : ['dano', 'Keď sa pozrie, sadni si. Kto čaká, toho má rád.']]); };
  Z.onZvazok = (n) => { m.count('Zväzky', `${n} z 3`); g.snd.ui('check'); hned([n === 1 ? ['dano', 'Prvý zväzok! Takto rýchlo na tej stavbe ešte nikto nerobil.'] : n === 2 ? ['dano', 'Druhý! Ešte jeden a máš u mňa rezeň.'] : ['dano', 'Tretí! Poď von, rátame.']]); };
  await m.until(() => Z.von >= 3); await m.wait(1.2); rec.on = false; rec.zmaz(); await rec.ticho(); J.zapni(false); Z.stoj = true; m.count('Zväzky', null); m.obj('');
  /* rátanie za plotom a kto má posledný kolík */ const zk: V3 = [0, 0, 0], zl: V3 = [0, 0, 1], a = Z.w(DV.HU + 2.2, DV.dz + 0.3), b = Z.w(DV.HU + 1.5, DV.dz + 1.3); await m.cut([
    { p: W(DV.HU + 4.4, 5.6, 1.5), q: W(DV.HU + 4.0, 5.2, 1.4), l: W(DV.HU + 1.2, 2.9, 0.4), t: 6, fov: 44, f: () => { p.warp(a[0], a[1], Z.smer(-0.8, -1)); d.set('work'); pes.poloz(b[0], b[1], Z.smer(-0.6, -1), 0); pes.mod = 'sed'; }, say: [['dano', 'Dvadsaťjeden, dvadsaťdva, dvadsaťtri. Jeden chýba.']] },
    { p: W(-8.6, 3.4, 1.75), q: W(-9.1, 3.1, 1.75), l: W(-11.6, 0.6, 1.5), t: 5, fov: 42, f: () => { const q = Z.w(-11.7, 0.7); R.x = q[0]; R.z = q[1]; R.v = 0; R.yaw = Z.smer(1, 0.7); R.set('rytier'); }, say: [['rampa', 'Nakladať tortu! O šiestej stojíme všetci na moste!']] },
    { p: zk, q: zk, l: zl, t: 3.8, fov: 30, f: () => { const v = Z.zv24.getObjectByName('24')!.getWorldPosition(new THREE.Vector3()), a = R.yaw + 0.25; zl.splice(0, 3, v.x, v.y - 0.03, v.z); zk.splice(0, 3, v.x + Math.sin(a) * 1.05, v.y + 0.12, v.z + Math.cos(a) * 1.05); }, say: [['dano', 'Dvadsiaty štvrtý. Má ho v ruke.']] },
  ], { keep: true });
  return { Z, pes };
}

const skok: Mission = { id: 'skok', name: 'Dvadsaťštyri metrov', sub: 'Stojíme pri sebe', ico: 'D', npc: 'olivia', req: ['povest'], rew: 1000, run: async (m) => {
  const p = P(), d = p.h, hu = g.traffic.density, pe = g.peds.density; m.clean(() => { g.traffic.density = hu; g.peds.density = pe; }); if (!m.retry) BOD.skok = 0; const B0 = BOD.skok ?? 0; let pes: Dobry = null as any;
  if (B0 < 1) {
    if (!m.retry) {
      const [ox, oz] = [g.peds.get('olivia')!.x, g.peds.get('olivia')!.z]; await scene(m, () => { if (g.hour < 9 || g.hour > 16.5) g.hour = 15.8; wx('jasno'); stand(ox + 2.1, oz + 0.7, ox, oz); pes = pesMisia(m, ox + 1.5, oz + 2.0, Math.atan2(-1, -1.2)); pes.obojok(true); pes.mod = 'sed'; });
      const ol = g.peds.get('olivia')!; await conv(m, [['olivia', 'Premerala som to znova. Stále chýba dvadsaťštyri metrov.'], ['dano', 'Tak ich dostavajme.'], ['olivia', 'Nemám podľa čoho. Kolíky v poli sú falošné. Dvadsaťštyri pravých niekto odniesol.'], ['dano', 'A ako sa spozná pravý?'], ['olivia', 'Má na hlave moju pečiatku. A vonia ako moja taška.']], { keep: true });
      const kz = kolikZblizka(), [kx, kk] = [ox + 1.0, oz + 1.55]; rekvizita(m, kz, kx, kk, 0.6); await m.cut([{ p: [kx + 0.24, 0.98, kk + 0.34], q: [kx + 0.2, 0.93, kk + 0.28], l: [kx, 0.63, kk], t: 3.4, fov: 34, f: () => { pes.poloz(kx + 0.1, kk + 0.62, Math.atan2(-0.1, -0.62)); pes.mod = 'cuch'; pes.rad = 3; g.snd.play('cuch', kx, kk, 1); } }, { ...ots(d, ol, 1, 4, 40), say: [['dano', 'Dobrý, privoňaj. Teraz si na rade ty.']] }, { p: [kx + 2.4, 0.9, kk + 3.0], q: [kx + 2.2, 0.95, kk + 2.6], l: [kx + 3.5, 0.6, kk - 3], m: [kx + 12, 1.2, kk - 9], t: 4.6, fov: 50, f: () => { pes.ukaz('!', 1); pes.daj([{ stek: 1 }, { p: [kx + 30, kk - 18], v: 7.6 }]); }, say: [['olivia', 'Beží rovno k motorestu.']] }], { keep: true });
    }
    await zahrada(m, pes); BOD.skok = 1;
  }
  await m.fade(1, 0.5); vezmiPsa(true); m.free(); const z = na(20, 6) as P2; stand(z[0], z[1]); await m.wait(0.2); void g.hud.fade(0, 0.7); void (0 as unknown as V3); void THREE; void chat; void H;
} };

export const SAL10 = [skok];
