/** Kľúč nahrávky: kto a čo hovorí. Rovnaký kód používa hra aj tools/voice, preto tu nesmú byť importy. */
export const speaker = (w: string) => { const s = w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(' ').pop()!; return TIE[s] || s; };
/** Celé mená postáv (podľa posledného slova) a ľudia s jednou vetou, ktorým stačí hlas z ulice. */
const TIE: Record<string, string> = { sachta: 'vendo', kufrik: 'duri', hadica: 'dodo', banky: 'strazca', okienka: 'bankarka', reflektorova: 'lola', technik1: 'technik', dispecer: 'rudo', klientka: 'zena', dazdnikom: 'zena', divacka: 'zena2', okna: 'zena2', zastavky: 'zena3', taskou: 'zena3', kolena: 'zena3', skrine: 'muz', balkona: 'muz2', klient: 'muz3', psom: 'muz3',
  /* Sereď; z reproduktora hovorí Čistá a z haldy Nikel, len to hráč ešte nevie */ strazny: 'janko', obuskova: 'marienka', reproduktora: 'cista', haldy: 'nikel', schodov: 'zena', druheho: 'zena', studentka: 'zena2', ucitelka: 'zena2', rade: 'zena3', rozarka: 'zena3', ferko: 'muz', deti: 'muz', obleku: 'muz2', kufrom: 'muz2', spatposli: 'muz2', rybar: 'muz3', bicyklom: 'muz3', majster: 'muz3', dozor: 'policajt',
  /* Senec */ pena: 'avivaz', snorchel: 'palo', mobil: 'vytah', vincko: 'muz3', vnucka: 'zena2', turista: 'muz2', turistka: 'zena', dovolenkar: 'muz', dovolenkarka: 'zena2', uterakom: 'muz2', kolesom: 'zena', pokladnicka: 'zena3', bazene: 'zena', laco: 'muz2', emil: 'muz', vierka: 'zena2', plutva: 'muz', vlnka: 'zena2',
  /* gymnázium v Galante */ rovnikova: 'klara', desiata: 'miso',
  /* pán Polovica */ rozhlas: 'vytah', masinfira: 'muz3', rusnovodic: 'muz3', kvido: 'pizzar',
  /* Veča: susedia z paneláka */ sach: 'muz3', remizova: 'zena3', pesiak: 'muz', ticha: 'zena', tichy: 'muz2', sprava: 'muz3', pedal: 'muz2', prachova: 'zena', fikusova: 'zena3', mokry: 'muz', sekera: 'muz2', marek: 'muz', novotny: 'muz3', matrikarka: 'zena2', svokra: 'zena3', svadobcan: 'muz2', svadobcianka: 'zena', stonal: 'muz3', stonalova: 'zena3', dispecerka: 'zena2', nocnej: 'muz', mobilom: 'miso',
  /* Šaľa */ nevestak: 'nevesta', zenichk: 'zenich', langosom: 'muz2', cestujuci: 'muz3', krik1: 'krik', krik2: 'krik', krik3: 'krik', krik4: 'krik',
  /* nočné služby vo Veči */ rozhodca: 'muz3', slahackova: 'zena2', rosada: 'muz3', kuchar: 'muz2', sval: 'muz', harmonikar: 'muz2', ucho: 'muz3', kocka: 'muz', nespava: 'zena3' };
/** Obyvatelia bez mena: tri mužské a tri ženské hlasy, každý chodec má ten svoj podľa čísla. */
export const STREET: Record<string, string[]> = { muz: ['muz', 'muz2', 'muz3'], zena: ['zena', 'zena2', 'zena3'] };
/** Čísla sa do kľúča nerátajú: „Máš ich 3“ a „Máš ich 7“ je tá istá nahrávka. */
export function vkey(who: string, text: string) {
  text = text.replace(/\d+/g, '#');
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; b ^= b >>> 13; }
  return `${speaker(who)}-${a.toString(36)}${(b >>> 0).toString(36)}`;
}
