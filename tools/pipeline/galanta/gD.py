# krok D: stromy zo snímky, overené tieňom; výška z dĺžky tieňa
from g_common import *
import cv2,multiprocessing as mp
from scipy import ndimage as ndi
RES=.4; SD0=np.array([-.16,.987]); A=pickle.load(open(P('A.pkl'),'rb')); C=pickle.load(open(P('C.pkl'),'rb')); ROAD=A['roads'].buffer(-.6); BP=[x['p'].buffer(.8) for x in C]
from shapely import STRtree
BT=STRtree(BP)
def work(r):
    z=SLNKO and SLNKO((r[0]+r[2])/2,(r[1]+r[3])/2); az=math.radians(z[0]+180) if z else 0; SD=np.array([math.sin(az),math.cos(az)]) if z else SD0; SK=math.tan(math.radians(z[1])) if z else .65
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
    mx=(ndi.maximum_filter(sc,size=11)==sc)&(D>.95); ys,xs=np.nonzero(mx); o=np.argsort(-D[ys,xs]); ys,xs=ys[o],xs[o]; taken=np.zeros(D.shape,np.uint8); out=[]; t=np.arange(0,22/SK if z else 28,.4)
    for y,x in zip(ys,xs):
        if taken[y,x]: continue
        X,Y=R[0]+(x+.5)*RES,R[3]-(y+.5)*RES
        if not(r[0]<=X<r[2] and r[1]<=Y<r[3]): continue
        R0=float(np.clip(D[y,x]*1.2+.4,1.2,6)); px=np.clip(((X+SD[0]*t-R[0])/RES).astype(int),0,L.shape[1]-1); py=np.clip(((R[3]-Y-SD[1]*t)/RES).astype(int),0,L.shape[0]-1); d=dark[py,px]; i0=int(R0*.6/.4); w=d[i0:i0+9]; f=float(w.mean()) if len(w) else 0; e=i0
        while e<len(d)-3 and d[e:e+4].mean()>.4: e+=1
        H=min(e*.4*SK,3.2*R0+4) if z else e*.4*SK
        if R0<2.3 and f<.55: continue
        if R0<3.2 and f<.3: continue
        cv2.circle(taken,(int(x),int(y)),int(R0*.85/RES),1,-1); c=im[max(0,y-3):y+4,max(0,x-3):x+4].reshape(-1,3).mean(0)[::-1]; out.append((X,Y,R0,max(H,R0*1.1),float(c.mean()),float((2*c[1]-c[0]-c[2])/c.sum()),float(c[2]/c[0]),float(c[0]/c[1])))
    if z: out+=porast(r,R,im,exg,ratio,Ls,sd,mask,Bx,out)
    return out
def porast(r,R,im,exg,ratio,Ls,sd,mask,Bx,out):
    """súvislý les na snímke z iného dňa: koruny sú tmavé ako tieň a zliate, jednotlivé stromy sa v ňom nájsť nedajú; maska porastu je zo snímky (zelená, nie hladká ako pole), stromy sa v nej rozmiestnia nepravidelne, na okraji husto, vnútri redšie"""
    k=lambda m:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(m/RES)|1,)*2); m=((exg>.1)&(sd>5.5)&(Ls<92)).astype(np.float32); m=(cv2.blur(m,(int(7/RES)|1,)*2)>.68).astype(np.uint8); m&=(mask([BP[i] for i in BT.query(Bx)])==0)&(mask([ROAD.buffer(1.2)])==0); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,k(13)); D=cv2.distanceTransform(m,cv2.DIST_L2,5)*RES
    vol=np.ones(m.shape,np.uint8)
    for t in out: cv2.circle(vol,(int((t[0]-R[0])/RES),int((R[3]-t[1])/RES)),int(3.9/RES),0,-1)
    q=[]; G=6.0; h=lambda a,b,c:(math.sin(a*127.1+b*311.7+c*74.7)*43758.5453)%1
    for i in range(math.floor(r[0]/G),math.ceil(r[2]/G)+1):
        for j in range(math.floor(r[1]/G),math.ceil(r[3]/G)+1):
            X=i*G+(h(i,j,1)-.5)*4.2; Y=j*G+(h(i,j,2)-.5)*4.2
            if not(r[0]<=X<r[2] and r[1]<=Y<r[3]): continue
            x,y=int((X-R[0])/RES),int((R[3]-Y)/RES)
            if not(0<=x<m.shape[1] and 0<=y<m.shape[0]) or not m[y,x] or not vol[y,x] or (D[y,x]>16 and h(i,j,3)<.66): continue
            c=im[max(0,y-3):y+4,max(0,x-3):x+4].reshape(-1,3).mean(0)[::-1]; R0=2.4+h(i,j,4)*1.9; H=10.5+3.2*math.sin(X/61)*math.cos(Y/47)+3.6*h(i,j,5); q.append((X,Y,R0,H,float(c.mean()),float((2*c[1]-c[0]-c[2])/c.sum()),float(c[2]/c[0]),min(.85,float(c[0]/c[1]))))
    return q
if __name__=='__main__':
    t0=time.time(); REG=[(x,y,x+400,y+400) for x in range(X0,X1,400) for y in range(Y0,Y1,400) if box(x,y,x+400,y+400).intersects(DET.intersection(WB))]
    with mp.get_context('fork').Pool(6) as p: res=p.map(work,REG,chunksize=2)
    T=np.array([t for r in res for t in r]); from shapely import contains_xy; T=T[contains_xy(WB,T[:,0],T[:,1])]; print(len(REG),len(T))
    for i,n in enumerate(['R','H','L','exg','b/r','r/g']): print(n,np.percentile(T[:,2+i],[5,25,50,75,95]).round(2))
    pickle.dump(T,open(P('D.pkl'),'wb')); print(round(time.time()-t0,1),'s')
