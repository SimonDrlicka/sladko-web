# krok B: značenie, priechody, značky, koľaje, voda, využitie územia, múry, zastávky, vedenia
from g_common import *
from shapely import STRtree
from shapely.ops import substring
N,W,R,NT=union(); A=pickle.load(open(P('A.pkl'),'rb')); T=json.load(open(TOWN)); geom=lambda w:[N[i] for i in w['nodes'] if i in N]
OE=[(e[0],e[1],e[2],e[3],e[4]/100,e[5],[(e[7][k]/100,e[7][k+1]/100) for k in range(0,len(e[7]),2)],-1) for e in T['edges'] if max(e[7][::2])>330000 and max(e[7][1::2])>-350000]
E=OE+[tuple(e[:8]) for e in A['edges']]; NEW=A['newids']; line=[LineString(e[6]) for e in E]; polys=[l.buffer(e[4]/2+.3,cap_style='flat') for l,e in zip(line,E)]; tr=STRtree(polys); et=STRtree(line); un=collections.defaultdict(set)
for i,e in enumerate(E):
    if e[2]<=2: un[e[0]].add(i); un[e[1]].add(i)
marks=[]
for i,e in enumerate(E):
    if e[2]>1 or e[7]<0: continue
    L=line[i]; t=W[e[7]]['tags']; h=t['highway']
    if L.length<4 or not L.intersects(WB): continue
    cont=set()
    for nd in e[:2]:
        o=[j for j in un[nd] if j!=i]
        o=[j for j in o if (E[j][5]^e[5])&2==0] # kruhový objazd nie je pokračovanie cesty: čiary sa na jeho okraji prerušia
        if len(o)==1: cont.add(o[0])
        else: cont|={j for j in o if E[j][2]==e[2]}
    cut=[polys[j] for j in tr.query(polys[i]) if j!=i and j not in cont and E[j][2]<=1 and polys[j].intersects(polys[i])]; o=L.difference(unary_union(cut).buffer(1)) if cut else L
    if not e[5]&1:
        for g in lns(o,4): marks.append((1,.13,3,6,list(g.coords)))
    if e[2]==0 or h=='secondary':
        for sd in(1,-1):
            for g in lns(L.offset_curve(sd*(e[4]/2-.28)),1.5):
                # krajnica sa pri odbočke preruší
                c=[polys[j] for j in tr.query(g.buffer(.2)) if j!=i and j not in cont and E[j][2]<=2 and polys[j].intersects(g)]; g2=g.difference(unary_union(c).buffer(.6)) if c else g
                for q in lns(g2,1.5): marks.append((0,.2,0,0,list(q.coords)))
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
        if j is None or E[j][7]<0 and False: continue
        d,q=dirat(j,p); m=t.get('crossing') in('uncontrolled','marked','zebra','traffic_signals') or t.get('crossing:markings') not in(None,'no')
        if t.get('crossing')=='unmarked': m=False
        cross.append((round(q.x,2),round(q.y,2),round(d[0],3),round(d[1],3),E[j][4],1 if m and E[j][2]<=2 else 0,E[j][2]))
    if t.get('highway') in('stop','give_way'):
        j=near(p,3,4)
        if j is not None: d,q=dirat(j,p); signs.append((t['highway'],round(q.x,2),round(q.y,2),round(d[0],3),round(d[1],3),E[j][4],t.get('direction','')))
    if t.get('traffic_sign')=='city_limit':
        j=near(p,3,15)
        if j is not None: d,q=dirat(j,p); signs.append(('city',round(q.x,2),round(q.y,2),round(d[0],3),round(d[1],3),E[j][4],t.get('name','')))
sem=[[round(v,1) for v in N[n['id']]] for n in NT if n['tags'].get('highway')=='traffic_signals' and WB.contains(Point(N[n['id']]))]
print('ciary',len(marks),'priechody',len(cross),'so zebrou',sum(c[5] for c in cross),'znacky',collections.Counter(s[0] for s in signs),[(s[6],round(s[1]),round(s[2])) for s in signs if s[0]=='city'],'semafory',sem)
# --- koľaje
rails=[]; OR=unary_union([LineString([(r[k]/100,r[k+1]/100) for k in range(3,len(r),2)]) for r in T['rails'] if max(r[3::2])>330000])
for w in W.values():
    t=w.get('tags',{}); r=t.get('railway')
    if r not in('rail','disused','abandoned') or len(geom(w))<2: continue
    L=LineString(geom(w))
    if not L.intersects(WB): continue
    L2=L.intersection(WO)
    for g in lns(L2,1):
        if g.interpolate(.5,normalized=True).distance(OR)<.5 and g.interpolate(.1,normalized=True).distance(OR)<.5: continue
        main=1 if t.get('usage')=='main' else 0; rails.append((0 if main or t.get('electrified')=='contact_line' else(1 if r=='rail' else 2),main,t.get('railway:track_ref',''),g))
CH1=[425287455,1315344373,1315344374,428044303,681544606,1315344375,1308848153,1308848156,428044304,1315344376]; CH2=[1315344369,1308848155,46688673,1308848154,1315344370,188177238,188177239,1315344372,1315344371,329941346]
CN=[1290291344,836471507,1290291351,1290291346,1290291345,1290291336,1290291339,436250055,1290291353,436250056,436262167,436262171,1290291343,1290291342]; CS=[1290291340,1290291341,330184302,330184303,436249767,1290291354,436249766,1290291338,1290291337,1290291348,1290291349,836471508,1290291350,1290291352,1290291347]
def chain(ids):
    o=[]
    for i in ids:
        g=geom(W[i])
        if o and math.dist(o[-1],g[0])>.5: g=g[::-1]
        if o: assert math.dist(o[-1],g[0])<.6,(i,o[-1],g[0],g[-1])
        o+=g if not o else g[1:]
    return o
def inside(p,keep):
    L=LineString(p); Z=WO.union(box(-9e3,-9e3,3500,9e3)); g=L.intersection(Z); g=max(lns(g),key=lambda q:q.length); c=list(g.coords); return c
old=[[(r[k]/100,r[k+1]/100) for k in range(0,len(r),2)] for r in T['railmain']]
c1=chain(CH1); i=min(range(len(c1)),key=lambda k:math.dist(c1[k],old[0][-1])); m1=old[0]+c1[i+1:]; c2=chain(CH2); i=min(range(len(c2)),key=lambda k:math.dist(c2[k],old[1][0])); m2=c2[:i]+old[1]
RM=[inside(m1,0),inside(m2,0),inside(chain(CN),0),inside(chain(CS),0)]; print('koľaje',len(rails),'hlavné',[(round(LineString(m).length),[round(v) for v in m[0]],[round(v) for v in m[-1]]) for m in RM])
ballast=unary_union([r[3].buffer(1.9 if r[0]==0 else 1.5,cap_style='flat',quad_segs=2) for r in rails if r[0]<2]).buffer(1.2).buffer(-1.2).intersection(WB)
platf=[(w['id'],clean(Polygon(geom(w)))) for w in W.values() if w.get('tags',{}).get('railway')=='platform' and w['nodes'][0]==w['nodes'][-1] and clean(Polygon(geom(w))).intersects(WB)]
lc=[N[n['id']] for n in NT if n['tags'].get('railway')=='level_crossing' and WB.contains(Point(N[n['id']]))]
# --- voda
wat=[]
def rings(r,role):
    ls=[LineString(geom(W[m['ref']])) for m in r['members'] if m['type']=='way' and(m['role'] or 'outer')==role and m['ref'] in W and len(geom(W[m['ref']]))>1]
    if not ls: return []
    g=linemerge(ls) if len(ls)>1 else ls[0]; return [list(x.coords) for x in getattr(g,'geoms',[g]) if x.is_ring]
for w in W.values():
    t=w.get('tags',{}); g=geom(w)
    if t.get('natural')=='water' and w['nodes'][0]==w['nodes'][-1] and len(g)>3 and clean(Polygon(g)).intersects(WB): wat.append((clean(Polygon(g)),t.get('water',t.get('name','')),w['id']))
for r in R:
    if r.get('tags',{}).get('natural')=='water':
        for o in rings(r,'outer'):
            q=clean(Polygon(o,[i for i in rings(r,'inner') if Polygon(o).contains(Point(i[0]))]))
            if q.intersects(WB): wat.append((q,r['tags'].get('water',''),-r['id']))
WW={'river':10,'stream':4.5,'ditch':2.2,'drain':2,'canal':5}; wl=[]
for w in W.values():
    t=w.get('tags',{})
    if t.get('waterway') in WW and t.get('tunnel') not in('culvert','yes') and len(geom(w))>1:
        L=LineString(geom(w)).intersection(WB.buffer(60))
        if not L.is_empty: wl.append((t['waterway'],t.get('name',''),L,t.get('intermittent','')))
print('toky',[(k,n,round(L.length)) for k,n,L,_ in wl],'\nplochy',[(i,n,round(g.area),round(g.centroid.x),round(g.centroid.y)) for g,n,i in wat])
river=unary_union([L.buffer((WW[k] if n!='Derňa' else 6)/2) for k,n,L,_ in wl if k not in('ditch','drain')]); ditch=unary_union([L.buffer(1.1) for k,_,L,_ in wl if k in('ditch','drain')]); lakes=unary_union([g for g,_,_ in wat])
KEY=[('landuse',{'forest':'forest','orchard':'orchard','plant_nursery':'orchard','vineyard':'orchard','cemetery':'cemetery','farmland':'field','meadow':'meadow','grass':'grass','residential':'resid','industrial':'indus','farmyard':'indus','commercial':'indus','retail':'retail','village_green':'grass','recreation_ground':'grass','landfill':'indus','railway':'rail','greenfield':'meadow','brownfield':'indus','construction':'indus','allotments':'resid','flowerbed':'grass'}),('natural',{'wood':'forest','scrub':'scrub','grassland':'meadow','wetland':'reed','tree_row':'treerow','heath':'meadow'}),('leisure',{'pitch':'pitch','playground':'playground','park':'park','garden':'park','swimming_pool':'pool','track':'track'})]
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
for r in R:
    t=r.get('tags',{})
    if t.get('type')=='multipolygon' and any(t.get(k) in mp for k,mp in KEY):
        inn=rings(r,'inner')
        for o in rings(r,'outer'):
            if Polygon(o).buffer(0).intersects(WB): add(t,o,[i for i in inn if Polygon(o).contains(Point(i[0]))],-r['id'])
O=collections.defaultdict(list)
for l in T['lu']:
    a=l[3]
    if len(a)>=6 and max(a[::2])>330000: O[l[0]].append(Polygon([(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)]).buffer(0))
keep=[]
for l in lu:
    if len(l[3])<4: keep.append(l); continue
    p=Polygon(l[3]).buffer(0)
    if not any(q.intersection(p).area>.9*max(p.area,1) for q in O[l[0]] if q.intersects(p)): keep.append(l)
print('uzemie',collections.Counter(l[0] for l in lu),'nove',collections.Counter(l[0] for l in keep),'ihriska',collections.Counter(l[1] for l in keep if l[0]=='pitch'))
walls=[(t.get('barrier'),t.get('wall',t.get('fence_type','')),t.get('height',''),geom(w),w['id']) for w in W.values() for t in[w.get('tags',{})] if t.get('barrier') in('wall','fence','hedge','retaining_wall','city_wall','guard_rail') and 'building' not in t and len(geom(w))>1 and WB.contains(Point(geom(w)[0]))]
bus=[(N[n['id']],n['tags'].get('name',''),n['tags'].get('shelter','')) for n in NT if(n['tags'].get('highway')=='bus_stop' or n['tags'].get('public_transport')=='platform' and n['tags'].get('bus')=='yes') and WB.contains(Point(N[n['id']]))]
pole=[(N[n['id']],n['tags']['power']) for n in NT if n['tags'].get('power') in('pole','tower') and WB.contains(Point(N[n['id']]))]; pl=[]
OP=[LineString([(p[k]/100,p[k+1]/100) for k in range(1,len(p),2)]) for p in T['plines'] if max(p[1::2])>335000]
for w in W.values():
    k=w.get('tags',{}).get('power')
    if k in('line','minor_line') and len(geom(w))>1:
        L=LineString(geom(w))
        if L.intersects(WB): pl+=[(k,list(q.coords)) for q in lns(L.intersection(WB.buffer(200)))]
print('steny',collections.Counter((w[0],w[1]) for w in walls),'zastavky',len(bus),'stlpy',len(pole),'vedenia',len(pl),round(sum(LineString(g).length for _,g in pl)),'nastupistia',[(i,round(q.area)) for i,q in platf],'priecestia',[[round(v) for v in p] for p in lc])
pickle.dump(dict(surf=A['surf'],marks=marks,cross=cross,signs=signs,sem=sem,rails=rails,railmain=RM,ballast=ballast,platf=platf,lc=lc,river=river,ditch=ditch,lakes=lakes,wat=wat,dyke=[],lu=keep,luall=lu,walls=walls,bus=bus,pole=pole,plines=pl,wl=wl),open(P('B.pkl'),'wb'))
