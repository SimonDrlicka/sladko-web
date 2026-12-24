# STEP B: markings, crossings, rails, water, landuse, signs, bus stops
from geo_common import *
import pickle, numpy as np
from shapely.geometry import LineString, Polygon, MultiPolygon, Point, box
from shapely.ops import unary_union, linemerge
from shapely import STRtree
N,W,R,NT=osm(); A=pickle.load(open('A.pkl','rb'))
WB=box(-4000,-2900,3400,2900)
geom=lambda w:[N[i] for i in w['nodes']]
clean=lambda g: g if g.is_valid else g.buffer(0)
# --- manual plaza (traced from orthophoto)
PLAZA=[ [(85,219.7),(102,238),(108.8,245),(117,238),(126.6,224.8),(125.8,218),(119,213.7),(95,200)], [(142.8,240),(148,240),(170,263),(167.5,267),(160,264),(145,248)], [(199,276),(211,275),(215,283),(207,300),(200,297)] ]
GREEN=[[(88.6,217),(106.5,228.5),(112,221.5),(93.2,207)]]
SQ=[(112,250),(118,256),(140,270),(165,285),(190,296),(205,302),(200,288),(172,262),(150,243),(138,233),(128,232),(118,244)]
plaza=unary_union([Polygon(p).buffer(0) for p in PLAZA]).difference(Polygon(GREEN[0]))
sq=Polygon(SQ).buffer(0)
surf=[]; pz_island=Polygon(PLAZA[1])
roads=A['roads']
for m,g in A['surf']:
    if m==3: g=unary_union([g,sq.difference(roads)]).difference(pz_island)
    if m in(4,): g=g.difference(plaza).difference(sq)
    if m in(0,1,2): g=g
    surf.append((m,g))
pl=plaza.difference(unary_union([roads,])).union(pz_island)
surf.append((7,pl))
# parking lots with pavers? keep asphalt
marks=[]  # (kind,width,dash,gap,pts)
E=A['gedges']
polys=[LineString(e[6]).buffer(e[4]/2+.3,cap_style='flat') for e in E]
tr=STRtree(polys)
# merge edges per way name/class to continuous lines for nicer dashes
bycls=collections.defaultdict(list)
for i,e in enumerate(E):
    if e[2]<=1: bycls[(e[3],e[4],e[2],bool(e[5]&1),e[7])].append(i)
used_nodes=collections.defaultdict(set)
for i,e in enumerate(E):
    if e[2]<=2: used_nodes[e[0]].add(i); used_nodes[e[1]].add(i)
for i,e in enumerate(E):
    if e[2]>1: continue
    L=LineString(e[6]); 
    if L.length<4 or not L.intersects(WB): continue
    # other roads (cls<=2) that are not simple continuation
    cont=set()
    for nd in (e[0],e[1]):
        o=[j for j in used_nodes[nd] if j!=i]
        if len(o)==1 and abs(E[o[0]][4]-e[4])<2: cont.add(o[0])
        else:
            # find straight continuation of same class/name
            for j in o:
                if E[j][3]==e[3] and E[j][2]==e[2]: cont.add(j)
    cut=[polys[j] for j in tr.query(polys[i]) if j!=i and j not in cont and E[j][2]<=2 and polys[j].intersects(polys[i])]
    cutU=unary_union(cut) if cut else None
    one=e[5]&1; w=e[4]
    for sd in (1,-1):
        o=L.offset_curve(sd*(w/2-.28))
        if cutU is not None: o=o.difference(cutU.buffer(.5))
        o=o.difference(sq.buffer(1))
        for g in getattr(o,'geoms',[o]):
            if g.length>1.5: marks.append((0,.14 if e[2] else .22,0,0,list(g.coords)))
    if not one:
        o=L if cutU is None else L.difference(cutU.buffer(1.0))
        for g in getattr(o,'geoms',[o]):
            if g.length>4: marks.append((1,.13,3,6 if e[2] else 3,list(g.coords)))
print('marks',len(marks))
# --- crossings
cross=[]
eline=[LineString(e[6]) for e in E]; et=STRtree(eline)
def nearest_edge(p,maxcls=3,maxd=8):
    b=None
    for j in et.query(Point(p).buffer(maxd)):
        if E[j][2]>maxcls: continue
        d=eline[j].distance(Point(p)); k=(d+E[j][2]*.3,j)
        if d<maxd and (b is None or k<b): b=k
    return b[1] if b else None
def dir_at(j,p):
    L=eline[j]; s=L.project(Point(p)); a=L.interpolate(max(0,s-1.5)); b=L.interpolate(min(L.length,s+1.5)); d=math.hypot(b.x-a.x,b.y-a.y) or 1
    return ((b.x-a.x)/d,(b.y-a.y)/d),L.interpolate(s)
signs=[]
for n in NT:
    t=n['tags']; p=N[n['id']]
    if t.get('highway')=='crossing':
        j=nearest_edge(p,3,3)
        if j is None: continue
        d,q=dir_at(j,p); marked=t.get('crossing') in('uncontrolled','marked','zebra','traffic_signals') or t.get('crossing:markings') not in (None,'no')
        cross.append((round(q.x,2),round(q.y,2),round(d[0],3),round(d[1],3),E[j][4],1 if marked and E[j][2]<=2 else 0,E[j][2]))
    if t.get('highway') in('stop','give_way'):
        j=nearest_edge(p,3,4)
        if j is not None:
            d,q=dir_at(j,p); signs.append((t['highway'],round(q.x,2),round(q.y,2),round(d[0],3),round(d[1],3),E[j][4],t.get('direction','')))
    if t.get('traffic_sign')=='city_limit':
        j=nearest_edge(p,3,15)
        if j is not None:
            d,q=dir_at(j,p); signs.append(('city',round(q.x,2),round(q.y,2),round(d[0],3),round(d[1],3),E[j][4],t.get('name','')))
print('cross',len(cross),'marked',sum(c[5] for c in cross),'signs',len(signs))
# --- rails
rails=[]
for w in W.values():
    t=w.get('tags',{}); r=t.get('railway')
    if r in('rail','disused','abandoned') and w['nodes']:
        L=LineString(geom(w))
        if not L.intersects(WB): continue
        if r=='abandoned' and t.get('name','').startswith('Býv'): continue
        kind=0 if t.get('usage')=='main' or (t.get('electrified')=='contact_line') else (1 if r=='rail' else 2)
        rails.append((kind,t.get('railway:track_ref',''),1 if t.get('usage')=='main' else 0,L))
main=[r for r in rails if r[2]]; print('rails',len(rails),'main',len(main),sum(r[3].length for r in main))
rail_main=[g for g in getattr(linemerge([r[3] for r in main]),'geoms',[linemerge([r[3] for r in main])])]
print('main merged',[round(g.length) for g in rail_main])
ballast=unary_union([r[3].buffer(1.9 if r[0]==0 else 1.5,cap_style='flat',quad_segs=2) for r in rails if r[0]<2]).buffer(1.2).buffer(-1.2)
platforms=[clean(Polygon(geom(w))) for w in W.values() if w.get('tags',{}).get('railway')=='platform' and w['nodes'][0]==w['nodes'][-1]]
platlines=[LineString(geom(w)) for w in W.values() if w.get('tags',{}).get('railway')=='platform' and w['nodes'][0]!=w['nodes'][-1]]
lc=[N[n['id']] for n in NT if n['tags'].get('railway')=='level_crossing']
# --- water
wat=[]
for w in W.values():
    t=w.get('tags',{})
    if t.get('natural')=='water' and w['nodes'][0]==w['nodes'][-1]: wat.append((clean(Polygon(geom(w))),t.get('name','')))
for r in R:
    t=r.get('tags',{})
    if t.get('natural')=='water':
        out=[geom(W[m['ref']]) for m in r['members'] if m['type']=='way' and m['role']!='inner' and m['ref'] in W]; 
        for g in out:
            if g[0]==g[-1]: wat.append((clean(Polygon(g)),t.get('name','')))
print('water polys',[(n,round(g.area),round(g.centroid.x),round(g.centroid.y)) for g,n in wat])
WW={'river':10,'stream':4.5,'ditch':2.2}; wl=[]
for w in W.values():
    t=w.get('tags',{})
    if t.get('waterway') in WW and t.get('tunnel')!='culvert':
        L=LineString(geom(w)).intersection(WB)
        if L.is_empty: continue
        wl.append((t['waterway'],t.get('name',''),L)); 
print('ww',[(k,n,round(L.length)) for k,n,L in wl if L.length>100])
river=unary_union([L.buffer(WW[k]/2) for k,n,L in wl if k!='ditch']); ditch=unary_union([L.buffer(1.1) for k,n,L in wl if k=='ditch'])
lakes=unary_union([g for g,n in wat])
dyke=[LineString(geom(w)).intersection(WB) for w in W.values() if w.get('tags',{}).get('embankment')=='dyke' or w.get('tags',{}).get('man_made')=='dyke']
# --- landuse
lu=[]
KEY=[('landuse',{'forest':'forest','orchard':'orchard','plant_nursery':'orchard','cemetery':'cemetery','farmland':'field','meadow':'meadow','grass':'grass','residential':'resid','industrial':'indus','farmyard':'indus','commercial':'indus','retail':'retail','village_green':'grass','recreation_ground':'grass','landfill':'indus','railway':'rail'}),('natural',{'wood':'forest','scrub':'scrub','grassland':'meadow','wetland':'reed','tree_row':'treerow'}),('leisure',{'pitch':'pitch','playground':'playground','park':'park','swimming_pool':'pool','water_park':'pool'})]
def add(t,rings,inner=[]):
    for k,mp in KEY:
        if t.get(k) in mp:
            lu.append((mp[t[k]],t.get('sport',''),t.get('name',''),rings,inner)); return
for w in W.values():
    t=w.get('tags',{})
    if 'building' in t and t.get('leisure')!='swimming_pool': continue
    if any(k in t for k,_ in KEY): add(t,geom(w))
def rings(r,role):
    ls=[LineString(geom(W[m['ref']])) for m in r['members'] if m['type']=='way' and (m['role'] or 'outer')==role and m['ref'] in W and len(W[m['ref']]['nodes'])>1]
    if not ls: return []
    g=linemerge(ls) if len(ls)>1 else ls[0]
    return [list(x.coords) for x in getattr(g,'geoms',[g]) if x.is_ring]
for r in R:
    t=r.get('tags',{})
    if t.get('type')=='multipolygon' and any(t.get(k) in mp for k,mp in KEY):
        inn=rings(r,'inner')
        for o in rings(r,'outer'): add(t,o,inn)
print('landuse',collections.Counter(l[0] for l in lu))
walls=[]
for w in W.values():
    t=w.get('tags',{})
    if t.get('barrier') in('wall','fence','hedge') and 'building' not in t: walls.append((t['barrier'],t.get('wall',t.get('fence_type','')),t.get('height',''),geom(w)))
bus=[(N[n['id']],n['tags'].get('name',''),n['tags'].get('shelter','')) for n in NT if n['tags'].get('highway')=='bus_stop']
pole=[(N[n['id']],n['tags']['power']) for n in NT if n['tags'].get('power') in('pole','tower')]
plines=[(w['tags']['power'],geom(w)) for w in W.values() if w.get('tags',{}).get('power') in('line','minor_line')]
pickle.dump(dict(surf=surf,marks=marks,cross=cross,signs=signs,rails=rails,rail_main=rail_main,ballast=ballast,platforms=platforms,platlines=platlines,lc=lc,river=river,ditch=ditch,lakes=lakes,dyke=dyke,lu=lu,walls=walls,bus=bus,pole=pole,plines=plines,wl=wl,plaza=pl,green=GREEN),open('B.pkl','wb'))
print('walls',collections.Counter((w[0],w[1]) for w in walls),'bus',len(bus),'poles',len(pole),'plat',len(platforms),len(platlines))
