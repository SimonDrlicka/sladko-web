// Hlasy postáv cez Google Chirp 3 HD alebo ElevenLabs. Návod: tools/voice/README.md
import fs from 'node:fs';
import { lines } from './lines.mjs';

const at = (f) => new URL('../../' + f, import.meta.url), load = (f, d) => (fs.existsSync(at(f)) ? JSON.parse(fs.readFileSync(at(f), 'utf8')) : d), save = (f, v) => fs.writeFileSync(at(f), JSON.stringify(v, null, 2) + '\n');
const CAST = 'tools/voice/cast.json', MADE = 'tools/voice/made.json', CLIPS = 'src/audio/clips.json', DIR = 'src/assets/voice/';
const [cmd, ...rest] = process.argv.slice(2), has = (k) => rest.includes('--' + k), opt = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1]; };
const GO = has('google') || (!has('eleven') && !!process.env.GOOGLE_TTS_API_KEY), F = GO ? 'google' : 'voice_id'; /* pole v cast.json */
const API = GO ? process.env.GOOGLE_TTS_URL || 'https://texttospeech.googleapis.com' : process.env.ELEVENLABS_URL || 'https://api.elevenlabs.io', KEY = GO ? process.env.GOOGLE_TTS_API_KEY : process.env.ELEVENLABS_API_KEY, SK = 'sk-SK';
const die = (s) => { console.error(s); process.exit(1); }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cast = load(CAST, {}), { lines: L, miss } = lines(), voice = (w) => cast[w]?.[F] || cast[cast[w]?.ako]?.[F] || '';

/** dĺžka mp3 v sekundách a hlasitosť, spočítané po rámcoch. Hlasitosť je krok kvantovania hlasnejšej časti: reč má vyše 140, ticho nulu. */
function rozbor(b) {
  const G = []; let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0, t = 0;
  while (i + 4 < b.length) {
    if (b[i] !== 255 || (b[i + 1] & 0xe6) !== 0xe2) { i++; continue; }
    const v1 = ((b[i + 1] >> 3) & 3) === 3, v25 = ((b[i + 1] >> 3) & 3) === 0, br = (v1 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[b[i + 2] >> 4], sr = [44100, 48000, 32000][(b[i + 2] >> 2) & 3] / (v1 ? 1 : v25 ? 4 : 2);
    if (!br || !sr) { i++; continue; }
    const s = i + (b[i + 1] & 1 ? 4 : 6), mono = b[i + 3] >> 6 === 3, bit = (o, m) => { let v = 0; for (let q = o; q < o + m; q++) v = (v << 1) | ((b[s + (q >> 3)] >> (7 - (q & 7))) & 1); return v; }, o = v1 ? (mono ? 18 : 20) : mono ? 9 : 10; G.push(bit(o, 12) ? bit(o + 21, 8) : 0);
    i += Math.floor(((v1 ? 144000 : 72000) * br) / sr) + ((b[i + 2] >> 1) & 1); t += (v1 ? 1152 : 576) / sr;
  }
  G.sort((a, b) => a - b); return { t, hlas: G[Math.floor(G.length * 0.85)] || 0 };
}
const seconds = (b) => rozbor(b).t, tiche = (b) => rozbor(b).hlas < 130;

async function call(path, body) {
  if (!KEY) die('Chýba kľúč. Do súboru .env v koreni projektu daj riadok GOOGLE_TTS_API_KEY=... alebo ELEVENLABS_API_KEY=...');
  for (let n = 0; ; n++) {
    let r; try { r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: { [GO ? 'x-goog-api-key' : 'xi-api-key']: KEY, ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) }); } catch (e) { if (n < 4) { await sleep(1500 * 2 ** n); continue; } throw e; }
    if (r.ok) return r; const t = (await r.text()).slice(0, 400);
    if ((r.status === 429 || r.status >= 500) && n < 5) { await sleep(1500 * 2 ** n); continue; }
    throw new Error(`${GO ? 'Google' : 'ElevenLabs'} ${r.status}: ${t}`);
  }
}

if (cmd === 'lines') {
  const C = {}; for (const l of L) { const c = (C[l.who] ??= { postava: l.who, 'príbeh': 0, 'ulica a rádio': 0, znakov: 0 }); c[l.tier === 1 ? 'príbeh' : 'ulica a rádio']++; c.znakov += l.text.length; }
  console.table(Object.values(C)); for (const t of [1, 2]) { const q = L.filter((l) => l.tier === t); console.log(`${t === 1 ? 'Príbeh' : 'Ulica a rádio (--all)'}: ${q.length} replík, ${q.reduce((a, l) => a + l.text.length, 0)} znakov`); }
  if (has('text')) for (const l of L) console.log(`${l.who}: ${l.text}`); if (has('miss')) console.log(miss.join('\n'));
  if (has('check')) { const clips = load(CLIPS, {}), je = (l) => fs.existsSync(at(DIR + l.id + '.mp3')), nema = L.filter((l) => !je(l) || !clips[l.id]), t = L.filter((l) => je(l) && tiche(fs.readFileSync(at(DIR + l.id + '.mp3')))); console.log(`Bez nahrávky: ${nema.length} replík, ${nema.reduce((a, l) => a + l.text.length, 0)} znakov. Tichých nahrávok: ${t.length}${t.map((l) => `\n  ${l.id}  ${l.who}: ${l.text}`).join('')}`); }
  const no = [...new Set(L.map((l) => l.who))].filter((w) => !cast[w]); if (no.length) die('V cast.json chýbajú: ' + no.join(', '));
} else if (cmd === 'cast') {
  const V = []; let next = ''; if (GO) V.push(...((await (await call('/v1/voices?languageCode=' + SK)).json()).voices || []).filter((v) => v.name.includes('Chirp3-HD')).map((v) => ({ voice_id: v.name, name: v.name.split('-').pop(), labels: { gender: v.ssmlGender, language: 'slovak' } }))); else do { const r = await (await call(`/v2/voices?page_size=100${next && '&next_page_token=' + encodeURIComponent(next)}`)).json(); V.push(...r.voices); next = r.has_more ? r.next_page_token : ''; } while (next);
  const lab = (v, k) => String(v.labels?.[k] || '').toLowerCase().replace(/[ -]/g, '_'), sk = (v) => (v.verified_languages || []).some((q) => q.language === 'sk') || /slova?k/.test(lab(v, 'language') + lab(v, 'accent') + v.name.toLowerCase());
  console.log(`Hlasov v účte: ${V.length}, z toho slovenských: ${V.filter(sk).length}`); if (has('list')) for (const v of V) console.log(`${v.voice_id}  ${v.name}  ${lab(v, 'gender')} ${lab(v, 'age')} ${sk(v) ? 'SK' : ''}  ${v.preview_url || ''}`);
  const seen = new Set(V.map((v) => v.voice_id)), used = new Set(Object.values(cast).map((c) => c[F]).filter(Boolean)), n = {}; for (const l of L) n[l.who] = (n[l.who] || 0) + l.text.length;
  for (const w of Object.keys(cast).sort((a, b) => (n[b] || 0) - (n[a] || 0))) { const c = cast[w]; if (c.ako || (c[F] && seen.has(c[F]))) continue; if (c[F]) console.log(`! ${w}: hlas ${c[F]} v účte nie je, nechávam ho tak`); if (c[F]) continue;
    const G = V.filter((v) => lab(v, 'gender') === c.pohlavie), sc = (v) => (used.has(v.voice_id) ? 0 : 10) + (sk(v) ? 4 : 0) + (lab(v, 'age') === c.vek ? 3 : 0), b = G.sort((x, y) => sc(y) - sc(x))[0]; if (!b) { console.log(`! ${w}: nenašiel sa hlas (${c.pohlavie})`); continue; }
    if (used.has(b.voice_id)) console.log(`! ${w}: rôznych hlasov je málo, delí sa o ${b.name}`); used.add(b.voice_id); c[F] = b.voice_id; if (!GO) c.hlas = b.name; }
  save(CAST, cast); console.table(Object.entries(cast).map(([w, c]) => ({ postava: w, opis: c.opis, hlas: c.ako && !c[F] ? '= ' + c.ako : GO ? (c.google || '').split('-').pop() : c.hlas })));
} else if (cmd === 'make') {
  const model = GO ? 'chirp3-hd' : opt('model', process.env.ELEVENLABS_MODEL || 'eleven_v3'), only = opt('who')?.split(','), made = load(MADE, {}), clips = load(CLIPS, {}); fs.mkdirSync(at(DIR), { recursive: true });
  const live = new Set(L.map((l) => l.id)), sig = (l) => `${voice(l.who)}|${model}${GO && cast[l.who].tempo ? '|' + cast[l.who].tempo : ''}`; let T = L.filter((l) => (only ? only.includes(l.who) : has('all') || l.tier === 1));
  if (has('sample')) T = [...new Set(T.map((l) => l.who))].map((w) => T.filter((l) => l.who === w).sort((a, b) => Math.abs(a.text.length - 70) - Math.abs(b.text.length - 70))[0]);
  const no = [...new Set(T.map((l) => l.who))].filter((w) => !voice(w)); if (no.length) die(`Bez hlasu: ${no.join(', ')}. Spusti najprv npm run voice:cast`);
  /* hotové sa preskočí, kým sa nezmení hlas, model alebo text */ T = T.filter((l) => has('force') || made[l.id] !== sig(l) || !fs.existsSync(at(DIR + l.id + '.mp3')));
  const chars = T.reduce((a, l) => a + l.text.length, 0); console.log(`Vyrobí sa ${T.length} replík, ${chars} znakov, model ${model}.`); if (has('dry')) process.exit();
  let done = 0, err = null; const Q = [...T], flush = () => { const s = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))); save(MADE, s(made)); save(CLIPS, s(clips)); };
  const bad = [], nema = []; const work = async () => { for (let l; !err && (l = Q.shift()); ) { try {
    let b; for (let n = 0; n < 3; n++) { b = GO ? Buffer.from((await (await call('/v1/text:synthesize', { input: { text: l.text }, voice: { languageCode: SK, name: voice(l.who) }, audioConfig: { audioEncoding: 'MP3', ...(cast[l.who].tempo && { speakingRate: cast[l.who].tempo }) } })).json()).audioContent, 'base64') : Buffer.from(await (await call(`/v1/text-to-speech/${voice(l.who)}?output_format=mp3_44100_64`, { text: l.text, model_id: model, ...(model.includes('multilingual_v2') ? {} : { language_code: 'sk' }), voice_settings: { stability: 0.5, similarity_boost: 0.75, ...cast[l.who].nastavenia } })).arrayBuffer()); if (!tiche(b) && seconds(b) < 3 + l.text.length * 0.13) break; /* služba občas pridá šum, vetu zopakuje alebo vráti ticho */ if (n === 2) (tiche(b) ? nema : bad).push(`${l.who}: ${l.text}`); }
    if (tiche(b)) continue; /* tichú neuloží: v hre zaznie systémový hlas a ďalšie spustenie to skúsi znova */
    if (b.length < 500) throw new Error(`${l.id}: prázdna nahrávka`); fs.writeFileSync(at(DIR + l.id + '.mp3'), b); made[l.id] = sig(l); clips[l.id] = +seconds(b).toFixed(2); done++; if (done % 10 === 0) flush(); console.log(`${done}/${T.length}  ${l.who}: ${l.text.slice(0, 70)}`);
  } catch (e) { err ??= e; } } };
  await Promise.all([work(), work()]);
  if (has('prune')) for (const id of Object.keys(clips)) if (!live.has(id)) { fs.rmSync(at(DIR + id + '.mp3'), { force: true }); delete clips[id]; delete made[id]; } flush();
  if (err) die(`Hotových ${done}, potom chyba: ${err.message}\nHotové ostáva, stačí príkaz spustiť znova.`); if (nema.length) console.log(`! Služba vrátila ticho aj na tretí pokus, tieto vety ostali bez nahrávky:\n${nema.join('\n')}`); if (bad.length) console.log(`! Podozrivo dlhé aj po troch pokusoch, vypočuj si ich:\n${bad.join('\n')}`); console.log('Hotovo. Vypočuj si to: npm run dev');
} else die('Použitie: lines | cast | make');
