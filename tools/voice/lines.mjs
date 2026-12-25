// Vytiahne z kódu všetky repliky a kto ich hovorí. Text sa nikam neprepisuje ručne: keď sa zmení v misii, zmení sa aj tu.
import fs from 'node:fs';
import { parseAst } from 'rolldown/parseAst';
import { speaker, STREET, vkey } from '../../src/audio/vkey.ts';

const root = new URL('../../', import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const NAMES = new Set(['dano', 'irma', 'zoli', 'betonik', 'rudo', 'cmelo', 'titulko', 'gugl', 'plavcik', 'lujza', 'fero', 'pista', 'vaha', 'risko', 'plavec', 'Irma', 'Babka Irma', 'Zoli', 'Betónik', 'Rudo', 'Čmelo', 'Lujza', 'Plavec', 'Fero', 'Pišta', 'Riško', /* Košúty */ 'etela', 'bozka', 'dodo', 'grof', 'zavora', 'mytnik', 'straznik', 'Etela', 'Božka', 'Dodo', 'Gróf', 'Závora', 'Mýtnik', 'Strážnik']);
/** misie v Košútoch a ich pomocné funkcie: kto v nich hovorí */
const KOS = new Set(['story3', 'kos', 'autobal', 'zamok', 'side3']), HELP = { say: true, krik: 'dodo', wake: 'straznik' };
/** číslo známe až počas hry; veta s ním sa z nahrávky vynechá */
const HOLE = '0\u0001', NUM = /^(P\.inv\.|Math\.)|\.length$/;
/** náhodné stretnutia na ulici: kto sa môže prihovoriť */
const EV = { stopar: ['muz', 'zena'], zlodej: ['zena'], babka: ['zena'], ujo: ['muz'] };
const kids = (n) => Object.entries(n).flatMap(([k, v]) => (k === 'parent' ? [] : Array.isArray(v) ? v : [v])).filter((v) => v && typeof v === 'object' && v.type);
const walk = (n, f) => { if (f(n) !== false) for (const k of kids(n)) walk(k, f); };

/** tier 1 = príbeh a pomenované postavy, tier 2 = náhodní obyvatelia a klebety */
export function lines() {
  const out = new Map(), miss = [], tables = {};
  const add = (who, text, tier) => { if (STREET[who]) { for (const w of STREET[who]) put1(w, text, tier); } else put1(who, text, tier); };
  const put1 = (who, text, tier) => { if (!/\p{L}/u.test(text)) return; const w = speaker(who), id = vkey(w, text.replace(/\u0001/g, '')), o = out.get(id); if (o) o.tier = Math.min(o.tier, tier); else if (spoken(text)) out.set(id, { id, who: w, text: spoken(text), tier }); };
  for (const n of parseAst(read('src/actors/lines.ts'), { lang: 'ts' }).body) for (const d of n.declaration?.declarations || []) if (d.init?.type === 'ArrayExpression') tables[d.id.name] = d.init;
  for (const f of ['ai', 'story', 'story1', 'story2', 'scene', 'side', 'pool', 'story3', 'kos', 'autobal', 'zamok', 'side3']) {
    const src = read(`src/missions/${f}.ts`), ast = parseAst(src, { lang: 'ts' }), cut = (n) => src.slice(n.start, n.end), decl = {};
    walk(ast, (n) => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) (decl[n.id.name] ??= []).push(n.init); });
    /** všetky možné texty výrazu; null = skladá sa až počas hry */
    const all = (n, depth = 0) => {
      if (!n || depth > 8) return null; const r = (x) => all(x, depth + 1), join = (L) => { const q = L.map(r); return q.some((x) => !x) ? null : q.flat(); };
      switch (n.type) {
        case 'Literal': return typeof n.value === 'string' ? [n.value] : null;
        case 'TemplateLiteral': { let o = [n.quasis[0].value.cooked]; for (let i = 0; i < n.expressions.length; i++) { const e = r(n.expressions[i]) || (NUM.test(cut(n.expressions[i])) ? [HOLE] : null); if (!e) return null; o = o.flatMap((a) => e.map((b) => a + b + n.quasis[i + 1].value.cooked)); } return o; }
        case 'ConditionalExpression': return join([n.consequent, n.alternate]);
        case 'ArrayExpression': return join(n.elements);
        case 'ObjectExpression': return join(n.properties.map((p) => p.value));
        case 'ParenthesizedExpression': case 'TSAsExpression': case 'TSNonNullExpression': return r(n.expression);
        case 'MemberExpression': if (!n.computed) return n.object.name === 'T' && tables[n.property.name] ? r(tables[n.property.name]) : null; return n.object.type === 'ArrayExpression' || n.object.type === 'ObjectExpression' || (KOS.has(f) && decl[n.object.name]?.length === 1 && decl[n.object.name][0].type === 'ArrayExpression') ? r(n.object) : null;
        case 'CallExpression': return /(^|\.)pick$/.test(cut(n.callee)) ? r(n.arguments[0]) : null;
        case 'Identifier': return decl[n.name]?.length === 1 ? r(decl[n.name][0]) : null;
        default: return null;
      }
    };
    const put = (who, n, tier = 1) => { const t = all(n); if (t) for (const w of [who].flat()) for (const s of t) add(w, s, tier); else miss.push(`${f}.ts  ${[who].flat().join('/')}: ${cut(n).slice(0, 150)}`); };
    const gossip = (n) => /GOSSIP/.test(cut(n));
    walk(ast, (n) => {
      if (n.type === 'CallExpression') {
        const c = cut(n.callee), [a, b] = n.arguments;
        if (c === 'm.say') { if ((f === 'scene' || KOS.has(f)) && a.type === 'Identifier') return; /* pomocná funkcia, texty sú v jej volaniach */ const w = all(a); if (/^w\.s\[|^q\.s$/.test(cut(b)) || cut(b).includes('Správne!')) return; /* nižšie, z tabuliek */ if (w) put(w, b); else if (!/^LN\[/.test(cut(a)) && a.name !== 'w2') miss.push(`${f}.ts  ?: ${cut(n).slice(0, 120)}`); }
        else if (KOS.has(f) && HELP[c]) { const w = c === 'say' ? all(a) : HELP[c], t = c === 'say' ? b : a; if (w && t) put(w, t); }
        else if (c === 'g.peds.say') { const v = cut(a); if (/^(n\.)?h$/.test(v) && f === 'story') put(menus(ast, cut), b); else { const w = { 'p.h': 'dano', be: 'betonik', r: 'rudo', 'G[0]': 'gauner', 'G[0].h': 'gauner' }[v]; put(w || ['muz', 'zena'], b, w ? 1 : 2); } }
        else if (c === 'g.hud.dialog' && NAMES.has(a?.value) && n.arguments[3] && n.arguments[3].type !== 'Literal') put(a.value, b); /* dialóg s postavou znie nahlas */
        else if (c === 'menu' && a?.type === 'Literal') {
          for (const x of n.arguments.slice(1)) {
            if (x.type === 'ArrayExpression') { put(a.value, x); continue; }
            walk(x, (q) => { const body = q.type === 'ArrowFunctionExpression' && q.expression ? q.body : q.type === 'ReturnStatement' ? q.argument : null; if (body && !/^(0|\(?\[\[|\{)/.test(cut(body)) && body.type !== 'ArrayExpression' && !/^(hint|S\.|\(window)/.test(cut(body)) && !(body.type === 'CallExpression' && /setTimeout/.test(cut(body)))) put(a.value, body, gossip(body) ? 2 : 1); });
          }
          if (n.arguments.length < 4) for (const s of ['Maj sa!', 'Drž sa, Dano.', 'Tak ahoj.']) add(a.value, s, 1);
        }
      }
      if (n.type === 'ArrayExpression' && n.elements.length === 2 && n.elements[0]?.type === 'Literal' && NAMES.has(n.elements[0].value) && n.elements[1] && !/Function/.test(n.elements[1].type)) put(n.elements[0].value, n.elements[1]);
    });
    walk(ast, (n) => { if (n.type === 'ArrayExpression' && n.elements.length === 5 && NAMES.has(n.elements[3]?.value)) put(n.elements[3].value, n.elements[4]); });
    if (f === 'story1') for (const L of decl.W || []) if (L.type === 'ArrayExpression') L.elements.forEach((o, i) => { const p = Object.fromEntries((o.properties || []).map((q) => [q.key.name, q.value])); if (p.s && p.t) put(all(p.n)[0].endsWith('Titulko') ? 'titulko' : 'zak' + i, p.s); });
    if (f === 'story1') walk(ast, (n) => { if (n.type !== 'ObjectExpression') return; const p = Object.fromEntries(n.properties.map((q) => [q.key?.name, q.value])); if (p.n && p.a && p.l && p.s) put('gugl', p.s); });
    if (f === 'story2') for (const L of decl.Q || []) for (const e of L.elements) if (e.elements?.length === 3) { const c = all(e.elements[2])[0]; put('titulko', e.elements[0]); add('titulko', `Správne! ${c}`, 1); add('titulko', `Zle. ${c}`, 1); }
    if (f === 'story2') walk(ast, (n) => { if (n.type === 'CallExpression' && cut(n.callee) === 'wake' && n.arguments[0]) put('gauner', n.arguments[0]); if (n.type === 'Property' && n.key.name === 'h' && n.value.type === 'Literal') { const t = all(n.value); if (t) add('lujza', t[0].replace(/\*/g, ''), 1); } if (n.type === 'ArrayExpression' && n.elements.length === 3 && n.elements[1]?.value === 'Lujza') put('lujza', n.elements[2]); });
    if (f === 'story1') walk(ast, (n) => { if (n.type === 'ArrayExpression' && n.elements.length === 3 && n.elements[0]?.type === 'Literal' && typeof n.elements[0].value === 'number' && typeof n.elements[1]?.value === 'string') put(n.elements[1].value, n.elements[2]); });
    if (f === 'story3') walk(ast, (n) => { if (n.type !== 'ObjectExpression') return; const p = Object.fromEntries(n.properties.map((q) => [q.key?.name, q.value])); if (p.no && p.a && p.b) for (const t of [p.a, p.b]) put('etela', t); });
    if (f === 'side') walk(ast, (n) => { if (n.type === 'Property' && n.key.name === 'say') put('dano', n.value); if (n.type === 'FunctionDeclaration' && n.id.name === 'photoInfo') walk(n.body, (q) => { if (q.type === 'ReturnStatement' && q.argument) put('gugl', q.argument); }); });
    if (f === 'side') for (const L of decl.Q || []) if (L.type === 'ObjectExpression') for (const q of L.properties) if (EV[q.key.name]) put(EV[q.key.name], q.value.elements[0], 2);
    if (f === 'story') for (const w of ['irma', 'lujza']) { put(w, decl.HINT[0]); add(w, 'Všetko si vyriešil, Danko. Teraz sa choď poriadne najesť.', 1); }
  }
  for (const k in tables) if (k !== 'pick') { const t = tables[k].elements.map((e) => e.value ?? e.quasis?.[0].value.cooked).filter((s) => typeof s === 'string'); for (const s of t) for (const w of k === 'COP' ? ['policajt'] : ['muz', 'zena']) add(w, s, 2); }
  /* vety priamo v peds.ts; `b` je postava z príbehu, do ktorej hráč udrel */
  const peds = read('src/actors/peds.ts'), story = read('src/missions/story.ts'), named = menus(parseAst(story, { lang: 'ts' }), (n) => story.slice(n.start, n.end));
  const vety = (x) => walk(x, (q) => { if (q.type === 'Literal' && typeof q.value === 'string') for (const w of ['muz', 'zena']) add(w, q.value, 2); });
  walk(parseAst(peds, { lang: 'ts' }), (n) => {
    /* rozhovor s okoloidúcim */ if (n.type === 'AssignmentExpression' && n.left.name === 'first') vety(n.right); if (n.type === 'VariableDeclarator' && n.id.name === 'open' && n.init) vety(n.init); if (n.type === 'CallExpression' && peds.slice(n.callee.start, n.callee.end) === 'g.hud.dialog' && n.arguments[1].type === 'Literal') vety(n.arguments[1]);
    if (n.type !== 'CallExpression' || peds.slice(n.callee.start, n.callee.end) !== 'this.say') return; const b = n.arguments[0].name === 'b';
    walk(n.arguments[1], (q) => { if (q.type === 'Literal' && typeof q.value === 'string') for (const w of b ? named : ['muz', 'zena']) add(w, q.value, b ? 1 : 2); });
  });
  const radio = read('src/audio/radio.ts'); walk(parseAst(radio, { lang: 'ts' }), (n) => { if (n.type !== 'ObjectExpression') return; const p = Object.fromEntries(n.properties.map((q) => [q.key?.name, q.value])); if (p.dj) for (const e of p.dj.elements) add(p.name.value.replace(/ [\d.]+$/, '').replace(/ /g, ''), e.value, 2); });
  return { lines: [...out.values()], miss };
}
function menus(ast, cut) { const L = []; walk(ast, (n) => { if (n.type === 'CallExpression' && cut(n.callee) === 'menu' && n.arguments[0]?.type === 'Literal') L.push(n.arguments[0].value); }); return L; }

/** veta kričaná samými veľkými písmenami: hlas by krátke slová hláskoval, preto ide do malých */
const krik = (s) => (/\p{Lu}{2,}[^\p{L}]+\p{Lu}{2,}/u.test(s) ? s.replace(/[^.!?…]+/g, (v) => (/\p{Ll}/u.test(v) ? v : v.toLowerCase().replace(/\p{L}/u, (z) => z.toUpperCase()))) : s);
/** ako sa to má prečítať nahlas */
export const spoken = (s) => krik(s).replace(/(?<=\p{Ll} )ON\b/gu, 'on').replace(/\p{Lu}{4,}/gu, (w) => w[0] + w.slice(1).toLowerCase()).replace(/\*/g, '').replace(/\[([^\]]+)\]/g, '$1').replace(/[^.!?…]*\u0001[^.!?…]*[.!?…]*/g, '').replace(/€/g, 'eur').replace(/\s+/g, ' ').trim();
