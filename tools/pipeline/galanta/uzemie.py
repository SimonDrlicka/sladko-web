# Nastavenie mapy: Galanta, Nebojsa a Gáň. Číta ho g_common.py, súradnice sú x na východ a y na sever v metroch.
STARE=['town.json']                                   # mapa, na ktorú sa nadväzuje (v poradí, v akom ju hra spája)
X0,Y0,X1,Y1=3400,-3000,9200,4000
WB=unary_union([box(3400,-3000,9200,1400),box(4800,1400,7400,4000)])          # celé územie po blokoch 200 m
BOUNDS=[[3400,-3000,9200,1400],[4800,1400,7400,4000]]
REG18=[(4400,-3000,9250,800),(5050,1350,7000,4050),(5900,480,7000,1370),(3340,-1900,4450,-450),(3340,-2650,4450,-1850)]   # kde sú podrobné dlaždice (zoom 18)
OKRAJ=lambda a:max(a[::2])>330000 and max(a[1::2])>-350000                      # čiary starej mapy, ktoré siahajú k hranici (body v cm)
ODREZ=False                                           # odrezať z novej cesty kus, ktorý stará mapa už má (Galanta má na hranici dva krátke zdvojené kusy, hotová mapa sa nemení)
CESTY={'62':'Cesta I/62','75':'Cesta I/75','35':'Cesta I/35'}
SIRKA=lambda t,m:None                                 # iná šírka cesty, než dá trieda (podľa značiek OSM a merania zo snímky)
# --- hlavné koľaje: [koľaj 1, koľaj 2 (Bratislava – Štúrovo)], [Galanta – Leopoldov obidvoma smermi]
CH1=[425287455,1315344373,1315344374,428044303,681544606,1315344375,1308848153,1308848156,428044304,1315344376]; CH2=[1315344369,1308848155,46688673,1308848154,1315344370,188177238,188177239,1315344372,1315344371,329941346]
CN=[1290291344,836471507,1290291351,1290291346,1290291345,1290291336,1290291339,436250055,1290291353,436250056,436262167,436262171,1290291343,1290291342]; CS=[1290291340,1290291341,330184302,330184303,436249767,1290291354,436249766,1290291338,1290291337,1290291348,1290291349,836471508,1290291350,1290291352,1290291347]
def KOLAJE(chain,old):
    c1=chain(CH1); i=min(range(len(c1)),key=lambda k:math.dist(c1[k],old[0][-1])); m1=old[0]+c1[i+1:]; c2=chain(CH2); i=min(range(len(c2)),key=lambda k:math.dist(c2[k],old[1][0])); m2=c2[:i]+old[1]
    return [m1,m2,chain(CN),chain(CS)]
KOLAJE_V=lambda:WO.union(box(-9e3,-9e3,3500,9e3))     # územie, za ktorým sa hlavné koľaje odrežú
# --- letecký podklad: jeden široký (zoom 16) a podrobné štvorce [x0,y0,x1,y1,šírka v bodoch]
SIROKY='gal'; POLIA='fields_g.webp'
SNIMKY={'gal':(3400,-3000,9200,4000,2406),'g1':(4400,-2800,6400,-800,2560),'g2':(6400,-2800,8400,-800,2560),'g3':(4400,-800,6400,1200,2560),'g4':(6400,-800,8400,1200,2560),'g5':(8400,-1000,9200,600,1024),'gan':(5000,1200,6800,4000,2304)}
# --- domy
BEZULIC=lambda x,y:y>=1350                            # obec bez názvov ulíc: číslo domu ostane bez ulice
# pomenované budovy, na ktoré sa hra odvoláva (skutočné mestské stavby; firmy a obchody dostanú vymyslené mená až v hre)
NAM={'Neogotický kaštieľ':'Neogotický kaštieľ','Južná veža':'Južná veža kaštieľa','Renesančný kaštieľ':'Renesančný kaštieľ','Kostol sv. Štefana kráľa':'Kostol sv. Štefana kráľa','Vlastivedné múzeum Galanta':'Vlastivedné múzeum','Kaštieľ Hody':'Kaštieľ Hody','Mestské kultúrne stredisko':'Mestské kultúrne stredisko','Galantská knižnica':'Galantská knižnica','Kostol Svätej rodiny':'Kostol Svätej rodiny','Kaplnka sv. Anny':'Kaplnka sv. Anny','Kaplnka Panny Márie':'Kaplnka Panny Márie','Zemianska kúria':'Zemianska kúria','Kaštieľ Nebojsa':'Kaštieľ Nebojsa','Obchodný dom Mladosť':'Obchodný dom Mladosť','OD Univerzál':'Obchodný dom Univerzál'}
VEDENIA=box(3400,-9e3,9e3,9e3)                        # elektrické vedenia len v tejto časti
# --- nadjazdy (krok N): cesty za sebou v smere osi; most = číslo cesty OSM; W polovica šírky, H výška, konce = kde začína nábeh a dĺžka zjazdu, rozp = rozpätie pilierov
KDE=[
 dict(id='galanta-zapad',cesty=[159101216,159101212,727860922,159101215],most=159101212,W=6.0,H=7.8,konce=(38,230),rozp=29,stlpy=(-3.1,3.1)),
 dict(id='galanta-vychod',cesty=[495428003,753592048,495428002,159101210,159101211,1318803756],most=159101210,W=6.0,H=6.9,konce=(38,121),rozp=28,stlpy=(-3.1,3.1)),
 dict(id='galanta-vychod-vetva',cesty=[428044298,486832583,486832582],most=486832583,W=4.0,H=6.9,konce=(34,0),rozp=25,stlpy=(0,),do='galanta-vychod'),
 dict(id='matuskovska',cesty=[498811720,23525137,527068388,527068387,23525136,527068384,23525135],most=527068387,W=6.3,H=7.3,konce=(3,215),rozp=27,stlpy=(-3.4,3.4),chodnik=1,dlhsi=7),
]
