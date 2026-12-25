# krok K: raster plodín (R ornica, G ozimina, B repka; dole smer riadkov) predĺžený o juh -> fields_out.webp
from k_common import *
import cv2,numpy as np
from shapely.strtree import STRtree
d=json.load(open(P('town_out.json'))); YT,YD=-2800,-5200; pg=lambda a:clean(Polygon([(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)])); F=[(i,pg(l[3])) for i,l in enumerate(d['lu']) if l[0]=='field' and len(l[3])>=8 and min(l[3][1::2])<YT*100]; T=STRtree([f[1] for f in F])
def fld(x,y):
    p=Point(x,y); return next((F[k][0] for k in T.query(p) if F[k][1].contains(p)),None)
im=cv2.imread(P('out/ground_juh.webp')).astype(float)/255; H,W=im.shape[:2]; im=im**2
def gex(x,y,r=45):
    a=int((x-r+4000)/7400*W); b=int((x+r+4000)/7400*W); c=int((-2600-y-r)/2600*H); e=int((-2600-y+r)/2600*H); q=im[max(0,c):max(1,e),max(0,a):max(1,b)].reshape(-1,3).mean(0); return (2*q[1]-q[0]-q[2])/(q.sum()+1e-4),q.mean()
O=[];C=[]
for e in d['edges']:
    if e[2]>2 or min(e[7][1::2])>-270000: continue
    p=e[7]; q=[(p[k]/100,p[k+1]/100) for k in range(0,len(p)-1,2)]; s=20
    for (ax,ay),(bx,by) in zip(q,q[1:]):
        l=math.hypot(bx-ax,by-ay)
        if l<1: continue
        tx,ty=(bx-ax)/l,(by-ay)/l
        while s<l:
            x,y=ax+tx*s,ay+ty*s
            if -3990<x<3390 and YD+10<y<YT+100:
                for sd in(1,-1):
                    nx,ny=-ty*sd,tx*sd
                    if fld(x+nx*22,y+ny*22) is not None and fld(x+nx*60,y+ny*60) is not None: C.append((x+nx*120,y+ny*120,math.atan2(nx,ny),x+nx*60,y+ny*60))
            s+=40
        s-=l
for c in C:
    if all(math.hypot(c[0]-o[0],c[1]-o[1])>300 for o in O): g,L=gex(c[3],c[4]); O.append([c[0],c[1],'W' if g>.34 else 'S',c[2]])
for i,Q in F:
    Q=Q.intersection(WB)
    if Q.is_empty or Q.area<2e4: continue
    x0,y0,x1,y1=Q.bounds
    for gx in np.arange(x0+80,x1,330):
        for gy in np.arange(y0+80,y1,330):
            if Q.contains(Point(gx,gy)) and all(math.hypot(gx-o[0],gy-o[1])>260 for o in O): g,L=gex(gx,gy,30); O.append([gx,gy,'W' if g>.34 else 'S',.6])
# pár repkových lánov, ako pri meste
rp=sorted([o for o in O if o[2]=='W'],key=lambda o:(o[0]*7+o[1]*3)%97)[:2]
for o in rp: o[2]='R'
print('body',len(O),collections.Counter(o[2] for o in O),'pole ex',sorted(round(gex(o[0],o[1])[0],2) for o in O)[::9])
R=2; W2,H2=7400//R,(YT-YD)//R; M=np.zeros((H2,W2),np.uint8); f=lambda x,y:((x-X0)/R*16,(YT-y)/R*16); poly=lambda Q:[np.array([f(*q) for q in r.coords],np.int32) for g in getattr(Q,'geoms',[Q]) if g.geom_type=='Polygon' for r in [g.exterior,*g.interiors]]; WX=box(X0,YD,X1,YT+60)
for i,Q in F:
    q=Q.buffer(-1).intersection(WX)
    if not q.is_empty: cv2.fillPoly(M,poly(q),255,cv2.LINE_AA,4)
def lay(L,kinds,b,v):
    for l in d['lu']:
        if l[0] in kinds and len(l[3])>=8:
            q=pg(l[3]).buffer(b).intersection(WX)
            if not q.is_empty: cv2.fillPoly(L,poly(q),v,cv2.LINE_AA,4)
lay(M,('forest','scrub','treerow','water','reed','orchard','cemetery','resid','indus','park','pitch','meadow'),2,0); LES=np.zeros((H2,W2),np.uint8); lay(LES,('forest','scrub','treerow'),-1.5,255)
t=np.array(d['trees']).reshape(-1,8); t=t[(t[:,7]==50)&(t[:,1]<-27900)]
for q in t: cv2.circle(LES,tuple(int(v) for v in f(q[0]/10,q[1]/10)),int(max(2.6,q[2]/10*.95)/R*16),255,-1,cv2.LINE_AA,4)
rnd=np.random.RandomState(5)
for e in d['edges']:
    if (e[2]>3 and not e[5]&16) or min(e[7][1::2])>-279000: continue
    a=np.array([f(e[7][k]/100,e[7][k+1]/100) for k in range(0,len(e[7])-1,2)],np.int32); cv2.polylines(LES,[a],False,0,max(1,int(round((e[4]/100+(3.4 if e[2]<3 else 1.6))/R))),cv2.LINE_AA,4); cv2.polylines(M,[a],False,0,max(1,int(round((e[4]/100+(9.2 if e[2]<3 else 2.4))/R))),cv2.LINE_AA,4)
for b in d['b']:
    if min(b[11][1::2])<-279000:
        q=pg(b[11]).buffer(5)
        if not q.is_empty: cv2.fillPoly(M,poly(q),0,cv2.LINE_AA,4)
wat=unary_union([pg(w[3]) for w in d['wat'] if w[1]<=-15]).buffer(7).intersection(WX); cv2.fillPoly(M,poly(wat),0,cv2.LINE_AA,4)
LES=cv2.resize(LES,(W2//2,H2//2),interpolation=cv2.INTER_AREA); M=cv2.resize(M,(W2//2,H2//2),interpolation=cv2.INTER_AREA); M=np.minimum(M,255-LES); H3,W3=M.shape; yy,xx=np.mgrid[0:H3,0:W3]; px=X0+(xx+.5)*4; py=YT-(yy+.5)*4
best=np.full(M.shape,1e18); ty=np.zeros(M.shape,np.uint8); an=np.zeros(M.shape,np.uint8)
for x,y,t_,a in O:
    if t_!='R' and rnd.rand()<.3: a+=math.pi/2
    q=(px-x)**2+(py-y)**2; w=q<best; best[w]=q[w]; ty[w]='SWR'.index(t_); an[w]=int(round((a%math.pi)/math.pi*255))
new=np.zeros((H3,W3,3),np.uint8)
for k in range(3): new[...,2-k]=np.where(ty==k,M,0)
for k in(1,2): new[...,k]=np.where(LES>M,LES,new[...,k])
new[...,0]=np.where(LES>M,0,new[...,0]); old=cv2.imread(P('fields_old.webp')); h=old.shape[0]//2; print('stary',old.shape,'novy',new.shape)
out=np.vstack([old[:h],new,old[h:],np.repeat(an[...,None],3,2)]); cv2.imwrite(P('fields_out.webp'),out,[cv2.IMWRITE_WEBP_QUALITY,101]); cv2.imwrite(P('fld.jpg'),cv2.resize(new,None,fx=.8,fy=.8),[1,86]); print(out.shape,os.path.getsize(P('fields_out.webp'))//1024,'KB','ha',[int((new[...,2-k]>127).sum()*16/1e4) for k in range(3)])
