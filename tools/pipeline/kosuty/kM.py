# ploty nesmú končiť na okraji cesty: skráti konce pri asfalte a zahodí osamotené kúsky v zelenom páse
import json,math,sys,collections
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
from shapely.strtree import STRtree
IN,OUT=sys.argv[1:3]; T=json.load(open(IN)); JUH=-230000; ukaz=len(sys.argv)>3
ring=lambda a:[(a[i]/100,a[i+1]/100) for i in range(0,len(a),2)]
R=[]
for s in T['surf']:
    if s[0] in (0,1,2,3) and min(s[3][1::2])<JUH:
        p=Polygon(ring(s[3]),[ring(h) for h in s[4:]]); R.append(p if p.is_valid else p.buffer(0))
tr=STRtree(R); dist=lambda g:min((R[j].distance(g) for j in tr.query(g.buffer(6))),default=9)
def kolmo(a,b):
    m=Point((a[0]+b[0])/2,(a[1]+b[1])/2); D=[(R[j].distance(m),j) for j in tr.query(m.buffer(6))]
    if not D: return 0
    e=R[min(D)[1]].exterior; s=e.project(m); p,q=e.interpolate(max(0,s-1)),e.interpolate(min(e.length,s+1)); d=abs(math.degrees(math.atan2(q.y-p.y,q.x-p.x)-math.atan2(b[1]-a[1],b[0]-a[0])))%180; return min(d,180-d)
F=T['fences']; new=[]; n=0
for f in F:
    P=ring(f[2:])
    if P[0][1]*100>JUH or f[1]==2: new.append(f); continue
    g=LineString(P)
    if dist(g)>=1.3 or max(kolmo(P[q],P[q+1]) for q in range(len(P)-1))<=35: new.append(f); continue
    Z=unary_union([R[j] for j in tr.query(g.buffer(3))]).buffer(1.35); c=g.difference(Z); L=[h for h in (c.geoms if hasattr(c,'geoms') else [c]) if not h.is_empty and h.length>1.4]
    # úsek rovnobežný s cestou necháme celý, kratíme len kolmé konce
    par=[k for k in range(len(P)-1) if kolmo(P[k],P[k+1])<=35 and LineString(P[k:k+2]).length>1.5 and dist(LineString(P[k:k+2]))<1.35]
    if par: new.append(f); continue
    n+=1
    for h in L: new.append(f[:2]+[int(round(v*100)) for p in h.coords for v in p])
print('skrátené ploty',n)
N=[]; n=0
for f in T['side']:
    P=ring(f[1:]); g=LineString(P)
    if P[0][1]*100>JUH or dist(g)>=1.3: N.append(f); continue
    c=g.difference(unary_union([R[j] for j in tr.query(g.buffer(3))]).buffer(1.35)); n+=1
    for h in (c.geoms if hasattr(c,'geoms') else [c]):
        if not h.is_empty and h.length>1.4: N.append(f[:1]+[int(round(v*100)) for p in h.coords for v in p])
T['side']=N; print('skrátené bočné ploty',n)
# osamotené kúsky: súvislé skupiny plotov a bránok kratšie ako 5 m do 4 m od asfaltu
J=[i for i,f in enumerate(new) if f[3]<JUH]; key=lambda x,y:(round(x/40),round(y/40)); par={i:i for i in J}
def find(i):
    while par[i]!=i: par[i]=par[par[i]]; i=par[i]
    return i
at=collections.defaultdict(list)
for i in J:
    for x,y in (new[i][2:4],new[i][-2:]): at[key(x,y)].append((x,y,i))
opora=collections.defaultdict(list)
for q in T['gates']:
    for x,y in (q[0:2],q[2:4]): opora[key(x,y)].append((x,y))
for q in T['side']:
    for x,y in (q[1:3],q[-2:]): opora[key(x,y)].append((x,y))
def okolo(D,x,y,r=45):
    a,b=key(x,y); return [q for i in (-1,0,1) for j in (-1,0,1) for q in D.get((a+i,b+j),()) if math.hypot(q[0]-x,q[1]-y)<r]
drz=set()
for i in J:
    for x,y in (new[i][2:4],new[i][-2:]):
        for q in okolo(at,x,y): par[find(q[2])]=find(i)
for i in J:
    for x,y in (new[i][2:4],new[i][-2:]):
        if okolo(opora,x,y): drz.add(find(i))
G=collections.defaultdict(list)
for i in J: G[find(i)].append(i)
drz={find(i) for i in drz}; prec=set(); L=[]
for r,q in G.items():
    l=sum(LineString(ring(new[i][2:])).length for i in q)
    d=min(dist(LineString(ring(new[i][2:]))) for i in q)
    if l<5 and d<4 and r not in drz: prec|=set(q); L.append((round(l,1),round(d,1),new[q[0]][2]//100,-new[q[0]][3]//100))
print('osamotené kúsky',len(L)); print(sorted(L)[-60:] if ukaz else '')
T['fences']=[f for i,f in enumerate(new) if i not in prec]
json.dump(T,open(OUT,'w'),separators=(',',':'),ensure_ascii=False)
