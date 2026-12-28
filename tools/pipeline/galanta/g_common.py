# Mapa obce: spoločné veci pre všetky kroky. Súradnice ako mesto (x východ, y sever, počiatok v Sládkovičove).
# Spúšťa sa z work/<obec>, poradie krokov je vo vsetko.sh; o priečinok vyššie sú dlaždice ortofota (work/tiles, skript dlazdice.py).
# Všetko, čo sa medzi obcami líši, je v tools/pipeline/<obec>/uzemie.py: hranice, snímky, hlavné koľaje, nadjazdy, mená budov.
import sys,os,json,math,collections,pickle,time
KOD=os.path.dirname(os.path.abspath(__file__)); SRC=os.path.dirname(KOD); HERE=os.getcwd(); UP=os.path.dirname(HERE); sys.path.insert(0,SRC)
import geo_common as G; G.ROOT=UP
from geo_common import *
import numpy as np
from shapely.geometry import LineString,Polygon,MultiPolygon,Point,box
from shapely.ops import unary_union,linemerge
P=lambda n:os.path.join(HERE,n)
DATA=os.path.join(os.path.dirname(os.path.dirname(SRC)),'src/assets/data')   # hotové mapy; staršie sa nemenia, nové veci idú do vlastného súboru
CH=200; MENO=os.path.basename(HERE); UZ=os.path.join(SRC,MENO)
VYNECHAJ=set()                # čísla ciest OSM, ktoré sa do hry nedajú (napríklad obslužný pruh nalepený na násyp)
PREMENUJ={}                   # ulice pomenované po skutočnej firme: názov v OSM -> názov v hre
RIMSA=set()                   # rampy z kroku N, ktoré medzi dvoma mostami nesú rovnaké chodníky a zábradlie ako mosty
ZVODIDLA=True                 # zvodidlá z OSM ako ploty; False = vynechať, na mostoch a pri cestách ich stavia hra sama
VETVY3=False                  # True: cestička alebo účelová cesta, ktorá sama vychádza na násyp, neuberá z koruny hlavnej cesty
BEZ_MENA=set(); NAVYSE=[]     # ulice bez tabule; cesty dokreslené podľa ortofota: (značky, [(x,y),…]), bod pri existujúcom uzle sa naň napojí
ZAKL_PRUHY=2                  # koľko pruhov má pás diaľnice bez odbočovacích
SIR_STAVBA=3                  # šírka zemnej pláne pod rozostavanou cestou
SLNKO=None                    # iný deň snímkovania: SLNKO(x,y) -> (azimut slnka, výška slnka) v stupňoch alebo None; None = snímka ako v Galante, azimut 170,8° a výška 34°
NASTUPISTIA={}                # nástupištia zakreslené len čiarou: číslo cesty -> (šírka naľavo, šírka napravo) v smere kreslenia
JAZERA=None                   # veľké jazerá na kúpanie a člny (krok J): dict(id=[čísla plôch, relácie záporne], box=(x0,y0,x1,y1), subor='jazera')
exec(compile(open(UZ+'/uzemie.py').read(),UZ+'/uzemie.py','exec')); WO=WB.buffer(120,join_style=2)
INW=lambda cx,cy:WB.contains(Point(cx*CH+CH/2,cy*CH+CH/2))
DET=unary_union([box(*r) for r in REG18])
_s=None
def stara():
    """mapa, na ktorú sa nadväzuje: súbory zo STARE spojené rovnako ako join() v src/core/data.ts, aby sedeli čísla uzlov, ciest a domov"""
    global _s
    if _s is None:
        _s=json.load(open(DATA+'/'+STARE[0]))
        for f in STARE[1:]:
            q=json.load(open(DATA+'/'+f)); E=_s['edges']; zv=[]; kus=lambda o,s:[s[0],s[1],*o[2:7],s[2]]
            for i in sorted(q['split'],key=int): o=E[int(i)]; a,*b=q['split'][i]; zv+=[kus(o,s) for s in b]; E[int(i)]=kus(o,a)
            _s['edges']=E+zv+q['edges']; _s['railmain']=q['railmain']
            for k in('names','nodes','b','lu','rails','plines','surf','wat','walls'): _s[k]=_s.get(k,[])+q.get(k,[])
    return _s
_k=None
def union():
    global _k
    if _k is None:
        d=json.load(open(P('osm.json')))['elements']; N={e['id']:xy(e['lat'],e['lon']) for e in d if e['type']=='node'}; W={}
        for e in d:
            if e['type']=='way' and (e['id'] not in W or 'tags' in e): W[e['id']]=e
        cu=[(i,N[i]) for w in W.values() if 'highway' in w.get('tags',{}) for i in w['nodes'] if i in N] if NAVYSE else []
        for k,(zn,body) in enumerate(NAVYSE):
            ids=[]
            for j,(x,y) in enumerate(body):
                q=min(cu,key=lambda c:math.hypot(c[1][0]-x,c[1][1]-y)); i=q[0] if math.hypot(q[1][0]-x,q[1][1]-y)<1.5 else 10**13+k*1000+j
                if i>=10**13: N[i]=(float(x),float(y))
                ids.append(i)
            W[10**13+k]=dict(type='way',id=10**13+k,nodes=ids,tags=dict(zn))
        _k=(N,W,[e for e in d if e['type']=='relation'],[e for e in d if e['type']=='node' and 'tags' in e])
    return _k
clean=lambda g:g if g.is_valid else g.buffer(0)
cm=lambda v:int(round(v*100)); ring=lambda c:[k for p in c for k in(cm(p[0]),cm(p[1]))]
def polysof(g,a=.05): return [p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>a]
def lns(g,l=.8): return [q for q in getattr(g,'geoms',[g]) if q.geom_type=='LineString' and q.length>l]
class Smp:
    """farba snímky v bodoch: BGR float, chýbajúce miesta sú nuly; po blokoch, aby sa celé mesto nenačítalo naraz"""
    def __init__(s,res=.3,z=18,B=240,n=170): s.res,s.z,s.B,s.n,s.c=res,z,B,n,collections.OrderedDict(); s.w=int(round(B/res))
    def blk(s,k):
        if k in s.c: s.c.move_to_end(k); return s.c[k]
        i,j=k; a=ortho(i*s.B,j*s.B,(i+1)*s.B,(j+1)*s.B,s.res,s.z); s.c[k]=a
        if len(s.c)>s.n: s.c.popitem(False)
        return a
    def __call__(s,x,y):
        x=np.asarray(x,float); y=np.asarray(y,float); o=np.zeros(x.shape+(3,),np.float32); i=np.floor(x/s.B).astype(int); j=np.floor(y/s.B).astype(int); q=i*100003+j
        for v in np.unique(q):
            m=q==v; a,b=int(i[m][0]),int(j[m][0]); im=s.blk((a,b)); u=((x[m]-a*s.B)/s.res).astype(int).clip(0,s.w-1); w=(((b+1)*s.B-y[m])/s.res).astype(int).clip(0,s.w-1); o[m]=im[w,u]
        return o
