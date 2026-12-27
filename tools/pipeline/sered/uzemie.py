# Nastavenie mapy: Sereď, Dolná Streda, Šintava, Veľká Mača a rýchlostná cesta R1. Číta ho g_common.py, súradnice sú x na východ a y na sever v metroch.
STARE=['town.json','galanta.json']                    # mapa, na ktorú sa nadväzuje (v poradí, v akom ju hra spája)
X0,Y0,X1,Y1=2600,1400,9000,11800
BOUNDS=[[2600,2800,4800,5400],[3400,1400,4800,2800],[4800,4000,9000,5400],[4400,5400,9000,11800],[4000,7400,4400,9600]]
WB=unary_union([box(*q) for q in BOUNDS])              # celé územie po blokoch 200 m
REG18=[(5100,8000,6500,9950),(6100,8300,7950,11700),(6380,6600,7750,8400),(7400,6150,8900,8200),(7950,8150,9000,9500),(7750,9250,8500,10050),(4700,8000,5400,9250),(2700,3550,4850,5350),(2600,2700,3500,3650),(4700,5000,5200,5900),(4950,5800,5500,6700),(5200,6600,5750,7400),(5450,7300,6100,8050),(6650,3900,7050,4700),(6850,4600,7250,5400),(7050,5300,7500,6200),(4000,3600,4900,4350),(5000,8100,5500,8700),(5750,6900,6300,7600),(6200,6500,6800,7000),(6700,6150,7500,6700),(5950,3950,6300,5400),(6150,5300,6450,6650),(6200,11600,6500,11900),(4350,9050,4750,9350)]   # kde sú podrobné dlaždice (zoom 18)
def OKRAJ(a): return box(min(a[::2])/100-1,min(a[1::2])/100-1,max(a[::2])/100+1,max(a[1::2])/100+1).intersects(WO)      # čiary starej mapy, ktoré siahajú k hranici (body v cm)
ODREZ=True                                            # odrezať z novej cesty kus, ktorý stará mapa už má
CESTY={'62':'Cesta I/62','35':'Cesta I/35','R1':'Rýchlostná cesta R1'}
def SIRKA(t,m):
    """šírky odmerané na leteckej snímke: pás R1 má dva pruhy a krajnicu, I/62 je mimo mesta 9,5 m, v mestách užšia"""
    h=t['highway']; l=int(t['lanes']) if t.get('lanes','').isdigit() else 0; jed=t.get('oneway')=='yes'
    if h=='motorway': return 13.6 if l>=3 else 10.4
    if h=='motorway_link': return 8.4 if l>=2 else 6.0
    if t.get('junction')=='roundabout' and h in('primary','secondary'): return 7.4
    if h=='primary' and jed: return 6.4
    if h=='primary': return {4:14.4,3:12.0}.get(l,8.6 if t.get('maxspeed')=='50' or t.get('ref')=='35' else 9.5)
    if h=='secondary' and l>=4: return 13.2
BEZ_MENA={'Kosúthova'}                                # tieto ulice ostanú v hre bez tabule a bez mena
NAVYSE=[(dict(highway='track',surface='gravel'),[(6741.97,7747.09),(6724,7742),(6706,7724),(6694,7701),(6690,7674),(6698,7638),(6661,7591),(6627,7558),(6614,7534),(6611,7502)])]   # poľná cesta z areálu niklovky na haldu, v mape chýba
# --- hlavné koľaje: prvé dve ostávajú, Galanta – Leopoldov pokračuje obidvoma smermi cez Sereď
CN=[972663699,1290291332,437066344]; CS=[188364690,1239869884,4357255,1290291331,4357256]
def KOLAJE(chain,old): return [old[0],old[1],old[2]+chain(CN)[1:],chain(CS)[:-1]+old[3]]
KOLAJE_V=lambda:WO.union(box(-9e3,-9e3,9.4e3,4100))   # územie, za ktorým sa hlavné koľaje odrežú
# --- letecký podklad: jeden široký (zoom 16) a podrobné štvorce [x0,y0,x1,y1,šírka v bodoch]
SIROKY='ser'; POLIA='fields_s.webp'
SNIMKY={'ser':(2600,1400,9000,11800,2400),'s1':(5000,7800,7000,9800,2560),'s2':(7000,7800,9000,9800,2560),'s3':(6000,9800,8000,11800,2560),'s4':(6400,6000,9000,7800,3072),'s5':(2600,3400,4800,5400,2560)}
# --- domy
BEZULIC=lambda x,y:y<5450                             # Veľká Mača a okolie Gáne: číslo domu ostane bez ulice
# pomenované budovy, na ktoré sa hra odvoláva (skutočné verejné stavby; firmy a obchody dostanú vymyslené mená až v hre)
NAM={'Kostol sv. Jána Krstiteľa':'Kostol sv. Jána Krstiteľa','Mestský úrad Sereď':'Mestský úrad Sereď','Seredský kaštieľ':'Seredský kaštieľ','Dom kultúry':'Dom kultúry','Športová hala Alberta Kudelu':'Športová hala','Sereď':'Železničná stanica Sereď','HaZZ Sereď':'Hasičská stanica Sereď','OO PZ Sereď':'Polícia Sereď','Sereď 1':'Pošta Sereď','Obradná sieň':'Obradná sieň','Amfiteáter':'Amfiteáter','Evanjelický A.V. kostol v Seredi':'Evanjelický kostol','Kaplnka Nanebovzatia Panny Márie':'Kaplnka Nanebovzatia Panny Márie','Kostol sv. Martina':'Kostol sv. Martina','Obecný úrad Šintava':'Obecný úrad Šintava','Kostol sv. Jakuba staršieho':'Kostol sv. Jakuba staršieho'}
VEDENIA=WB                                            # elektrické vedenia len v tejto časti
# --- nadjazdy (krok N): stačí číslo mosta (viac kusov v zozname), výška, dĺžka nábehu pred mostom a za ním, rozpätie a odstupy pilierov; rampy križovatiek sa nájdu samy
KDE=[]
AUTO=[
 dict(id='r1-trat-a',most=194072268,H=7.6,nabeh=(330,330),rozp=21,stlpy=(-3.2,3.2)),
 dict(id='r1-trat-b',most=115807613,H=7.6,nabeh=(330,330),rozp=21,stlpy=(-3.2,3.2)),
 dict(id='i62-r1',most=245386187,H=6.9,nabeh=(245,235),rozp=24,stlpy=(-4,0,4)),
 dict(id='i35-r1',most=1228710772,H=6.9,nabeh=(250,240),rozp=20,stlpy=(-4.6,0,4.6)),
 dict(id='sturova',most=5451519,H=7.2,nabeh=(170,190),rozp=20,stlpy=(-3,3),chodnik=1),
 dict(id='vah',most=[5451517,8063179],H=5.6,nabeh=(150,170),rozp=33,stlpy=(-2.6,2.6),chodnik=1),
 dict(id='trnavska-r1',most=19713912,H=6.8,nabeh=(155,160),rozp=27,stlpy=(-2.2,2.2)),
 dict(id='amazonska-r1',most=19713908,H=6.8,nabeh=(170,150),rozp=21,stlpy=(-1.6,1.6)),
 dict(id='sever-r1',most=4310036,H=6.8,nabeh=(290,190),rozp=24,stlpy=(-2.8,2.8)),
]
HRADZE=dict(vyska=2.8)                                # protipovodňové hrádze Váhu: výška koruny
UZLY=[(7719,9281,3.35)]                               # uzol na rampe s pevnou výškou: krátka spojka pri moste cez Váh by inak bola schod
