# Halda niklovky: výškový model a farby. Výšky dáva Copernicus DEM GLO-30 (glo30.py), hrany päty, terás, lomu a ciest sú obkreslené z ortofota 2023.
# Hĺbka lomu je z tieňov na snímke: merané výšky sú staršie (2011 až 2015) a odvtedy sa časť lúženca odviezla.
# Spúšťa sa po kroku Z z priečinka work/sered: číta glo30.npz, dlaždice snímky a src/assets/data/ground_s4.webp, píše halda_v.webp (výška v cm: červená × 256 + zelená, modrá = cesta, kde nesmie stáť strom) a halda_f.webp (farba).
import math,os,sys,numpy as np,cv2
from PIL import Image
from scipy.ndimage import map_coordinates
KOD=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,KOD)
import geo_common as GC; GC.ROOT=os.path.dirname(os.getcwd())
DATA=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))),'src/assets/data')
X0,Y0,X1,Y1,K=6444,6788,7064,7532,4          # územie a krok siete v metroch (rovnaké čísla má src/world/halda.ts)
W,H=X1-X0,Y1-Y0; px=lambda p:np.array([[(x-X0),(Y1-y)] for x,y in p],np.int32)
def maska(p): m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[px(p)],1); return m
def dnu(p): return cv2.distanceTransform(np.pad(maska(p),1),cv2.DIST_L2,5)[1:-1,1:-1]          # vzdialenosť od okraja dovnútra
yy,xx=np.mgrid[0:H,0:W]; X=X0+xx+.5; Y=Y1-yy-.5
def hladko(a,s): return cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
# päta haldy zo snímky; výbežok zo severu je údolie starej vlečky medzi zatrávneným valom a čiernou terasou
PATA=[(6512,7452),(6545,7462),(6557,7440),(6560,7250),(6571,7240),(6573,7330),(6571,7504),(6626,7504),(6642,7488),(6700,7484),(6745,7474),(6775,7482),(6806,7472),(6822,7432),(6842,7368),(6866,7314),(6892,7260),(6919,7209),(6943,7165),(6985,7090),(7028,7014),(7033,6986),(6980,6935),(6908,6890),(6838,6846),(6786,6824),(6760,6858),(6722,6894),(6690,6913),(6664,6916),(6648,6900),(6626,6860),(6590,6838),(6547,6830),(6500,6834),(6464,6856),(6454,6900),(6450,6950),(6452,7000),(6457,7050),(6463,7100),(6468,7150),(6472,7210),(6477,7270),(6483,7330),(6491,7385),(6502,7428)]
d=dnu(PATA)
# namerané výšky nad okolitou rovinou: rovina je preložená okolím haldy, svahy rozmazané 30 m bodom merania sa doostria
z=np.load('glo30.npz'); KX=math.cos(math.radians(48.2030))*111320
def merane(x,y): return map_coordinates(z['a'],[(49-(48.2030+y/111132))*3600-z['r'][0],(17.6420+x/KX-17)*3600-z['r'][1]],order=3,mode='nearest')
A=merane(X,Y); o=cv2.distanceTransform(1-np.pad(maska(PATA),1),cv2.DIST_L2,5)[1:-1,1:-1]; q=(o>18)&(o<90); B=np.stack([X[q]-6750,Y[q]-7150,np.ones(q.sum())],1); r=A[q]; w=np.ones(len(r))
for _ in range(20): k=np.linalg.lstsq(B*w[:,None],r*w,rcond=None)[0]; w=np.where(r-B@k>0,.35,1.)                         # tráva a kríky merajú vyššie než zem
G=A-(k[0]*(X-6750)+k[1]*(Y-7150)+k[2]); print('okolie %.1f m n. m., sklon %.4f %.4f'%(k[2],k[0],k[1]))
h=np.clip(G+.85*(G-hladko(G,13)),0,None); h=np.where(d>0,np.minimum(h,d*.68),0)
def ciara(p):                                                             # vzdialenosť od lomenej čiary a výška na nej
    P=np.array([q[:2] for q in p],float); V=np.array([q[2] for q in p],float); e=np.full((H,W),1e9); v=np.zeros((H,W))
    for i in range(len(P)-1):
        a,b=P[i],P[i+1]; f=b-a; t=np.clip(((X-a[0])*f[0]+(Y-a[1])*f[1])/(f@f),0,1); u=np.hypot(X-a[0]-f[0]*t,Y-a[1]-f[1]*t); m=u<e; e=np.where(m,u,e); v=np.where(m,V[i]+(V[i+1]-V[i])*t,v)
    return e,v
def prechod(e,s,o): w=np.clip((s+o-e)/o,0,1); return w*w*(3-2*w)
# čierna terasa pri ceste je na snímke rovná, hore ju meranie vidí okolo 4 až 5 m
TER=[(6574,7488),(6628,7476),(6660,7462),(6722,7452),(6726,7420),(6712,7372),(6690,7340),(6668,7322),(6652,7290),(6640,7240),(6612,7238),(6596,7262),(6582,7330)]; t=np.clip(dnu(TER)/16,0,1); t=t*t*(3-2*t); h=h*(1-t)+(4.0+np.clip((7460-Y)*.006,0,1.3))*t
# valy vyhrnutého lúženca na čiernej terase
def val(a,b,r,v): global h; e,_=ciara([(*a,0),(*b,0)]); h=np.where(d>4,h+v*prechod(e,0,r),h)
for a,b,r,v in (((6581,7484),(6579,7340),12,2.4),((6579,7340),(6592,7268),11,2),((6594,7200),(6590,7110),9,1.4),((6668,7448),(6668,7404),7,1.7),((6650,7378),(6682,7382),8,2),((6696,7376),(6692,7352),7,1.7),((6742,7258),(6716,7224),7,1.6),((6644,7300),(6640,7262),7,1.6)): val(a,b,r,v)
rng=np.random.default_rng(7); h=h+np.where(d>8,hladko(rng.normal(0,1,(H,W)),7)*7,0)*.3; h=hladko(h,2.6)
# lom: od cesty na juh dva stupne po 5 až 6 m a východný zárez pod plošinou (výšky stien z dĺžky tieňov)
def lom(p,dno,sk=1.1):
    global h; e=dnu(p); h=np.where(e>0,np.minimum(h,np.maximum(dno,h-e*sk)),h)
lom([(6500,7062),(6590,7064),(6600,7020),(6590,7008),(6574,7000),(6565,6984),(6524,6988),(6500,7006)],15.8); lom([(6498,7004),(6524,6990),(6566,6986),(6582,7004),(6592,6990),(6594,6928),(6576,6924),(6574,6918),(6498,6920)],21.2)
lom([(6596,7010),(6612,7026),(6640,7040),(6668,7066),(6700,7088),(6718,7088),(6729,7024),(6706,7012),(6684,7012),(6660,6992),(6612,6990)],18.2,1.4)
h=hladko(h,1.2)
# cesty: na telese haldy majú vlastný sklon a rovnú korunu; osi sú zo snímky, na konci stojí hlavná, aby jej koruna vyhrala
OS=np.full((H,W),1e9)
def cesta(p,s=4.6,o=6.5): global h,OS; e,v=ciara(p); w=prechod(e,s,o); h=h*(1-w)+v*w; OS=np.minimum(OS,e-s)
cesta([(6594,7011,15.9),(6572,7024,15.8),(6536,7020,15.8),(6514,7008,16.4),(6507,6990,18.6),(6512,6968,21.2),(6540,6950,21.2)],5,6)                      # do spodného a na horný stupeň lomu
cesta([(6599,7000,16.4),(6597,6980,19.2),(6602,6950,23.1),(6598,6922,25.7),(6572,6908,26.4)],4.2,6)                                                       # popri lome na vrch
cesta([(6611,7016,15.9),(6620,7028,15.8),(6629,7046,15.5),(6638,7066,15.2),(6648,7088,14.9),(6658,7110,14.7),(6664,7126,14.6),(6672,7146,14.6),(6678,7164,14.7),(6680,7182,14.8),(6684,7201,14.9),(6690,7215,15),(6701,7230,15.1),(6720,7250,15.3),(6735,7266,15.5),(6741,7281,15.6)],4,7)     # stará cesta po vrstevnici
cesta([(6818,7472,0),(6800,7460,1.6),(6784,7445,4),(6771,7430,5.8),(6763,7418,7.2),(6761,7398,9.2),(6768,7380,11.4),(6774,7360,13.8),(6780,7335,16.6),(6785,7315,18.8),(6791,7300,20.6),(6800,7272,23)],3.6,6)     # severný chrbát
cesta([(6645,7424,4.1),(6690,7421,4.4),(6715,7419,5),(6735,7407,6.8),(6753,7393,9.4),(6761,7384,10.6)],3.4,6)                                           # z terasy na chrbát
cesta([(6624,7345,4.8),(6640,7338,4.9),(6665,7335,5.3),(6682,7327,6.8),(6702,7310,9.6),(6725,7294,13),(6740,7282,15.4),(6755,7268,17.2),(6768,7254,18.9),(6778,7235,21),(6790,7214,23.3),(6806,7188,25.6)],4.6,7)     # z terasy na plošinu
cesta([(6602,7113,9.3),(6597,7080,11.5),(6593,7058,13.1),(6588,7036,14.8),(6588,7022,15.7),(6594,7010,16.1)],4.4,6)                                       # ľavá vetva hlavnej
cesta([(6611,7516,0),(6611,7500,1.2),(6612,7470,3.4),(6615,7420,4.2),(6617,7360,4.6),(6621,7300,4.9),(6624,7240,5.4),(6622,7215,5.8),(6613,7180,6.7),(6605,7145,7.9),(6602,7115,9.2),(6609,7085,11.2),(6611.5,7050,13.7),(6607,7014,16),(6609,7001,16.4),(6626,6998,16.8),(6644,7008,17.3),(6664,7026,17.9),(6684,7050,18.4),(6700,7064,18.4)],5,6.5)     # hlavná až do východného zárezu
h=hladko(np.where(d>0,h,0),1.1); e,_=ciara([(6611,7520,0),(6611,7500,0)]); h=np.where((d>0)|(e<12),h,0); h=np.clip(h,0,60); h[h<.05]=0
gx=(np.arange(X0,X1+1,K)-X0); gy=(np.arange(Y0,Y1+1,K)-Y0); hh=hladko(h,1.4); z=np.array([[hh[min(H-1,max(0,H-1-int(b))),min(W-1,int(a))] for a in gx] for b in gy[::-1]])   # riadok 0 = sever
z[0,:]=z[-1,:]=0; z[:,0]=z[:,-1]=0; z[z<.08]=0          # vyhladenie nesmie pretiecť na lôžko vlečky
c=np.round(z*100).astype(np.int32); cs=np.array([[OS[min(H-1,max(0,H-1-int(b))),min(W-1,int(a))]<1.8 for a in gx] for b in gy[::-1]]); Image.fromarray(np.stack([c//256,c%256,cs*255],2).astype(np.uint8)).save(DATA+'/halda_v.webp',lossless=True,method=6)
G=np.array(Image.open(DATA+'/ground_s4.webp').convert('RGB')); gh,gw=G.shape[:2]; k=gw/2600; S4=(6400,6000,9000,7800)
P=G[int((S4[3]-Y1-K)*k):int((S4[3]-Y0+K)*k),int((X0-K-S4[0])*k):int((X1+K-S4[0])*k)]; P=cv2.GaussianBlur(P,(0,0),1.6*k)
# lúženec je na snímke tmavý a bez farby, stromy sú tmavé a zelené; podklad hry čierne plochy vyhladil na zeleno, preto sa sem vracajú
O=GC.ortho(X0-K,Y0-K,X1+K,Y1+K,.5,18).astype(np.float32); O=cv2.GaussianBlur(O,(0,0),1.2); L=O.mean(2); FS=O.max(2)-O.min(2); ZE=O[...,1]-np.maximum(O[...,0],O[...,2])
cier=np.clip((112-L)/12,0,1)*np.clip((-4.5-ZE)/2.5,0,1); cier=hladko(cv2.morphologyEx(hladko(cier,3),cv2.MORPH_CLOSE,np.ones((11,11),np.uint8)),3); hv=cv2.resize(np.pad(h,((K,K),(K,K))).astype(np.float32),(O.shape[1],O.shape[0])); cier*=np.clip(hv/1.2,0,1); cier=np.clip((cier-.18)*2.2,0,1)
n,lb,st,_=cv2.connectedComponentsWithStats((cier>.25).astype(np.uint8)); cier*=hladko((st[lb,cv2.CC_STAT_AREA]>2400)&(lb>0),1.5)          # malé škvrny sú tiene stromov, nie lúženec (2400 bodov = 600 m²)
sv=np.clip(hladko(L,2)/84,.55,1.45)[...,None]; TM=np.array([58,60,64],np.float32)*sv; P2=cv2.resize(P,(O.shape[1],O.shape[0]),interpolation=cv2.INTER_LINEAR).astype(np.float32); Ls=P2.mean(2); P2*=(np.where(Ls>104,104+(Ls-104)*.4,Ls)/np.maximum(Ls,1))[...,None]                       # vyschnutá tráva a svetlá skrývka by v hre svietili
P2=P2*(1-cier[...,None])+TM*cier[...,None]; P=P2; k=2.0
f=np.array([[P[min(P.shape[0]-1,int((i*K+K)*k)),min(P.shape[1]-1,int((j*K+K)*k))] for j in range(len(gx))] for i in range(len(gy))])
Image.fromarray(f.astype(np.uint8)).save(DATA+'/halda_f.webp',lossless=True,method=6)
print('siet',z.shape,'najvyssie',z.max().round(1),'objem tis. m3',round(z.sum()*K*K/1000),os.path.getsize(DATA+'/halda_v.webp'),os.path.getsize(DATA+'/halda_f.webp'))
if len(sys.argv)>1:
    s=np.gradient(h); sh=np.clip(150+(-s[1]*.7+s[0]*.7)*190,0,255).astype(np.uint8); o=cv2.cvtColor(sh,cv2.COLOR_GRAY2BGR); c=cv2.applyColorMap(np.clip(h*8,0,255).astype(np.uint8),cv2.COLORMAP_VIRIDIS); o=cv2.addWeighted(o,.6,c,.4,0)
    for v in range(2,34,2): cn,_=cv2.findContours((h>v).astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE); cv2.drawContours(o,cn,-1,(20,20,20) if v%4 else (255,255,255),1)
    cv2.imwrite(sys.argv[1],np.hstack([o,cv2.resize(cv2.cvtColor(np.clip(P[int(K*k):-int(K*k),int(K*k):-int(K*k)],0,255).astype(np.uint8),cv2.COLOR_RGB2BGR),(W,H),interpolation=cv2.INTER_AREA)]))
