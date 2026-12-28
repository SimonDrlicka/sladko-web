# Nastavenie mapy: Šaľa s Večou, Kajal, Topoľnica, Kráľová nad Váhom, Dlhá nad Váhom, priehrada, rozostavaný obchvat a chemička. Číta ho g_common.py, súradnice sú x na východ a y na sever v metroch.
STARE=['town.json','galanta.json','sered.json','senec.json']       # mapa, na ktorú sa nadväzuje (v poradí, v akom ju hra spája)
X0,Y0,X1,Y1=9200,-7400,23200,-600
BOUNDS=[[9200,-5000,12800,-1200],[12800,-5800,14400,-600],[14400,-6400,15600,-600],[15600,-7200,16800,-1800],[16800,-7400,19800,-2600],[19800,-6600,20600,-2200],[20600,-3800,23200,-1200]]
WB=unary_union([box(*q) for q in BOUNDS])              # celé územie po blokoch 200 m
REG18=[(15600,-7200,19500,-2500),(9100,-3000,13200,-1900),(9700,-2500,12000,-1300),(10300,-4800,11900,-2700),(12900,-5200,15700,-1000),(19400,-6800,20700,-2200),(20500,-4800,23300,-1100),(15600,-2600,17000,-1700)]   # kde sú podrobné dlaždice (zoom 18)
def OKRAJ(a): return box(min(a[::2])/100-1,min(a[1::2])/100-1,max(a[::2])/100+1,max(a[1::2])/100+1).intersects(WO)      # čiary starej mapy, ktoré siahajú k hranici (body v cm)
ODREZ=True                                            # odrezať z novej cesty kus, ktorý stará mapa už má
CESTY={'75':'Cesta I/75'}
PREMENUJ={'Duslianska':'Dusnianska'}                  # ulica nazvaná po chemičke, ktorá sa v hre volá inak
def SIRKA(t,m):
    """šírky odmerané na leteckej snímke: I/75 je mimo mesta 8,6 m, na moste cez Váh a pri ňom 10,2 m, jednosmerná dvojica Kráľovská a Štúrova má 8 až 9,6 m; rozostavaný obchvat má zhutnenú pláň na dva pruhy s krajnicou"""
    h=t['highway']; l=int(t['lanes']) if t.get('lanes','').isdigit() else 0; jed=t.get('oneway')=='yes'
    if h=='construction': return {'primary':9.5,'secondary':8.0}.get(t.get('construction'),5.0)
    if t.get('junction')=='roundabout' and h in('primary','secondary'): return 7.6
    if h=='primary' and jed: return round(min(9.6,max(5.6,m[0])),1) if m and m[2]>=12 and m[0]>5 else 9.2 if l>=2 else 8.0 if t.get('name')=='Štúrova' else 5.6
    if h=='primary': return {4:14.0,3:11.6}.get(l) or(10.2 if m and m[2]>=20 and m[0]>=9.3 else 8.6)
SIR_STAVBA=9.5                                        # šírka zemnej pláne rozostavanej cesty
# --- rozostavaný obchvat: most cez Váh je v OSM jeden, v hre sa ešte nestretol; nad prúdom chýba 24 m
VYNECHAJ={1321583643}
_st=dict(highway='construction',construction='primary',ref='I/75',lanes='2',bridge='yes',layer='1')
NAVYSE=[(_st,[(14241,-2385),(14469.8,-2315.4)]),(_st,[(14492.8,-2308.5),(14547,-2292),(14710,-2263),(14841,-2246),(14925,-2242)])]
MZ,MV=10**13,10**13+1                                 # čísla dokreslených polovíc mosta
# --- hlavné koľaje Bratislava – Štúrovo pokračujú na východ cez Šaľu a most cez Váh; prvá ide na východ, druhá na západ
KV=[1315344376,482439392,482439389,1315344379,1315344382,482439386,482439382,1315344387,482447379,1315344386,482447376,482447375,482447372,482447371,482447370,482447369,482447368,1308848161]
KZ_=[1315344369,340283999,341836417,1315344380,1315344381,336988255,336988256,1315344388,285704903,482447377,1308848159,377100601,187403322,341235413,401726491,172211188,4441502,1308848160]
def KOLAJE(chain,old):
    def vych(ids): c=chain(ids); return c if c[0][0]<c[-1][0] else c[::-1]          # od západu na východ
    a=[p for p in vych(KV) if p[0]>old[0][-1][0]+1]; b=[p for p in vych(KZ_) if p[0]>old[1][0][0]+1]
    return [old[0]+a,b[::-1]+old[1],old[2],old[3]]
KOLAJE_V=lambda:WO.union(box(-22000,-9e3,9300,12.2e3))   # územie, za ktorým sa hlavné koľaje odrežú
# nástupištia sú v OSM len čiary: v Šali úzke pásy medzi koľajami, v Topoľnici pozdĺž trate
NASTUPISTIA={1315344383:(.7,.7),1103120440:(.7,.7),1105161266:(.7,.7),1105161265:(.7,.7),1315344377:(0,2.6),1315344378:(0,2.6)}
# --- letecký podklad: jeden široký (zoom 16) a podrobné obdĺžniky [x0,y0,x1,y1,šírka v bodoch]
SIROKY='sal'; POLIA='fields_v.webp'
SNIMKY={'sal':(9200,-7400,23200,-600,4096),
 'v1':(15600,-7200,17600,-5400,2560),'v2':(17600,-7200,19400,-5400,2304),'v3':(15600,-5400,17600,-3600,2560),'v4':(17600,-5400,19600,-3600,2560),'v5':(15600,-3600,17600,-1800,2304),
 'v6':(13800,-5200,15600,-3200,2304),'v7':(9200,-3000,11800,-1200,2816),'v8':(10400,-5000,12000,-3000,1700),'v9':(12800,-3200,15600,-600,2816),'w1':(20600,-3800,23200,-1200,2816)}
# --- slnko na snímke: Kajal, Topoľnica a cesta I/75 sú z rovnakého nalietania ako Galanta, od priehrady na východ je to iný deň (tiene vysokých domov so známym počtom podlaží)
SLNKO=lambda x,y:(144.5,57.2) if x>12700 else None
# --- domy
BEZULIC=lambda x,y:x<12700                            # Kajal a Topoľnica: číslo domu ostane bez ulice
# pomenované budovy, na ktoré sa hra odvoláva (skutočné verejné stavby; firmy a obchody dostanú vymyslené mená až v hre)
NAM={'Kostol sv. Margity Antiochijskej':'Kostol sv. Margity','Kaštieľ Šaľa':'Kaštieľ Šaľa','Mestský úrad Šaľa':'Mestský úrad Šaľa','Okresný úrad':'Okresný úrad Šaľa','Dom kultúry Šaľa':'Dom kultúry Šaľa','Mestská knižnica Jána Johanidesa v Šali':'Mestská knižnica Šaľa','Mestská športová hala':'Športová hala Šaľa','Kolkáreň':'Kolkáreň Šaľa','Tržnica (bývalá)':'Stará tržnica',
 'Farský kostol Panny Márie':'Kostol Panny Márie Veča','Kostol sv. Rodiny':'Kostol sv. Rodiny Veča','Kultúrny dom Veča':'Kultúrny dom Veča','DHZO Veča':'Hasiči Veča','Kaplnka Svätej rodiny':'Kaplnka Svätej rodiny','Kostol sv. Štefana Kráľa':'Kostol v Topoľnici','Ružencovej Panny Márie':'Kostol v Kajale','Evanjelický a. v. kostol':'Evanjelický kostol v Kajale','Najsvätejšej Trojice':'Kostol v Dlhej','Obecný úrad':'Obecný úrad Kajal','Kultúrny dom':'Kultúrny dom Kajal'}
VEDENIA=WB                                            # elektrické vedenia len v tejto časti
# --- nadjazdy (krok N): stačí číslo mosta (viac kusov v zozname), výška, dĺžka nábehu pred mostom a za ním, rozpätie a odstupy pilierov; rampy križovatiek sa nájdu samy
KDE=[]
AUTO=[
 dict(id='snp',most=304257302,H=6.0,nabeh=(150,None),rozp=24,stlpy=(-3,3),chodnik=1),
 dict(id='vah-sala',most=4350781,H=6.0,nabeh=(None,165),rozp=40,stlpy=(-3,3),chodnik=1),
 dict(id='obchvat-z',most=MZ,H=7.6,nabeh=(210,None),visi=1,kr=.008,rozp=38,stlpy=(-3.2,3.2)),
 dict(id='obchvat-v',most=[MV,1321583642,1321583646],H=7.6,nabeh=(None,240),visi=1,kr=.004,rozp=38,stlpy=(-3.2,3.2)),
 dict(id='obchvat-veca',most=1321583651,H=5.6,nabeh=(150,150),rozp=18,stlpy=(-3.2,3.2)),
]
ZVODIDLA=False                                        # zvodidlo pri moste cez Váh je v OSM zakreslené cez jazdný pruh
VETVY3=True
RIMSA={'snp-v2'}                                      # násyp medzi nadjazdom SNP a mostom cez Váh má chodníky a zábradlie ako mosty (ortofoto, Street View)
HRADZE=dict(vyska=2.8,koruna=4.2)                                # protipovodňové hrádze Váhu: výška koruny
UZLY=[]
# --- Váh na plávanie a člny (krok J)
JAZERA=dict(id=[-1584182],box=(13800,-6900,20000,-1000),subor='vah',krok=4)
