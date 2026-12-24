# measure paved width/offset/tint of each street from the orthophoto
from geo_common import *
import cv2, pickle
N,W,R,NT=osm()
X0,Y0,X1,Y1=-1750,-1150,1150,950; RES=.3
im=ortho(X0,Y0,X1,Y1,RES,18).astype(np.float32); print(im.shape)
b,g,r=im[...,0],im[...,1],im[...,2]
L=(r+g+b)/3; exg=(2*g-r-b)/(r+g+b+1); sat=(np.maximum(np.maximum(r,g),b)-np.minimum(np.minimum(r,g),b))/(np.maximum(np.maximum(r,g),b)+1)
def samp(A,x,y):
    u=np.clip(((x-X0)/RES-.5).round().astype(int),0,A.shape[1]-1); v=np.clip(((Y1-y)/RES-.5).round().astype(int),0,A.shape[0]-1); return A[v,u]
res={}
DEF={'primary':10,'secondary':8,'tertiary':7.2,'residential':5.2,'living_street':5,'unclassified':5.5,'service':4,'primary_link':5.5,'secondary_link':5.5,'tertiary_link':5.5,'track':2.8}
for wid,w in W.items():
    t=w.get('tags',{}); h=t.get('highway')
    if h not in DEF: continue
    p=np.array([N[i] for i in w['nodes']])
    if not((p[:,0]>X0+15)&(p[:,0]<X1-15)&(p[:,1]>Y0+15)&(p[:,1]<Y1-15)).all(): continue
    seg=np.diff(p,axis=0); l=np.hypot(seg[:,0],seg[:,1]); s=np.r_[0,np.cumsum(l)]
    if s[-1]<12: continue
    q=np.arange(4,s[-1]-3,2.5); k=np.clip(np.searchsorted(s,q)-1,0,len(l)-1); f=(q-s[k])/l[k]
    P=p[k]+seg[k]*f[:,None]; T=seg[k]/l[k][:,None]; Nn=np.stack([-T[:,1],T[:,0]],1)
    o=np.arange(-9,9.01,.3); XX=P[:,0:1]+Nn[:,0:1]*o; YY=P[:,1:2]+Nn[:,1:2]*o
    LL=samp(L,XX,YY); EE=samp(exg,XX,YY); SS=samp(sat,XX,YY)
    c=len(o)//2; ws=[];of=[];tn=[]
    for i in range(len(q)):
        core=slice(c-3,c+4); lc=np.median(LL[i,core]); 
        if lc<85: continue        # shade / trees
        ec=np.median(EE[i,core]); ok=(np.abs(LL[i]-lc)<30)&(EE[i]<ec+.04)
        a=c
        while a>0 and (ok[a-1] or (a>1 and ok[a-2])): a-=1
        b2=c
        while b2<len(o)-1 and (ok[b2+1] or (b2<len(o)-2 and ok[b2+2])): b2+=1
        ws.append((b2-a+1)*.3); of.append((o[a]+o[b2])/2); tn.append(lc)
    if len(ws)>=4: res[wid]=(float(np.percentile(ws,40)),float(np.median(of)),float(np.median(tn)),len(ws),h,t.get('name','-'))
pickle.dump(res,open('roadmeas.pkl','wb'))
by=collections.defaultdict(list)
for v in res.values(): by[(v[5],v[4])].append(v)
for k,v in sorted(by.items(),key=lambda a:a[0]):
    if k[0]!='-': n=sum(a[3] for a in v); print(f"{k[0]:20s} {k[1]:12s} w={sum(a[0]*a[3] for a in v)/n:4.1f} off={sum(a[1]*a[3] for a in v)/n:5.2f} tint={sum(a[2]*a[3] for a in v)/n:4.0f} n={n}")
