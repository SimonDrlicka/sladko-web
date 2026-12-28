import * as T from '../actors/lines';
import { hotovo, pri } from './gal';

type Opt = [string, () => unknown, boolean?];
type Menu = (id: string, first: () => string, opts: () => Opt[], bye?: string[]) => void;
/** Rozhovory so stálymi postavami Veče. Ponuka sa pripojí, keď sa postava objaví v meste. */
export function vecludia(menu: Menu, hint: (kto?: string) => string) {
  const h = hotovo, k = T.pick;
  pri.set('kukatkova', () => menu('kukatkova', () => k(h('mat') ? ['Sadnite si. Figúrka, ktorá nesedí, tá sa pohne.', 'Dobrý deň, kapitán. Dnes nič nezapisujem. Zatiaľ.', 'Dvojka, počujem. Pardon. To je už zvyk.'] : h('nocna') ? ['Dvojka, počujem. Pardon, vy nie ste Dvojka.', 'Dispečing, siedme poschodie. Čo sa deje? Vidím, že nič.', 'V noci mám službu, cez deň mám názory. Sadnite si.'] : ['Vás poznám. Dvestodvadsať: pomáha susedom, dôvod neznámy.', 'Dobrý deň. Dnes už len počúvam. A pozerám. Ale milo.', 'Sadnite si. Dnes boli podozriví len dvaja a obaja holuby.']), () => [
    ['Ako ide dispečing?', () => k(['Včera volal pán s teplotou tridsaťsedem jedna. Poslala som mu pohľadnicu.', 'Dvojka už nechodí cez obrubník. Vidím jej totiž rovno do volantu.', 'Tridsať hovorov za noc. A každý povie meno aj poschodie. Raj.']), !h('nocna')],
    ['Kam išli tie zväzky?', () => k(['Odniesla si ich Nina. Vraj konečne niečo unesú.', 'Preč. Teraz si pamätám len to dobré. Je toho prekvapivo veľa.']), !h('nocna')],
    ['Čo je nové v dome?', () => k(['Pán Sekera kúpil druhý melón. Ten prvý vraj bol osamelý.', 'Tichí sa naučili tango. Teraz stoja ešte častejšie.', 'Kubko si založil vlastný zväzok. Som v ňom na prvej strane. Som na neho hrdá.', 'Papagáj z prvého hovorí celé vety. Všetky sú o mne.'])],
    ['Už si nepíšete?', () => k(['Píšem. Ale zošit sa volá Susedia a na konci každej strany je recept.', 'Len do kalendára. Kto má kedy narodeniny. To vie narobiť viac rozruchu než vražda.'])],
    ['Ešte rozhodujete šach?', () => k(['Každú sobotu. Pravidlá majú dve strany a melón má vlastný odsek.', 'Nina a Matej sú zapísaní perom. Svadba zatiaľ ceruzkou.', 'Lano chcel reklamovať mat. Ukázala som mu dátum, čas a počasie.']), !h('mat')],
    ['Ako chutí polievka?', () => k(['Výborne. V piatok už otváram skôr, než zazvoní. Nech nepočúva kroky na schodoch.', 'Kristínka mi ukázala recept. Tajná prísada je, že zazvoní.'])],
    ['A čo slušný pán?', () => k(h('mat') ? ['Sedí na lavičke náhradníkov. Má na to potvrdenie.', 'Vrátil mi pero. Moje. Zapísala som to ako pokrok.'] : ['Vrátil sa po aktovku. Dostal poradové číslo. Volal, že čaká.', 'Kravatu nechal u mňa. Uviazala som ňou muškát. Konečne niečo slušne drží.'])],
    ['Čo mám robiť ďalej?', () => hint('lano')]], ['Choďte s Bohom. Vidím vás až po roh.', 'Dovidenia. Doslova.', 'Pozdravujte dom. Celý.']));
  pri.set('ondrej', () => menu('ondrej', () => k(h('mat') ? ['Vitaj, kapitán. Figúrky sa na teba pýtali.', 'Sadni si. Dnes hráme s drevenými, tie si nepýtajú prestávku.', 'Dobre, že ideš. Matej práve dovaril. Dá sa to jesť.'] : h('osoby') ? ['Vitaj, chlapče. Sadni si, biely je na ťahu a čierny na káve.', 'Teplá voda tečie? Tak ide všetko. Čo ty?', 'Šach je ako vodovod. Keď niekde kvapká, pozri sa o dva ťahy naspäť.'] : ['Dobrý deň. Hľadáte niekoho?']), () => [
    ['Kde ste sa naučili opravovať?', () => k(['Tridsať rokov som robil v chemičke. Tam sa rúra buď opraví, alebo sa o nej píše v novinách.', 'Od otca. On od svojho. Kľúč trinásť je u nás v rodine dlhšie než priezvisko.'])],
    ['Čo robí Nina?', () => k(['Ráta. Doma, na schodoch, aj v nedeľu. Dvadsaťštyri metrov a nespí. Je po mame.', 'Postavila most zo špagiet a vydržal viac než minulá vláda. Potom sme ho zjedli.'])],
    ['A Kristína?', () => k(['V noci zachraňuje, cez deň spí a v piatok varí. Kedy žije, to som sa ešte nedozvedel.', 'Tri deti sa po nej volajú. Jedno je chlapec, volá sa Kristián.'])],
    ['Ako ide výťah?', () => k(['Ako hodinky. Chodí presne a nikto nevie prečo.', 'Nosnosť má tristodvadsať kíl alebo jednu knižnicu.']), !h('nocna')],
    ['Čo hovoríte na Mateja?', () => k(['Dobrý chlapec. Jazdcom skáče zle, ale smeti vynáša bezchybne.', 'Zo Šale, no a čo. Aspoň vie, čo je trpezlivosť.', 'V nedeľu ho nechávam vyhrať. Nehovor mu to.']), !h('mat')],
    ['Hrávate aj so Šaľou?', () => k(h('mat') ? ['S Lanom kričíme ďalej. Teraz mu odtiaľto kričí aj vlastný syn.', 'Rok nesmie nikto z nás povedať o druhom brehu nič zlé. Lano radšej kašle.'] : ['S Lanom. Cez rieku. On ťah zakričí, ja ho nepočujem, a tak sme už deväť rokov nerozhodne.', 'Zo Šale je každý ťah na dlhé čakanie. Most, rozumieš.'])],
    ['Čo mám robiť ďalej?', () => hint('lano')]], ['Drž sa. A nechoď vežou tam, kde stačí pešiak.', 'Tak zdravím! Voda nech ti tečie.', 'Dovidenia. Dvere nezamykám, len ich privri.']));
  pri.set('kristina', () => menu('kristina', () => k(['Ahoj, Dano. Nohy hore, kým je ticho.', 'Nadýchni sa. Vydýchni. Dobre, nič ti nie je.', 'Dnes bez polievky. Tá je len v piatok.']), () => [
    ['Čo pán Stonal?', () => k(['Včera mal tridsaťšesť deväť. Volal, že umiera od zdravia.', 'Priniesol nám rezne. Vraj na pozorovanie.'])],
    ['A pán Mokrý?', () => k(['Modrú lampu nad vchodom sme nechali svietiť. Odvtedy trafí domov sám.', 'Kúpil si letenku k moru. Zatiaľ spáva pri kufri.'])],
    ['Aká je nová dispečerka?', () => k(['Najlepšia, akú sme mali. Vie, kde kto býva, čo jedol a prečo nespí.', 'Raz nás poslala k chlapovi, ktorý ešte len stál na rebríku. Prišli sme presne.'])],
    ['Ako sa má Nina s Matejom?', () => k(['Dobre. Vedela som to pol roka. Nosil mi za to sušienky.', 'Konečne má kto zmerať otcovi tlak, keď Lano kričí cez rieku.']), !h('mat')],
    ['Ako zvládaš nočné?', () => k(['Káva, ticho a niekto, kto nevyleje polievku.', 'V noci sú si všetci rovní. Všetci sú v pyžame.'])],
    ['Čo mám robiť ďalej?', () => hint('lano')]], ['Drž sa. A pomaly cez obrubník.', 'Ahoj. A nech sa nestretneme v práci.', 'Zdravie, Dano. Ostatné sa dá zašiť.']));
  /* po zápase brehov sedia na lavičke pri doske */
  pri.set('nina', () => menu('nina', () => k(['Ahoj, Dano. Sedím. Je to pre mňa nové.', 'Dobrý deň. Práve nič nerátam. Už asi päť minút.', 'Dano! Pozri, ako rovno je tá doska namaľovaná.']), () => [
    ['Čo dnes rátaš?', () => k(['Dvadsaťštyri metrov. Stále. Ale odkedy mi Matej drží pravítko, ide to rýchlejšie.', 'Koľko halušiek unesie jeden otec. Podľa výpočtu ešte dve.'])],
    ['Ako si spoznala Mateja?', () => k(['Merala som priehyb mosta. Prešiel okolo na bicykli a prehli sa mi kolená.', 'Spýtal sa, či ten most unesie aj dvoch. Povedala som, že to treba vyskúšať.'])],
    ['Čo na to otec?', () => k(['V nedeľu s ním hrá šach a nechá ho vyhrať. Matej to vie. Nehovor mu to.', 'Zistil, že Matej opraví sifón. Odvtedy ho volá synak.'])],
    ['Kedy bude svadba?', () => k(['Keď bude most. Polovica hostí je z druhého brehu a má prísť načas.', 'Pani Kukátková ju vraj už má v kalendári. Nám dátum ešte neprezradila.'])],
    ['Čo mám robiť ďalej?', () => hint('lano')]], ['Ahoj. A po moste pomaly, je starší než my dvaja spolu.', 'Drž sa. Mňa drží statika.', 'Tak zatiaľ. Idem niečo prepočítať.']));
  pri.set('lanoml', () => menu('lanoml', () => k(['Nazdar, kapitán. Kôň je najedený. Teda namazaný.', 'Ahoj, Dano. Dnes som prišiel za osem minút. Protivietor spal.', 'Čau. Zvonček funguje a ja tiež.']), () => [
    ['Požičiaš mi bicykel?', () => k(['Ber, kedy chceš. Stojí vedľa dosky. Brzdí dobre, len neskoro.', 'Jasné. Len ho vráť, inak musím domov plávať.'])],
    ['Čo na to tvoj otec?', () => k(['Zvykol si. Už hovorí náš breh a ukazuje pritom na oba.', 'Vraj aspoň niekto z rodiny má vážny dôvod ísť cez rieku.'])],
    ['Prečo jazdíš na bicykli?', () => k(['Autom je to štyridsať minút. Na bicykli desať. Láska neráta, ale ja áno.', 'Kolóna je pre autá. Kôň prejde všade.'])],
    ['Ako ti ide šach?', () => k(['Lepšie. Už viem, že kôň chodí do L. Ako láska.', 'Prehral som s Ondrejom sedemkrát. Potom som pochopil, že to bola tá skúška.'])],
    ['Čo mám robiť ďalej?', () => hint('lano')]], ['Nazdar! A zvoň všade, kde sa dá.', 'Ahoj. Pozdravuj druhý breh. Teda náš.', 'Drž sa. Pravou rukou riadidlá, ľavou klobúk.']));
}
