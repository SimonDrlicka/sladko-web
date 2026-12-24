# STEP D: trees from orthophoto, validated by their shadow, height from shadow length
from geo_common import *
import pickle, numpy as np, cv2, sys
from multiprocessing import Pool
from scipy import ndimage as ndi
from shapely.geometry import box
REG=[(-1750,-1150,-300,-100),(-300,-1150,1150,-100),(-1750,-100,-300,950),(-300,-100,1150,950),(1900,50,2750,950),(-750,1700,800,2600),(-3850,750,-2950,1750)]; RES=.4
SD=np.array([-.16,.987])
def work(r):
    A=pickle.load(open('A.pkl','rb')); C=pickle.load(open('C.pkl','rb'))
    pad=12; R=(r[0]-pad,r[1]-pad,r[2]+pad,r[3]+pad)
    im=ortho(*R,RES,18).astype(np.float32); b,g,rr=im[...,0],im[...,1],im[...,2]; S=b+g+rr+1; L=S/3
    def mask(polys):
        m=np.zeros(L.shape,np.uint8); Bx=box(*R)
        P=lambda c:np.array([((a[0]-R[0])/RES*8,(R[3]-a[1])/RES*8) for a in c],np.int32)
        for q in polys:
            q=q.intersection(Bx)
            for p in getattr(q,'geoms',[q]):
                if p.geom_type=='Polygon' and not p.is_empty: cv2.fillPoly(m,[P(p.exterior.coords)]+[P(i.coords) for i in p.interiors],1,cv2.LINE_8,3)
        return m
    exg=(2*g-rr-b)/S; ratio=(b+4)/(rr+4); Ls=cv2.GaussianBlur(L,(0,0),1.0); mu=cv2.GaussianBlur(L,(0,0),2.5); sd=np.sqrt(np.maximum(0,cv2.GaussianBlur(L*L,(0,0),2.5)-mu*mu))
    dark=((ratio>1.25)&(L<92)).astype(np.float32)
    tree=(((exg>.035)&(ratio<1.42)&(((sd>9)&(Ls<100))|(Ls<62)))|((rr>g*.99)&(L<82)&(sd>7)&(rr>b*1.1)&(rr<130)))
    tree&=(mask([x['p'].buffer(.8) for x in C if box(*R).intersects(x['p'])])==0)&(mask([A['roads'].buffer(-.6)])==0)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)); k3=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3))
    T=cv2.morphologyEx(cv2.morphologyEx(tree.astype(np.uint8),cv2.MORPH_CLOSE,k3),cv2.MORPH_OPEN,k)
    D=cv2.distanceTransform(T,cv2.DIST_L2,5)*RES; sc=cv2.GaussianBlur(D,(0,0),1.4)+cv2.GaussianBlur(L,(0,0),1.8)*.006
    mx=(ndi.maximum_filter(sc,size=11)==sc)&(D>.95); ys,xs=np.nonzero(mx); o=np.argsort(-D[ys,xs]); ys,xs=ys[o],xs[o]
    taken=np.zeros(D.shape,np.uint8); out=[]; t=np.arange(0,28,.4)
    for y,x in zip(ys,xs):
        if taken[y,x]: continue
        X,Y=R[0]+(x+.5)*RES,R[3]-(y+.5)*RES
        if not(r[0]<=X<r[2] and r[1]<=Y<r[3]): continue
        R0=float(np.clip(D[y,x]*1.2+.4,1.2,6))
        px=np.clip(((X+SD[0]*t-R[0])/RES).astype(int),0,L.shape[1]-1); py=np.clip(((R[3]-Y-SD[1]*t)/RES).astype(int),0,L.shape[0]-1); d=dark[py,px]
        i0=int(R0*.6/.4); w=d[i0:i0+9]; f=float(w.mean()) if len(w) else 0
        e=i0
        while e<len(d)-3 and d[e:e+4].mean()>.4: e+=1
        H=e*.4*.65
        if R0<2.3 and f<.55: continue
        if R0<3.2 and f<.3: continue
        cv2.circle(taken,(int(x),int(y)),int(R0*.85/RES),1,-1)
        c=im[max(0,y-3):y+4,max(0,x-3):x+4].reshape(-1,3).mean(0)[::-1]
        out.append((X,Y,R0,max(H,R0*1.1),float(c.mean()),float((2*c[1]-c[0]-c[2])/c.sum()),float(c[2]/c[0]),float(c[0]/c[1])))
    return out
if __name__=='__main__':
    with Pool(4) as p: res=p.map(work,REG)
    T=np.array([t for r in res for t in r]); print([len(r) for r in res],len(T)); 
    for i,n in enumerate(['R','H','L','exg','b/r','r/g']): print(n,np.percentile(T[:,2+i],[5,25,50,75,95]).round(2))
    pickle.dump(T,open('D.pkl','wb'))
    x0,y0,x1,y1=-250,-60,350,420; res=.4; im=ortho(x0,y0,x1,y1,res,18)
    for t in T:
        if x0<t[0]<x1 and y0<t[1]<y1:
            c=(80,80,255) if t[7]>1.0 else ((255,120,0) if (t[6]>1.1 and t[4]<64) else (0,255,255))
            cv2.circle(im,(int((t[0]-x0)/res),int((y1-t[1])/res)),max(2,int(t[2]/res)),c,1,cv2.LINE_AA)
            if t[2]>2.4: cv2.putText(im,f"{t[3]:.0f}",(int((t[0]-x0)/res)-4,int((y1-t[1])/res)+4),0,.32,(255,255,255),1,cv2.LINE_AA)
    cv2.imwrite('d1.jpg',im,[cv2.IMWRITE_JPEG_QUALITY,88])
