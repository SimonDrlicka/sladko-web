# Košúty: spoločné veci pre všetky kroky. Rovnaké súradnice ako mesto, vlastný výrez OSM (osm.json) a územie na juh od pôvodnej mapy.
# Spúšťa sa z work/kosuty (poradie krokov je vo vsetko.sh); o priečinok vyššie sú pracovné dáta mesta, ktoré vyrobia skripty v tools/pipeline.
import sys,os,json,math,collections,pickle,time
KOD=os.path.dirname(os.path.abspath(__file__)); SRC=os.path.dirname(KOD); HERE=os.getcwd(); UP=os.path.dirname(HERE); sys.path.insert(0,SRC)
import geo_common as G; G.ROOT=UP
from geo_common import *
from shapely.geometry import LineString,Polygon,MultiPolygon,Point,box
from shapely.ops import unary_union,linemerge
P=lambda n:os.path.join(HERE,n)
TOWN=P('town_old.json')   # mapa mesta pred pripojením Košút
X0,Y0,X1,Y1=-4000,-5200,3400,-2800; CH=200; WB=box(X0,Y0,X1,Y1); WO=box(X0-120,Y0-120,X1+120,-2500)
VIL=(300,-4500,2250,-2600)      # dedina: snímka z18
_k=None
def osmk():
    global _k
    if _k is None:
        def rd(p):
            d=json.load(open(p))['elements']; N={e['id']:xy(e['lat'],e['lon']) for e in d if e['type']=='node'}; W={}
            for e in d:
                if e['type']=='way' and (e['id'] not in W or 'tags' in e): W[e['id']]=e
            return N,W,[e for e in d if e['type']=='relation'],[e for e in d if e['type']=='node' and 'tags' in e]
        a=rd(UP+'/geo/osm.json'); b=rd(P('osm.json')); _k=(a,b)
    return _k
def union():
    a,b=osmk(); N={**a[0],**b[0]}; W=dict(a[1])
    for i,w in b[1].items():
        if i not in W or len(w['nodes'])>=len(W[i]['nodes']): W[i]=w
    R={r['id']:r for r in a[2]}; R.update({r['id']:r for r in b[2]}); T={n['id']:n for n in a[3]}; T.update({n['id']:n for n in b[3]}); return N,W,list(R.values()),list(T.values())
clean=lambda g:g if g.is_valid else g.buffer(0)
cm=lambda v:int(round(v*100)); ring=lambda c:[k for p in c for k in(cm(p[0]),cm(p[1]))]
def polysof(g,a=.05): return [p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>a]
def lns(g,l=.8): return [q for q in getattr(g,'geoms',[g]) if q.geom_type=='LineString' and q.length>l]
