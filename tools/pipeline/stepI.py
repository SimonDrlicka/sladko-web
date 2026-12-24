# STEP I: Fučíkova podľa skutočnosti (mainstreet.py) + nové ploty z kroku E -> town.json
import json,pickle,math,sys
from shapely.geometry import Point
from mainstreet import *
A=pickle.load(open('A.pkl','rb')); F=pickle.load(open('E.pkl','rb')); d=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'out/town.json'))
cm=lambda v:int(round(v*100)); ring=lambda c:[k for p in c for k in(cm(p[0]),cm(p[1]))]
X1=Ax(axis(A)); X2=Ax(axis2(A)); pave=[];hed=[];bush=[];strip=[];bol=[];cars=[];zig=[];mk=[]
def dens(ax,pts):
    o=[]
    for (s0,o0),(s1,o1) in zip(pts,pts[1:]+pts[:1]):
        n=max(1,math.ceil(abs(s1-s0)/9)); o+=[ax.at(s0+(s1-s0)*i/n,o0+(o1-o0)*i/n) for i in range(n)]
    return o
def drives(ax,L,road,walk):
    for q in L:
        s0,s1,k=q[:3]; a,b=(q[3],q[4]) if len(q)>3 else (s0,s1); w=walk((s0+s1)/2); g=.8 if road>0 else -.8
        if k=='t':
            for u in((s0,s0+.72),(s1-.72,s1)): pave.append(['g',ring([ax.at(u[0],road),ax.at(u[1],road),ax.at(u[1],w),ax.at(u[0],w)])])
        else: pave.append([k,ring([ax.at(s0-.9,road),ax.at(s1+.9,road),ax.at(s1+.1,road+g*1.6),ax.at(b,w),ax.at(a,w),ax.at(s0-.1,road+g*1.6)])])
w_nw=lambda s:8.8 if s<250 else 21.2
w_se=lambda s:-8.7 if s<289 else -13.5 if s<985 else -12.2 if s<1216 else -11
drives(X1,NW,3.3,w_nw); drives(X1,SE,-3,w_se)
w2n=lambda s:9.4 if s<140 else 11 if s<164 else 13.5 if s<185 else 16.5 if s<205 else 6.8
w2s=lambda s:-8.4 if s<330 else -7
drives(X2,NW2,3.3,w2n); drives(X2,SE2,-3,w2s)
for ax,L in((X1,LOT),(X2,LOT2)):
    for k,p,h in L: pave.append([k,ring(dens(ax,p)),*[ring([ax.at(*q) for q in i]) for i in h]])
for ax,L in((X1,LANE),(X2,LANE2)):
    for k,p in L: pave.append(['L' if k=='a' else 'N',ring(dens(ax,p))])
for ax,L,h,w in((X1,HN,.62,.55),(X1,HS,.95,1.25),(X2,HN2,1.1,1.6)):
    for s0,s1,o in L: hed.append([cm(h),cm(w),*ring(ax.line(s0,s1,o))])
for s,o0,o1 in HX: hed.append([90,75,*ring([X1.at(s,o0),X1.at(s,o1)])])
for ax,L in((X1,BUSH),(X2,BUSH2)):
    for q in L: s0,s1,o0,o1=q[:4]; hed.append([115,cm(o1-o0),*ring(ax.line(s0,s1,(o0+o1)/2))])
for L,o in((DITCH[0],DITCH[1]),(DITCH[2],DITCH[3])):
    for s0,s1 in L: pave.append(['d',ring(X1.band(s0,s1,o+.42,o-.42))])
for s0,s1,st,o,k in BOL:
    n=round((s1-s0)/st)
    for i in range(n+1): p=X1.at(s0+(s1-s0)*i/n,o); q=X1.at(s0+(s1-s0)*(i+1)/n,o); bol.append([cm(p[0]),cm(p[1]),'bkzr'.index(k) if k!='r' else 2,*([cm(q[0]-p[0]),cm(q[1]-p[1])] if k=='r' and i<n else [])])
for ax,L in((X1,CARS),(X2,CARS2)):
    for s,o,a in L: p=ax.at(s,o); cars.append([cm(p[0]),cm(p[1]),round(ax.yaw(s,a),3)])
# značenie: s0,s1,o,šírka,dĺžka čiary,medzera
M=lambda ax,s0,s1,o,w,a=0,g=0,o1=None: mk.append([cm(w),cm(a),cm(g),*ring(ax.line(s0,s1,o,o1))])
M(X1,296,983,-14.8,.1,1,1.7); M(X1,996,1207,-13.4,.1,1,1.7)
M(X1,108,125,3.1,.14,0,0,5.3); M(X1,125,140,5.3,.14,0,0,6.5); M(X1,140,160,6.5,.14); M(X1,186,212,6.4,.14); M(X1,212,226,6.4,.14,0,0,4.5); M(X1,226,237,4.5,.14,0,0,3.1); M(X1,112,164,3.4,.14,1.6,1.4); M(X1,180,228,3.4,.14,1.6,1.4)
M(X1,701,733,-3.3,.14,1.4,1); M(X1,734,758,-3.3,.14,1.4,1); M(X1,741,790,3.5,.14,1.4,1); M(X1,1394,1584,-3.4,.12,1.4,1.1); M(X2,18,58,-3.2,.12,1.4,1.1); M(X2,207,262,3.4,.12,1.4,1.1)
def arrow(ax,s,o,dr,turn=0):
    mk.append([26,0,0,*ring([ax.at(s-dr*1.9,o),ax.at(s+dr*1.1,o)])])
    if not turn or turn==2:
        for e in(.42,-.42): mk.append([20,0,0,*ring([ax.at(s+dr*1.9,o),ax.at(s+dr*.8,o+e)])])
    if turn: e=.95*dr; mk.append([22,0,0,*ring([ax.at(s+dr*.2,o),ax.at(s+dr*.9,o-e)])]); [mk.append([18,0,0,*ring([ax.at(s+dr*1.15,o-e*1.25),ax.at(s+dr*q,o-e*r)])]) for q,r in((.3,1.15),(1.05,.45))]
for s in(136,150,172): arrow(X1,s,1.9,-1)
for s in(191,206,222): arrow(X1,s,1.9,-1)
for s in(136,151,165,190,204,223): arrow(X1,s,-1.2,1)
for s in(190,205): arrow(X1,s,5,-1,1)
for s0,s1,a,b in ZIG:
    p=[X1.at(s0,b),X1.at(s0+(s1-s0)*.2,a),X1.at(s0+(s1-s0)*.45,b),X1.at(s0+(s1-s0)*.55,b),X1.at(s0+(s1-s0)*.8,a),X1.at(s1,b)]; mk.append([12,0,0,*ring(p)])
GLY={'B':[[(0,0),(0,1),(.75,1),(.95,.78),(.75,.52),(0,.52)],[(.75,.52),(1,.27),(.75,0),(0,0)]],'U':[[(0,1),(0,.25),(.25,0),(.75,0),(1,.25),(1,1)]],'S':[[(1,.85),(.75,1),(.25,1),(0,.78),(.25,.55),(.75,.45),(1,.22),(.75,0),(.25,0),(0,.15)]]}
def word(ax,t,s,o,g,h,w): # nápis čitateľný v smere jazdy g (+1 dopredu, −1 oproti); s,o = stred
    n=len(t); W=n*w+(n-1)*w*.35
    for i,c in enumerate(t):
        x0=-W/2+i*w*1.35
        for l in GLY[c]: mk.append([13,0,0,*ring([ax.at(s+g*(v-.5)*h,o-g*(x0+u*w)) for u,v in l])])
for s0,s1,a,b in BUSZ:
    g=1 if a<0 else -1; n=max(2,round((s1-s0-5)/3)); z=[(s0+2.4+(s1-s0-4.8)*i/n,a if i%2 else b) for i in range(n+1)]
    for p in([(s0,a),(s1,a),(s1,b),(s0,b),(s0,a)],[(s0+2,a),(s0+2,b)],[(s1-2,a),(s1-2,b)],z): mk.append([12,0,0,*ring([X1.at(*q) for q in p])])
    for q in(s0+1,s1-1): word(X1,'BUS',q,(a+b)/2,g,1.5,.62)
from shapely.geometry import Polygon
for p,st in HATCH:
    P=Polygon(p); c=[*p,p[0]]; mk.append([12,0,0,*ring([X1.at(*q) for q in c])]); x0,y0,x1,y1=P.bounds; k=x0-(y1-y0)
    while k<x1:
        g=LineString([(k,y0),(k+(y1-y0),y1)]).intersection(P); k+=st
        if not g.is_empty and g.length>.4 and g.geom_type=='LineString': mk.append([38,0,0,*ring([X1.at(*q) for q in g.coords])])
old=[p for p in d['poles'] if p[0]!='Fučíkova' and (d['names'][p[0]] if isinstance(p[0],int) else p[0])!='Fučíkova']; pol=[]
for ax,L in((X1,POLES),(X2,POLES2)):
    for o,S in L:
        r=[]
        for s in S: x,y=ax.at(s,o); _,_,u,v=ax.fr(s); g=-1 if o>0 else 1; r.append([cm(x),cm(y),round(-v*g,3),round(u*g,3)])
        pol.append(['Fučíkova',1,r])
print('stlpy',len(d['poles']),'->',len(old)+len(pol)); d['poles']=old+pol
d['fences']=[[f[0],f[2],*ring(f[1])] for f in F['fences']]; d['side']=[[f[0],*ring(f[1])] for f in F['side']]; d['gates']=[[cm(g[0]),cm(g[1]),cm(g[2]),cm(g[3]),*g[4:]] for g in F['gates']]
d['hedges']=hed; d['ms']=dict(pave=pave,bol=bol,cars=cars,mk=mk)
# stromy pri ulici: automaticky nájdené v páse ulice nahradia tie prečítané z narovnanej snímky
T=d['trees']; keep=[]; gone=0
# falošné stromy v poliach (riadky kukurice a repy) preč, ostanú len stromoradia pri ceste a naozajstné zelené koruny
from shapely import contains_xy,distance,points
from shapely.ops import unary_union as UU
from shapely.geometry import Polygon as PG
FI=UU([PG([(l[3][i]/100,l[3][i+1]/100) for i in range(0,len(l[3])-1,2)]).buffer(0) for l in d['lu'] if l[0]=='field' and len(l[3])>=8]).buffer(-3); RD=UU([LineString(e[6]) for e in A['gedges'] if e[2]<=2 and len(e[6])>1])
import numpy as np
M=np.array(T,float).reshape(-1,8); inF=contains_xy(FI,M[:,0]/10,M[:,1]/10); dR=distance(RD,points(M[:,0]/10,M[:,1]/10)); bad=inF&(dR>11)&(((M[:,5]-50)/500<.10)|(M[:,7]/100>.84)|(M[:,4]>=90)); print('polia: stromov',int(inF.sum()),'falosnych',int(bad.sum())); M=M[~bad]
WO=UU([PG([(l[3][i]/100,l[3][i+1]/100) for i in range(0,len(l[3])-1,2)]).buffer(0) for l in d['lu'] if l[0] in('forest','scrub','treerow') and len(l[3])>=8]); w=contains_xy(WO,M[:,0]/10,M[:,1]/10)&(M[:,2]>14)&(distance(RD,points(M[:,0]/10,M[:,1]/10))>5); M[w,7]=50; M[w,6]=np.minimum(M[w,6],106); print('lesne stromy',int(w.sum()))
T=[int(v) for v in M.reshape(-1)]
for i in range(0,len(T),8):
    p=Point(T[i]/10,T[i+1]/10); hit=False
    for ax,L in((X1,CLR),(X2,CLR2)):
        if ax.L.distance(p)>25: continue
        s=ax.L.project(p); x,y,u,v=ax.fr(s); o=-(p.x-x)*v+(p.y-y)*u
        if 0.01<s<ax.L.length-.01 and any(a<=s<=b and c<=o<=e for a,b,c,e in L): hit=True
    if hit: gone+=1
    else: keep+=T[i:i+8]
tr=[]
for ax,L in((X1,TREES),(X2,TREES2)):
    for q in L: x,y=ax.at(q[0],q[1]); tr.append([cm(x),cm(y),cm(q[2]),cm(q[3]),q[4],*([[round(c*100) for c in q[5]]] if len(q)>5 else [])])
d['trees']=keep+pickle.load(open('D3.pkl','rb')); d['ms']['trees']=tr; print('stromy: prec',gone,'nove',len(tr))
# staré čiary na kraji vozovky, kde je v skutočnosti pruh, záliv alebo státie
CUT=[(X1,1,108,238),(X1,1,738,792),(X1,-1,701,759),(X1,-1,1217,1251),(X1,-1,1394,1586),(X2,-1,17,60),(X2,1,206,263)]
def off(ax,p):
    s=ax.L.project(Point(p)); x,y,u,v=ax.fr(s); return s,-(p[0]-x)*v+(p[1]-y)*u
out=[]; cut=0
for m in d['marks']:
    p=[(m[k]/100,m[k+1]/100) for k in range(4,len(m),2)]
    if m[0]!=0 or not any(ax.L.distance(Point(q))<6 for ax in(X1,X2) for q in p): out.append(m); continue
    q=[p[0]]
    for a,b in zip(p,p[1:]):
        n=max(1,math.ceil(math.dist(a,b)/2)); q+=[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(1,n+1)]
    def bad(z):
        for ax,g,s0,s1 in CUT:
            s,o=off(ax,z)
            if s0<=s<=s1 and 2.2<o*g<4.4: return True
        return False
    f=[bad(z) for z in q]
    if not any(f): out.append(m); continue
    cut+=1; cur=[]
    for z,b in list(zip(q,f))+[(None,True)]:
        if b:
            if len(cur)>1: c=list(LineString(cur).simplify(.05).coords); out.append(m[:4]+ring(c))
            cur=[]
        else: cur.append(z)
print('ciary',len(d['marks']),'->',len(out),'upravene',cut); d['marks']=out
d['graves']=json.load(open('graves.json')) # cem.py, cem2.py: hroby z ortofotomapy
RN={'Erotic club Chata Vincov les':'','Tesco Supermarket':'Supermarket','AWR':'','Kiosk Pierre Baguette':'Kiosk','OC Point Sládkovičovo':'Obchodné centrum','Všeobecná úverová banka':'Banka','Technologický Inkubátor':'','Grand':'Grand'}
d['names']=[RN.get(n,n) for n in d['names']]
for l in d['lu']:
    if l[0]=='indus': l[2]=''
s=json.dumps(d,ensure_ascii=False,separators=(',',':')); open('out/town.json','w').write(s); print('ploty',len(d['fences']),'brany',len(d['gates']),'zive ploty',len(hed),'plochy',len(pave),'auta',len(cars),'znacky',len(mk),len(s)//1024,'KB')
