import { g } from '../game/ctx';
/** Dotykové ovládanie: páčka vľavo, rozhľad ťahom vpravo. Tlačidlá sa menia podľa toho, či ideš pešo, autom alebo letíš. */
export const TCH = matchMedia('(pointer:coarse)').matches;

const SAY: [RegExp, string][] = [
  [/\*\[W\]\* ide dopredu, \*\[medzerník\]\* skočí cez medzeru/, 'Ľavou páčkou ideš dopredu, *[SKOK]* skočí cez medzeru'],
  [/\*\[W\]\* beží, \*\[Shift\]\* pridá, \*\[medzerník\]\* preskočí medzeru/, 'Ľavou páčkou bežíš, za jej okrajom rýchlejšie, *[SKOK]* preskočí medzeru'],
  [/\*\[W\]\* vesluje, \*\[A\]\* a \*\[D\]\* zatáčajú, \*\[S\]\* brzdí/, '*[PLYN]* vesluje, páčkou do strán zatáčaš, *[BRZDA]* brzdí'],
  [/Udieraj \*ľavým tlačidlom myši\*/, 'Udieraj tlačidlom *[ÚDER]*'],
  [/\[W\] \[A\] \[S\] \[D\] chôdza, myš = kamera\. \[Shift\] beh/, 'Ľavá páčka chôdza, za jej okraj beh. Ťahom po pravej strane otáčaš kameru'],
  [/Jazdí sa na \[W\] \[S\], zatáča na \[A\] \[D\], ručná je \[medzerník\]/, 'Jazdí sa na [PLYN] a [BRZDA], zatáča ľavou páčkou, ručná je [RUČNÁ]'],
  [/\[V\] prepne do Gúgl Strít Vjú/, 'v telefóne je aj Gúgl Strít Vjú'],
  [/Klávesom \[V\] uvidíš/, 'Cez Strít Vjú v telefóne uvidíš'],
  [/Zbrane: \[1\] až \[4\] alebo koliesko myši\. Udrieť: \[ľavé tlačidlo\]/, 'Zbraň vymeníš tlačidlom [ZBRAŇ], udrieš tlačidlom [ÚDER]'],
  [/hoď petardu \[3\]/, 'hoď petardu ([ZBRAŇ] a [ÚDER])'],
  [/pravé tlačidlo myši mieri, ľavé strieľa/, '[MIERIŤ] mieri, [ÚDER] strieľa'],
  [/\[Alt\] = pomalá chôdza/, 'jemná páčka = pomalá chôdza'],
  [/\[A\] \[D\] zatáčať/, 'páčka zatáčať'],
  [/\[medzerník\] alebo myš hore = stúpať, \[Shift\] = klesať/, '[STÚPAŤ] a [KLESAŤ] alebo ťah prstom vpravo'],
  [/Plyn drž na \[W\]/, 'Drž [PLYN]'],
  [/potiahni \[medzerník\] alebo myš hore/, 'drž [STÚPAŤ]'],
  [/povoľ \[Shift\]/, 'povoľ [KLESAŤ]'],
  [/V zákrute drž \[medzerník\]/, 'V zákrute drž [STÚPAŤ]'],
  [/ \[V\] máš zadarmo/, ' máš zadarmo'],
  [/\[W\] \[A\] \[S\] \[D\] let, myš = (smer a pohľad|pohľad), \[medzerník\] hore, \[Shift\] dolu/, 'Páčkou letíš, ťahom vpravo otáčaš $1, [STÚPAŤ] hore, [KLESAŤ] dolu'],
  [/ alebo klik odfotí/, ' odfotí'],
  [/Mier myšou, \*ľavé tlačidlo\* alebo \[E\] strieka/, 'Mier ťahom vpravo, *[E]* strieka'],
  [/\*Pravé tlačidlo\* mieri, \*ľavé\* strieľa/, '[MIERIŤ] mieri, [ÚDER] strieľa'],
  [/\[E\] alebo ľavé tlačidlo/, '[E]'],
  [/Otáčaj číselník \[A\] a \[D\] alebo myšou/, 'Otáčaj číselník páčkou alebo ťahom vpravo'],
  [/\[A\] \[D\] zatáčaš, \[W\] rýchlejšie, \[S\] brzdi pätami/, 'Páčkou zatáčaš, hore zrýchliš, dole brzdíš pätami'],
  [/\[W\] rýchlejšie, \[S\] brzdi pätami/, 'Páčka hore rýchlejšie, páčka dole brzdi pätami'],
  [/klik alebo \[E\]/, '[E]'],
  [/Klávesa \[\d\]\./, 'Je v telefóne vo vreckách.'],
  [/, klávesa \d/, ''],
  [/Zješ ho klávesom 5\./, 'Zješ ho cez vrecká v telefóne.'],
  [/zješ ho klávesom \[5\]/, 'zješ ho cez vrecká v telefóne'],
  [/drž \*ľavé tlačidlo\* alebo \[X\], mieriš kamerou/, 'drž [VODA], mieriš ťahom vpravo'],
  [/\[G\] siréna/, '[SIRÉNA] zapne maják'],
  [/Drž \[X\] alebo \*ľavé tlačidlo\*/, 'Drž [VODA]'],
  [/ \[B\] = pohľad dozadu\./, ''],
  [/myšou sa rozhliadneš/, 'ťahom vpravo sa rozhliadneš'],
  [/klávesom \[E\]/, 'tlačidlom [E]'],
  /* Sereď */
  [/Beží sa so \*\[Shift\]\*/, 'Beží sa páčkou za okraj'],
  [/so \*\[Shift\]\*, za úkrytom/, 'páčkou za okraj, za úkrytom'],
  [/\*Úder\* ľavým tlačidlom, dá sa aj hádzať/, 'Bije sa tlačidlom *[ÚDER]*, dá sa aj hádzať'],
  [/\*\[X\]\* je tichá chôdza/, 'Jemná páčka je tichá chôdza'],
  [/\*\[A\]\* a \*\[D\]\* drží kaďu rovno\. \*\[S\]\* sa skrčí/, 'Páčkou do strán držíš kaďu rovno, páčkou dole sa skrčíš'],
  [/Obyčajný balík \*\[A\]\* doľava, balík s pečiatkou \*NECHCEM\* \*\[D\]\* doprava/, 'Obyčajný balík posuň páčkou doľava, balík s pečiatkou *NECHCEM* doprava'],
  [/Miešaj: striedaj \*\[A\]\* a \*\[D\]\*/, 'Miešaj: kývaj *páčkou* doľava a doprava'],
  [/\*\[A\]\* uberá, \*\[D\]\* pridáva/, 'páčka vľavo uberá, vpravo pridáva'],
  [/\[A\] \[D\] kormidluješ, \[W\] pridáš, \[S\] brzdíš/, 'Páčkou do strán kormidluješ, hore pridáš, dole brzdíš'],
  [/\*\[H\]\* trúbi/, '*[TRÚB]* trúbi'],
  [/Striedaj \*\[W\]\* a \*\[S\]\*: ťahaj páku vždy na opačnú stranu\. \*\[A\]\* a \*\[D\]\* prehodia koľaj/, 'Kývaj *páčkou* hore a dole, ťahaj páku vždy na opačnú stranu. Páčkou do strán prehodíš koľaj'],
  [/ \*\[G\]\* vypína sirénu\./, ''],
  /* Senec */
  [/\*\[X\]\* ponor, \*\[Medzerník\]\* hore, \*\[Shift\]\* kraul/, '*[PONOR]* dolu, *[HORE]* na hladinu, *[KRAUL]* rýchlejšie'],
  [/\*\[X\]\* klesá, \*\[Medzerník\]\* stúpa, \*\[Shift\]\* zrýchli/, '*[PONOR]* klesá, *[HORE]* stúpa, *[KRAUL]* zrýchli'],
  [/([Dd])rž \*\[X\]\*/, '$1rž *[PONOR]*'],
  [/\*\[W\] \[S\]\* plyn, \*\[A\] \[D\]\* kormidlo, \*\[Shift\]\* turbo/, '*[PLYN]* a *[BRZDA]*, páčkou kormidluješ, *[TURBO]* zrýchli'],
  [/držíš klávesom \*\[Shift\]\*/, 'držíš tlačidlom *[TURBO]*'],
  [/\*\[W\] \[S\]\* plyn a brzda, \*\[H\]\* píšťala/, '*[PLYN]* a *[BRZDA]*, *[TRÚB]* píšťala'],
  [/Šliap \*\[W\]\*, zatáčaj \[A\] a \[D\]/, 'Šliap *[PLYN]*, zatáčaj páčkou'],
  [/\[Shift\] = šliapať naplno/, '[TURBO] = šliapať naplno'], [/Šliapať naplno \*\[Shift\]\*/, 'Šliapať naplno *[TURBO]*'],
  [/\[Shift\] = turbo/, '[TURBO] zrýchli'],
  [/\[Alt\] = tichá chôdza/, 'jemná páčka = tichá chôdza'], [/S \*\[Alt\]\* v brnení nerinčíš/, 'Jemnou páčkou v brnení nerinčíš'],
  [/\*\[A\] \[D\]\* otáčky/, 'Páčka do strán mení otáčky'], [/rž \*\[D\]\*/, 'rž páčku *vpravo*'],
  [/Vyrovnávaj \*\[A\]\* doľava a \*\[D\]\* doprava/, 'Vyrovnávaj *páčkou* doľava a doprava'],
  [/lezieš \*\[W\]\*/, 'lezieš *páčkou hore*'], [/lez z podstavca \*\[W\]\*/, 'lez z podstavca *páčkou hore*'],
  [/Pruh meníš \[A\] a \[D\]/, 'Pruh meníš páčkou do strán'], [/\[A\] \[D\] mení \*pruh\*/, 'Páčka do strán mení *pruh*'], [/\[A\] \[D\] mení pruh, \[W\] zrýchli/, 'Páčka do strán mení pruh, hore zrýchli'],
  [/\[A\] a \[D\] ťa vynesú \*na stenu\*\. Drž sa bločkov\. \[W\] zrýchli, \[S\] brzdí/, 'Páčka do strán ťa vynesie *na stenu*. Drž sa bločkov. Páčkou hore zrýchliš, dole brzdíš'],
  [/\[A\] \[D\] ťa vynesú na stenu, \[W\] zrýchli/, 'Páčka do strán ťa vynesie na stenu, hore zrýchli'],
  [/Rozbehni sa s \[Shift\]\. Vo vzduchu ťa \*\[A\]\* a \*\[D\]\* roztočia/, 'Rozbehni sa s [TURBO]. Vo vzduchu ťa roztočí *páčka*'],
  [/Mier \*myšou\*, strieľaj \*ľavým tlačidlom\* alebo \[E\]/, 'Mier *ťahom vpravo*, strieľaj tlačidlom *[ÚDER]*'],
  [/Podrž \*\[Q\]\* a vyber povel, krátke \*\[Q\]\* ho zavolá/, 'Povely sú pod tlačidlom *[PES]*, medzi nimi aj *[K NOHE]*'],
];
const NAME: Record<string, string> = { W: 'PLYN', S: 'BRZDA', medzerník: 'SKOK', T: 'TEL', M: 'MAPA', R: 'E', Shift: 'NITRO', Esc: 'II' };
/** klávesy v textoch prepíše na názvy dotykových tlačidiel */
export const tk = (s: string) => { if (!TCH) return s; for (const [a, b] of SAY) s = s.replace(a, b); /* [X] je podľa misie krytie za noviny alebo čupnutie */ if ((g as any).kryt || (g as any).strecha) s = s.replace(/\[X\]/g, (g as any).kryt === 'kryt' ? '[NOVINY]' : '[ČUPNI]'); return s.replace(/\[([^\]]{1,9})\]/g, (m, k) => (NAME[k] ? `[${NAME[k]}]` : m)); };

export const KEYS_T = `<table><tr><td>ľavá páčka</td><td>chôdza a volant, za okraj páčky beh</td></tr><tr><td>ťah vpravo</td><td>kamera</td></tr><tr><td>[PLYN] [BRZDA] [RUČNÁ]</td><td>jazda</td></tr><tr><td>[F]</td><td>nastúpiť / vystúpiť</td></tr><tr><td>[E]</td><td>rozhovor, obchod, misia. V prevrátenom aute podržať, v misii aj v zaseknutom</td></tr><tr><td>[PONOR] [HORE] [KRAUL]</td><td>plávanie a potápanie, vo vode aj na člne [TURBO]</td></tr><tr><td>[SIRÉNA] [VODA]</td><td>hasičské auto, mieri sa ťahom vpravo</td></tr><tr><td>[SKOK]</td><td>skok, pri plote ho preskočíš</td></tr><tr><td>[ÚDER] [ZBRAŇ] [MIERIŤ]</td><td>úder / hod / streľba, výmena zbrane, mierenie Repometom</td></tr><tr><td>[MAPA]</td><td>ťuknutie nastaví trasu, dvoma prstami priblížiš</td></tr><tr><td>[TEL]</td><td>telefón: úlohy, auto, taxi, vrecká, Strít Vjú, rádio, uloženie</td></tr><tr><td>[II]</td><td>pauza</td></tr></table><p>Na šírku sa hrá lepšie. Celú obrazovku zapneš v nastaveniach, ak ju prehliadač dovolí.</p>`;

type Btn = [string, string];
const SYS: Btn[] = [['MAPA', 'KeyM'], ['TEL', 'KeyT'], ['II', 'KeyP']], top = (a: Btn, d: Btn, e: Btn, f: Btn): Btn[] => [a, ['F', 'KeyF'], ['E', 'KeyE'], d, e, f, ...SYS];
const SET: Record<string, Btn[]> = {
  foot: top(['ZBRAŇ', 'next'], ['MIERIŤ', 'aim'], ['SKOK', 'Space'], ['ÚDER', 'hit']),
  car: top(['PLYN', 'gas'], ['BRZDA', 'brk'], ['RUČNÁ', 'Space'], ['TRÚB', 'KeyH']),
  nitro: top(['PLYN', 'gas'], ['BRZDA', 'brk'], ['RUČNÁ', 'Space'], ['NITRO', 'ShiftLeft']),
  voda: top(['PLYN', 'gas'], ['BRZDA', 'brk'], ['SIRÉNA', 'KeyG'], ['VODA', 'KeyX']),
  fly: top(['PLYN', 'gas'], ['BRZDA', 'brk'], ['STÚPAŤ', 'Space'], ['KLESAŤ', 'ShiftLeft']),
  plav: top(['PONOR', 'KeyX'], ['', ''], ['KRAUL', 'ShiftLeft'], ['HORE', 'Space']),
  lod: top(['PLYN', 'gas'], ['BRZDA', 'brk'], ['TRÚB', 'KeyH'], ['TURBO', 'ShiftLeft']),
  /** pri sledovaní */ kryt: top(['NOVINY', 'KeyX'], ['', ''], ['SKOK', 'Space'], ['ÚDER', 'hit']),
  /** archeologická sonda a lebka na stole */ sonda: [['ŠTETEC', 'KeyE'], ['ŠPACHTĽA', 'Space'], ['', ''], ['', ''], ['', ''], ['', ''], ...SYS], lupa: [['UKÁŽ', 'KeyE'], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ...SYS],
  /** tieňové divadlo */ tiene: [['SKOK', 'Space'], ['ŠTEK', 'KeyE'], ['', ''], ['', ''], ['', ''], ['', ''], ...SYS],
  /** na kosačke */ kosacka: [['HVIZD', 'KeyE'], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ...SYS],
  /** na kompe */ kompa: [['HOTOVO', 'KeyE'], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ...SYS],
  /** v strede kruhového objazdu */ regul: [['VĽAVO', 'KeyA'], ['PUSŤ', 'KeyW'], ['VPRAVO', 'KeyD'], ['VON', 'KeyE'], ['', ''], ['', ''], ...SYS],
  /** pri teodolite */ kol: [['VĽAVO', 'KeyA'], ['VPRAVO', 'KeyD'], ['BÚCHAJ', 'KeyE'], ['', ''], ['', ''], ['', ''], ...SYS],
  /** pri ďalekohľade pani Kukátkovej */ dal: [['', ''], ['', ''], ['', ''], ['', ''], ['BLIŽŠIE', 'Space'], ['ZAVOLAJ', 'KeyE'], ...SYS],
  /** ručná brzda výťahu a ovievanie polievky */ vytah: [['', ''], ['', ''], ['BRZDA', 'KeyE'], ['', ''], ['', ''], ['', ''], ...SYS], vej: [['VĽAVO', 'KeyA'], ['VPRAVO', 'KeyD'], ['', ''], ['', ''], ['', ''], ['', ''], ...SYS],
  /** živý šach: ťuká sa priamo na dosku */ sach: [['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['PORAĎ', 'KeyH'], ...SYS],
  /** úloha pri Ondrejovom stolíku */ uloha: [['', ''], ['VSTAŤ', 'KeyF'], ['', ''], ['', ''], ['', ''], ['PORAĎ', 'KeyH'], ...SYS],
  /** páky žeriava */ zeriav: [['DOLU', 'KeyE'], ['HORE', 'Space'], ['', ''], ['', ''], ['', ''], ['', ''], ...SYS],
  /** hráč je pes */ psik: [['ZUBY', 'KeyE'], ['SADNI', 'Space'], ['HAF', 'KeyF'], ['NOS', 'KeyQ'], ['', ''], ['', ''], ...SYS],
  /** povely pre psa */ pes: [['HĽADAJ', 'pes0'], ['K NOHE', 'pes9'], ['E', 'KeyE'], ['PRINES', 'pes1'], ['ŠTEKAJ', 'pes2'], ['PODLEZ', 'pes3'], ...SYS],
  /** na streche vlaku a pri zakrádaní */ strecha: top(['ČUPNI', 'KeyX'], ['', ''], ['SKOK', 'Space'], ['ÚDER', 'hit']),
};
const key = (t: string, code: string) => dispatchEvent(new KeyboardEvent(t, { code }));
function press(a: string) { const I = g.input as any, T = I.touch; if (a === 'gas') T.gas = 1; else if (a === 'brk') T.brk = 1; else if (a === 'hit') { I.btn |= 1; I.bHit |= 1; } else if (a === 'aim') I.btn ^= 4; else if (a === 'next') g.player.next(1); else if (a === 'pes') (g as any).pes?.dotyk(); else if (a.startsWith('pes')) (g as any).pes?.povel(+a[3]); else key('keydown', a); }
function release(a: string) { const I = g.input, T = I.touch; if (a === 'gas') T.gas = 0; else if (a === 'brk') T.brk = 0; else if (a === 'hit') I.btn &= ~1; else if (a !== 'aim' && a !== 'next' && !a.startsWith('pes')) key('keyup', a); }

export function touchUi() {
  if (!TCH || document.getElementById('touch')) return;
  document.body.classList.add('tch');
  const d = document.createElement('div'), T = g.input.touch; T.on = true; d.id = 'touch';
  d.innerHTML = `<div class="lk"></div><div class="j"><i></i></div><div class="b">${SET.foot.map(() => '<button></button>').join('')}</div>`;
  document.getElementById('ui')!.append(d);
  // páčka
  const j = d.querySelector('.j') as HTMLElement, k = j.querySelector('i') as HTMLElement;
  const mv = (e: PointerEvent) => { const r = j.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 2 - 1, y = ((e.clientY - r.top) / r.height) * 2 - 1, l = Math.hypot(x, y), m = Math.max(1, l); T.x = x / m; T.y = -y / m; T.run = l > 1.3; j.classList.toggle('run', T.run); k.style.transform = `translate(${(x / m) * 90}%,${(y / m) * 90}%)`; };
  const stop = () => { T.x = T.y = 0; T.run = false; j.classList.remove('run'); k.style.transform = ''; };
  j.onpointerdown = (e) => { j.setPointerCapture(e.pointerId); mv(e); }; j.onpointermove = (e) => { if (j.hasPointerCapture(e.pointerId)) mv(e); }; j.onpointerup = j.onpointercancel = j.onlostpointercapture = stop;
  // rozhľad: posun rátame sami, movementX na telefónoch chýba alebo má inú mierku
  const lk = d.querySelector('.lk') as HTMLElement; let lx = 0, ly = 0, tx = 0, ty = 0, tt = 0;
  const film = document.getElementById('bars2')!; lk.onpointerdown = (e) => { lk.setPointerCapture(e.pointerId); lx = tx = e.clientX; ly = ty = e.clientY; tt = performance.now(); T.drz = !film.classList.contains('hide'); if (T.drz) g.input.fake('Enter'); /* v scéne ťuknutie = ďalej */ }; lk.onpointercancel = lk.onlostpointercapture = () => { T.drz = false; }; lk.onpointerup = (e) => { T.drz = false; if (performance.now() - tt < 380 && Math.hypot(e.clientX - tx, e.clientY - ty) < 14) T.tuk = { x: e.clientX, y: e.clientY }; };
  lk.onpointermove = (e) => { if (!lk.hasPointerCapture(e.pointerId)) return; T.lx += (e.clientX - lx) * 1.1; T.ly += (e.clientY - ly) * 1.1; lx = e.clientX; ly = e.clientY; };
  // tlačidlá
  const B = [...d.querySelectorAll('button')], act: string[] = [], held = new Map<HTMLElement, string>();
  B.forEach((b, i) => { b.onpointerdown = (e) => { e.preventDefault(); held.set(b, act[i]); press(act[i]); }; b.onpointerup = b.onpointercancel = b.onpointerleave = b.onlostpointercapture = () => { const a = held.get(b); if (a) { held.delete(b); release(a); } }; });
  let was = ''; const label = () => {
    const p = g.player; if (!p) return; const W = p.weapon === 3, m = T.fly ? 'fly' : (g as any).strecha?.stav && (g as any).strecha.stav !== 'von' ? 'strecha' : p.lod ? 'lod' : p.jaz ? 'plav' : p.car && !p.seat ? (p.car.s.id === 'hasic' ? 'voda' : g.save?.flags?.nitro && !p.car.s.body && !(g as any).bezNitra ? 'nitro' : 'car') : ((g as any).kryt ?? ((g as any).pes?.dot && (g as any).pes.tu ? 'pes' : 'foot')), pe = m === 'foot' && !W && !!(g as any).pes?.tu, n = m + pe + p.weapon + (g.input.btn & 4) + Object.values(p.has).join() + p.inv.petardy; if (n === was) return; was = n;
    SET[m].forEach(([t, a], i) => { if (pe && a === 'aim') { t = 'PES'; a = 'pes'; } act[i] = a; B[i].textContent = t; B[i].classList.toggle('no', !a || (a === 'aim' && !W) || (a === 'next' && !p.weapon && !Object.values(p.has).some(Boolean) && !p.inv.petardy)); B[i].classList.toggle('on', a === 'aim' && !!(g.input.btn & 4)); }); if ((m !== 'foot' || !W) && g.input.btn & 4) g.input.btn &= ~4;
  }; label(); setInterval(label, 120);
  // výzva „[E] …“ sa dá aj ťuknúť
  const c = document.getElementById('act')!; c.onclick = () => { const a = c.querySelector('.k')?.textContent === 'F' ? 'KeyF' : 'KeyE'; key('keydown', a); setTimeout(() => key('keyup', a), 80); };
}
