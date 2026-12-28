import * as T from '../actors/lines';
import { hotovo, pri } from './gal';

type Opt = [string, () => unknown, boolean?];
type Menu = (id: string, first: () => string, opts: () => Opt[], bye?: string[]) => void;
/** Rozhovory so stálymi postavami Veče. Ponuka sa pripojí, keď sa postava objaví v meste. */
export function vecludia(menu: Menu, hint: (kto?: string) => string) {
  const h = hotovo, k = T.pick;
  pri.set('kukatkova', () => menu('kukatkova', () => k(h('nocna') ? ['Dvojka, počujem. Pardon, vy nie ste Dvojka.', 'Dispečing, siedme poschodie. Čo sa deje? Vidím, že nič.', 'V noci mám službu, cez deň mám názory. Sadnite si.'] : ['Vás poznám. Dvestodvadsať: pomáha susedom, dôvod neznámy.', 'Dobrý deň. Dnes už len počúvam. A pozerám. Ale milo.', 'Sadnite si. Dnes boli podozriví len dvaja a obaja holuby.']), () => [
    ['Ako ide dispečing?', () => k(['Včera volal pán s teplotou tridsaťsedem jedna. Poslala som mu pohľadnicu.', 'Dvojka už nechodí cez obrubník. Vidím jej totiž rovno do volantu.', 'Tridsať hovorov za noc. A každý povie meno aj poschodie. Raj.']), !h('nocna')],
    ['Kam išli tie zväzky?', () => k(['Odniesla si ich Nina. Vraj konečne niečo unesú.', 'Preč. Teraz si pamätám len to dobré. Je toho prekvapivo veľa.']), !h('nocna')],
    ['Čo je nové v dome?', () => k(['Pán Sekera kúpil druhý melón. Ten prvý vraj bol osamelý.', 'Tichí sa naučili tango. Teraz stoja ešte častejšie.', 'Kubko si založil vlastný zväzok. Som v ňom na prvej strane. Som na neho hrdá.', 'Papagáj z prvého hovorí celé vety. Všetky sú o mne.'])],
    ['Už si nepíšete?', () => k(['Píšem. Ale zošit sa volá Susedia a na konci každej strany je recept.', 'Len do kalendára. Kto má kedy narodeniny. To vie narobiť viac rozruchu než vražda.'])],
    ['Ako chutí polievka?', () => k(['Výborne. V piatok už otváram skôr, než zazvoní. Nech nepočúva kroky na schodoch.', 'Kristínka mi ukázala recept. Tajná prísada je, že zazvoní.'])],
    ['A čo slušný pán?', () => k(['Vrátil sa po aktovku. Dostal poradové číslo. Volal, že čaká.', 'Kravatu nechal u mňa. Uviazala som ňou muškát. Konečne niečo slušne drží.'])],
    ['Čo mám robiť ďalej?', () => hint('lano')]], ['Choďte s Bohom. Vidím vás až po roh.', 'Dovidenia. Doslova.', 'Pozdravujte dom. Celý.']));
  pri.set('ondrej', () => menu('ondrej', () => k(h('osoby') ? ['Vitaj, chlapče. Sadni si, biely je na ťahu a čierny na káve.', 'Teplá voda tečie? Tak ide všetko. Čo ty?', 'Šach je ako vodovod. Keď niekde kvapká, pozri sa o dva ťahy naspäť.'] : ['Dobrý deň. Hľadáte niekoho?']), () => [
    ['Kde ste sa naučili opravovať?', () => k(['Tridsať rokov som robil v chemičke. Tam sa rúra buď opraví, alebo sa o nej píše v novinách.', 'Od otca. On od svojho. Kľúč trinásť je u nás v rodine dlhšie než priezvisko.'])],
    ['Čo robí Nina?', () => k(['Ráta. Doma, na schodoch, aj v nedeľu. Dvadsaťštyri metrov a nespí. Je po mame.', 'Postavila most zo špagiet a vydržal viac než minulá vláda. Potom sme ho zjedli.'])],
    ['A Kristína?', () => k(['V noci zachraňuje, cez deň spí a v piatok varí. Kedy žije, to som sa ešte nedozvedel.', 'Tri deti sa po nej volajú. Jedno je chlapec, volá sa Kristián.'])],
    ['Ako ide výťah?', () => k(['Ako hodinky. Chodí presne a nikto nevie prečo.', 'Nosnosť má tristodvadsať kíl alebo jednu knižnicu.']), !h('nocna')],
    ['Hrávate aj so Šaľou?', () => k(['S Lanom. Cez rieku. On ťah zakričí, ja ho nepočujem, a tak sme už deväť rokov nerozhodne.', 'Zo Šale je každý ťah na dlhé čakanie. Most, rozumieš.'])],
    ['Čo mám robiť ďalej?', () => hint('lano')]], ['Drž sa. A nechoď vežou tam, kde stačí pešiak.', 'Tak zdravím! Voda nech ti tečie.', 'Dovidenia. Dvere nezamykám, len ich privri.']));
  pri.set('kristina', () => menu('kristina', () => k(['Ahoj, Dano. Nohy hore, kým je ticho.', 'Nadýchni sa. Vydýchni. Dobre, nič ti nie je.', 'Dnes bez polievky. Tá je len v piatok.']), () => [
    ['Čo pán Stonal?', () => k(['Včera mal tridsaťšesť deväť. Volal, že umiera od zdravia.', 'Priniesol nám rezne. Vraj na pozorovanie.'])],
    ['A pán Mokrý?', () => k(['Modrú lampu nad vchodom sme nechali svietiť. Odvtedy trafí domov sám.', 'Kúpil si letenku k moru. Zatiaľ spáva pri kufri.'])],
    ['Aká je nová dispečerka?', () => k(['Najlepšia, akú sme mali. Vie, kde kto býva, čo jedol a prečo nespí.', 'Raz nás poslala k chlapovi, ktorý ešte len stál na rebríku. Prišli sme presne.'])],
    ['Ako zvládaš nočné?', () => k(['Káva, ticho a niekto, kto nevyleje polievku.', 'V noci sú si všetci rovní. Všetci sú v pyžame.'])],
    ['Čo mám robiť ďalej?', () => hint('lano')]], ['Drž sa. A pomaly cez obrubník.', 'Ahoj. A nech sa nestretneme v práci.', 'Zdravie, Dano. Ostatné sa dá zašiť.']));
}
