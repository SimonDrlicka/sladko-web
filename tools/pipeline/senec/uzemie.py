# Nastavenie mapy: Senec so Slnečnými jazerami, Kráľová pri Senci, diaľnica D1 a cesta I/62 od Sládkovičova. Číta ho g_common.py, súradnice sú x na východ a y na sever v metroch.
STARE=['town.json','galanta.json','sered.json']       # mapa, na ktorú sa nadväzuje (v poradí, v akom ju hra spája)
X0,Y0,X1,Y1=-21200,-1400,-4000,5600
BOUNDS=[[-6000,-1400,-4000,600],[-8000,-1200,-6000,800],[-10000,-1000,-8000,1200],[-12000,-600,-10000,1600],[-12800,-400,-12000,2000],[-16200,-1200,-12800,2400],[-19800,-1200,-16200,3600],[-21200,2400,-19800,5600],[-19800,3600,-16400,5600]]
WB=unary_union([box(*q) for q in BOUNDS])              # celé územie po blokoch 200 m
REG18=[(-19800,-700,-15000,3600),(-21200,2800,-16600,5600),(-16200,-1200,-12800,2400),(-12900,-200,-9900,500),(-10100,-500,-7900,300),(-8100,-800,-5900,100),(-6100,-1250,-3900,-150)]   # kde sú podrobné dlaždice (zoom 18)
def OKRAJ(a): return box(min(a[::2])/100-1,min(a[1::2])/100-1,max(a[::2])/100+1,max(a[1::2])/100+1).intersects(WO)      # čiary starej mapy, ktoré siahajú k hranici (body v cm)
ODREZ=True                                            # odrezať z novej cesty kus, ktorý stará mapa už má
CESTY={'62':'Cesta I/62','61':'Cesta I/61','D1':'Diaľnica D1'}
ZAKL_PRUHY=3                                          # diaľnica má tri pruhy, štvrtý je odbočovací
def SIRKA(t,m):
    """šírky odmerané na leteckej snímke: pás D1 má tri pruhy a krajnicu, I/62 je mimo mesta 9,5 m"""
    h=t['highway']; l=int(t['lanes']) if t.get('lanes','').isdigit() else 0; jed=t.get('oneway')=='yes'
    if h=='motorway': return 18.2 if l>=4 else 14.6
    if h=='motorway_link': return 8.4 if l>=2 else 6.0
    if t.get('junction')=='roundabout' and h in('primary','secondary'): return 7.6
    if h=='primary' and jed: return 7.6 if l>=2 else 5.6
    if h=='primary': return {5:17.0,4:14.0,3:11.6}.get(l,9.5 if t.get('ref')=='62' else 8.6)
    if h=='secondary' and jed: return 7.6 if l>=2 else 5.6
    if h=='secondary' and l>=3: return {3:11.0,4:14.0,5:17.0}.get(l,17.0)
NAVYSE=[]
VYNECHAJ={612058820}                                  # obslužný pruh nalepený na násyp cesty I/62 pri križovatke s I/61
# --- hlavné koľaje Bratislava – Štúrovo pokračujú na západ cez Senec; prvá ide na východ, druhá na západ, Galanta – Leopoldov ostáva
CV=[1315721868,425287452,559183948,381491177,1315979660,1315979659,1308848147,1308848145]; CZ=[1315721869,285704904,559183945,559183947,375072946,1315979661,375072943,4264893]
def KOLAJE(chain,old):
    def zap(ids): c=chain(ids); return c if c[0][0]>c[-1][0] else c[::-1]          # z východu na západ
    return [zap(CV)[:0:-1]+old[0],old[1]+zap(CZ)[1:],old[2],old[3]]
KOLAJE_V=lambda:WO.union(box(-4300,-9e3,9.6e3,12.2e3))   # územie, za ktorým sa hlavné koľaje odrežú
# --- letecký podklad: jeden široký (zoom 16) a podrobné obdĺžniky [x0,y0,x1,y1,šírka v bodoch]
SIROKY='sen'; POLIA='fields_n.webp'
SNIMKY={'sen':(-21200,-1400,-4000,5600,4096),
 'n1':(-19800,1200,-18000,3600,2304),'n2':(-18000,1200,-16200,3600,2304),'n3':(-19800,-1200,-18000,1200,2048),'n4':(-18000,-1200,-16200,1200,2304),
 'n5':(-16200,0,-14400,2400,2304),'n6':(-16200,-1200,-12800,0,3072),'n7':(-14400,0,-12800,2400,1600),
 'n8':(-21200,2400,-18800,5600,2304),'n9':(-18800,3600,-16400,5600,2304),
 'p1':(-12800,-600,-10400,2000,1900),'p2':(-10400,-1000,-8000,1600,1900),'p3':(-8000,-1200,-6000,1200,1700),'p4':(-6000,-1400,-4000,800,1700)}
# --- domy
BEZULIC=lambda x,y:False
# pomenované budovy, na ktoré sa hra odvoláva (skutočné verejné stavby; firmy a obchody dostanú vymyslené mená až v hre)
NAM={'Kostol sv. Mikuláša':'Kostol sv. Mikuláša','Turecký dom':'Turecký dom','Mestský úrad':'Mestský úrad Senec','Dom kultúry':'Dom kultúry Senec','Senec':'Železničná stanica Senec','HaZZ Senec':'Hasičská stanica Senec','Evanjelický kostol':'Evanjelický kostol Senec','Swimarena Senec':'Plaváreň Senec','Dom smútku':'Dom smútku','Gymnázium Antona Bernoláka':'Gymnázium Senec','Kostol sv. Jána Krstiteľa':'Kostol v Kráľovej'}
VEDENIA=WB                                            # elektrické vedenia len v tejto časti
# --- nadjazdy (krok N): stačí číslo mosta (viac kusov v zozname), výška, dĺžka nábehu pred mostom a za ním, rozpätie a odstupy pilierov; rampy križovatiek sa nájdu samy
KDE=[]
AUTO=[
 dict(id='i62-trat',most=4312806,H=7.6,nabeh=(260,250),rozp=22,stlpy=(-3.2,3.2)),
 dict(id='i62-i61',most=37384220,H=6.7,nabeh=(165,215),rozp=22,stlpy=(-3.2,3.2)),
 dict(id='pezinska-d1',most=4322238,H=7.0,nabeh=(240,240),rozp=19,stlpy=(-4.8,0,4.8)),
 dict(id='trnavska-d1',most=[6813961,833360003],H=7.2,nabeh=(240,250),rozp=24,stlpy=(-3.6,0,3.6)),
 dict(id='d1-majer-a',most=474914308,H=5.4,nabeh=(330,330),rozp=20,stlpy=(-4.5,0,4.5)),
 dict(id='d1-majer-b',most=474914309,H=5.4,nabeh=(330,330),rozp=20,stlpy=(-4.5,0,4.5)),
]
UZLY=[]
# --- jazerá na kúpanie a člny (krok J): Slnečné jazerá a Čiernovodské jazero
JAZERA=dict(id=[-1312391,4248729],box=(-17600,400,-15000,2300),subor='jazera')
