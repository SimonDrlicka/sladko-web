# STEP A: road graph, paved surfaces, markings, rails, water, landuse
from geo_common import *
import pickle, numpy as np
from shapely.geometry import LineString, Polygon, MultiPolygon, Point, box, MultiLineString, GeometryCollection
from shapely.ops import unary_union, linemerge, polygonize
from shapely import set_precision, STRtree
N,W,R,NT=osm(); meas=pickle.load(open('roadmeas.pkl','rb'))
WB=box(-4000,-2900,3400,2900)      # world bounds
TOWN=box(-1750,-1150,1150,950)
DRIV={'primary':(10.5,0),'primary_link':(5.6,0),'secondary':(8,1),'secondary_link':(5.5,1),'tertiary':(6.8,1),'tertiary_link':(5.5,1),
 'residential':(5.0,2),'living_street':(4.6,2),'unclassified':(5.2,2),'service':(4.0,3),'track':(2.8,4),'construction':(5,3)}
def geom(w): return [N[i] for i in w['nodes']]
ways=[w for w in W.values() if 'highway' in w.get('tags',{})]
names=['']; nidx={'':0}
def ni(s):
    if s not in nidx: nidx[s]=len(names); names.append(s)
    return nidx[s]
# ---- widths
def width(w):
    t=w['tags']; h=t['highway']; d,_=DRIV[h]
    if h=='primary' : return 9.5 if t.get('ref')=='62' else 8.0
    if t.get('service') in('driveway',): d=3.4
    if t.get('service') in('parking_aisle',): d=5.6
    m=meas.get(w['id'])
    if m and h!='track':
        lo,hi={'tertiary':(6.2,7.8),'residential':(4.2,6.6),'living_street':(3.8,5),'service':(3.2,7)}.get(h,(d*.85,d*1.2))
        k=min(1,m[3]/12); d=d*(1-k)+min(hi,max(lo,m[0]))*k
    return round(d,2)
def tint(w):
    m=meas.get(w['id']); h=w['tags']['highway']
    if m: return m[2]
    return {'primary':128,'primary_link':130,'secondary':140,'tertiary':150,'tertiary_link':140}.get(h,176)
# ---- graph
use=collections.Counter()
dr=[w for w in ways if w['tags']['highway'] in DRIV and w['tags'].get('area')!='yes']
for w in dr:
    for i in w['nodes']: use[i]+=1
    use[w['nodes'][0]]+=1; use[w['nodes'][-1]]+=1
gn={}; gnodes=[]; gedges=[]
def gnode(i):
    if i not in gn: gn[i]=len(gnodes); gnodes.append(N[i])
    return gn[i]
for w in dr:
    t=w['tags']; h=t['highway']; cls=DRIV[h][1]; wd=width(w)
    ow=1 if t.get('oneway') in('yes','1','true') or t.get('junction')=='roundabout' else (-1 if t.get('oneway')=='-1' else 0)
    ns=w['nodes']; s=0
    for k in range(1,len(ns)):
        if use[ns[k]]>1 or k==len(ns)-1:
            seg=ns[s:k+1]
            if len(seg)>1:
                fl=(1 if ow else 0)|(2 if t.get('junction')=='roundabout' else 0)|(4 if t.get('service') in('driveway','parking_aisle') else 0)|(8 if t.get('bridge') else 0)|(16 if h=='track' else 0)
                nm=t.get('name') or ({'62':'Cesta I/62','75':'Cesta I/75'}.get(t.get('ref'),''))
                pts=[N[i] for i in (seg if ow>=0 else seg[::-1])]
                a,b=(seg[0],seg[-1]) if ow>=0 else (seg[-1],seg[0])
                gedges.append((gnode(a),gnode(b),cls,ni(nm),wd,fl,pts,w['id'],float(t.get('maxspeed',50) if str(t.get('maxspeed','')).isdigit() else (90 if cls==0 else 50))))
            s=k
print('graph',len(gnodes),'nodes',len(gedges),'edges')
# ---- paved union by priority
def buf(w,extra=0,cap='round'): return LineString(geom(w)).buffer(width(w)/2+extra,cap_style=cap,join_style='round',quad_segs=4)
def clean(g): return g.buffer(0) if not g.is_valid else g
pri=[[],[],[],[]]
tintpolys=[]
for w in dr:
    h=w['tags']['highway']; c=DRIV[h][1]
    if h in('track','construction'): continue
    surf=w['tags'].get('surface','')
    if c==3 and surf in('ground','dirt','grass','gravel','unpaved','earth','compacted'): continue
    L=LineString(geom(w))
    if not L.intersects(WB): continue
    pri[c].append((buf(w,cap='flat' if c<3 else 'round'),tint(w),w))
def closeR(g,r): return g.buffer(r,quad_segs=5).buffer(-r,quad_segs=5)
allroads=closeR(unary_union([p for c in pri[:3] for p,_,_ in c]),3.2)
serv=closeR(unary_union([p for p,_,_ in pri[3]]+[allroads]),1.6)
# materials: asphalt by tint class. assign area by nearest way (tint) -> dark(0)/mid(1)/light(2)
def matof(t): return 0 if t<146 else (1 if t<166 else 2)
groups=[[],[],[]]
for c in (0,1,2):
    for p,t,w in pri[c]: groups[matof(t)].append((c,p.buffer(.02)))
taken=Polygon(); out=[]
surf=[]   # (mat, geom)
order=[(m,c) for c in(0,1,2) for m in(0,1,2)]
for m,c in order:
    g=[p for cc,p in groups[m] if cc==c]
    if not g: continue
    u=unary_union(g)
    if c<2 : u=closeR(u,2.5)
    u=u.difference(taken); surf.append((m,u)); taken=unary_union([taken,u])
rest=allroads.difference(taken); surf.append((1,rest)); taken=unary_union([taken,rest])
# parking + service
park=[]
for w in W.values():
    t=w.get('tags',{})
    if t.get('amenity')=='parking' and w['nodes'][0]==w['nodes'][-1] and t.get('parking') not in('underground','street_side'):
        g=clean(Polygon(geom(w))); park.append((w,g))
parkU=unary_union([g for _,g in park]) if park else Polygon()
sv=unary_union([serv,parkU]).difference(taken)
surf.append((3,sv)); taken=unary_union([taken,sv])
print('surfaces',[ (m,round(g.area)) for m,g in surf],'parking',len(park))
# ---- footways
FW={'footway':1.7,'cycleway':2.4,'path':1.1,'pedestrian':3,'steps':1.6}
fw=[];pth=[]
for w in ways:
    t=w['tags']; h=t['highway']
    if h in FW and t.get('footway')!='crossing' and t.get('area')!='yes':
        L=LineString(geom(w)); 
        if not L.intersects(WB): continue
        s=t.get('surface','')
        (pth if h=='path' or s in('ground','dirt','grass','earth','gravel') else fw).append(L.buffer(FW[h]/2,cap_style='square',quad_segs=3))
    if h in FW|{'pedestrian':1,'platform':1} and t.get('area')=='yes': fw.append(clean(Polygon(geom(w))))
walk=closeR(unary_union(fw),.8).difference(taken); surf.append((4,walk)); taken2=unary_union([taken,walk])
paths=unary_union(pth).difference(taken2); surf.append((6,paths))
tracks=unary_union([LineString(geom(w)).buffer(1.5,cap_style='round') for w in dr if w['tags']['highway'] in('track','construction') or (w['tags']['highway']=='service' and w['tags'].get('surface') in('ground','dirt','grass','gravel','unpaved','earth','compacted'))]).difference(taken2).difference(paths)
surf.append((5,tracks.intersection(WB)))
print('walk',round(walk.area),'paths',round(paths.area),'tracks',round(tracks.area))
pickle.dump(dict(names=names,gnodes=gnodes,gedges=gedges,surf=surf,roads=allroads,paved=taken,walk=walk,park=[(w['id'],w['tags'],g) for w,g in park],paths=paths,tracks=tracks),open('A.pkl','wb'))
