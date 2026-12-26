# Galanta a Gáň: spoločné veci pre všetky kroky. Súradnice ako mesto (x východ, y sever, počiatok v Sládkovičove).
# Spúšťa sa z work/galanta (poradie krokov je vo vsetko.sh); o priečinok vyššie sú dlaždice ortofota (work/tiles, skript dlazdice.py).
import sys,os,json,math,collections,pickle,time
KOD=os.path.dirname(os.path.abspath(__file__)); SRC=os.path.dirname(KOD); HERE=os.getcwd(); UP=os.path.dirname(HERE); sys.path.insert(0,SRC)
import geo_common as G; G.ROOT=UP
from geo_common import *
import numpy as np
from shapely.geometry import LineString,Polygon,MultiPolygon,Point,box
from shapely.ops import unary_union,linemerge
P=lambda n:os.path.join(HERE,n)
TOWN=os.path.join(os.path.dirname(os.path.dirname(SRC)),'src/assets/data/town.json')   # mapa Sládkovičova a Košút; nemení sa, nové veci idú do galanta.json
CH=200; X0,Y0,X1,Y1=3400,-3000,9200,4000
WB=unary_union([box(3400,-3000,9200,1400),box(4800,1400,7400,4000)]); WO=WB.buffer(120,join_style=2)
INW=lambda cx,cy:WB.contains(Point(cx*CH+CH/2,cy*CH+CH/2))
REG18=[(4400,-3000,9250,800),(5050,1350,7000,4050),(5900,480,7000,1370),(3340,-1900,4450,-450),(3340,-2650,4450,-1850)]; DET=unary_union([box(*r) for r in REG18])
_k=None
def union():
    global _k
    if _k is None:
        d=json.load(open(P('osm.json')))['elements']; N={e['id']:xy(e['lat'],e['lon']) for e in d if e['type']=='node'}; W={}
        for e in d:
            if e['type']=='way' and (e['id'] not in W or 'tags' in e): W[e['id']]=e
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
