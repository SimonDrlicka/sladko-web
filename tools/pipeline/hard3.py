# krok J: spevnené plochy (dvory, terminál, panelové plochy) z leteckej snímky -> town.json 'hard' [vrstva 0 asfalt / 1 betón / 2 štrk, farba, cx, cz, obrys, diery…]
import json,math,sys,cv2,numpy as np,time,collections
import shapely
from shapely.geometry import Polygon,box,MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
from hard1 import *
T0=time.time(); OUT=sys.argv[1] if len(sys.argv)>1 else TJ
def zones():
    I=[];S=[]
    for l in d['lu']:
        a=l[3]
        if len(a)<8: continue
        P=Polygon([(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)]).buffer(0)
        if l[0] in('indus','retail'): I.append(P.buffer(10))
    return I
IND=unary_union(zones()+[Polygon(p) for p in [
  [(-640,222),(-566,206),(-552,214),(-470,360),(-430,470),(-560,470),(-600,400),(-640,300)],   # sýpka a hospodársky dvor
  [(556,430),(640,430),(700,470),(660,545),(600,534),(560,496)],                                # autobazár a zborenisko pri Orlíku
  [(-60,-120),(60,-110),(160,-95),(230,-60),(290,-20),(330,30),(400,90),(560,100),(680,110),(660,-60),(560,-300),(300,-420),(-60,-420)], # terminál a cukrovar
]])
BOXES=[(-1300,-1000,-600,-400),(-1300,-400,-600,200),(-1300,200,-600,800),(-600,-1000,100,-400),(-600,-400,100,200),(-600,200,100,900),(100,-1000,800,-400),(100,-400,800,200),(100,200,800,900),(-2300,-1500,-1300,-800),(-1300,-1500,-600,-1000),(-600,-1500,100,-1000),(800,-200,1300,400),(-900,1400,-300,1900),(-700,1900,800,2500)]
# farby: denný asfalt a betón sú v hre o niečo tmavšie než na presvetlenej snímke
def run(bx):
    pad=20; b2=(bx[0]-pad,bx[1]-pad,bx[2]+pad,bx[3]+pad); im=ortho(*b2,res,18); H,W=im.shape[:2]; ok=im.sum(2)>0
    if ok.mean()<.05: return []
    p=cv2.GaussianBlur(prob(feats(im)),(0,0),1.6); B,R,G=masks(*b2,H,W); F=lambda x,y:((x-b2[0])/res*16,(b2[3]-y)/res*16)
    def fill(M,P,v):
        for g in getattr(P,'geoms',[P]):
            if g.geom_type=='Polygon' and not g.is_empty: cv2.fillPoly(M,[np.array([F(*q) for q in r.coords],np.int32) for r in [g.exterior,*g.interiors]],v,cv2.LINE_AA,4)
    I=np.zeros((H,W),np.uint8); fill(I,IND.intersection(box(*b2)),255); I=I>127
    bd=cv2.dilate(B,np.ones((3,3),np.uint8))>127; m=((p>.5)&ok).astype(np.uint8)*255
    el=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
    a=cv2.morphologyEx(m,cv2.MORPH_CLOSE,el(3)); a=cv2.morphologyEx(a,cv2.MORPH_OPEN,el(2))         # priemysel: aj úzke pásy
    c=cv2.morphologyEx(np.where(bd,0,m).astype(np.uint8),cv2.MORPH_OPEN,el(4)); c=cv2.morphologyEx(c,cv2.MORPH_CLOSE,el(2))   # obytné: len väčšie dvory
    road=np.zeros((H,W),np.uint8)
    for e in d['edges']:
        if e[2]>2: continue
        q=e[7]; pts=np.array([F(q[k]/100,q[k+1]/100) for k in range(0,len(q)-1,2)],np.int32); cv2.polylines(road,[pts],False,255,int(round((e[4]/100+(17 if e[2]<2 else 11))/res)),cv2.LINE_AA,4)
    c[road>127]=0; M=np.where(I,a,c)
    # polia, voda, cintoríny a koľajisko nie
    no=np.zeros((H,W),np.uint8)
    for l in d['lu']:
        if l[0] in('field','cemetery','reed','pool','rail','pitch','playground') and len(l[3])>=8:
            q=l[3]; fill(no,Polygon([(q[k]/100,q[k+1]/100) for k in range(0,len(q)-1,2)]).buffer(0),255)
    for w in d['wat']+d['slope']+d['deck']:
        q=next((x for x in w if isinstance(x,list) and len(x)>=6 and not isinstance(x[0],list)),None)
        if q: fill(no,Polygon([(q[k]/100,q[k+1]/100) for k in range(0,len(q)-1,2)]).buffer(0).buffer(1),255)
    M[no>60]=0; M=(M>127)
    # diery do 110 m2 (autá, kontajnery) zaplniť, malé ostrovčeky zahodiť
    n,L,st,_=cv2.connectedComponentsWithStats((~M).astype(np.uint8),connectivity=4)
    small=np.flatnonzero(st[:,4]*res*res<110); fillm=np.isin(L,small[small>0])&~(no>60); M|=fillm
    # jas bez tieňov a bielych áut
    f=im.astype(np.float32); y=f.mean(2); w=(M&~bd&(y>88)&(y<222)).astype(np.float32); k=lambda z,s:cv2.GaussianBlur(z,(0,0),s)
    W1=k(w,5); Y=np.where(W1>.02,k(y*w,5)/np.maximum(W1,1e-3),150); br=np.where(W1>.02,k((f[...,2]-f[...,0])*w,5)/np.maximum(W1,1e-3),0)
    lab=np.zeros((H,W),np.uint8); lab[M]=np.where(Y[M]<140,1,np.where(Y[M]<170,2,3)); lab[M&(br>14)]=4
    lab=cv2.medianBlur(lab,15); lab[~M]=0; lab[M&(lab==0)]=2; lab[bd&~I]=0
    # malé kusy farby prilepiť k okoliu
    for v in(1,2,3,4):
        n,L,st,_=cv2.connectedComponentsWithStats((lab==v).astype(np.uint8),connectivity=4)
        for i in np.flatnonzero(st[:,4]*res*res<60):
            if i==0: continue
            x0,y0,ww,hh=st[i,:4]; s=np.s_[max(0,y0-2):y0+hh+2,max(0,x0-2):x0+ww+2]; q=L[s]==i; ring_=(cv2.dilate(q.astype(np.uint8),np.ones((3,3),np.uint8))>0)&~q; u=lab[s][ring_]; u=u[u>0]
            if len(u): lab[s][q]=np.bincount(u).argmax()
    # presné obrysy po bodoch, spoločné zjednodušenie bez škár
    P=[];K=[]
    for v in(1,2,3,4):
        n,L,st,_=cv2.connectedComponentsWithStats((lab==v).astype(np.uint8),connectivity=4)
        for i in range(1,n):
            ar=st[i,4]*res*res
            x0,y0,ww,hh=st[i,:4]; q=(L[y0:y0+hh,x0:x0+ww]==i)
            ind=I[y0:y0+hh,x0:x0+ww][q].mean()>.5
            if ar<(24 if ind else 75): continue
            R_=[]
            for r in range(hh):
                z=np.flatnonzero(np.diff(np.concatenate([[0],q[r].view(np.uint8),[0]]))); R_+= [box(b2[0]+(x0+s)*res,b2[3]-(y0+r+1)*res,b2[0]+(x0+e)*res,b2[3]-(y0+r)*res) for s,e in zip(z[::2],z[1::2])]
            g=unary_union(R_); yy=Y[y0:y0+hh,x0:x0+ww][q].mean(); P.append(g); K.append((v,float(yy)))
    if not P: return []
    S=shapely.coverage_simplify(np.array(P,dtype=object),1.15); cell=box(*bx); out=[]
    for g,(v,yy) in zip(S,K):
        g=g.intersection(cell)
        for q in getattr(g,'geoms',[g]):
            if q.geom_type=='Polygon' and q.area>12: out.append((q,v,yy))
    return out
if __name__!='__main__': raise SystemExit
import multiprocessing as mp
with mp.get_context('fork').Pool(4) as po: A=[q for r in po.map(run,BOXES,chunksize=1) for q in r]
print('vyrezy',len(BOXES),round(time.time()-T0,1),'s')
def col(v,y):
    t=min(1,max(0,(y-95)/110)); a,b=((0x5f,0x61,0x63),(0xb4,0xb0,0xa7)) if v<3 else ((0x9c,0x99,0x92),(0xc6,0xc1,0xb6)) if v==3 else ((0x86,0x7a,0x68),(0xb8,0xab,0x94)); t=round(t*10)/10; c=[int(p+(q-p)*t) for p,q in zip(a,b)]; return c[0]<<16|c[1]<<8|c[2]
CH=200; REC=[]; fx=lambda r:[int(round(v*100)) for q in r.coords[:-1] for v in q]
for q,v,y in A:
    x0,y0,x1,y1=q.bounds
    for cx in range(math.floor(x0/CH),math.floor(x1/CH)+1):
        for cy in range(math.floor(y0/CH),math.floor(y1/CH)+1):
            g=q.intersection(box(cx*CH,cy*CH,(cx+1)*CH,(cy+1)*CH))
            for h in getattr(g,'geoms',[g]):
                if h.geom_type=='Polygon' and h.area>4:
                    h=shapely.geometry.polygon.orient(h); REC.append([0 if v<3 else 1 if v==3 else 2,col(v,y),cx,cy,fx(h.exterior)]+[fx(i) for i in h.interiors if Polygon(i).area>6])
d['hard']=REC; json.dump(d,open(OUT,'w'),separators=(',',':'),ensure_ascii=False)
nv=sum(len(r)//2 for q in REC for r in q[4:]); print('plochy',len(REC),'body',nv,'ha',round(sum(q.area for q,_,_ in A)/1e4,1),collections.Counter(q[0] for q in REC),len(json.dumps(REC,separators=(',',':')))//1024,'KB',round(time.time()-T0,1),'s')
