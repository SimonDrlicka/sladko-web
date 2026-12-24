# STEP J: hroby z ortofotomapy (z20): poloha, smer, šírka, odtieň -> cem.json
import sys,json,math,cv2,numpy as np
sys.path.insert(0,'.'); from geo_common import *
from shapely.geometry import Polygon,Point
R=.1
def rot(im,ang,c):
    h,w=im.shape[:2]; D=int(math.hypot(h,w))+4; M=cv2.getRotationMatrix2D(c,ang,1); M[0,2]+=D/2-c[0]; M[1,2]+=D/2-c[1]; return cv2.warpAffine(im,M,(D,D),flags=cv2.INTER_LINEAR),M
def feat(im):
    f=im.astype(np.float32); b,g,r=f[...,0],f[...,1],f[...,2]; L=(b+g+r)/3; ex=(2*g-r-b)/(b+g+r+1); S=L-60*np.clip((ex-.02)*12,0,1.2) # zelená = tráva
    m=cv2.GaussianBlur(S,(0,0),25); sd=np.sqrt(np.maximum(cv2.GaussianBlur((S-m)**2,(0,0),25),30)); return np.clip((S-m)/sd,-2,2.2)
def resp(F,w,l,g=.22):
    # vnútro obdĺžnika mínus tenký rám okolo (osi zarovnané, l zvislo)
    k=lambda a,b:(max(1,int(round(a/R))),max(1,int(round(b/R)))); a=k(w,l); o=k(w+2*g,l+2*g); I=cv2.boxFilter(F,-1,a,normalize=False); O=cv2.boxFilter(F,-1,o,normalize=False); return I/(a[0]*a[1])-(O-I)/(o[0]*o[1]-a[0]*a[1])
def best(F,poly_mask,c):
    B=[]
    for a in np.arange(-45,135,3):
        G,_=rot(F,a,c); m,_=rot(poly_mask,a,c); q=resp(G,1.05,2.1); v=np.percentile(q[m>.5],98.5); B.append((v,a))
    B.sort(reverse=True); return B[:4]
def run(name,poly,parts,thr):
    P=Polygon(poly); x0,y0,x1,y1=P.bounds; x0-=3; y0-=3; x1+=3; y1+=3; im=ortho(x0,y0,x1,y1,R,20); F=feat(im); H,W=F.shape; out=[]; vis=im.copy()
    for q in parts:
        pg=Polygon(q['p']).intersection(P.buffer(-.8)); m=np.zeros((H,W),np.float32)
        for g in getattr(pg,'geoms',[pg]): cv2.fillPoly(m,[np.array([((a-x0)/R,(y1-b)/R) for a,b in g.exterior.coords],np.int32)],1)
        c=(W/2,H/2); a=q.get('a')
        if a is None: bb=best(F,m,c); print(name,'uhly',[(round(float(v),2),int(t)) for v,t in bb]); a=bb[0][1]
        a=max(((np.percentile((lambda G:resp(G,1.05,2.1))(rot(F,t,c)[0])[rot(m,t,c)[0]>.5],98.5),t) for t in np.arange(a-2.5,a+2.6,.5)))[1]
        G,M=rot(F,a,c); mm,_=rot(m,a,c); Mi=cv2.invertAffineTransform(M); C=[]
        for w,l,bonus in((1.0,2.1,0),(1.75,2.15,.10),(2.3,2.2,.12)):
            r=resp(G,w,l)+bonus; r[mm<.5]=-9; pk=(cv2.dilate(r,np.ones((7,5),np.uint8))==r)&(r>thr); ys,xs=np.nonzero(pk); C+=[(float(r[y,x]),x,y,w,l) for y,x in zip(ys,xs)]
        C.sort(reverse=True); occ=np.zeros(G.shape,np.uint8); n=0
        for v,x,y,w,l in C:
            hw,hl=int(w/R/2),int(l/R/2); s=occ[y-hl:y+hl,x-hw:x+hw]
            if s.size==0 or s.mean()>.10: continue
            occ[max(0,y-hl):y+hl,max(0,x-hw):x+hw]=1; px=Mi@np.array([x,y,1.]); X=x0+px[0]*R; Y=y1-px[1]*R; th=math.radians(a); L=im[max(0,int(px[1])-4):int(px[1])+5,max(0,int(px[0])-4):int(px[0])+5].reshape(-1,3).mean(0)
            # smer dĺžky hrobu vo svete: zvislá os otočeného obrazu
            v2=Mi[:,:2]@np.array([0,-1.]); d=(v2[0],-v2[1]); out.append((round(X,2),round(Y,2),round(math.atan2(d[0],d[1]),3),w,[int(k) for k in L[::-1]])); n+=1
            box=cv2.transform(np.array([[[x-hw,y-hl],[x+hw,y-hl],[x+hw,y+hl],[x-hw,y+hl]]],np.float32),Mi)[0]; cv2.polylines(vis,[box.astype(np.int32)],True,(0,255,255) if w<1.5 else (0,160,255),1,cv2.LINE_AA); 
        print(name,'cast uhol',a,'hrobov',n)
    cv2.imwrite(f'./{name}.jpeg',vis,[1,88]); print(vis.shape); return out
A=[(-492,365),(-386,468),(-307,410.5),(-218,526),(-183,511),(-125,466),(-196,380),(-210,378),(-243,397),(-257,389),(-283,372),(-388,282)]
B=[(246,2088),(332,2068),(420,2057),(419,2031),(372,2019),(258,2011)]
r={}
r['A']=run('cemA',A,[dict(p=[(-500,270),(-500,470),(-300,470),(-300,270)]),dict(p=[(-300,370),(-300,530),(-120,530),(-120,370)])],.75)
r['B']=run('cemB',B,[dict(p=[(240,2000),(240,2095),(300,2095),(300,2000)]),dict(p=[(300,2000),(300,2095),(430,2095),(430,2000)])],.75)
json.dump(r,open('cem.json','w')); print({k:len(v) for k,v in r.items()})
