import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human, Mode } from '../actors/human';
import { P as MA, P2 as M2 } from '../actors/body';
import type { Car } from '../veh/vehicle';
import type { Run } from './core';
import { CAST, actor, lane, rescue } from './ai';
import { hotovo } from './gal';
import { Svetlo } from './galset';
import { osoba } from './ser1';
import { VE, schovSanitku, vMiest, vratSanitku } from './veca';
import { Hladka, Reci, postavAuto } from './vecjazda';
import { dress, gate } from './side';
import { TCH } from '../ui/touch';
import { clamp, damp, hypot2, pointInRing } from '../core/util';

/** Nočné služby po misii „Nočná služba“: Dano šoféruje sanitku, Kristína ošetruje a na dispečingu sedí pani Kukátková. Každý pacient sa vezie inak. */
type Veta = [string, string];
/** jemne: nesmie ním hádzať · otras: musí ním hádzať · rychlo: na čas · hluk: treba ho uspať trúbením · okruh: len na výlet okolo nemocnice */
type Druh = 'jemne' | 'otras' | 'rychlo' | 'hluk' | 'okruh';
interface Pripad { kto: string; druh: Druh; /** nápis pri ukazovateli */ uk: string; /** podoba: číslo, druh obyvateľa, oblečenie a postoj */ s: number; k: string; look: any; mode: Mode; /** čo je počuť pri otrase */ zvuk: string; /** nevezie sa do nemocnice, ale domov */ dom?: boolean; /** po ktorej misii */ req?: string; vola: Veta[]; nastup: Veta[]; cestou: Veta[][]; /** čo sa hovorí pri otrasoch */ au: Veta[]; dobre: Veta[]; zle: Veta[] }
const KR = 'kristina', KU = 'kukatkova', P = () => g.player, R = Math.random, vyber = <T>(a: T[]): T => a[Math.floor(R() * a.length)];
const NEM: [number, number] = [17091, 5712], /** koľko pacientov je za jednu noc */ NOC = 4, /** koľko otrasov znesie jemný náklad a koľko ich treba na vytrasenie */ ZNESIE = 12, TREBA = 6;

export const PRIPADY: Pripad[] = [
  { kto: 'Rozhodca', druh: 'jemne', uk: 'Spiace psy', s: 31, k: 'muz', look: { top: 0xf2d21c, bottom: 0x17181c, shoes: 0x17181c, mask: MA.HAIR | MA.MOUST, m2: M2.KRATKE }, mode: 'hands', zvuk: 'pistalka',
    vola: [[KU, 'Dvojka, mám tu rozhodcu, ktorý zhltol píšťalku.'], [KR, 'A dýcha vôbec?'], [KU, 'Dýcha. A pri každom výdychu odpíska faul. Celá ulica je hore.']],
    nastup: [['Rozhodca', 'Dobrý večer. Faul bol jasný, len som sa zľakol vlastného hvizdu.'], [KR, 'Dýchajte zľahka. A ty jazdi zľahka, inak zobudíme všetky psy.']],
    cestou: [[['Rozhodca', 'Odpískal som tristo zápasov. Zvnútra je to prvýkrát.'], ['dano', 'A aké to je?'], ['Rozhodca', 'Oveľa objektívnejšie.']], [['Rozhodca', 'Viete, čo je zvláštne? Nikto sa so mnou neháda.']]],
    au: [[KR, 'A prvý pes je hore. Pomaly, Dano.'], ['Rozhodca', 'Pardon! To nebol faul, to bol výmoľ!'], [KR, 'Už štekajú aj tí, čo nemajú psa.']],
    dobre: [[KR, 'Píšťalka je vonku a psy spia. Toto bol čistý zápas.']], zle: [[KR, 'Zobudili sme všetko, čo má labky. Rozhodca dostal žltú kartu.']] },
  { kto: 'Pani Šľahačková', druh: 'jemne', uk: 'Torta', s: 44, k: 'zena', look: { top: 0xf6d6de, bottom: 0x8a5a7a, shoes: 0xf4f0e6, mask: MA.BUN | MA.SKIRT | MA.APRON }, mode: 'podaj', zvuk: 'plac',
    vola: [[KU, 'Dvojka, pani Šľahačková má ruku v torte. V trojposchodovej.'], [KR, 'Tak nech ju vytiahne.'], [KU, 'Nemôže. Drží v nej svoj prsteň a tortu treba ráno na svadbu.']],
    nastup: [['Pani Šľahačková', 'Opatrne! Vrchné poschodie ešte netuhlo.'], [KR, 'Na pohotovosti majú detského lekára. Ten má najmenšie ruky.']],
    cestou: [[['Pani Šľahačková', 'Hostí je osemdesiat a všetci majú radi vanilku.'], ['dano', 'A ten prsteň je nevestin?'], ['Pani Šľahačková', 'Môj. Muž si myslí, že ho mám na prste.']], [['Pani Šľahačková', 'Ak niečo odpadne, zjedzte to. Dôkazy nenechávam.']]],
    au: [['Pani Šľahačková', 'Marcipán! Práve odišiel marcipán!'], [KR, 'Mám šľahačku vo vreckách. V oboch.'], ['Pani Šľahačková', 'Ženích stratil hlavu! Ten hore, z cukru!']],
    dobre: [[KR, 'Prsteň je vonku a torta celá. Doktor si vypýtal recept.']], zle: [[KR, 'Prsteň sme našli na strope. Aj s druhým poschodím.']] },
  { kto: 'Pán Rošáda', druh: 'jemne', uk: 'Figúrky', s: 58, k: 'muz', look: { top: 0x5a4a3a, bottom: 0x3a3f4a, shoes: 0x2a2018, hair: 0xd8d4cc, mask: MA.HAIR | MA.GLASS | MA.CHECK }, mode: 'cross', zvuk: 'wood',
    vola: [[KU, 'Dvojka, pán Rošáda sa už tri hodiny nehýbe. Vidím mu do kuchyne.'], [KR, 'Je pri vedomí?'], [KU, 'Je na ťahu.']],
    nastup: [['Pán Rošáda', 'Ticho, prosím. Mám rozohranú partiu, doska ide so mnou.'], [KR, 'Srdce má v poriadku. Len rozmýšľa tak hlasno, že ho bolí hlava.']],
    cestou: [[['Pán Rošáda', 'Súper mi dal čas do rána.'], ['dano', 'A kto je ten súper?'], ['Pán Rošáda', 'Ja. Preto je to také ťažké.']], [['Pán Rošáda', 'Vidíte toho strelca? Od polnoci sa mi nepáči.']]],
    au: [['Pán Rošáda', 'Pešiak skočil pod sedadlo! To nie je dovolený ťah!'], [KR, 'Dáma mi padla do kapsy. Zavrela som ju tam.'], ['Pán Rošáda', 'Vaša zákruta mi zobrala vežu!']],
    dobre: [['Pán Rošáda', 'Mám to! Remíza! Vedel som, že sa sebe vyrovnám.']], zle: [['Pán Rošáda', 'Kde mám kráľa?'], [KR, 'Pod sedadlom. Vzdal sa ešte v zákrute.']] },
  { kto: 'Rybár', druh: 'jemne', uk: 'Voda vo vedre', s: 67, k: 'muz', look: { top: 0x4a5a3a, bottom: 0x3a4030, shoes: 0x2a3a2a, mask: MA.CAP | MA.VEST | MA.BEARD, extra: 0x8a7a4a }, mode: 'fish', zvuk: 'splash',
    vola: [[KU, 'Dvojka, rybár sa pošmykol na brehu. Koleno má ako melón.'], [KR, 'Môže chodiť?'], [KU, 'Môže, ale odmieta pustiť vedro. Je v ňom kapor.']],
    nastup: [['Rybár', 'Kapor ide so mnou. Je to jediný svedok.'], [KR, 'Dobre, ale tlak meriam len jednému z vás.']],
    cestou: [[['Rybár', 'Ťahal som ho dve hodiny. Potom ťahal on mňa.'], ['dano', 'A kto vyhral?'], ['Rybár', 'Vezieme sa obaja. To hovorí za všetko.']], [['Rybár', 'Ráno ho pustím naspäť. Len mu chcem ukázať mesto.']]],
    au: [['Rybár', 'Voda! Preliala sa mi do gumákov!'], [KR, 'Kapor sa na mňa pozerá. Vyčítavo.'], ['Rybár', 'Ešte jedna zákruta a bude dýchať ako my!']],
    dobre: [[KR, 'Koleno je ofačované a kapor má čerstvú vodu. Obaja sú na pozorovaní.']], zle: [[KR, 'Voda ostala v sanitke. Kapor býva v umývadle na chirurgii a vraj sa mu tam páči.']] },
  { kto: 'Pán Mokrý', druh: 'jemne', uk: 'Tvrdý spánok', s: 23, k: 'muz', look: { top: 0x9fc4e0, bottom: 0x9fc4e0, shoes: 0x6a4a3a, mask: MA.HAIR | MA.STRIPE, extra: 0xffffff, m2: M2.SLAPKY }, mode: 'ovieva', zvuk: 'chrap', dom: true,
    vola: [[KU, 'Dvojka, pán Mokrý zase kráča k moru. V pyžame.'], [KR, 'A spí pritom?'], [KU, 'Ako dudok. Zastal pri ceste a čaká na autobus na pláž.']],
    nastup: [['Pán Mokrý', 'Jeden spiatočný k moru. A prosil by som miesto pri okne.'], [KR, 'Nezobuď ho. Keď sa zľakne, začne plávať.']],
    cestou: [[['Pán Mokrý', 'Cítim soľ. Už tam budeme.'], [KR, 'To je dezinfekcia, pán Mokrý.']], [['Pán Mokrý', 'Zastavte pri vlnolame. Zmrzlina je na mňa.']]],
    au: [['Pán Mokrý', 'Vlny sú dnes vysoké, kapitán.'], [KR, 'Otvoril jedno oko! Pomaly!'], ['Pán Mokrý', 'Kto mi vzal lehátko?']],
    dobre: [[KR, 'Leží vo vlastnej posteli. Ráno povie, že mal krásnu dovolenku.']], zle: [['Pán Mokrý', 'Kde to som? A prečo mám v ruke uterák?'], [KR, 'Boli sme pri mori, pán Mokrý. Pršalo.']] },
  { kto: 'Kuchár', druh: 'rychlo', uk: 'Požiar v ústach', s: 12, k: 'muz', look: { top: 0xf6f6f2, bottom: 0x4a4e58, shoes: 0x1c1c20, mask: MA.HAIR | MA.APRON | MA.BELLY, wide: 1.12 }, mode: 'hands', zvuk: 'hik',
    vola: [[KU, 'Dvojka, kuchár ochutnal vlastnú omáčku. Čili dal od oka.'], [KR, 'A čo hovorí?'], [KU, 'Už štvrťhodinu len samohlásky. Celkom mu rozumiem.']],
    nastup: [['Kuchár', 'Aaa! Ooo! Íííí!'], [KR, 'Hovorí, že jedna lyžička stačila. Dano, rýchlo, na pohotovosti majú mlieko.']],
    cestou: [[['Kuchár', 'Uuu! Óóó, eee!'], [KR, 'Vraj škrtá z receptu slovo štipka.']], [['dano', 'Prečo má nemocnica celý barel mlieka?'], [KR, 'Lebo on varí každý piatok.']]],
    au: [], dobre: [['Kuchár', 'Ďakujem. Už cítim jazyk. A je to môj jazyk!']], zle: [[KR, 'Vyhorelo to samo. Ostala mu hlboká úcta k paprike.']] },
  { kto: 'Pán Sval', druh: 'rychlo', uk: 'Odvaha', s: 5, k: 'muz', look: { top: 0x23262b, bottom: 0x3a3f4a, shoes: 0xf2f2f2, hair: 0x1c130e, mask: MA.HAIR, sleeve: false, wide: 1.24, h: 1.06 }, mode: 'cross', zvuk: 'nadych',
    vola: [[KU, 'Dvojka, pán Sval konečne nabral odvahu na očkovanie.'], [KR, 'Na očkovanie sa nechodí sanitkou.'], [KU, 'Chodí, keď pri slove ihla odpadne. A váži sto dvadsať kíl.']],
    nastup: [['Pán Sval', 'Poďme rýchlo, kým si to nerozmyslím.'], [KR, 'Dano, máme presne toľko času, koľko má on odvahy.']],
    cestou: [[['Pán Sval', 'Zdvihnem dvesto kíl. Ale tie nemajú hrot.'], [KR, 'Je to ako uštipnutie komára.'], ['Pán Sval', 'O komároch nebola reč! Zastavte!']], [['Pán Sval', 'A dostanem potom nálepku?'], [KR, 'Dostanete. Veľkého dinosaura.'], ['Pán Sval', 'Tak pridajte.']]],
    au: [], dobre: [['Pán Sval', 'To už bolo? Veď to nič nebolo. A ten dinosaurus je krásny.']], zle: [[KR, 'Odvaha mu došla na prahu. Drží sa zábradlia a prosí o odklad.']] },
  { kto: 'Harmonikár', druh: 'rychlo', uk: 'Brada vydrží', s: 77, k: 'muz', look: { top: 0xf0ece0, bottom: 0x23252a, shoes: 0x1a1512, hair: 0x6a4a2a, mask: MA.HAIR | MA.BEARD | MA.VEST, extra: 0x8a1f2a }, mode: 'lean', zvuk: 'mee',
    vola: [[KU, 'Dvojka, harmonikár si privrel bradu do harmoniky.'], [KR, 'Tak nech ju roztiahne.'], [KU, 'Keď ju roztiahne, hrá. A ľudia chcú spať.']],
    nastup: [['Harmonikár', 'Nemôžem sa ani zasmiať. Hneď je z toho polka.'], [KR, 'Dano, pridaj. O chvíľu nám začne aj spievať.']],
    cestou: [[['Harmonikár', 'Pri pomalej som zadriemal a ona sa zavrela.'], ['dano', 'Kto sa zavrel?'], ['Harmonikár', 'Harmonika. Vždy na tú bradu žiarlila.']], [['Harmonikár', 'Bradu pokojne strihajte. Harmonika je po dedovi.']]],
    au: [], dobre: [['Harmonikár', 'Brada je von a harmonika celá! Zahrám vám na cestu!']], zle: [[KR, 'Bradu museli oholiť. Vyzerá o dvadsať rokov mladšie a plače.']] },
  { kto: 'Pán Ucho', druh: 'otras', uk: 'Vytrasené', s: 49, k: 'muz', look: { top: 0x3f7fae, bottom: 0xc8b48a, shoes: 0x6a4a3a, mask: MA.HAIR | MA.BELLY, m2: M2.KRATKE | M2.SLAPKY }, mode: 'hands', zvuk: 'kvap', dom: true,
    vola: [[KU, 'Dvojka, pánovi zaľahlo ucho po kúpaní. Počuje v ňom more.'], [KR, 'Aké more? Kúpal sa vo Váhu.'], [KU, 'Preto je taký znepokojený.']],
    nastup: [['Pán Ucho', 'Čože? Hovorte hlasnejšie!'], [KR, 'Dano, tú vodu treba vytriasť. Dnes výnimočne jazdi tak ako zvyčajne.']],
    cestou: [[['Pán Ucho', 'Idete veľmi potichu! Má vôbec to auto motor?'], ['dano', 'Má. Aj húkačku!'], ['Pán Ucho', 'Ďakujem, už som večeral.']], [[KR, 'Ešte trochu. Už mu z ucha kvapká.']]],
    au: [['Pán Ucho', 'Niečo mi tam čľuplo!'], [KR, 'Dobre to robíš. Ešte jeden obrubník.'], ['Pán Ucho', 'Počujem zvony! Alebo je to rezervné koleso?'], [KR, 'Vyliezla z neho malá mušľa. Vážne.'], ['Pán Ucho', 'Už to skoro počujem! Hovorte ďalej!']],
    dobre: [['Pán Ucho', 'Počujem! Počujem všetko! Čo to tu tak klope?'], [KR, 'To je náš motor. Na ten si zvyknite.']], zle: [[KR, 'Zvonka je suchý a zvnútra mokrý. Ráno príde na vysávač.']] },
  { kto: 'Pán Kocka', druh: 'otras', uk: 'Hody', s: 36, k: 'muz', look: { top: 0xc8432f, bottom: 0x2f3f5a, shoes: 0x23201c, mask: MA.HAIR | MA.CHECK | MA.GLASS }, mode: 'talk', zvuk: 'thud', dom: true,
    vola: [[KU, 'Dvojka, pán Kocka zhltol hraciu kocku pri Človeče, nehnevaj sa.'], [KR, 'To vyjde samo.'], [KU, 'Vyjde. Ale súper trvá na tom, aby najprv dohodil.']],
    nastup: [['Pán Kocka', 'Potrebujem šestku, inak ostanem navždy v domčeku.'], [KR, 'Dano, zatras s ním. Je to neobvyklé, ale medicínsky neškodné.']],
    cestou: [[['Pán Kocka', 'Hráme od nedele. Nikto nechce prehrať.'], ['dano', 'O čo hráte?'], ['Pán Kocka', 'O to, kto umyje riad. Je ho už veľa.']], [[KR, 'Podľa zvuku sa kotúľa doľava.']]],
    au: [['Pán Kocka', 'Cítim dvojku. Skúste to znova.'], ['Pán Kocka', 'Teraz je to jednotka. To sa ani neráta.'], ['Pán Kocka', 'Trojka! Lepšíme sa!'], ['Pán Kocka', 'Zase dvojka. Tú zákrutu treba ostrejšie.'], ['Pán Kocka', 'Päťka! Už len kúsok!']],
    dobre: [['Pán Kocka', 'Šestka! Mám šestku! Idem z domčeka!']], zle: [[KR, 'Padla štvorka. Súper sa smial, až sme mu museli zmerať tlak.']] },
  { kto: 'Pani Nespavá', druh: 'hluk', uk: 'Zaspáva', s: 81, k: 'zena', look: { top: 0xd8c8e8, bottom: 0xd8c8e8, shoes: 0xc890a8, hair: 0xe0dcd4, mask: MA.BUN | MA.SKIRT }, mode: 'cross', zvuk: 'chrap', dom: true,
    vola: [[KU, 'Dvojka, pani Nespavá nevie zaspať. Vraj je tu ticho.'], [KR, 'A to jej vadí?'], [KU, 'Štyridsať rokov býva pri hlavnej ceste. Bez kamiónov nezažmúri oka.']],
    nastup: [['Pani Nespavá', 'Mladý muž, urobte okolo mňa trochu hluku.'], [KR, 'Dano, trúb. Máš to na predpis.']],
    cestou: [[['Pani Nespavá', 'Krásne. Ako kamión, keď cúva do kopca.'], [KR, 'Zatvárajú sa jej oči. Pokračuj.']], [['Pani Nespavá', 'Môj muž chrápal. Keď raz prestal, celý dom sa zobudil.']]],
    au: [[KR, 'Zastonala. Potichu, Dano!'], ['Pani Nespavá', 'Kto to vypol?'], [KR, 'Pomaly. Práve sa jej začalo snívať o diaľnici.']],
    dobre: [[KR, 'Spí ako drevo. Pod okno jej nechám pustené rádio.']], zle: [['Pani Nespavá', 'Ďakujem, bolo to pekné. Ale teraz je tu zase to ticho!']] },
  { kto: 'Pán Stonal', druh: 'okruh', uk: '', s: 52, k: 'muz', look: { skin: 0xf2c6a8, top: 0x6f8fb8, bottom: 0x9fb8d4, shoes: 0x3f6f92, hair: 0xb9b2a8, extra: 0xc8483a, face: 13, mask: MA.HAIR | MA.MOUST, m2: M2.ZUPAN | M2.HLADKY | M2.SLAPKY }, mode: 'talk', zvuk: 'thud', dom: true,
    vola: [[KU, 'Dvojka, pán Stonal nameral tridsaťšesť šesť.'], [KR, 'Veď to je úplne zdravý človek.'], [KU, 'Práve preto volá. Nevie, čo si s tým počať.']],
    nastup: [['Pán Stonal', 'Nič ma nebolí. To je podozrivé.'], [KR, 'Odvezieme ho pohľadom k nemocnici a naspäť. To mu vždy pomôže.']],
    cestou: [[['Pán Stonal', 'Len ma obvezte okolo. Nech viem, že tam stále stojí.']], [[KR, 'A čo na to vaša pani?'], ['Pán Stonal', 'Spí. Vraj keď som zdravý, konečne si oddýchne.']], [['Pán Stonal', 'Keď raz ochoriem, chcem presne túto sanitku.'], [KR, 'Máte u nás predplatné, pán Stonal.']]],
    au: [], dobre: [['Pán Stonal', 'Zase mi je trochu zle. Ďakujem, to je ono!']], zle: [['Pán Stonal', 'Zase mi je trochu zle. Ďakujem, to je ono!']] },
  { kto: 'Ing. Rudolf Rampa', druh: 'rychlo', uk: 'Kŕč', s: 1, k: 'muz', look: CAST.rampa.look, mode: 'podaj', zvuk: 'hik', req: 'skok',
    vola: [[KU, 'Dvojka, inžinier Rampa má kŕč v pravej ruke.'], [KR, 'A z čoho?'], [KU, 'Z mávania. Celý deň púšťal autá cez most.']],
    nastup: [['rampa', 'Zastavovať som vydržal dvadsať rokov. Púšťať vydržím týždeň.'], [KR, 'Dano, pridaj. Šplhá sa mu to k ramenu.']],
    cestou: [[['rampa', 'Viete, že keď ľudí pustíte, usmejú sa? Nikto mi to nepovedal.']], [['rampa', 'Prosím vás, nestojte na červenú. Už sa na to nemôžem pozerať.']]],
    au: [], dobre: [['rampa', 'Doktor mi poradil, aby som mával druhou. Geniálny človek.']], zle: [[KR, 'Ruku má v sadre a na nej nápis CHOĎTE. Napísal si ho sám.']] },
];
/** čo povie Kristína na začiatku, medzi pacientmi a nad ránom */
export const ZACIATOK: Veta[][] = [[[KR, 'Nastupuj, kapitán. Je spln a každý si dnes niečo privrie.']], [[KR, 'Kávu mám, obväzy mám, teba mám. Môžeme.']], [[KR, 'Keď bude ticho, zahráme si slovný futbal. Ešte nikdy nebolo ticho.']]];
export const DALEJ = ['Ideme ďalej, alebo si už zelený?', 'Ešte jedného? Pani Kukátková už drží slúchadlo.', 'Noc je mladá. My trochu menej. Ďalší?'];
export const RANO: Veta[][] = [[[KR, 'Svitá. Toto je moja najobľúbenejšia časť. Všetci sú v poriadku a nikto ešte nevstal.']], [[KR, 'Dobrá služba. Idem spať a ty radšej tiež.']], [[KU, 'Dvojka, zapisujem: prišli všetci, odišli všetci. Dobré ráno.'], [KR, 'Dobré ráno, dispečing. Aj vy choďte spať.'], [KU, 'Ja? Ja teraz idem k oknu.']]];

/** cenu má každá minúta aj každý meter */
const plat = (L: number, q: number) => Math.round(16 + Math.min(L, 4200) / 75 + q * 24);
const kolko = (n: number) => `${n} ${n === 1 ? 'pacient' : n < 5 ? 'pacienti' : 'pacientov'}`;
/** Kto dnes volá: najprv tí, ktorých Dano ešte neviezol. */
let boli: string[] = []; function dalsi(): Pripad { const V = PRIPADY.filter((q) => !q.req || hotovo(q.req)); let N = V.filter((q) => !boli.includes(q.kto)); if (!N.length) { boli = boli.slice(-3); N = V.filter((q) => !boli.includes(q.kto)); } if (!N.length) N = V; /* dvaja rovnakí po sebe by boli nuda */ const po = PRIPADY.find((q) => q.kto === boli[boli.length - 1])?.druh, M = N.filter((q) => q.druh !== po), q = vyber(M.length ? M : N); boli.push(q.kto); return q; }
const vDome = (x: number, z: number) => { let on = false; town.okolo(x, z, 4, (b) => { if (!on && b.type !== 8 && pointInRing(x, z, b.ring)) on = true; }); return on; };
/** Dom v Šali alebo vo Veči v danej vzdialenosti, ku ktorému sa dá dôjsť po ceste. T je miesto na ceste pred ním, kde má sanitka zastať, S miesto na kraji cesty, kde stojí pacient. */
function dom(x: number, z: number, a: number, b: number) {
  let q = gate(x, z, a, b), T: [number, number] = [q.x, q.z], S = T; for (let i = 0; i < 60; i++) {
    const d = hypot2(q.x - x, q.z - z), e = town.nearest(q.x, q.z, 16, (w) => w.cls <= 2); if (e && d > a && d < b + i * 12 && !/Narcisová|Šrobára|Jazerná| \d{4}/.test(q.n) && town.roadLen(x, z, e.x, e.z) < b * 4) { const l = hypot2(q.x - e.x, q.z - e.z) || 1, o = Math.max(1.2, Math.min(l - 0.7, e.e.w / 2 + 1.5)); T = [e.x, e.z]; S = [e.x + ((q.x - e.x) / l) * o, e.z + ((q.z - e.z) / l) * o]; if (o > e.e.w / 2 + 0.2 && !vDome(...S)) break; }
    q = gate(x, z, a, b + i * 12);
  } return { n: q.n, T, S, yaw: Math.atan2(T[0] - S[0], T[1] - S[1]) };
}
/** Otrasy auta: prudké brzdenie, ostrá zákruta, obrubník alebo náraz. Volá f so silou 1 až 3. */
function otrasy(m: Run, c: Car, lim: number, f: (sila: number) => void) {
  let v: [number, number, number] | null = null, a = 0, cd = 1.5, on = true; m.on('tick', (dt: number) => {
    if (!on || g.freeze || g.busy || dt <= 0) return; const l = c.body.linvel(), w = c.body.angvel(), vF = l.x * c.fwd.x + l.z * c.fwd.z, vL = l.x * c.left.x + l.z * c.left.z; if (!v || c.kin) { v = [vF, vL, l.y]; return; }
    const s = Math.hypot((vF - v[0]) / dt - vL * w.y, (vL - v[1]) / dt + vF * w.y), y = Math.abs(l.y - v[2]); v = [vF, vL, l.y]; a = damp(a, Math.min(s, 70), 8, dt); if ((cd -= dt) > 0) return; const k = s > 130 ? 3 : a > lim * 1.8 || y > 1.7 ? 2 : a > lim || y > 1 ? 1 : 0; if (k) { cd = 0.95; f(k); }
  }); return () => { on = false; };
}

/** jedna nočná: najviac štyria pacienti, po každom sa dá skončiť */
export async function sluzba() {
  const p = P(), F = (g.save!.flags ??= {}) as Record<string, any>; let sum = 0, n = 0, /** koľkých už odviezol */ ok = 0, dokonca = false, hotova = false;
  await g.mis.job({ id: 'sluzba', name: 'Nočná', sub: 'Dvojka vyráža', ico: '', req: [], rew: 0, run: async (m) => {
    await m.fade(1, 0.45); if (p.car) p.leave(true); schovSanitku(); let hod = 22.5, kam: [number, number] = [VE.sanitka[0], VE.sanitka[1]], von = 0; const hus = [g.peds.density, g.traffic.density]; g.peds.density = Math.min(hus[0], 0.14); g.traffic.density = Math.min(hus[1], 0.35); g.police.off = true; (g as any).bezNitra = true; g.hour = hod;
    const kr = actor(m, KR, VE.kristina[0], VE.kristina[1], VE.kristina[2], 'idle'); kr.ai.mute = true; const c = m.car('sanitka', ...VE.sanitka, { vital: 'Sanitka dojazdila. Zvyšok noci si Kristína objednala náhradnú.', blip: 'Sanitka' }), r = new Reci(m); r.radio = KU; r.pauza = 5;
    m.clean(() => { [g.peds.density, g.traffic.density] = hus; g.police.off = false; (g as any).bezNitra = false; c.siren = c.hush = c.off = false; kr.ai.mute = false; }); let huka = false, maj = true; /** vybavení pacienti stoja, kým je Dano blízko */ const stari: [Human, string][] = []; m.clean(rescue(m, c, () => lane(c.pos.x, c.pos.z, kam[0], kam[1]), 100, 'Kristína poklepala na kapotu. Sanitka je *ako po operácii*.'));
    m.on('tick', (dt: number) => { while (stari[0] && hypot2(stari[0][0].x - c.pos.x, stari[0][0].z - c.pos.z) > 55) g.peds.drop(stari.shift()![1]); g.hour = hod; c.siren = maj; c.hush = !huka; if (p.car !== c && !p.lock && n && !hotova) { von += dt; m.count('Vráť sa do sanitky', `${Math.max(0, Math.ceil(15 - von))}`); if (von > 15) m.abort(`Kristína si presadla za volant. Odvezení pacienti: ${ok}, zárobok: ${sum} €.`); } else if (von) { von = 0; m.count('Vráť sa do sanitky', null); } });
    p.enter(c, true); g.peds.board(kr, c); p.yaw = c.yaw; await m.wait(0.35); void g.hud.fade(0, 0.7); r.hned(...vyber(ZACIATOK));
    for (;;) {
      const q = dalsi(); n++; if (n > 1) { hod += 1.55; if (hod >= 24) { hod -= 24; g.day++; } } const G = dom(c.pos.x, c.pos.z, n > 1 ? 200 : 140, n > 1 ? 720 : 620), h = osoba(m, q.kto, G.S[0], G.S[1], G.yaw, q.mode, q.k, q.s, { ...q.look }); h.ai.kind = 'free'; h.lookAt = null; maj = true; huka = false; kam = G.T; if (n > 1) { r.zmaz(); r.hned(...q.vola); } else r.pridaj(q.vola);
      const L0 = town.roadLen(c.pos.x, c.pos.z, ...G.T); await m.goto(...G.T, { r: 6.5, car: c, stop: true, h: 1.4, text: `Volá *${G.n}*. Vyzdvihni pacienta` }); r.zmaz(); g.hud.wipe(); g.peds.board(h, c); r.hned(...q.nastup); r.pridaj(...q.cestou);
      const D = q.dom && q.druh !== 'okruh' ? dom(c.pos.x, c.pos.z, 380, 980) : null, L1 = q.druh === 'okruh' ? town.roadLen(c.pos.x, c.pos.z, ...NEM) + town.roadLen(...NEM, ...G.T) : town.roadLen(c.pos.x, c.pos.z, ...(D ? D.T : NEM)); const k = await jazda(m, r, c, q, q.druh === 'okruh' ? G.T : D ? D.T : NEM, L1, D?.n || G.n, (on) => { huka = on; }, (a) => { kam = a; });
      /* vystúpi pri dverách */ r.zmaz(); r.on = false; huka = false; await r.ticho(true); maj = k.v > 0.02 || !!q.dom; const dob = k.v > 0.02; await zaver(m, c, h, dob ? q.dobre : q.zle); r.on = true; const pl = plat(L0 + L1, k.v); sum += pl; ok++; F.sluzba = (F.sluzba || 0) + 1; p.earn(pl, `pacient ${n} z ${NOC}`); odmena(F.sluzba); stari.push([h, q.kto]); h.set(dob ? 'wave' : 'idle');
      if (n >= NOC) break; const d = await g.hud.dialog(CAST.kristina.n, vyber(DALEJ), ['Ideme ďalej', 'Na dnes stačí'], kr.car ? kr : null); if (m.dead) break; if (d) break;
    }
    /* svitanie pred panelákom */ hotova = true; m.count('Vráť sa do sanitky', null); await m.fade(1, 0.6); r.on = false; hod = 6.3; if (g.hour > 12) g.day++; maj = false; p.leave(true); if (kr.car) g.peds.unboard(kr); postavAuto(c, ...VE.sanitka); const A: [number, number, number, number] = [...VE.kristina, 0], at = (x: number, z: number) => vMiest(A, x, z), k0 = at(0, 0.3), d0 = at(1.5, 0.75); kr.x = k0[0]; kr.z = k0[1]; kr.y = town.height(...k0); kr.yaw = A[2] + 0.55; kr.ai.kind = 'free'; kr.set('idle'); p.warp(d0[0], d0[1], A[2] - 0.75); g.phys.stream(d0[0], d0[1], true); await m.wait(0.5); void g.hud.fade(0, 0.9);
    const P1 = at(1.9, 4.4), P2 = at(1.2, 3.7), L = at(0.75, 0.4); await m.cut([{ p: [P1[0], town.height(...P1) + 1.75, P1[1]], q: [P2[0], town.height(...P2) + 1.6, P2[1]], l: [L[0], town.height(...L) + 1.3, L[1]], t: 4.2, fov: 40, say: vyber(RANO) }]); dokonca = true; await m.fade(1, 0.35);
  } });
  if (!dokonca) return; vratSanitku(); g.hour = 6.35; void g.hud.fade(0, 0.8); g.hud.big('KONIEC SLUŽBY', `${kolko(ok)} · ${sum} €`, 'pass', 4);
}
/** cesta s pacientom; vráti, ako dobre dopadla (0 až 1) */
async function jazda(m: Run, r: Reci, c: Car, q: Pripad, T: [number, number], L: number, adr: string, hukaj: (on: boolean) => void, ide: (a: [number, number]) => void) {
  const p = P(), S: (() => void)[] = [], off = () => { S.forEach((f) => f()); S.length = 0; }; let v = 1, k = 0, /** už je po všetkom, stačí zastaviť */ hot = false; m.clean(off); const kde = q.dom ? `Odvez pacienta domov: *${adr}*` : 'Odvez pacienta do *nemocnice*', zvuk = (s = 1) => g.snd.play(q.zvuk, c.pos.x, c.pos.z, Math.min(1, 0.55 + s * 0.2)); ide(T);
  if (q.druh === 'jemne') {
    let z = ZNESIE; const uk = () => m.count(q.uk, `${Math.max(0, z)} z ${ZNESIE}`); uk(); S.push(new Hladka(c).zapni(), () => m.count(q.uk, null)); g.hud.help(TCH ? 'Tento sa vezie *jemne*. Plyn aj brzdu len ťukaj a pred zákrutou spomaľ skoro.' : 'Tento sa vezie *jemne*. *[W]* aj *[S]* len ťukaj a pred zákrutou spomaľ skoro.', 'sluJ', 11);
    S.push(otrasy(m, c, 4.6, (s) => { if (z <= 0) return; z -= s; zvuk(s); p.shake = Math.max(p.shake, 0.25 * s); if (q.uk === 'Spiace psy') setTimeout(() => g.snd.play('haf', c.pos.x + 14, c.pos.z + 9, 0.8), 350); if (q.uk === 'Torta') g.fx.bits(7, c.pos.x, c.pos.y + 2, c.pos.z, 5 * s, 0xfff4ec, 2); const e = [2, 6, 10].findIndex((w) => ZNESIE - z >= w && k <= [2, 6, 10].indexOf(w)); if (e >= 0 && q.au[e]) { k = e + 1; r.hned(q.au[e]); } uk(); v = clamp(z / ZNESIE); }));
  } else if (q.druh === 'otras') {
    v = 0; const uk = () => m.count(q.uk, `${k} zo ${TREBA}`); uk(); S.push(() => m.count(q.uk, null)); g.hud.help(TCH ? 'Tohto treba *vytriasť*. Prudko brzdi, skáč cez obrubníky, zatáčaj s *[RUČNÁ]*. Treba šesť otrasov.' : 'Tohto treba *vytriasť*. Prudko brzdi, skáč cez obrubníky, zatáčaj s ručnou *[Medzerník]*. Treba šesť otrasov.', 'sluO', 12);
    S.push(otrasy(m, c, 7.4, (s) => { if (hot) return; k++; zvuk(s); p.shake = Math.max(p.shake, 0.4 * s); uk(); if (k >= TREBA) { hot = true; v = 1; r.zmaz(); g.snd.ui('check'); m.obj('Podarilo sa! *Zastav*, pacient vystupuje'); m.nogoal(); } else if (q.au[k - 1]) r.hned(q.au[k - 1]); }));
  } else if (q.druh === 'rychlo') {
    hukaj(true); const s = Math.round(17 + L / 14.2), t = m.timer(q.uk, s, () => { v = 0; g.hud.toast('Nestihli sme to. Pacienta aj tak dovez.'); }); S.push(() => t.stop()); m.on('tick', () => { if (S.length && v > 0) v = clamp(0.45 + 0.75 * (t.left() / s), 0.05, 1); });
  } else if (q.druh === 'hluk') {
    v = 0; let e = 0.05, spi = false, tr = 0; hukaj(true); S.push(() => m.bar('Zaspáva', -1), () => m.bar('Spí', -1)); g.hud.help(TCH ? 'Pani potrebuje *hluk*. Drž *[TRÚB]* a jazdi rýchlo. Keď zaspí, choď *potichu* a jemne.' : 'Pani potrebuje *hluk*. Drž *[H]* a jazdi rýchlo. Keď zaspí, choď *potichu* a jemne.', 'sluH', 12);
    m.on('tick', (dt: number) => { if (!S.length || g.freeze || g.busy) return; if (!spi) { e = clamp(e + dt * (c.horn > 0 ? 0.062 : c.kmh > 60 ? 0.012 : -0.012)); m.bar('Zaspáva', e); if (e >= 1) { spi = true; v = 1; hukaj(false); m.bar('Zaspáva', -1); r.zmaz(); r.hned([KR, 'Zaspala. Od tejto chvíle ani pípnuť.']); zvuk(); } } else { tr += dt; if (c.horn > 0 && tr > 2) e -= dt * 0.8; e = Math.min(1, e + dt * 0.01); v = e; m.bar('Spí', e); if (tr > 7) { tr = 2.1; zvuk(-0.4); } if (e <= 0.02) { spi = false; e = 0.45; tr = 0; v = 0; hukaj(true); m.bar('Spí', -1); r.hned(q.au[1]); } } });
    S.push(otrasy(m, c, 6.2, (s) => { if (!spi) return; e -= 0.14 * s; if (k++ < 2) r.hned(q.au[k === 1 ? 0 : 2]); }));
  } else { /* okruh: najprv popri nemocnici */ ide(NEM); await m.goto(NEM[0], NEM[1], { r: 9, car: c, h: 1.6, text: 'Prejdi s pánom Stonalom *okolo nemocnice*' }); r.hned(['Pán Stonal', 'Svieti sa tam. Krása. Môžeme ísť domov.']); ide(T); }
  m.obj(kde); m.goal(T[0], T[1], 6.5, 1.6); await m.until(() => p.car === c && Math.abs(c.speed) < 2 && (hot || hypot2(c.pos.x - T[0], c.pos.z - T[1]) < 7.5)); m.nogoal(); m.obj(''); g.snd.ui('check'); off(); return { v };
}
/** pacient vystúpi a rozlúči sa */
async function zaver(m: Run, c: Car, h: Human, L: Veta[]) {
  g.hud.wipe(); g.peds.unboard(h); const s = [c.world(-3.9, 0, 3.5), c.world(-3.2, 0, 3.0)].map((q) => [q.x, q.z] as [number, number]), y = town.height(h.x, h.z); h.ai.kind = 'free'; h.lookAt = null; h.yaw = Math.atan2(s[0][0] - h.x, s[0][1] - h.z) + 0.25; const vP = L[0][0] !== KR && L[0][0] !== KU;
  const sv = new Svetlo(...([(s[1][0] + h.x) / 2, (s[1][1] + h.z) / 2] as [number, number]), 3.4, 0xfff0dc, 0.9); m.clean(() => sv.off()); h.set(vP ? 'talk' : 'idle'); c.ctl.thr = c.ctl.steer = 0; c.ctl.brk = 1; await m.cut([{ p: [s[0][0], y + 1.65, s[0][1]], q: [s[1][0], y + 1.55, s[1][1]], l: [h.x, y + 1.28, h.z], t: 3.4, fov: 38, say: L }]); sv.off();
}
/** za verné služby */
function odmena(n: number) {
  if (n === 8) { dress({ top: 0xd0342c, bottom: 0xc22e28, extra: 0xe9e24a, mask: (P().h.look.mask & ~(MA.HOOD | MA.SUIT | MA.TIE | MA.CHECK | MA.STRIPE | MA.DUNG)) | MA.VEST, sleeve: true }); g.hud.big('ÔSMY PACIENT', 'Kristína ti dala záchranársku bundu. Visí aj v babkinej skrini.', 'pass', 4.5); }
  if (n === 20) { (g.save!.own ??= []).push({ id: 'sanitka', col: 0xf4f6f6, plate: 112 }); g.hud.big('DVADSIATY PACIENT', 'Vyradená sanitka je tvoja. Zoli ti ju kedykoľvek privezie.', 'pass', 4.5); }
}
