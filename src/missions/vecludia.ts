import * as T from '../actors/lines';
import { hotovo, pri } from './gal';

type Opt = [string, () => unknown, boolean?];
type Menu = (id: string, first: () => string, opts: () => Opt[], bye?: string[]) => void;
/** Rozhovory so stálymi postavami Veče. Ponuka sa pripojí, keď sa postava objaví v meste. */
export function vecludia(menu: Menu, hint: (kto?: string) => string) {
  const h = hotovo, k = T.pick;
  pri.set('kukatkova', () => menu('kukatkova', () => k(['Vás poznám. Dvestodvadsať: pomáha susedom, dôvod neznámy.', 'Dobrý deň. Dnes už len počúvam. A pozerám. Ale milo.', 'Sadnite si. Dnes boli podozriví len dvaja a obaja holuby.']), () => [
    ['Čo je nové v dome?', () => k(['Pán Sekera kúpil druhý melón. Ten prvý vraj bol osamelý.', 'Tichí sa naučili tango. Teraz stoja ešte častejšie.', 'Kubko si založil vlastný zväzok. Som v ňom na prvej strane. Som na neho hrdá.', 'Papagáj z prvého hovorí celé vety. Všetky sú o mne.'])],
    ['Už si nepíšete?', () => k(['Píšem. Ale zošit sa volá Susedia a na konci každej strany je recept.', 'Len do kalendára. Kto má kedy narodeniny. To vie narobiť viac rozruchu než vražda.'])],
    ['Ako chutí polievka?', () => k(['Výborne. V piatok už otváram skôr, než zazvoní. Nech nepočúva kroky na schodoch.', 'Kristínka mi ukázala recept. Tajná prísada je, že zazvoní.'])],
    ['A čo slušný pán?', () => k(['Vrátil sa po aktovku. Dostal poradové číslo. Volal, že čaká.', 'Kravatu nechal u mňa. Uviazala som ňou muškát. Konečne niečo slušne drží.'])],
    ['Čo mám robiť ďalej?', () => hint('lano')]], ['Choďte s Bohom. Vidím vás až po roh.', 'Dovidenia. Doslova.', 'Pozdravujte dom. Celý.']));
  pri.set('ondrej', () => menu('ondrej', () => k(h('osoby') ? ['Vitaj, chlapče. Sadni si, biely je na ťahu a čierny na káve.', 'Teplá voda tečie? Tak ide všetko. Čo ty?', 'Šach je ako vodovod. Keď niekde kvapká, pozri sa o dva ťahy naspäť.'] : ['Dobrý deň. Hľadáte niekoho?']), () => [
    ['Kde ste sa naučili opravovať?', () => k(['Tridsať rokov som robil v chemičke. Tam sa rúra buď opraví, alebo sa o nej píše v novinách.', 'Od otca. On od svojho. Kľúč trinásť je u nás v rodine dlhšie než priezvisko.'])],
    ['Čo robí Nina?', () => k(['Ráta. Doma, na schodoch, aj v nedeľu. Dvadsaťštyri metrov a nespí. Je po mame.', 'Postavila most zo špagiet a vydržal viac než minulá vláda. Potom sme ho zjedli.'])],
    ['A Kristína?', () => k(['V noci zachraňuje, cez deň spí a v piatok varí. Kedy žije, to som sa ešte nedozvedel.', 'Tri deti sa po nej volajú. Jedno je chlapec, volá sa Kristián.'])],
    ['Hrávate aj so Šaľou?', () => k(['S Lanom. Cez rieku. On ťah zakričí, ja ho nepočujem, a tak sme už deväť rokov nerozhodne.', 'Zo Šale je každý ťah na dlhé čakanie. Most, rozumieš.'])],
    ['Čo mám robiť ďalej?', () => hint('lano')]], ['Drž sa. A nechoď vežou tam, kde stačí pešiak.', 'Tak zdravím! Voda nech ti tečie.', 'Dovidenia. Dvere nezamykám, len ich privri.']));
}
