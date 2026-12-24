# vzorky plodín pri cestách: typ podľa pohľadu z ulice (tabuľka SV), inde podľa farby leteckej snímky
import json,math,cv2,numpy as np
from shapely.geometry import Polygon,Point
from shapely.strtree import STRtree
from shapely.ops import unary_union
d=json.load(open('out/town.json')); F=[]
for i,l in enumerate(d['lu']):
    if l[0]=='field' and len(l[3])>=8:
        a=l[3]; F.append((i,Polygon([(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)]).buffer(0)))
T=STRtree([f[1] for f in F])
def fld(x,y):
    p=Point(x,y)
    for k in T.query(p):
        if F[k][1].contains(p): return F[k][0]
im=cv2.imread('../src/assets/data/ground_world.webp').astype(float)/255; H,W=im.shape[:2]; im=im**2
def gex(x,y,r=45):
    a=int((x-r+4000)/7400*W); b=int((x+r+4000)/7400*W); c=int((2800-y-r)/5600*H); e=int((2800-y+r)/5600*H); q=im[max(0,c):e,max(0,a):b].reshape(-1,3).mean(0); return (2*q[1]-q[0]-q[2])/(q.sum()+1e-4),q.mean()
SV=[(856,423,26,'S'),(1180,267,25,'S'),(383,1101,71,'W'),(748,876,106,'S'),(748,876,286,'W'),(1070,1507,128,'S'),(1070,1507,308,'W'),(-1405,-201,204,'S'),(-2800,-1023,345,'S'),(822,1461,148,'W'),(822,1461,328,'S'),(-2035,-384,309,'S'),(-2035,-384,129,'S'),(-1706,-60,142,'S'),(-1706,-60,322,'S'),(-1037,312,335,'W'),(-467,1156,71,'S'),(-385,922,251,'S'),(-467,1300,251,'W'),(-1341,523,22,'S'),(-1341,523,202,'W'),(-2008,795,202,'W'),(-2008,795,22,'S'),(-2657,1104,208,'S'),(-2657,1104,28,'W'),(-3029,-1051,0,'S'),(-3029,-1051,180,'R'),(-3135,-1069,185,'R'),(1822,2045,147,'S'),(1822,2045,327,'S'),(2375,2500,137,'W'),(2375,2500,317,'S'),(-1763,-954,357,'S'),(301,-2089,81,'S'),(301,-2089,261,'W'),(188,-1408,80,'W'),(188,-1408,260,'S'),(1868,-58,206,'W'),(1868,-58,26,'W'),(3145,-680,208,'W'),(3145,-680,28,'S'),(1683,282,150,'S'),(-527,1910,89,'W'),(-3249,1424,38,'S'),(-3713,-904,15,'S'),(-3713,-904,195,'W')]
O=[]
for x,y,h,t in SV:
    nx,ny=math.sin(math.radians(h)),math.cos(math.radians(h)); O.append([x+nx*120,y+ny*120,t,math.atan2(nx,ny)])
print('sv',len(O)); C=[]
for e in d['edges']:
    if e[2]>2: continue
    p=e[7]; q=[(p[k]/100,p[k+1]/100) for k in range(0,len(p)-1,2)]; s=20
    for (ax,ay),(bx,by) in zip(q,q[1:]):
        l=math.hypot(bx-ax,by-ay)
        if l<1: continue
        tx,ty=(bx-ax)/l,(by-ay)/l
        while s<l:
            x,y=ax+tx*s,ay+ty*s
            if -3990<x<3390 and -2790<y<2790:
                for sd in(1,-1):
                    nx,ny=-ty*sd,tx*sd
                    if fld(x+nx*22,y+ny*22) is not None and fld(x+nx*60,y+ny*60) is not None: C.append((x+nx*120,y+ny*120,math.atan2(nx,ny),x+nx*60,y+ny*60))
            s+=40
        s-=l
n=0
for c in C:
    if all(math.hypot(c[0]-o[0],c[1]-o[1])>300 for o in O): g,L=gex(c[3],c[4]); O.append([c[0],c[1],'W' if g>.34 else 'S',c[2]]); n+=1
# polia bez cesty: jeden bod
for i,P in F:
    c=P.representative_point()
    if P.area>2e4 and -4000<c.x<3400 and -2800<c.y<2800 and all(math.hypot(c.x-o[0],c.y-o[1])>260 for o in O): g,L=gex(c.x,c.y,30); O.append([c.x,c.y,'W' if g>.34 else 'S',.6])
import collections; print(n,len(O),collections.Counter(o[2] for o in O))
print(sorted(round(gex(c[3],c[4])[0],3) for c in C)[::12])

# raster plodín: 4 m na bod, hore masky (R ornica, G ozimina, B repka), dole smer riadkov
R=2; X0,Y1=-4000,2800; W2,H2=7400//R,5600//R; M=np.zeros((H2,W2),np.uint8); f=lambda x,y:((x-X0)/R*16,(Y1-y)/R*16)
poly=lambda P:[np.array([f(*q) for q in r.coords],np.int32) for g in getattr(P,'geoms',[P]) if g.geom_type=='Polygon' for r in [g.exterior,*g.interiors]]
for i,P in F: cv2.fillPoly(M,poly(P.buffer(-1)),255,cv2.LINE_AA,4)
for l in d['lu']:
    if l[0] in('forest','scrub','treerow','water','reed','orchard','cemetery','resid','indus','park') and len(l[3])>=8:
        a=l[3]; P=Polygon([(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)]).buffer(0).buffer(2)
        if not P.is_empty: cv2.fillPoly(M,poly(P),0,cv2.LINE_AA,4)
LES=np.zeros((H2,W2),np.uint8)
for l in d['lu']:
    if l[0] in('forest','scrub','treerow') and len(l[3])>=8:
        a=l[3]; P=Polygon([(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)]).buffer(0).buffer(-1.5)
        if not P.is_empty: cv2.fillPoly(LES,poly(P),255,cv2.LINE_AA,4)
cv2.fillPoly(LES,[np.array([f(x,y) for x,y in [(-2492,-1007),(-2350,-996),(-2100,-980),(-1900,-966),(-1700,-953),(-1700,-985),(-1862,-992),(-1890,-1046),(-1975,-1010),(-2040,-1060),(-2492,-1060)]],np.int32)],255,cv2.LINE_AA,4)
T=np.array(d['trees']).reshape(-1,8); T=T[T[:,7]==50]
for t in T: cv2.circle(LES,tuple(int(q) for q in f(t[0]/10,t[1]/10)),int(max(2.6,t[2]/10*.95)/R*16),255,-1,cv2.LINE_AA,4)
rnd=np.random.RandomState(4)
for e in d['edges']:
    if e[2]>3 and not e[5]&16: continue
    a=e[7]; cv2.polylines(LES,[np.array([f(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)],np.int32)],False,0,max(1,int(round((e[4]/100+(3.4 if e[2]<3 else 1.6))/R))),cv2.LINE_AA,4)
    w=e[4]/100+(2*4.6 if e[2]<3 else 2*1.2); cv2.polylines(M,[np.array([f(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)],np.int32)],False,0,max(1,int(round(w/R))),cv2.LINE_AA,4)
for b in d['b']:
    a=b[11]; P=Polygon([(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)]).buffer(0).buffer(5)
    if not P.is_empty: cv2.fillPoly(M,poly(P),0,cv2.LINE_AA,4)
LES=cv2.resize(LES,(W2//2,H2//2),interpolation=cv2.INTER_AREA); M=cv2.resize(M,(W2//2,H2//2),interpolation=cv2.INTER_AREA); M=np.minimum(M,255-LES); H3,W3=M.shape; yy,xx=np.mgrid[0:H3,0:W3]; px=X0+(xx+.5)*4; py=Y1-(yy+.5)*4
best=np.full(M.shape,1e18); ty=np.zeros(M.shape,np.uint8); an=np.zeros(M.shape,np.uint8)
for k,(x,y,t,a) in enumerate(O):
    if t!='R' and rnd.rand()<.3: a+=math.pi/2
    q=(px-x)**2+(py-y)**2; w=q<best; best[w]=q[w]; ty[w]='SWR'.index(t); an[w]=int(round((a%math.pi)/math.pi*255))
out=np.zeros((H3*2,W3,3),np.uint8)
for k in range(3): out[:H3,:,2-k]=np.where(ty==k,M,0)
for k in(1,2): out[:H3,:,k]=np.where(LES>M,LES,out[:H3,:,k])
out[:H3,:,0]=np.where(LES>M,0,out[:H3,:,0])
out[H3:]=an[:,:,None]
cv2.imwrite('fields.webp',out,[cv2.IMWRITE_WEBP_QUALITY,101]); import os; print('raster',out.shape,os.path.getsize('fields.webp')//1024,'KB, ornica %.0f ha ozimina %.0f repka %.0f'%tuple((out[:H3,:,2-k]>127).sum()*16/1e4 for k in range(3)))
v=out[:H3].copy(); cv2.imwrite('./fields.jpeg',cv2.resize(v,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
