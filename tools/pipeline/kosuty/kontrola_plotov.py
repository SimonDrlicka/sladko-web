# kontrola: ploty, ktoré končia kolmo na okraji cesty (po kroku M ich má byť čo najmenej); argument je town.json
import json,math,collections,sys
from shapely.geometry import Polygon,LineString,Point
from shapely.strtree import STRtree
T=json.load(open(sys.argv[1])); JUH=-230000
ring=lambda a:[(a[i]/100,a[i+1]/100) for i in range(0,len(a),2)]
R=[]
for s in T['surf']:
    if s[0] in (0,1,2,3) and min(s[3][1::2])<JUH:
        p=Polygon(ring(s[3]),[ring(h) for h in s[4:]]); R.append(p if p.is_valid else p.buffer(0))
tr=STRtree(R)
def near(g):
    J=[(R[j].distance(g),j) for j in tr.query(g.buffer(3))]; return min(J,default=(9,-1))
def ang(seg,poly):
    # uhol medzi úsekom a najbližším okrajom cesty
    m=Point((seg[0][0]+seg[1][0])/2,(seg[0][1]+seg[1][1])/2); e=poly.exterior; s=e.project(m); a,b=e.interpolate(max(0,s-1)),e.interpolate(min(e.length,s+1))
    u=math.atan2(b.y-a.y,b.x-a.x); v=math.atan2(seg[1][1]-seg[0][1],seg[1][0]-seg[0][0]); d=abs(math.degrees(u-v))%180; return min(d,180-d)
out=[]
for k,o in (('fences',2),('side',1)):
    n=collections.Counter()
    for i,f in enumerate(T[k]):
        P=ring(f[o:])
        if P[0][1]*100>JUH or len(P)<2: continue
        g=LineString(P); d,j=near(g); n['vsetky']+=1
        if d<1.0:
            n['do 1 m']+=1
            A=max((ang(P[q:q+2],R[j]) for q in range(len(P)-1) if LineString(P[q:q+2]).distance(R[j])<1),default=0)
            if A>35: n['kolmé']+=1; out.append((k,i,round(g.length,1),round(d,2),round(A),[(round(x,1),round(-y,1)) for x,y in P]))
    print(k,dict(n))
print(len(out)); 
for q in sorted(out,key=lambda q:q[2])[:70]: print(q)
