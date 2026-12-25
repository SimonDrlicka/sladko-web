# krok J: hroby na cintoríne v Košútoch z ortofotomapy (z20): poloha, smer, šírka, odtieň; žiadne mená -> graves_k.json
from k_common import *
import cv2,numpy as np
R=.1
def rot(im,ang,c):
    h,w=im.shape[:2]; D=int(math.hypot(h,w))+4; M=cv2.getRotationMatrix2D(c,ang,1); M[0,2]+=D/2-c[0]; M[1,2]+=D/2-c[1]; return cv2.warpAffine(im,M,(D,D),flags=cv2.INTER_LINEAR),M
def feat(im):
    f=im.astype(np.float32); b,g,r=f[...,0],f[...,1],f[...,2]; L=(b+g+r)/3; ex=(2*g-r-b)/(b+g+r+1); S=L-60*np.clip((ex-.02)*12,0,1.2); m=cv2.GaussianBlur(S,(0,0),25); sd=np.sqrt(np.maximum(cv2.GaussianBlur((S-m)**2,(0,0),25),30)); return np.clip((S-m)/sd,-2,2.2)
def resp(F,w,l,g=.22):
    k=lambda a,b:(max(1,int(round(a/R))),max(1,int(round(b/R)))); a=k(w,l); o=k(w+2*g,l+2*g); I=cv2.boxFilter(F,-1,a,normalize=False); O=cv2.boxFilter(F,-1,o,normalize=False); return I/(a[0]*a[1])-(O-I)/(o[0]*o[1]-a[0]*a[1])
d=json.load(open(P('town_new.json'))); CEM=Polygon([(1297.5,-3930),(1330,-3925),(1345,-3950),(1352,-3985),(1376,-4005),(1408,-4030),(1396,-4046),(1290,-4083),(1296,-4040),(1300,-4010),(1303,-3999),(1304,-3993),(1304,-3988),(1299,-3945)]).buffer(-.7)
PATHS=[([(1310,-3925),(1317,-3938),(1325,-3949),(1331,-3959),(1336,-3969),(1338.5,-3981)],2.1),([(1338.5,-3982),(1329,-3985.5),(1319,-3988)],1.9),([(1318.5,-3991),(1324,-4009),(1331,-4030),(1335,-4044.5)],1.45),([(1306.2,-4004),(1305.8,-4022),(1304.8,-4051)],1.25),([(1304.8,-4052.5),(1309,-4053),(1322,-4050.5),(1335,-4045.5)],1.4),([(1341,-3984),(1343.5,-3986.5),(1354,-3998),(1367,-4017)],1.9)]
PA=unary_union([LineString(p).buffer(w) for p,w in PATHS]); BL=unary_union([Polygon([(1320,-3931.5),(1337.5,-3931.5),(1339,-3950),(1334,-3957),(1328,-3957),(1322,-3943)])]+[clean(Polygon([(b[11][i]/100,b[11][i+1]/100) for i in range(0,len(b[11]),2)])).buffer(.5) for b in d['b'] if 125000<b[11][0]<146000 and -409000<b[11][1]<-390000])
PARTS=[('S',[(1298,-3930),(1336,-3930),(1352,-3965),(1338,-3984),(1318,-3988),(1300,-3988)],.66),('Z',[(1286,-3990),(1304.6,-3990),(1303.4,-4056),(1284,-4056)],.66),('J1',[(1304,-3988),(1317,-3988),(1334,-4046),(1304,-4054)],.66),('J2',[(1318,-3989),(1338,-3985),(1366,-4020),(1364,-4050),(1335,-4047)],.66),('V',[(1338,-3978),(1352,-3978),(1385,-4006),(1366,-4017)],.7),('D',[(1290,-4055),(1334,-4047),(1372,-4046),(1372,-4060),(1290,-4085)],.66),('R',[(1383,-4012),(1412,-4012),(1412,-4040),(1383,-4040)],.75)]
x0,y0,x1,y1=1284,-4072,1414,-3922; im=ortho(x0,y0,x1,y1,R,20); F=feat(im); H,W=F.shape; vis=im.copy(); f3=im.astype(np.float32); Lm=f3.mean(2); G=[]; c=(W/2,H/2); SD=(-.16,.987)
s=lambda x,y:Lm[int(np.clip((y1-y)/R,0,H-1)),int(np.clip((x-x0)/R,0,W-1))]
for name,poly,thr in PARTS:
    pg=Polygon(poly).buffer(0).intersection(CEM); m=np.zeros((H,W),np.float32)
    for g in getattr(pg,'geoms',[pg]): cv2.fillPoly(m,[np.array([((a-x0)/R,(y1-b)/R) for a,b in g.exterior.coords],np.int32)],1)
    B=sorted(((float(np.percentile(resp(rot(F,a,c)[0],1.05,2.1)[rot(m,a,c)[0]>.5],98.5)),a) for a in np.arange(-45,135,3)),reverse=True); a=max((float(np.percentile(resp(rot(F,t,c)[0],1.05,2.1)[rot(m,t,c)[0]>.5],98.5)),t) for t in np.arange(B[0][1]-2.5,B[0][1]+2.6,.5))[1]
    Q,M=rot(F,a,c); mm,_=rot(m,a,c); Mi=cv2.invertAffineTransform(M); Cn=[]
    for w,l,bonus in((1.0,2.1,0),(1.75,2.15,.10),(2.3,2.2,.12)):
        r=resp(Q,w,l)+bonus; r[mm<.5]=-9; pk=(cv2.dilate(r,np.ones((7,5),np.uint8))==r)&(r>thr); ys,xs=np.nonzero(pk); Cn+=[(float(r[y,x]),x,y,w,l) for y,x in zip(ys,xs)]
    Cn.sort(reverse=True); occ=np.zeros(Q.shape,np.uint8); v2=Mi[:,:2]@np.array([0,-1.]); u=(v2[0],-v2[1]); th=math.atan2(u[0],u[1]); loc=[]; D=[]
    for v,x,y,w,l in Cn:
        hw,hl=int(w/R/2),int(l/R/2); o=occ[max(0,y-hl):y+hl,max(0,x-hw):x+hw]
        if o.size==0 or o.mean()>.10: continue
        px=Mi@np.array([x,y,1.]); X=x0+px[0]*R; Y=y1-px[1]*R; p=Point(X,Y)
        if PA.contains(p) or BL.contains(p): continue
        i,j=int(px[1]),int(px[0]); q=f3[max(0,i-6):i+7,max(0,j-6):j+7].reshape(-1,3); z=np.median(q,0); L=float(z.mean()); g=(2*z[1]-z[0]-z[2])/(z.sum()+1); br=float(z[0]/(z[2]+1)); nb=Lm[max(0,i-45):i+45,max(0,j-45):j+45]; lo=np.percentile(nb,35); sun=L>104
        if g>.05 or not((sun and L>lo*1.16) or (not sun and L>lo*1.1 and L>40)): continue
        occ[max(0,y-hl):y+hl,max(0,x-hw):x+hw]=1; nn=(u[1],-u[0]); e=[float(np.mean([s(X+u[0]*k*1.05+SD[0]*t+nn[0]*b*w,Y+u[1]*k*1.05+SD[1]*t+nn[1]*b*w) for t in(.35,.6,.85) for b in(-.3,0,.3)])) for k in(1,-1)]; D.append(e[0]-e[1]); loc.append([X,Y,th,w,L,0 if sun else 1])
        bx=cv2.transform(np.array([[[x-hw,y-hl],[x+hw,y-hl],[x+hw,y+hl],[x-hw,y+hl]]],np.float32),Mi)[0]; cv2.polylines(vis,[bx.astype(np.int32)],True,(0,255,255) if w<1.5 else (0,160,255),1,cv2.LINE_AA)
    D=np.array(D); fl=(D<0).mean()<.5 if name not in('S','J1') else True; print(name,'uhol',a,[(round(q[0],2),int(q[1])) for q in B[:3]],'hrobov',len(loc),'smer',[round(t,2) for t in u],'tmavsi koniec +u %.2f'%(D<0).mean())
    for q in loc:
        if fl: q[2]+=math.pi
        G.append(q)
for X,Y,t in[(1369.8,-3964.5,.8),(1371.8,-3967,.8),(1374.4,-3981,.8),(1380.7,-3978.2,.7),(1382,-3980,.7),(1365.5,-3992.5,.8),(1373.8,-4006.5,1),(1407.8,-4004.6,.8),(1415,-4004.4,.8)]: G.append([X,Y,t,1.0,120,0])
json.dump([[cm(g[0]),cm(g[1]),round((g[2]+math.pi)%(2*math.pi)*1000-math.pi*1000),round(g[3]*100),round(g[4]),g[5]] for g in G],open(P('graves_k.json'),'w')); cv2.imwrite(P('cem2.jpg'),vis,[1,88]); print(len(G),vis.shape)
