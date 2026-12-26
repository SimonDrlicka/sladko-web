# krok K: raster plodín pre nové územie (R ornica, G ozimina, B repka; dole smer riadkov), 4 m na bod -> out/fields_g.webp
from g_common import *
import cv2
from shapely import STRtree
d=json.load(open(P('galanta_4.json'))); pg=lambda a:clean(Polygon([(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)])); LU=[(l[0],pg(l[3])) for l in d['lu'] if len(l[3])>=8]; F=[g for k,g in LU if k=='field']
# čo nie je zmapované a nie je pri domoch ani cestách, je v skutočnosti pole
ED=[(e[2],e[5],e[4]/100,LineString([(e[7][k]/100,e[7][k+1]/100) for k in range(0,len(e[7])-1,2)])) for e in d['edges'] if len(e[7])>3]; use=unary_union([g for k,g in LU]+[l.buffer(w/2+7) for c,f,w,l in ED if c<4 or f&16]+[pg(b[11]).buffer(24) for b in d['b'] if len(b[11])>=6]+[pg(w[3]).buffer(6) for w in d['wat'] if len(w[3])>=6])
hole=WB.difference(use).buffer(-16).buffer(16); H0=[p.simplify(1.5) for p in polysof(hole) if p.area>9000]; F+=H0; print('polia',len(F),'nezmapovane',len(H0),round(sum(p.area for p in H0)/1e4),'ha')
im=cv2.imread(P('out/ground_gal.webp')).astype(float)/255; H,W=im.shape[:2]; im=im**2; T=STRtree(F); GX0,GY1,GW,GH=3400,4000,5800,7000
def gex(x,y,r=45):
    a=int((x-r-GX0)/GW*W); b=int((x+r-GX0)/GW*W); c=int((GY1-y-r)/GH*H); e=int((GY1-y+r)/GH*H); q=im[max(0,c):max(1,e),max(0,a):max(1,b)].reshape(-1,3).mean(0); return (2*q[1]-q[0]-q[2])/(q.sum()+1e-4),q.mean()
infld=lambda x,y:any(F[k].contains(Point(x,y)) for k in T.query(Point(x,y))); O=[];C=[]
for c,f,w,l in ED:
    if c>2: continue
    for s in np.arange(20,l.length,40):
        a,b=l.interpolate(s-.5),l.interpolate(s+.5); h=math.hypot(b.x-a.x,b.y-a.y) or 1; tx,ty=(b.x-a.x)/h,(b.y-a.y)/h
        for sd in(1,-1):
            nx,ny=-ty*sd,tx*sd
            if infld(a.x+nx*22,a.y+ny*22) and infld(a.x+nx*60,a.y+ny*60): C.append((a.x+nx*120,a.y+ny*120,math.atan2(nx,ny),a.x+nx*60,a.y+ny*60))
for c in C:
    if all(math.hypot(c[0]-o[0],c[1]-o[1])>300 for o in O): g,L=gex(c[3],c[4]); O.append([c[0],c[1],'W' if g>.34 else 'S',c[2]])
for Q in F:
    Q=Q.intersection(WB)
    if Q.is_empty or Q.area<2e4: continue
    x0,y0,x1,y1=Q.bounds
    for gx in np.arange(x0+80,x1,330):
        for gy in np.arange(y0+80,y1,330):
            if Q.contains(Point(gx,gy)) and all(math.hypot(gx-o[0],gy-o[1])>260 for o in O): g,L=gex(gx,gy,30); O.append([gx,gy,'W' if g>.34 else 'S',.6])
for o in sorted([o for o in O if o[2]=='W'],key=lambda o:(o[0]*7+o[1]*3)%97)[:4]: o[2]='R'
print('body',len(O),collections.Counter(o[2] for o in O))
R=2; W2,H2=GW//R,GH//R; M=np.zeros((H2,W2),np.uint8); f=lambda x,y:((x-GX0)/R*16,(GY1-y)/R*16); poly=lambda Q:[np.array([f(*q) for q in r.coords],np.int32) for g in getattr(Q,'geoms',[Q]) if g.geom_type=='Polygon' for r in [g.exterior,*g.interiors]]; WX=WB.buffer(60)
def put(L,q,v):
    q=q.intersection(WX)
    if not q.is_empty: cv2.fillPoly(L,poly(q),v,cv2.LINE_AA,4)
for Q in F: put(M,Q.buffer(-1),255)
for k,g in LU:
    if k in('forest','scrub','treerow','water','reed','orchard','cemetery','resid','indus','park','pitch','meadow'): put(M,g.buffer(2),0)
LES=np.zeros((H2,W2),np.uint8)
for k,g in LU:
    if k in('forest','scrub','treerow'): put(LES,g.buffer(-1.5),255)
t=np.array(d['trees']).reshape(-1,8); t=t[t[:,7]==50]
for q in t: cv2.circle(LES,tuple(int(v) for v in f(q[0]/10,q[1]/10)),int(max(2.6,q[2]/10*.95)/R*16),255,-1,cv2.LINE_AA,4)
for c,fl,w,l in ED:
    if c>3 and not fl&16: continue
    a=np.array([f(*q) for q in l.coords],np.int32); cv2.polylines(LES,[a],False,0,max(1,int(round((w+(3.4 if c<3 else 1.6))/R))),cv2.LINE_AA,4); cv2.polylines(M,[a],False,0,max(1,int(round((w+(9.2 if c<3 else 2.4))/R))),cv2.LINE_AA,4)
for b in d['b']:
    if len(b[11])>=6: put(M,pg(b[11]).buffer(5),0)
put(M,unary_union([pg(w[3]) for w in d['wat'] if len(w[3])>=6]).buffer(7),0)
LES=cv2.resize(LES,(W2//2,H2//2),interpolation=cv2.INTER_AREA); M=cv2.resize(M,(W2//2,H2//2),interpolation=cv2.INTER_AREA); M=np.minimum(M,255-LES); H3,W3=M.shape; yy,xx=np.mgrid[0:H3,0:W3]; px=GX0+(xx+.5)*4; py=GY1-(yy+.5)*4; best=np.full(M.shape,1e18); ty=np.zeros(M.shape,np.uint8); an=np.zeros(M.shape,np.uint8); rnd=np.random.RandomState(5)
for x,y,t_,a in O:
    if t_!='R' and rnd.rand()<.3: a+=math.pi/2
    q=(px-x)**2+(py-y)**2; w=q<best; best[w]=q[w]; ty[w]='SWR'.index(t_); an[w]=int(round((a%math.pi)/math.pi*255))
new=np.zeros((H3,W3,3),np.uint8)
for k in range(3): new[...,2-k]=np.where(ty==k,M,0)
for k in(1,2): new[...,k]=np.where(LES>M,LES,new[...,k])
new[...,0]=np.where(LES>M,0,new[...,0]); out=np.vstack([new,np.repeat(an[...,None],3,2)]); cv2.imwrite(P('out/fields_g.webp'),out,[cv2.IMWRITE_WEBP_QUALITY,101]); cv2.imwrite(P('fld.jpg'),cv2.resize(new,None,fx=.7,fy=.7),[1,86]); print(out.shape,os.path.getsize(P('out/fields_g.webp'))//1024,'KB','ha',[int((new[...,2-k]>127).sum()*16/1e4) for k in range(3)])
