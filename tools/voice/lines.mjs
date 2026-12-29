// Vytiahne z kódu všetky repliky a kto ich hovorí. Text sa nikam neprepisuje ručne: keď sa zmení v misii, zmení sa aj tu.
import fs from 'node:fs';
import { parseAst } from 'rolldown/parseAst';
import { speaker, STREET, vkey } from '../../src/audio/vkey.ts';

const root = new URL('../../', import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const NAMES = new Set(['semafor', 'crepova', 'kedysi', 'dano', 'irma', 'zoli', 'betonik', 'rudo', 'cmelo', 'titulko', 'gugl', 'plavcik', 'lujza', 'fero', 'pista', 'vaha', 'risko', 'plavec', 'Irma', 'Babka Irma', 'Zoli', 'Betónik', 'Rudo', 'Čmelo', 'Lujza', 'Plavec', 'Fero', 'Pišta', 'Riško', /* Košúty */ 'etela', 'bozka', 'dodo', 'grof', 'zavora', 'mytnik', 'straznik', 'Etela', 'Božka', 'Dodo', 'Gróf', 'Závora', 'Mýtnik', 'Strážnik', /* Galanta a Gáň */ 'aranka', 'vendo', 'vonavka', 'technik1', 'technik2', 'milos', 'duri', 'pani', 'nika', 'strazca', 'bankarka', 'predajca', 'paragraf', 'kapelnik', 'vilma', 'bohus', 'klapka', 'lola', 'tono', 'blesk', 'zenich', 'nevesta', 'svokor', 'matrika', 'kameraman', 'Teta Aranka', 'Aranka', 'Vendo', 'Vendo Šachta', 'Režisér Klapka', 'Nika', 'Ďuri Kufrík', 'Riaditeľ Vôňavka', 'Nadporučík Paragraf', 'Strážnik banky', 'Dodo Hadica', 'Pán Bohuš', 'Technik', 'Dispečer', 'Estebán', 'Rozália', 'Výťah', 'Pani zo zastávky', 'Pani s dáždnikom', 'Pán so psom', 'Babka s taškou', 'Hlas z balkóna', 'Hlas z okna', 'Hlas zo skrine', 'Klientka', 'Klient', 'Diváčka', 'Teta z tretieho kolena', /* Sereď */ 'medulka', 'gramo', 'nikel', 'janko', 'marienka', 'cista', 'siska', 'lupen', 'vaso', 'Medulka', 'Teta Medulka', 'Ing. Vratko Nikel', 'Janko', 'Marienka', 'PhDr. Čistá', 'Šiška', 'Lupeň', 'Kapitán Vašo', 'Kubko', 'Kurič', 'Lodník', 'Vedúci smeny', 'Stály dozor', 'Vodič SPÄŤPOŠLI', 'Perníkový panáčik', 'Hlas z reproduktora', 'Hlas z haldy', 'Hlas zo schodov', 'Suseda z druhého', 'Pani s taškou', 'Pán v obleku', 'Študentka', 'Rybár', 'Otec troch detí', 'Babka v treťom rade', 'Pani učiteľka', 'Pán s bicyklom', /* Senec */ 'avivaz', 'sona', 'palo', 'kukurica', 'blockova', 'berta', 'bubon', 'vrtula', 'nulicka', 'zehlicka', 'kolik', 'klucik', 'Ing. Pena', 'Kolík', 'Papagáj', 'Mobil', 'Dedo Vincko', 'Vnučka', 'Turista', 'Turistka', 'Dovolenkár', 'Dovolenkárka', 'Pán s uterákom', 'Pani s kolesom', 'Pokladníčka', 'Mama pri bazéne', 'Práč Laco', 'Práč Emil', 'Práčka Vierka', 'Miško Plutva', 'Zuzka Vlnka', 'Zachránený', 'Zachránená', 'Vrtuľa', /* gymnázium */ 'prezuvkova', 'kriedova', 'klara', 'protein', 'peto', 'zuza', 'filip', 'sara', 'miso', 'georgina', 'Klára Rovníková', 'Pani Georgína', 'Mišo Desiata', /* pán Polovica */ 'polovica', 'edo', 'ivo', 'pizzar', 'masinfira', 'Boris Polovica', 'Staničný rozhlas', /* Šaľa */ 'rampa', 'lano', 'salka', 'hmla', 'Hmla', 'dymo', 'olivia', 'margita', 'susedka', 'nechsa', 'kdeze', 'dovolenkar', 'autobusar', 'stevard', 'stevard2', 'krik', 'krik1', 'krik2', 'krik3', 'krik4', 'Krík', 'betka', 'stojaci', 'nevestak', 'zenichk', 'Pán s lángošom', 'Cestujúci']);
/** misie v Galante a v Gáni */
const GAL = ['gal', 'gal1', 'gal2', 'gal3', 'galudia', 'dron', 'podzemie', 'trezor', 'tabula', 'plan', 'prep', 'prep2', 'prep3', 'prep4', 'jazda', 'lup', 'lup2', 'lupk', 'gan1', 'gan2', 'pol1', 'pol2', 'pol3', 'strecha'], SER = ['ser', 'ser1', 'ser2', 'ser3', 'ser4', 'ser5', 'ser6', 'sen', 'rieka', 'drezina', 'holuby', 'cesto', 'kuchar', 'serludia', 'serhry', 'serset'] /* Sereď */, SNC = ['snc', 'snc1', 'snc2', 'snc3', 'snc4', 'snc5', 'snc6', 'snc7', 'snc8', 'snc9', 'expres', 'noc', 'sncludia', 'snchry', 'poklady'] /* Senec */, GYM = ['gym', 'gym1', 'gym2', 'gym3', 'gym4', 'gymhry', 'gymhry2', 'gymdoma', 'gymludia'] /* gymnázium v Galante */, SAL = ['sal', 'sal1', 'sal2', 'sal3', 'sal4', 'sal5', 'sal6', 'sal7', 'sal8', 'sal9', 'sal10', 'pesja', 'zeriav', 'rozbeh', 'salkompa', 'kolik', 'salludia', 'kolona', 'dobry', 'dvor'] /* Šaľa */, NOVE = new Set([...GAL, ...SER, ...SNC, ...GYM, ...SAL]), JE_SER = new Set([...SER, ...SNC, ...GYM, ...SAL]);
/** misie v Košútoch a ďalej na východ; ich pomocné funkcie: kto v nich hovorí */
const KOS = new Set(['story3', 'kos', 'autobal', 'zamok', 'side3', ...GAL, ...SER, ...SNC, ...GYM, ...SAL]), HELP = { say: true, rec: true, krik: 'dodo', wake: 'straznik' };
/** výkriky nad hlavou v Galante: ktorá postava sa skrýva za premennou */
const KRIK = { 'gal1:G.h': 'gauner', 'gal3:t': 'gauner', 'gal3:str': 'gauner', 'plan:str': 'strazca', 'prep:du': 'duri', 'prep:iny([ve, du])': ['vendo', 'duri'], 'prep2:V': 'vilma', 'prep2:sv': 'vilma', 'prep4:q.c.driver': 'muz', 'gan1:L': 'lola', 'gan1:z': 'zenich', 'pool:n.h': 'plavcik', 'pool:w.h': 'plavcik',
  /* Senec */ 'snc:h': 'kukurica', 'snc1:de': 'Dedo Vincko', 'snc2:d': 'muz', 'snc3:ko': 'kolik', 'snc3:uj': 'kukurica', 'snc4:q.h': 'gauner', 'snc4:nul': 'nulicka', 'snc4:q.l.vodic!': ['kolik', 'gauner'], 'snc4:l.vodic!': ['kolik', 'gauner'], 'snc7:q.h': ['kolik', 'gauner', 'zehlicka'], 'snc8:f1': 'Pán s uterákom', 'snc8:f2': 'Pani s kolesom', 'snc8:nu': 'nulicka',
  /* gymnázium */ "gym1:g.peds.get('zuza')!": 'zuza', 'gym3:b': 'klara', 'gymdoma:kl': 'klara', 'gymdoma:h': 'klara', 'gymdoma:pr': 'protein',
  /* Šaľa */ 'sal:h': 'rampa', 'sal1:a.h': 'zenichk', 'sal2:S1.h': 'stevard', 'sal2:muz': 'Cestujúci' };
/** Veča: misie a mená; nájomníci z paneláka majú hlasy z ulice (vkey.ts) */
const VEC = ['veca', 'veca1', 'veca2', 'veca3', 'vechraci', 'vecjazda', 'vecludia', 'vecsluzba', 'veculoha', 'veculohy']; for (const f of VEC) for (const S of [NOVE, JE_SER, KOS]) S.add(f);
for (const n of ['kukatkova', 'ondrej', 'nina', 'kristina', 'slusny', 'lanoml', 'Pán Šach', 'Pani Remízová', 'Pán Pešiak', 'Pani Tichá', 'Pán Tichý', 'Pán Správa', 'Pán Pedál', 'Pani Prachová', 'Pani Fikusová', 'Pán Mokrý', 'Pán Sekera', 'Marek', 'Pán Novotný', 'Pani matrikárka', 'Svokra', 'Svadobčan', 'Svadobčianka', 'Pán Stonal', 'Pani Stonalová', 'Dispečerka', 'Doktor v nočnej', 'Chlapec s mobilom', /* nočné služby */ 'Rozhodca', 'Pani Šľahačková', 'Pán Rošáda', 'Kuchár', 'Pán Sval', 'Harmonikár', 'Pán Ucho', 'Pán Kocka', 'Pani Nespavá', 'Ing. Rudolf Rampa']) NAMES.add(n);
/** Senec: tabuľky výkrikov a kto z nich hovorí; funkcia dostane jeden riadok tabuľky a vráti dvojice [kto, text] */
const ULICA = ['muz', 'zena'], PLECHY = ['kolik', 'gauner'], CHLAPI = ['kolik', 'gauner', 'zehlicka'], POLE = (q) => Object.fromEntries(q.properties.map((p) => [p.key.name, p.value]));
const TABULKY = {
  snc2: { HLASKY: ULICA, VYK: (q) => [['dano', q.elements[2]]] },
  snc4: { CISLA: 'Papagáj', PAPAG: 'Papagáj', HLIAD: (q, i) => [[i % 2 ? 'muz2' : 'gauner', q]], SPI: 'nulicka', SPIK: 'kolik' },
  snc5: { HLASI: (q) => [['bubon', q.elements[1]]], DODOV: 'dodo', PENAK: ['kolik', 'zehlicka'], PRISLI: ['kolik', 'zehlicka'], HONIA: ['kolik', 'zehlicka'], VRT: 'vrtula', PRANI: ['kolik', 'zehlicka', 'vrtula'] },
  snc6: { NAVIJ: (q) => [[q.elements[0].value ? 'kolik' : 'zehlicka', q.elements[1]]], VIDIA: ['kolik', 'zehlicka'] },
  snc7: { RADA: 'klucik', SEPKA: 'klucik', CHODCI: ULICA, HONCI: CHLAPI },
  snc8: { STOPA: (q) => [['dano', POLE(q).d]], PISKA: 'plavcik', TRHA: 'nulicka', RURA: 'kolik' },
  snc9: { STOJIS: 'gauner', BEZIS: 'gauner', POZNA: 'zehlicka', PRACI: (q) => { const p = POLE(q); return [[p.meno.value, p.vola], [p.meno.value, p.dik]]; }, STRECHA: 'kolik', PLACHTA: ['berta', 'irma'] },
  noc: { RECI: PLECHY, COTO: PLECHY, VIDIM: CHLAPI, KRICI: CHLAPI, ZEHLI: 'zehlicka' },
  snchry: { VRTKRIK: 'vrtula', VRTSKOK: 'vrtula', TOPIA: (q) => { const p = POLE(q); return [['sona', p.s], [p.z ? 'zena' : 'muz', p.d]]; }, ZASTV: (q) => [['dano', POLE(q).r]], VYKLAD: 'dano', VRTKO: ULICA },
  /* gymnázium: výkriky z triedy hovoria hlasy z ulice, ospravedlnenky ten, kto ich priniesol */
  gym1: { LISTKY: (q) => { const p = POLE(q); return [p.da, p.ano, p.nie].map((t) => [p.kto.value, t]); }, KRIKY: ULICA },
  gym2: { DIVY: ULICA, FAN: ULICA }, gym3: { ZLE: ULICA }, gymhry2: { SLEPA: (q) => [['klara', q.elements[1]]] }, gymdoma: { NEBOREC: 'klara' },
  /* Šaľa: vodiči v kolóne sú obyvatelia, z amplióna hovorí Rampa */ kolona: { KRIK_K: ULICA, KRIK_P: ULICA, TRHNI: ULICA }, sal: { AMPLION: 'rampa', AMPLION2: 'rampa' }, sal10: { CHVALA: 'rampa' }, pesja: { SEPOT: 'krik', MOKRY: 'krik' }, zeriav: { UKAZ: 'ondrej' }, rozbeh: { STOJIA: 'krik', BEZIA: 'krik', AUA: 'krik' }, salkompa: { VITAJ: 'lano' }, sal1: { KRAJ: ULICA }, sal3: { PRESNE: 'olivia', DOBRE: 'olivia', UJDE: 'olivia', ZLE: 'olivia' }, kolik: { KRICI: 'krik' }, sal2: { KRIK1: 'stevard', KRIK2: 'stevard2', STOPA: (q) => [['dano', POLE(q).s]] },
};
/* Veča */ Object.assign(TABULKY, { veca1: { ZLE: 'kukatkova', DOBRE: 'kukatkova', OTOC: 'slusny', VYHOV: 'slusny', SUSED: (q) => [['kukatkova', q.elements[3]]] }, vecjazda: { PEKNE: 'kristina', NARAZ: 'kristina', VYLIATE: (q) => [['kristina', q.elements[1]]] }, vecsluzba: { DALEJ: 'kristina' }, veculoha: { PONUKA: 'ondrej', ZAJTRA: 'ondrej' }, veculohy: { DVA: (q) => [['ondrej', q.elements[3]]] } });
/** gymnázium: otázky s možnosťami [otázka, [[odpoveď hráča, reakcia]], správne] a kto ich kladie */
const KVIZ = { gym1: 'sara', gym3: 'klara' };
/** kto všetko vie poradiť, čo ďalej */ const RADCOVIA = ['irma', 'lujza', 'bozka', 'aranka', 'medulka', 'sona', 'berta'];
/** číslo známe až počas hry; veta s ním sa z nahrávky vynechá */
const HOLE = '0\u0001', NUM = /^(P\.inv\.|Math\.)|\.length$/;
/** náhodné stretnutia na ulici: kto sa môže prihovoriť */
const EV = { stopar: ['muz', 'zena'], zlodej: ['zena'], babka: ['zena'], ujo: ['muz'] };
const kids = (n) => Object.entries(n).flatMap(([k, v]) => (k === 'parent' ? [] : Array.isArray(v) ? v : [v])).filter((v) => v && typeof v === 'object' && v.type);
const walk = (n, f) => { if (f(n) !== false) for (const k of kids(n)) walk(k, f); };

/** tier 1 = príbeh a pomenované postavy, tier 2 = náhodní obyvatelia a klebety */
export function lines() {
  const out = new Map(), miss = [], tables = {};
  /** stále postavy s ponukou rozhovoru */ const stale = ['story', 'galudia', 'serludia', 'sncludia', 'gymludia', 'salludia', 'vecludia'].flatMap((f) => { const s = read(`src/missions/${f}.ts`); return menus(parseAst(s, { lang: 'ts' }), (n) => s.slice(n.start, n.end)); });
  const add = (who, text, tier) => { if (STREET[who]) { for (const w of STREET[who]) put1(w, text, tier); } else put1(who, text, tier); };
  const put1 = (who, text, tier) => { if (!/\p{L}/u.test(text) || NAMES.has(text)) return; const w = speaker(who), id = vkey(w, text.replace(/\u0001/g, '')), o = out.get(id); if (o) o.tier = Math.min(o.tier, tier); else if (spoken(text)) out.set(id, { id, who: w, text: spoken(text), tier }); };
  for (const n of parseAst(read('src/actors/lines.ts'), { lang: 'ts' }).body) for (const d of n.declaration?.declarations || []) if (d.init?.type === 'ArrayExpression') tables[d.id.name] = d.init;
  for (const f of ['ai', 'story', 'story1', 'story2', 'scene', 'side', 'pool', 'story3', 'kos', 'autobal', 'zamok', 'side3', ...GAL, ...SER, ...SNC, ...GYM, ...SAL, ...VEC]) {
    const src = read(`src/missions/${f}.ts`), ast = parseAst(src, { lang: 'ts' }), cut = (n) => src.slice(n.start, n.end), decl = {};
    walk(ast, (n) => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) (decl[n.id.name] ??= []).push(n.init); });
    /** tabuľka viet, aj vnorená: PUB[0] */
    const tab = (n) => (n.type === 'MemberExpression' && !n.computed && n.object.name === 'T' ? tables[n.property.name] || null : n.type === 'Identifier' ? (decl[n.name]?.length === 1 ? tab(decl[n.name][0]) : null) : n.type === 'MemberExpression' && n.computed && typeof n.property.value === 'number' ? tab(n.object)?.elements?.[n.property.value] : n.type === 'ArrayExpression' ? n : null);
    /** všetky možné texty výrazu; null = skladá sa až počas hry */
    const all = (n, depth = 0) => {
      if (!n || depth > 8) return null; const r = (x) => all(x, depth + 1), join = (L) => { const q = L.map(r); return q.some((x) => !x) ? null : q.flat(); };
      switch (n.type) {
        case 'Literal': return typeof n.value === 'string' ? [n.value] : null;
        case 'TemplateLiteral': { let o = [n.quasis[0].value.cooked]; for (let i = 0; i < n.expressions.length; i++) { const e = r(n.expressions[i]) || (NUM.test(cut(n.expressions[i])) ? [HOLE] : null); if (!e) return null; o = o.flatMap((a) => e.map((b) => a + b + n.quasis[i + 1].value.cooked)); } return o; }
        case 'ConditionalExpression': return join([n.consequent, n.alternate]);
        case 'ArrayExpression': return join(n.elements); case 'SpreadElement': return r(n.argument);
        case 'ObjectExpression': return join(n.properties.filter((p) => p.type !== 'SpreadElement').map((p) => p.value));
        case 'ParenthesizedExpression': case 'TSAsExpression': case 'TSNonNullExpression': return r(n.expression);
        case 'MemberExpression': if (!n.computed) return n.object.name === 'T' && tables[n.property.name] ? r(tables[n.property.name]) : null; return n.object.type === 'ArrayExpression' || n.object.type === 'ObjectExpression' || (KOS.has(f) && decl[n.object.name]?.length === 1 && decl[n.object.name][0].type === 'ArrayExpression') ? r(n.object) : NOVE.has(f) && tab(n.object) ? r(tab(n.object)) : null;
        case 'CallExpression': return /(^|\.)(pick|iny)$/.test(cut(n.callee)) || (JE_SER.has(f) && /^(k|vyber|straz)$/.test(cut(n.callee))) ? r(n.arguments[0]) : null;
        case 'Identifier': if (f === 'ser2' && n.name === 'HL') return ['Hlas z reproduktora']; return decl[n.name]?.length === 1 ? r(decl[n.name][0]) : null;
        default: return null;
      }
    };
    const put = (who, n, tier = 1) => { const t = all(n); if (t) for (const w of [who].flat()) for (const s of t) add(w, s, tier); else miss.push(`${f}.ts  ${[who].flat().join('/')}: ${cut(n).slice(0, 150)}`); };
    const gossip = (n) => /GOSSIP/.test(cut(n));
    /* plavčík Majo má odpovede v premennej */ if (f === 'pool') walk(ast, (n) => { if (n.type === 'VariableDeclarator' && n.id.name === 'txt') put('plavcik', n.init); if (n.type === 'AssignmentExpression' && n.left.name === 'txt') put('plavcik', n.right); });
    walk(ast, (n) => {
      if (n.type === 'CallExpression') {
        const c = cut(n.callee), [a, b] = n.arguments;
        if (c === 'm.say') { if ((f === 'scene' || KOS.has(f)) && a.type === 'Identifier') { const w = JE_SER.has(f) && all(a); if (w && all(b)) put(w, b); return; } /* pomocná funkcia, texty sú v jej volaniach */ const w = all(a); if (/^w\.s\[|^q\.s$/.test(cut(b)) || cut(b).includes('Správne!')) return; /* nižšie, z tabuliek */ if (w) put(w, b); else if (!/^LN\[/.test(cut(a)) && a.name !== 'w2') miss.push(`${f}.ts  ?: ${cut(n).slice(0, 120)}`); }
        else if (c === 'g.snd.say' && NOVE.has(f) && NAMES.has(n.arguments[3]?.value) && a.type === 'Literal') put(n.arguments[3].value, a);
        else if (VEC.includes(f) && c === 'pyta') { put('kukatkova', a); for (const q of b.elements) put('kukatkova', q.elements[1]); } else if (VEC.includes(f) && c === 'rada') put('kukatkova', b); else if (VEC.includes(f) && c === 'otazka') { if (all(n.arguments[2])) put(all(b), n.arguments[2]); } /* možnosti sú vo volaniach pyta alebo v tabuľkách */
        else if (c === 'pyta') put('aranka', b);
        else if (GYM.includes(f) && c === 'otazka') { if (n.arguments[3].type !== 'ArrayExpression') return; /* kvíz, je nižšie */ put(b.value, n.arguments[2]); for (const q of n.arguments[3].elements) put(b.value, q.elements[1]); } else if (f === 'gymludia' && c === 'vrav') put('klara', a);
        else if (JE_SER.has(f) && /\.kric$/.test(c)) put('nikel', a); else if (JE_SER.has(f) && /\.reptaj$/.test(c)) put(['muz', 'zena'], a, 2);
        else if (KOS.has(f) && !JE_SER.has(f) && HELP[c]) { const w = HELP[c] === true ? (n.arguments.length > 1 ? all(a) : null) : HELP[c], t = HELP[c] === true ? b : a; if (w && t) put(w, t); }
        else if (f === 'snc2' && c === 'poved') { if (all(b)) put(ULICA, b, 2); } else if (f === 'snc5' && c === 'Hz') put('bubon', a); else if (f === 'snc4' && c === 'nasiel') put('dano', b);
        else if (/^(this|S)\.krik$/.test(c) && (f === 'strecha' || f === 'pol3')) put(/Vykryté|Pol života/.test(cut(b)) ? 'polovica' : ['polovica', 'edo', 'ivo'], b); /* na streche vlaku */
        else if (c === 'g.peds.say') { const v = cut(a); if (f === 'strecha' && v === 's.h') return; /* texty sú vo volaniach krik */ if (TABULKY[f] && new RegExp(`\\b(${Object.keys(TABULKY[f]).join('|')})\\b`).test(cut(b))) return; /* nižšie, z tabuliek */ if (/^(n\.)?h$/.test(v) && f === 'story') put(stale, b); else { const w = KRIK[`${f}:${v}`] || { 'p.h': 'dano', be: 'betonik', r: JE_SER.has(f) ? '' : 'rudo', 'G[0]': 'gauner', 'G[0].h': 'gauner' }[v]; if (JE_SER.has(f) && (!w || f === 'gymdoma') && b.type === 'Identifier' && !all(b)) return; /* text príde ako parameter, je v tabuľke nižšie */ put(w || ['muz', 'zena'], b, w ? 1 : 2); } }
        else if (c === 'g.hud.dialog' && NAMES.has(a?.value) && n.arguments[3] && n.arguments[3].type !== 'Literal') put(a.value, b); /* dialóg s postavou znie nahlas */
        else if (c === 'jeden' && f === 'vechraci') for (const q of n.arguments.slice(1)) put(all(a), q); /* živý šach: čo si figúrka myslí */
        else if (c === 'menu' && a?.type === 'Literal') {
          for (const x of n.arguments.slice(1)) {
            if (x.type === 'ArrayExpression') { put(a.value, x); continue; }
            walk(x, (q) => { const body = q.type === 'ArrowFunctionExpression' && q.expression ? q.body : q.type === 'ReturnStatement' ? q.argument : null; if (body && !/^(0|\(?\[\[|\{|`rekord |LASKA\(\) \? \[|(desiata|slnecnica|magellan)\(|k\(ZAJTRA\)|h\('skok'\) \? olivia2)/.test(cut(body)) && body.type !== 'ArrayExpression' && !/^(hint|S\.|\(window)/.test(cut(body)) && !(body.type === 'CallExpression' && /setTimeout/.test(cut(body)))) put(a.value, body, gossip(body) ? 2 : 1); });
          }
          if (n.arguments.length < 4) for (const s of ['Maj sa!', 'Drž sa, Dano.', 'Tak ahoj.']) add(a.value, s, 1);
        }
      }
      if (n.type === 'ArrayExpression' && n.elements.length === 2 && n.elements[0]?.type === 'Literal' && NAMES.has(n.elements[0].value) && n.elements[1] && !/Function/.test(n.elements[1].type) && !NAMES.has(n.elements[1].value)) put(n.elements[0].value, n.elements[1]);
    });
    walk(ast, (n) => { if (n.type !== 'ArrayExpression' || n.elements.length !== 5) return; if (NAMES.has(n.elements[3]?.value)) put(n.elements[3].value, n.elements[4]); else if (JE_SER.has(f) && n.elements[3]?.type === 'Identifier') { const w = all(n.elements[3]); if (w?.every((e) => NAMES.has(e)) && all(n.elements[4])) put(w, n.elements[4]); } });
    if (NOVE.has(f)) walk(ast, (n) => {
      /* [kedy, kto, čo] */ if (n.type === 'ArrayExpression' && n.elements.length === 3 && NAMES.has(n.elements[1]?.value) && n.elements[0]?.type !== 'ArrayExpression') { put(n.elements[1].value, n.elements[2]); if (f === 'gan2' && n.elements[0].type === 'Literal' && typeof n.elements[0].value === 'string') put('dano', n.elements[0]); }
      /* { duri: '…', zoli: '…' }: hovorí ten, koho si hráč vybral do partie */ if (n.type === 'ObjectExpression' && n.properties.length && n.properties.every((p) => p.type === 'Property' && NAMES.has(p.key.name) && /^(Literal|TemplateLiteral|ConditionalExpression)$/.test(p.value.type) && all(p.value)) && n.properties.some((p) => all(p.value).some((s) => /\p{L} \p{L}/u.test(s)))) for (const p of n.properties) put(p.key.name, p.value);
      /* dvojica, v ktorej je kto premenná */ if (n.type !== 'ArrayExpression' || n.elements.length !== 2 || !/^(Identifier|MemberExpression|ConditionalExpression|CallExpression)$/.test(n.elements[0]?.type) || !n.elements[1] || (n.elements[0].type === 'CallExpression' && !/^iny\(/.test(cut(n.elements[0])))) return; const [a, b] = n.elements;
      /* [['', 'vendo', 'aranka'][i], ['', 'A', 'B'][i]] */ if (a.type === 'MemberExpression' && b.type === 'MemberExpression' && a.object.type === 'ArrayExpression' && b.object.type === 'ArrayExpression') { a.object.elements.forEach((e, i) => NAMES.has(e.value) && put(e.value, b.object.elements[i])); return; }
      if (!all(b)?.some((s) => /\p{L}[,.!?…]* \p{L}/u.test(s))) return; const D = a.type === 'Identifier' && decl[a.name]?.[0];
      /* [zi, zi === 'zoli' ? 'A' : 'B'], kde zi = plán || 'duri' */ if (D?.type === 'LogicalExpression' && b.type === 'ConditionalExpression' && b.test.type === 'BinaryExpression') { put(b.test.right.value, b.consequent); put(D.right.value, b.alternate); return; }
      const w = all(a); if (w?.every((e) => NAMES.has(e))) put(w, b); else miss.push(`${f}.ts  kto?: ${cut(n).slice(0, 170)}`);
    });
    if (f === 'story1') for (const L of decl.W || []) if (L.type === 'ArrayExpression') L.elements.forEach((o, i) => { const p = Object.fromEntries((o.properties || []).map((q) => [q.key.name, q.value])); if (p.s && p.t) put(all(p.n)[0].endsWith('Titulko') ? 'titulko' : 'zak' + i, p.s); });
    if (f === 'story1') walk(ast, (n) => { if (n.type !== 'ObjectExpression') return; const p = Object.fromEntries(n.properties.map((q) => [q.key?.name, q.value])); if (p.n && p.a && p.l && p.s) put('gugl', p.s); });
    if (f === 'story2') for (const L of decl.Q || []) for (const e of L.elements) if (e.elements?.length === 3) { const c = all(e.elements[2])[0]; put('titulko', e.elements[0]); add('titulko', `Správne! ${c}`, 1); add('titulko', `Zle. ${c}`, 1); }
    if (f === 'story2') walk(ast, (n) => { if (n.type === 'CallExpression' && cut(n.callee) === 'wake' && n.arguments[0]) put('gauner', n.arguments[0]); if (n.type === 'Property' && n.key.name === 'h' && n.value.type === 'Literal') { const t = all(n.value); if (t) add('lujza', t[0].replace(/\*/g, ''), 1); } if (n.type === 'ArrayExpression' && n.elements.length === 3 && n.elements[1]?.value === 'Lujza') put('lujza', n.elements[2]); });
    if (f === 'story1') walk(ast, (n) => { if (n.type === 'ArrayExpression' && n.elements.length === 3 && n.elements[0]?.type === 'Literal' && typeof n.elements[0].value === 'number' && typeof n.elements[1]?.value === 'string') put(n.elements[1].value, n.elements[2]); });
    if (f === 'story3') walk(ast, (n) => { if (n.type !== 'ObjectExpression') return; const p = Object.fromEntries(n.properties.map((q) => [q.key?.name, q.value])); if (p.no && p.a && p.b) for (const t of [p.a, p.b]) put('etela', t); });
    if (f === 'side') walk(ast, (n) => { if (n.type === 'Property' && n.key.name === 'say') put('dano', n.value); if (n.type === 'FunctionDeclaration' && n.id.name === 'photoInfo') walk(n.body, (q) => { if (q.type === 'ReturnStatement' && q.argument) put('gugl', q.argument); }); });
    if (f === 'side') for (const L of decl.Q || []) if (L.type === 'ObjectExpression') for (const q of L.properties) if (EV[q.key.name]) put(EV[q.key.name], q.value.elements[0], 2);
    /* vety, ktoré sa z tabuľky vyberú až počas hry */ const rows = (k, n) => (decl[k] || []).filter((q) => q.type === 'ArrayExpression').flatMap((q) => q.elements).filter((q) => q?.type === 'ArrayExpression' && q.elements.length === n).map((q) => q.elements);
    if (f === 'gal2') for (const q of rows('STOPY', 4)) { put('dano', q[2]); put('pani', q[3]); }
    if (f === 'gal3') rows('Q', 4).forEach((q, i) => put(i % 2 ? 'dano' : 'vendo', q[3]));
    if (f === 'poklady') walk(ast, (n) => { if (n.type === 'FunctionDeclaration' && n.id.name === 'pokladTip') walk(n.body, (q) => { if (q.type === 'ReturnStatement' && q.argument) put('palo', q.argument); }); });
    /* gymnázium: kvízy a vety, ktoré vracajú funkcie */ if (KVIZ[f]) walk(ast, (n) => { if (n.type === 'ArrayExpression' && n.elements.length === 3 && n.elements[0]?.type === 'Literal' && n.elements[1]?.type === 'ArrayExpression' && n.elements[1].elements.every((q) => q?.type === 'ArrayExpression' && q.elements.length === 2)) { put(KVIZ[f], n.elements[0]); for (const q of n.elements[1].elements) put(KVIZ[f], q.elements[1]); } }); if (f === 'gymdoma') for (const k of ['desiata', 'magellan', 'slnecnica']) walk(decl[k][0], (q) => { if (q.type === 'ReturnStatement' && q.argument) put('klara', q.argument); });
    /* Senec */ for (const [k, kto] of Object.entries(TABULKY[f] || {})) { const n = decl[k]?.[0]; if (!n) { miss.push(`${f}.ts  chýba tabuľka ${k}`); continue; } if (typeof kto !== 'function') put(kto, n, kto === ULICA ? 2 : 1); else n.elements.forEach((q, i) => { for (const [w, t] of kto(q, i)) put(w, t); }); }
    /* zákazníci Perníkovej chalúpky */ if (f === 'ser1') walk(ast, (n) => { if (n.type !== 'ObjectExpression') return; const p = Object.fromEntries(n.properties.map((q) => [q.key?.name, q.value])); if (p.n && p.q && p.zle && p.dik) for (const t of [p.q, p.zle, p.dik]) put(all(p.n), t); });
    /* výhovorky pre technika */ if (f === 'ser5') walk(ast, (n) => { if (n.type === 'ArrayExpression' && n.elements.length === 2 && n.elements[0]?.type === 'Literal' && n.elements[1]?.type === 'ArrayExpression' && n.elements[1].elements[0]?.elements?.[0]?.value === 'Technik') put('dano', n.elements[0]); });
    /* rybári pri Váhu */ if (f === 'ser3') walk(ast, (n) => { if (n.type === 'ArrayExpression' && n.elements.length === 3 && n.elements.slice(0, 2).every((e) => typeof all(e)?.[0] !== 'string') && n.elements[2]?.type === 'Literal' && typeof n.elements[2].value === 'string' && / /.test(n.elements[2].value)) put('Rybár', n.elements[2]); });
    /* čo hovorí Rampa, keď v záhrade obchádza kríky */ if (f === 'pesja') walk(ast, (n) => { if (n.type === 'AssignmentExpression' && /\.reci$/.test(cut(n.left))) put('rampa', n.right); });
    /* Olívia po dostavaní obchvatu */ if (f === 'salludia') walk(decl.olivia2[0].body, (n) => { if (n.type === 'ArrowFunctionExpression') put('olivia', n.body); });
    if (f === 'gan1') put('lola', decl.NAL[0]);
    if (f === 'gan2') { put('klapka', decl.STRIH[0]); for (const q of rows('OT', 2)) put('lola', q[0]); }
    if (f === 'prep4') { for (const s of all(decl.MENA[0])) add('dodo', `${s} UŠLA! VRÁŤ SA, ${s}!`, 1); walk(ast, (n) => { if (n.type === 'CallExpression' && cut(n.callee) === 'otras') put('dodo', n.arguments[1]); }); }
    /* nápovedy pre Šaľu sú v sal.ts, hovorí ich aj prievozník Lano */ if (f === 'sal') { for (const w of [...RADCOVIA, 'lano']) put(w, decl.HINT_SAL[0]); add('lano', 'V Šali si hotový. Skús druhý breh. Tam majú robotu stále.', 1); }
    /* nápovedy pre Veču */ if (f === 'veca') for (const w of [...RADCOVIA, 'lano', 'kukatkova', 'ondrej']) put(w, decl.HINT_VEC[0]); if (f === 'sal') for (const w of ['kukatkova', 'ondrej']) { put(w, decl.HINT_SAL[0]); add(w, 'V Šali si hotový. Skús druhý breh. Tam majú robotu stále.', 1); }
    if (f === 'story') for (const w of RADCOVIA) { put(w, decl.HINT[0]); put(w, decl.TU[0]); add(w, 'Všetko si vyriešil, Danko. Teraz sa choď poriadne najesť.', 1); }
  }
  for (const k in tables) if (k !== 'pick') { const t = tables[k].elements.map((e) => e.value ?? e.quasis?.[0].value.cooked).filter((s) => typeof s === 'string'); for (const s of t) for (const w of k === 'COP' ? ['policajt'] : ['muz', 'zena']) add(w, s, 2); }
  /* vety priamo v peds.ts; `b` je postava z príbehu, do ktorej hráč udrel */
  const peds = read('src/actors/peds.ts'), named = [...stale, 'plavcik'];
  const jeHas = (q) => q.type === 'CallExpression' && /\.has$/.test(peds.slice(q.callee.start, q.callee.end)), ZENY = new Set(Object.entries(JSON.parse(read('tools/voice/cast.json'))).filter(([, c]) => c.pohlavie === 'female').map(([k]) => k));
  const vety = (x) => walk(x, (q) => { if (q.type === 'BinaryExpression' || jeHas(q)) return false; /* porovnanie, nie veta */ if (q.type === 'Literal' && typeof q.value === 'string') for (const w of ['muz', 'zena']) add(w, q.value, 2); });
  walk(parseAst(peds, { lang: 'ts' }), (n) => {
    /* rozhovor s okoloidúcim */ if (n.type === 'AssignmentExpression' && n.left.name === 'first') vety(n.right); if (n.type === 'VariableDeclarator' && n.id.name === 'open' && n.init) vety(n.init); if (n.type === 'CallExpression' && peds.slice(n.callee.start, n.callee.end) === 'g.hud.dialog' && n.arguments[1].type === 'Literal') vety(n.arguments[1]);
    if (n.type !== 'CallExpression' || peds.slice(n.callee.start, n.callee.end) !== 'this.say') return; const b = n.arguments[0].name === 'b';
    walk(n.arguments[1], (q) => { if (q.type === 'BinaryExpression' || jeHas(q)) return false; /* mužský a ženský tvar */ if (q.type === 'ConditionalExpression' && peds.slice(q.test.start, q.test.end) === 'b.female') { for (const w of b ? named : ['muz', 'zena']) add(w, (w === 'zena' || ZENY.has(speaker(w)) ? q.consequent : q.alternate).value, b ? 1 : 2); return false; } if (q.type === 'Literal' && typeof q.value === 'string') for (const w of b ? named : ['muz', 'zena']) add(w, q.value, b ? 1 : 2); });
  });
  const radio = read('src/audio/radio.ts'); walk(parseAst(radio, { lang: 'ts' }), (n) => { if (n.type !== 'ObjectExpression') return; const p = Object.fromEntries(n.properties.map((q) => [q.key?.name, q.value])); if (p.dj) for (const e of p.dj.elements) add(p.name.value.replace(/ [\d.]+$/, '').replace(/ /g, ''), e.value, 2); });
  return { lines: [...out.values()], miss };
}
function menus(ast, cut) { const L = []; walk(ast, (n) => { if (n.type === 'CallExpression' && cut(n.callee) === 'menu' && n.arguments[0]?.type === 'Literal') L.push(n.arguments[0].value); }); return L; }

/** veta kričaná samými veľkými písmenami: hlas by krátke slová hláskoval, preto ide do malých */
const krik = (s) => (/\p{Lu}{2,}[^\p{L}]+\p{Lu}{2,}/u.test(s) ? s.replace(/[^.!?…]+/g, (v) => (/\p{Ll}/u.test(v) ? v : v.toLowerCase().replace(/\p{L}/u, (z) => z.toUpperCase()))) : s);
/** ako sa to má prečítať nahlas */
export const spoken = (s) => krik(s).replace(/(?<=\p{Ll} )ON\b/gu, 'on').replace(/\p{Lu}{4,}/gu, (w) => w[0] + w.slice(1).toLowerCase()).replace(/\*/g, '').replace(/\[([^\]]+)\]/g, '$1').replace(/[^.!?…]*\u0001[^.!?…]*[.!?…]*/g, '').replace(/€/g, 'eur').replace(/\s+/g, ' ').trim();
