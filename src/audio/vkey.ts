/** Kľúč nahrávky: kto a čo hovorí. Rovnaký kód používa hra aj tools/voice, preto tu nesmú byť importy. */
export const speaker = (w: string) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(' ').pop()!;
/** Obyvatelia bez mena: tri mužské a tri ženské hlasy, každý chodec má ten svoj podľa čísla. */
export const STREET: Record<string, string[]> = { muz: ['muz', 'muz2', 'muz3'], zena: ['zena', 'zena2', 'zena3'] };
/** Čísla sa do kľúča nerátajú: „Máš ich 3“ a „Máš ich 7“ je tá istá nahrávka. */
export function vkey(who: string, text: string) {
  text = text.replace(/\d+/g, '#');
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; b ^= b >>> 13; }
  return `${speaker(who)}-${a.toString(36)}${(b >>> 0).toString(36)}`;
}
