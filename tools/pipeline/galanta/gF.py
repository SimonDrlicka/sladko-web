# krok F: letecký podklad bez striech, tieňov a korún: podrobný po štvorcoch pri obciach, riedky pre celé nové územie
from g_common import *
import cv2,multiprocessing as mp
from PIL import Image
from shapely import STRtree,affinity
A=pickle.load(open(P('A.pkl'),'rb')); C=pickle.load(open(P('C.pkl'),'rb')); T=pickle.load(open(P('D.pkl'),'rb')); T=T[T[:,7]<=.86]; BP=[c['p'] for c in C]; BT=STRtree(BP)
FIX=json.load(open(UZ+'/fix.json')) if SLNKO else {}
def naklon(i):
    """na snímke z iného dňa (SLNKO) sú vysoké domy naklonené na sever alebo na juh: z podkladu sa maže aj miesto, kam padla stena a strecha"""
    c=C[i]; f=FIX.get(str(c['id']),{}); st=f.get('st',int(c['t']['building:levels']) if c['t'].get('building:levels','').isdigit() else 0); h=st*3 if st>2 else(0 if f else c['h'] or 0)
    if not SLNKO or not SLNKO(*c['c']) or h<8: return BP[i]
    k=.24*min(h,45); return unary_union([affinity.translate(BP[i],0,s) for s in np.linspace(-k,k,int(k)+2)])
def job(name):
    x0,y0,x1,y1,wpx=SNIMKY[name]; pad=0 if name==SIROKY else 64   # presah, aby medzi snímkami nebol šev; to isté číslo je v ground.ts
    x0-=pad; y0-=pad; x1+=pad; y1+=pad; res=(x1-x0)/wpx; lo=ortho(x0,y0,x1,y1,res,16)
    if name!=SIROKY: im=ortho(x0,y0,x1,y1,res,18); miss=cv2.dilate((im.max(2)<4).astype(np.uint8),np.ones((5,5)))>0; im[miss]=lo[miss]; ch=float(miss.mean())
    else: im=lo; ch=0
    prazdne=float((im.max(2)<4).mean()); im=im.astype(np.float32); b,g,r=im[...,0],im[...,1],im[...,2]; L=im.mean(2); ratio=(b+4)/(r+4); H,W=L.shape; Bx=box(x0,y0,x1,y1)
    def mask(polys):
        m=np.zeros((H,W),np.uint8); Q=lambda c:np.array([((a[0]-x0)/res*8,(y1-a[1])/res*8) for a in c],np.int32)
        for q in polys:
            q=q.intersection(Bx)
            for p in getattr(q,'geoms',[q]):
                if p.geom_type=='Polygon' and not p.is_empty: cv2.fillPoly(m,[Q(p.exterior.coords)]+[Q(i.coords) for i in p.interiors],1,cv2.LINE_8,3)
        return m
    bl=mask([naklon(i).buffer(1.0 if name!=SIROKY else .5) for i in BT.query(Bx)]); rd=mask([A['roads']]); tm=np.zeros((H,W),np.uint8)
    for t in T:
        if x0<t[0]<x1 and y0<t[1]<y1 and t[2]>1.7: cv2.circle(tm,(int((t[0]-x0)/res),int((y1-t[1])/res)),max(1,int(t[2]*.9/res)),1,-1)
    sh=cv2.dilate(((ratio>1.24)&(L<96)).astype(np.uint8),np.ones((2,2),np.uint8)); mxc=im.max(2); mnc=im.min(2); vivid=(((mxc-mnc)/(mxc+1)>.30)&(((2*g-r-b)/(b+g+r+1))<.03)|((mxc-mnc)/(mxc+1)>.42)&(b>r)).astype(np.uint8); vivid=cv2.dilate(vivid,np.ones((5,5),np.uint8))
    if SLNKO: # tmavé pole na snímke z iného dňa má farbu ako tieň alebo modrá strecha; tieň domu či stromu však nebýva širší než 26 m a pri domoch (do 25 m) platí pôvodná maska
        q=4 if res<1.2 else 1; kr=lambda m:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(max(3,int(m/res/q)|1),)*2); u=cv2.resize(sh|vivid,(W//q,H//q),interpolation=cv2.INTER_AREA); pole=cv2.dilate(cv2.morphologyEx(cv2.morphologyEx(u,cv2.MORPH_CLOSE,kr(4)),cv2.MORPH_OPEN,kr(26)),kr(5)); pole[cv2.dilate(cv2.resize(bl,(W//q,H//q),interpolation=cv2.INTER_AREA),kr(50))>0]=0; pole=cv2.resize(pole,(W,H),interpolation=cv2.INTER_NEAREST)>0; sh[pole]=0; vivid[pole]=0
    bad=((bl>0)|(sh>0)|(tm>0)|(vivid>0)).astype(np.float32); good=1-bad; good[rd>0]*=.02; fill=np.zeros_like(im); wsum=np.zeros((H,W),np.float32)+1e-6
    for s,wg in((2.2,1),(6,.08),(18,.006),(60,.0004)): s=s/res; fill+=cv2.GaussianBlur(im*good[...,None],(0,0),s)*wg; wsum+=cv2.GaussianBlur(good,(0,0),s)*wg
    fill/=wsum[...,None]; a=np.clip(cv2.GaussianBlur(bad,(0,0),.8)[...,None]*1.3,0,1); a=np.where((tm>0)[...,None],a*.72,a); out=im*(1-a)+fill*a; m=cv2.GaussianBlur(out.mean(2),(0,0),14/res); l=out.mean(2)+1; k=np.clip(l,m*.62,m*1.75)/l; out*=k[...,None]
    b,g,r=out[...,0],out[...,1],out[...,2]; S=b+g+r+1; ex=(2*g-r-b)/S; L=S/3; ga=np.clip((ex-.02)/.09,0,1)[...,None]; tone=np.stack([54+0*L,121+0*L,101+0*L],-1)*(L/92)[...,None]**.72; neu=np.stack([b*.93,g*1.0,r*1.10],-1)*1.06; out=neu*(1-ga)+tone*ga*.88+neu*ga*.12
    out=np.clip(out,0,255).astype(np.uint8); os.makedirs(P('out'),exist_ok=True); f=P(f'out/ground_{name}.webp'); Image.fromarray(out[...,::-1]).save(f,quality=55,method=5); cv2.imwrite(P(f'f_{name}.jpg'),cv2.resize(out,(900,int(900*H/W)),interpolation=cv2.INTER_AREA),[1,82]); return name,out.shape,'bez z18 %.3f'%ch,'prazdne %.4f'%prazdne,os.path.getsize(f)//1024,'KB'
if __name__=='__main__':
    t0=time.time(); L=sys.argv[1:] or list(SNIMKY)
    with mp.get_context('fork').Pool(4) as p:
        for r in p.imap_unordered(job,L): print(r,round(time.time()-t0,1),flush=True)
