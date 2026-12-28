# krok J: veľké jazerá na kúpanie a člny (JAZERA v uzemie.py): raster vzdialenosti od brehu, z ktorého hra počíta hĺbku, a farba hladiny z ortofota
#   <subor>.webp    2 m na bod (JAZERA['krok']), bez straty: R = vzdialenosť od brehu po 0,25 m (0 = súš), G = pláž s pozvoľným dnom, B = vzdialenosť od vody na súši po 0,5 m
#   <subor>_f.webp  4 m na bod (dvojnásobok kroku): farba vody, rozmazaná, aby na hladine nebol vodoznak snímky ani lode
from g_common import *
import cv2
from PIL import Image
JZ=JAZERA
if not JZ: print('bez jazier'); sys.exit()
N,W,R,NT=union(); Bb=pickle.load(open(P('B.pkl'),'rb')); x0,y0,x1,y1=JZ['box']; geom=lambda w:[N[i] for i in w['nodes'] if i in N]
VOD=unary_union([q for q,k,i in Bb['wat'] if i in JZ['id']]); PL=unary_union([clean(Polygon(geom(w))) for w in W.values() if w.get('tags',{}).get('natural')=='beach' and len(geom(w))>3]); print('voda ha',round(VOD.area/1e4,1),'plaze',round(PL.area))
r=1.; w,h=int((x1-x0)/r),int((y1-y0)/r); Q=lambda c:np.array([((a[0]-x0)/r*16,(y1-a[1])/r*16) for a in c],np.int32)
def mask(g):
    m=np.zeros((h,w),np.uint8)
    for p in polysof(g,0): cv2.fillPoly(m,[Q(p.exterior.coords)]+[Q(i.coords) for i in p.interiors],255,cv2.LINE_8,4)
    return m
M=mask(VOD); d=cv2.distanceTransform(M,cv2.DIST_L2,cv2.DIST_MASK_PRECISE)*r; o=cv2.distanceTransform(255-M,cv2.DIST_L2,cv2.DIST_MASK_PRECISE)*r
b=cv2.GaussianBlur(cv2.dilate(mask(PL.buffer(14)),None).astype(np.float32),(0,0),7)
KR=JZ.get('krok',2); pol=lambda a:cv2.resize(a.astype(np.float32),(w//KR,h//KR),interpolation=cv2.INTER_AREA)
out=np.stack([np.clip(pol(o)*2,0,255),np.clip(pol(b),0,255),np.clip(pol(np.maximum(d-.5,0))*4,0,255)],-1).round().astype(np.uint8)   # poradie BGR
os.makedirs(P('out'),exist_ok=True); f=P('out/'+JZ['subor']+'.webp'); Image.fromarray(out[...,::-1]).save(f,lossless=True,quality=100,method=6); print(out.shape,os.path.getsize(f)//1024,'KB','najdalej od brehu',round(float(d.max())),'m')
im=ortho(x0,y0,x1,y1,2,18 if DET.contains(box(x0,y0,x1,y1)) else 16).astype(np.float32); m=cv2.resize(M,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_AREA)>250; lum=im.mean(2)
ok=(m&(lum<150)&(im.max(2)>4)).astype(np.float32); med=np.stack([cv2.medianBlur(np.clip(im[...,k],0,255).astype(np.uint8),9) for k in range(3)],-1).astype(np.float32); s=np.zeros_like(im); q=np.zeros(ok.shape,np.float32)+1e-6
for sg,wg in((3,1),(9,.05),(40,.001)): s+=cv2.GaussianBlur(med*ok[...,None],(0,0),sg)*wg; q+=cv2.GaussianBlur(ok,(0,0),sg)*wg
c=np.clip(s/q[...,None],0,255); c=cv2.resize(c,(w//(2*KR),h//(2*KR)),interpolation=cv2.INTER_AREA).round().astype(np.uint8); f=P('out/'+JZ['subor']+'_f.webp'); Image.fromarray(c[...,::-1]).save(f,quality=80,method=5); print(c.shape,os.path.getsize(f)//1024,'KB')
cv2.imwrite(P('jaz.jpg'),np.hstack([cv2.resize(out,(c.shape[1],c.shape[0]),interpolation=cv2.INTER_AREA),c]))
