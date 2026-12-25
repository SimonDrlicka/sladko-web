# záverečné opravy dát Košút: dlhé nájazdy brán, asfalt v križovatke pri kostole, vlasové medzery medzi plochami ciest
import json,math,sys
from shapely.geometry import Polygon,MultiPolygon,LineString,Point,box
from shapely.ops import unary_union
from shapely.strtree import STRtree
IN,OUT=sys.argv[1:3]; T=json.load(open(IN)); JUH=-230000
ring=lambda a:[(a[i]/100,a[i+1]/100) for i in range(0,len(a),2)]
def poly(s):
    p=Polygon(ring(s[3]),[ring(h) for h in s[4:]]); return p if p.is_valid else p.buffer(0)
surf=T['surf']; J=[i for i,s in enumerate(surf) if min(s[3][1::2])<JUH]
# 1. svetlá plocha pred stĺpom Trojice je v skutočnosti asfalt
n=0
for i in J:
    s=surf[i]; c=poly(s).centroid
    if s[0]==2 and math.hypot(c.x-1347.2,c.y+3459.3)<4: s[0]=1; n+=1
print('plocha pri stĺpe:',n)
R=[(i,poly(surf[i])) for i in J if surf[i][0] in (0,1,2,3)]; P=[p for _,p in R]; tr=STRtree(P)
# 2. nájazd brány končí na najbližšom okraji cesty, nie až na druhej strane križovatky
n=0
for q in T['gates']:
    if q[1]>JUH: continue
    ax,ay,bx,by=[v/100 for v in q[:4]]; nx,ny,d=q[5:8]; best=99
    for k in (.2,.5,.8):
        x=ax+(bx-ax)*k; y=ay+(by-ay)*k; l=LineString([(x+nx*.05,y+ny*.05),(x+nx*(d+1),y+ny*(d+1))])
        for j in tr.query(l):
            I=P[j].intersection(l)
            if not I.is_empty and I.length>.4: best=min(best,Point(x,y).distance(I))
    if best<d-1: q[7]=round(max(best,.8),1); n+=1
print('skrátené nájazdy:',n)
# 3. vlasové medzery
U=unary_union(P); G=U.buffer(.08,join_style=2).buffer(-.08,join_style=2).difference(U); n=0; A=0
for g in (G.geoms if hasattr(G,'geoms') else [G]):
    if g.is_empty or g.area<.004: continue
    b=g.buffer(.035,join_style=2); x0,y0,x1,y1=b.bounds
    for cx in range(math.floor(x0/200),math.floor(x1/200)+1):
        for cy in range(math.floor(y0/200),math.floor(y1/200)+1):
            c=b.intersection(box(cx*200,cy*200,cx*200+200,cy*200+200))
            for h in (c.geoms if hasattr(c,'geoms') else [c]):
                if h.is_empty or h.geom_type!='Polygon' or h.area<.004: continue
                r=[int(round(v*100)) for p in list(h.exterior.coords)[:-1] for v in p]
                if len(r)>=6: surf.append([1,cx,cy,r]); n+=1; A+=h.area
print('zaplátané medzery:',n,'plocha %.1f m²'%A)
json.dump(T,open(OUT,'w'),separators=(',',':'),ensure_ascii=False)
