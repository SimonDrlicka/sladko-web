# krok B: značenie, priechody, značky, voda, využitie územia, múry, zastávky, vedenia
from k_common import *
from shapely import STRtree
N,W,R,NT=union(); A=pickle.load(open(P('A.pkl'),'rb')); old=pickle.load(open(UP+'/A.pkl','rb')); T=json.load(open(TOWN)); geom=lambda w:[N[i] for i in w['nodes'] if i in N]
E=[tuple(e[:8]) for e in old['gedges'] if min(q[1] for q in e[6])<-2400]+[tuple(e[:8]) for e in A['edges']]; NEW=set(e[7] for e in A['edges'])
line=[LineString(e[6]) for e in E]; polys=[l.buffer(e[4]/2+.3,cap_style='flat') for l,e in zip(line,E)]; tr=STRtree(polys); et=STRtree(line); un=collections.defaultdict(set)
for i,e in enumerate(E):
    if e[2]<=2: un[e[0]].add(i); un[e[1]].add(i)
marks=[]
for i,e in enumerate(E):
    if e[2]>1 or e[7] not in NEW: continue
    L=line[i]
    if L.length<4 or not L.intersects(WB): continue
    cont=set()
    for nd in e[:2]:
        o=[j for j in un[nd] if j!=i]
        if len(o)==1: cont.add(o[0])
        else: cont|={j for j in o if E[j][2]==e[2]}
    cut=[polys[j] for j in tr.query(polys[i]) if j!=i and j not in cont and E[j][2]<=1 and polys[j].intersects(polys[i])]; o=L.difference(unary_union(cut).buffer(1)) if cut else L
    for g in lns(o,4): marks.append((1,.13,3,6,list(g.coords)))
    if e[2]==0 or W[e[7]]['tags']['highway']=='secondary':
        for sd in(1,-1):
            for g in lns(L.offset_curve(sd*(e[4]/2-.28)),1.5): marks.append((0,.2,0,0,list(g.coords)))
def near(p,mc=3,md=8):
    b=None
    for j in et.query(Point(p).buffer(md)):
        if E[j][2]>mc: continue
        d=line[j].distance(Point(p)); k=(d+E[j][2]*.3,j)
        if d<md and(b is None or k<b): b=k
    return b[1] if b else None
def dirat(j,p):
    L=line[j]; s=L.project(Point(p)); a=L.interpolate(max(0,s-1.5)); b=L.interpolate(min(L.length,s+1.5)); d=math.hypot(b.x-a.x,b.y-a.y) or 1; return((b.x-a.x)/d,(b.y-a.y)/d),L.interpolate(s)
cross=[];signs=[]
for n in NT:
    t=n['tags']; p=N[n['id']]
    if not WB.contains(Point(p)): continue
    if t.get('highway')=='crossing':
        j=near(p,3,3)
        if j is None: continue
        d,q=dirat(j,p); m=t.get('crossing') in('uncontrolled','marked','zebra','traffic_signals') or t.get('crossing:markings') not in(None,'no'); cross.append((round(q.x,2),round(q.y,2),round(d[0],3),round(d[1],3),E[j][4],1 if m and E[j][2]<=2 else 0,E[j][2]))
    if t.get('highway') in('stop','give_way'):
        j=near(p,3,4)
        if j is not None: d,q=dirat(j,p); signs.append((t['highway'],round(q.x,2),round(q.y,2),round(d[0],3),round(d[1],3),E[j][4],t.get('direction','')))
    if t.get('traffic_sign')=='city_limit':
        j=near(p,3,15); print('hranica obce',t,[round(v) for v in p],j)
        if j is not None: d,q=dirat(j,p); signs.append(('city',round(q.x,2),round(q.y,2),round(d[0],3),round(d[1],3),E[j][4],t.get('name','')))
    if t.get('traffic_sign') and t.get('traffic_sign')!='city_limit': print('znacka',t,[round(v) for v in p])
print('ciary',len(marks),'priechody',len(cross),cross,'\nznacky',signs)
wat=[]
for w in W.values():
    t=w.get('tags',{}); g=geom(w)
    if t.get('natural')=='water' and w['nodes'][0]==w['nodes'][-1] and len(g)>3 and Polygon(g).buffer(0).intersects(WB.buffer(50)): wat.append((clean(Polygon(g)),t.get('name',''),w['id']))
WW={'river':10,'stream':4.5,'ditch':2.2}; wl=[]
for w in W.values():
    t=w.get('tags',{})
    if t.get('waterway') in WW and t.get('tunnel')!='culvert' and len(geom(w))>1:
        L=LineString(geom(w)).intersection(WB.buffer(60))
        if not L.is_empty: wl.append((t['waterway'],t.get('name',''),L))
print('toky',[(k,n,round(L.length)) for k,n,L in wl],'plochy',[(i,round(g.area),round(g.centroid.x),round(g.centroid.y)) for g,_,i in wat])
river=unary_union([L.buffer(WW[k]/2) for k,_,L in wl if k!='ditch']); ditch=unary_union([L.buffer(1.1) for k,_,L in wl if k=='ditch']); lakes=unary_union([g for g,_,_ in wat])
dyke=[LineString(geom(w)).intersection(WB) for w in W.values() if (w.get('tags',{}).get('embankment')=='dyke' or w.get('tags',{}).get('man_made')=='dyke') and LineString(geom(w)).intersects(WB)]
KEY=[('landuse',{'forest':'forest','orchard':'orchard','plant_nursery':'orchard','cemetery':'cemetery','farmland':'field','meadow':'meadow','grass':'grass','residential':'resid','industrial':'indus','farmyard':'indus','commercial':'indus','retail':'retail','village_green':'grass','recreation_ground':'grass','landfill':'indus','railway':'rail'}),('natural',{'wood':'forest','scrub':'scrub','grassland':'meadow','wetland':'reed','tree_row':'treerow'}),('leisure',{'pitch':'pitch','playground':'playground','park':'park','swimming_pool':'pool'})]
lu=[]
def add(t,rg,inn,i):
    for k,mp in KEY:
        if t.get(k) in mp: lu.append((mp[t[k]],t.get('sport',''),t.get('name',''),rg,inn,i)); return
for w in W.values():
    t=w.get('tags',{}); g=geom(w)
    if 'building' in t and t.get('leisure')!='swimming_pool' or len(g)<2: continue
    if any(k in t for k,_ in KEY):
        xs=[q[0] for q in g]; ys=[q[1] for q in g]
        if box(min(xs)-.1,min(ys)-.1,max(xs)+.1,max(ys)+.1).intersects(WB): add(t,g,[],w['id'])
def rings(r,role):
    ls=[LineString(geom(W[m['ref']])) for m in r['members'] if m['type']=='way' and (m['role'] or 'outer')==role and m['ref'] in W and len(geom(W[m['ref']]))>1]
    if not ls: return []
    g=linemerge(ls) if len(ls)>1 else ls[0]; return [list(x.coords) for x in getattr(g,'geoms',[g]) if x.is_ring]
for r in R:
    t=r.get('tags',{})
    if t.get('type')=='multipolygon' and any(t.get(k) in mp for k,mp in KEY):
        inn=rings(r,'inner')
        for o in rings(r,'outer'):
            if Polygon(o).buffer(0).intersects(WB): add(t,o,inn,-r['id'])
# čo už je v mape mesta, druhýkrát netreba
O=collections.defaultdict(list)
for l in T['lu']:
    a=l[3]
    if len(a)>=6: O[l[0]].append(Polygon([(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)]).buffer(0))
keep=[]
for l in lu:
    if len(l[3])<4: keep.append(l); continue
    p=Polygon(l[3]).buffer(0); dup=any(q.intersection(p).area>.9*max(p.area,1) for q in O[l[0]] if q.intersects(p))
    if not dup: keep.append(l)
print('uzemie',collections.Counter(l[0] for l in lu),'nove',collections.Counter(l[0] for l in keep),[(l[0],l[2],l[1],round(Polygon(l[3]).centroid.x),round(Polygon(l[3]).centroid.y)) for l in keep if len(l[3])>3 and l[0] in('cemetery','pitch','park','playground','indus','retail','pool')])
walls=[(t.get('barrier'),t.get('wall',t.get('fence_type','')),t.get('height',''),geom(w)) for w in W.values() for t in[w.get('tags',{})] if t.get('barrier') in('wall','fence','hedge','retaining_wall') and 'building' not in t and len(geom(w))>1 and WB.contains(Point(geom(w)[0]))]
bus=[(N[n['id']],n['tags'].get('name',''),n['tags'].get('shelter','')) for n in NT if n['tags'].get('highway')=='bus_stop' and WB.contains(Point(N[n['id']]))]; print('zastavky',bus)
pole=[(N[n['id']],n['tags']['power']) for n in NT if n['tags'].get('power') in('pole','tower') and WB.contains(Point(N[n['id']]))]
BIG=box(-4000,-5200,3400,2800); pl=[]
for w in W.values():
    k=w.get('tags',{}).get('power')
    if k in('line','minor_line') and len(geom(w))>1:
        L=LineString(geom(w))
        if L.intersects(WB): pl+= [(k,list(q.coords)) for q in lns(L.intersection(BIG))]
print('steny',[(w[0],w[1],len(w[3]),round(w[3][0][0]),round(w[3][0][1])) for w in walls],'stlpy',len(pole),'vedenia',[(k,round(LineString(g).length),[round(v) for v in g[0]],[round(v) for v in g[-1]]) for k,g in pl])
pickle.dump(dict(surf=A['surf'],marks=marks,cross=cross,signs=signs,river=river,ditch=ditch,lakes=lakes,dyke=dyke,lu=keep,luall=lu,walls=walls,bus=bus,pole=pole,plines=pl,wl=wl),open(P('B.pkl'),'wb'))
