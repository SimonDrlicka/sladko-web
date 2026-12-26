# krok D: stromy zo snímky, overené tieňom; výška z dĺžky tieňa
from g_common import *
import cv2,multiprocessing as mp
from scipy import ndimage as ndi
RES=.4; SD=np.array([-.16,.987]); A=pickle.load(open(P('A.pkl'),'rb')); C=pickle.load(open(P('C.pkl'),'rb')); ROAD=A['roads'].buffer(-.6); BP=[x['p'].buffer(.8) for x in C]
from shapely import STRtree
BT=STRtree(BP)
def work(r):
    pad=12; R=(r[0]-pad,r[1]-pad,r[2]+pad,r[3]+pad); Bx=box(*R); im=ortho(*R,RES,18).astype(np.float32)
    if im.max()<8: return []
    b,g,rr=im[...,0],im[...,1],im[...,2]; S=b+g+rr+1; L=S/3; have=im.max(2)>4
    def mask(polys):
        m=np.zeros(L.shape,np.uint8); Q=lambda c:np.array([((a[0]-R[0])/RES*8,(R[3]-a[1])/RES*8) for a in c],np.int32)
        for q in polys:
            q=q.intersection(Bx)
            for p in getattr(q,'geoms',[q]):
                if p.geom_type=='Polygon' and not p.is_empty: cv2.fillPoly(m,[Q(p.exterior.coords)]+[Q(i.coords) for i in p.interiors],1,cv2.LINE_8,3)
        return m
    exg=(2*g-rr-b)/S; ratio=(b+4)/(rr+4); Ls=cv2.GaussianBlur(L,(0,0),1.0); mu=cv2.GaussianBlur(L,(0,0),2.5); sd=np.sqrt(np.maximum(0,cv2.GaussianBlur(L*L,(0,0),2.5)-mu*mu)); dark=((ratio>1.25)&(L<92)).astype(np.float32)
    tree=(((exg>.035)&(ratio<1.42)&(((sd>9)&(Ls<100))|(Ls<62)))|((rr>g*.99)&(L<82)&(sd>7)&(rr>b*1.1)&(rr<130)))&have; tree&=(mask([BP[i] for i in BT.query(Bx)])==0)&(mask([ROAD])==0)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)); k3=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)); T=cv2.morphologyEx(cv2.morphologyEx(tree.astype(np.uint8),cv2.MORPH_CLOSE,k3),cv2.MORPH_OPEN,k); D=cv2.distanceTransform(T,cv2.DIST_L2,5)*RES; sc=cv2.GaussianBlur(D,(0,0),1.4)+cv2.GaussianBlur(L,(0,0),1.8)*.006
    mx=(ndi.maximum_filter(sc,size=11)==sc)&(D>.95); ys,xs=np.nonzero(mx); o=np.argsort(-D[ys,xs]); ys,xs=ys[o],xs[o]; taken=np.zeros(D.shape,np.uint8); out=[]; t=np.arange(0,28,.4)
    for y,x in zip(ys,xs):
        if taken[y,x]: continue
        X,Y=R[0]+(x+.5)*RES,R[3]-(y+.5)*RES
        if not(r[0]<=X<r[2] and r[1]<=Y<r[3]): continue
        R0=float(np.clip(D[y,x]*1.2+.4,1.2,6)); px=np.clip(((X+SD[0]*t-R[0])/RES).astype(int),0,L.shape[1]-1); py=np.clip(((R[3]-Y-SD[1]*t)/RES).astype(int),0,L.shape[0]-1); d=dark[py,px]; i0=int(R0*.6/.4); w=d[i0:i0+9]; f=float(w.mean()) if len(w) else 0; e=i0
        while e<len(d)-3 and d[e:e+4].mean()>.4: e+=1
        H=e*.4*.65
        if R0<2.3 and f<.55: continue
        if R0<3.2 and f<.3: continue
        cv2.circle(taken,(int(x),int(y)),int(R0*.85/RES),1,-1); c=im[max(0,y-3):y+4,max(0,x-3):x+4].reshape(-1,3).mean(0)[::-1]; out.append((X,Y,R0,max(H,R0*1.1),float(c.mean()),float((2*c[1]-c[0]-c[2])/c.sum()),float(c[2]/c[0]),float(c[0]/c[1])))
    return out
if __name__=='__main__':
    t0=time.time(); REG=[(x,y,x+400,y+400) for x in range(3400,9200,400) for y in range(-3000,4000,400) if box(x,y,x+400,y+400).intersects(DET.intersection(WB))]
    with mp.get_context('fork').Pool(6) as p: res=p.map(work,REG,chunksize=2)
    T=np.array([t for r in res for t in r]); from shapely import contains_xy; T=T[contains_xy(WB,T[:,0],T[:,1])]; print(len(REG),len(T))
    for i,n in enumerate(['R','H','L','exg','b/r','r/g']): print(n,np.percentile(T[:,2+i],[5,25,50,75,95]).round(2))
    pickle.dump(T,open(P('D.pkl'),'wb')); print(round(time.time()-t0,1),'s')
