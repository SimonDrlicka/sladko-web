import numpy as np,cv2,random,math
S=512; rnd=random.Random(5)
def load(s,mina=2500):
    c=cv2.imread(f'src/{s}/{s}_1K-JPG_Color.jpg').astype(np.float32)/255; a=cv2.imread(f'src/{s}/{s}_1K-JPG_Opacity.jpg',0).astype(np.float32)/255
    c=c**2.2; n,l,st,_=cv2.connectedComponentsWithStats((a>.5).astype(np.uint8)); out=[]
    for i in range(1,n):
        x,y,w,h,ar=st[i]
        if ar<mina: continue
        m=(l[y:y+h,x:x+w]==i); m=cv2.dilate(m.astype(np.uint8),np.ones((3,3)))*a[y:y+h,x:x+w]; out.append((c[y:y+h,x:x+w].copy(),m))
    print(s,len(out),[o[1].shape for o in out][:6]); return out
class Cell:
    def __init__(s): s.c=np.zeros((S,S,3),np.float32); s.a=np.zeros((S,S),np.float32)
    def put(s,sp,x,y,size,ang,lum=1.,sx=1.,anchor=(.5,1.),sat=1.):
        c,a=sp; h,w=a.shape; k=size/max(h,w); co,si=math.cos(ang)*k,math.sin(ang)*k; ax,ay=anchor[0]*w,anchor[1]*h
        M=np.array([[co*sx,-si,x-(co*sx*ax-si*ay)],[si*sx,co,y-(si*sx*ax+co*ay)]],np.float32)
        if k<.5:
            kk=max(1,int(1/k*.6)); c=cv2.blur(c*a[...,None],(kk,kk))/np.maximum(cv2.blur(a,(kk,kk)),1e-3)[...,None]; a=cv2.blur(a,(kk,kk))
        cs=np.array([[0,0,1],[w,0,1],[0,h,1],[w,h,1]],np.float32)@M.T; P=16
        x0=max(0,int(cs[:,0].min())-P); y0=max(0,int(cs[:,1].min())-P); x1=min(S,int(cs[:,0].max())+P); y1=min(S,int(cs[:,1].max())+P)
        if x1-x0<4 or y1-y0<4: return
        M2=M.copy(); M2[0,2]-=x0; M2[1,2]-=y0; sz=(x1-x0,y1-y0)
        cc=cv2.warpAffine(c,M2,sz,flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); aa=np.clip(cv2.warpAffine(a,M2,sz,flags=cv2.INTER_LINEAR),0,1)
        R=(slice(y0,y1),slice(x0,x1)); sh=np.zeros_like(aa); sh[5:,3:]=aa[:-5,:-3]; sh=cv2.GaussianBlur(sh,(0,0),4)*.45
        q=s.c[R]*(1-sh*(1-aa))[...,None]; s.c[R]=q*(1-aa[...,None])+cc*lum*aa[...,None]; s.a[R]=np.maximum(s.a[R],aa)
    def line(s,p,q,w,col=(.05,.08,.11)):
        x0=max(0,int(min(p[0],q[0])-w-3)); y0=max(0,int(min(p[1],q[1])-w-3)); x1=min(S,int(max(p[0],q[0])+w+4)); y1=min(S,int(max(p[1],q[1])+w+4))
        if x1-x0<2 or y1-y0<2: return
        m=np.zeros((y1-y0,x1-x0),np.float32); cv2.line(m,(int((p[0]-x0)*8),int((p[1]-y0)*8)),(int((q[0]-x0)*8),int((q[1]-y0)*8)),1.,max(1,int(w)),cv2.LINE_AA,3); R=(slice(y0,y1),slice(x0,x1)); s.c[R]=s.c[R]*(1-m[...,None])+np.array(col,np.float32)*m[...,None]; s.a[R]=np.maximum(s.a[R],m)
    def done(s,sat=.8):
        m=s.a>.5; mean=s.c[m].mean(0); rel=s.c/mean; g=rel.mean(2,keepdims=True); rel=g+(rel-g)*sat
        # bleed colour outwards
        c=rel*s.a[...,None]; w=s.a.copy(); f=c.copy(); ww=w.copy()
        for k in(3,9,31): f+=cv2.GaussianBlur(c,(0,0),k)*.01/k; ww+=cv2.GaussianBlur(w,(0,0),k)*.01/k
        f=np.where((ww>1e-6)[...,None],f/np.maximum(ww,1e-6)[...,None],1.); return np.clip(f,0,4),s.a
def cluster(sets,size,n,spread=.43,sub=5,main=10):
    # konár s vetvičkami; listy majú skutočnú veľkosť (karta má v hre asi 1,1 m)
    ce=Cell(); tw=[]
    for i in range(main):
        a=i/main*2*math.pi+rnd.uniform(-.25,.25); r=rnd.uniform(.30,spread)*S; ce.line((S/2,S/2),(S/2+math.cos(a)*r,S/2+math.sin(a)*r),rnd.uniform(2,4)); tw.append((S/2,S/2,a,r))
        for k in range(sub):
            t=rnd.uniform(.25,.92); sa=a+rnd.choice((-1,1))*rnd.uniform(.4,1.0); sl=r*rnd.uniform(.28,.5)*(1.25-t); x,y=S/2+math.cos(a)*r*t,S/2+math.sin(a)*r*t; ce.line((x,y),(x+math.cos(sa)*sl,y+math.sin(sa)*sl),1.5); tw.append((x,y,sa,sl))
    L=[]; W=[q[3] for q in tw]
    for i in range(n):
        x,y,a,r=rnd.choices(tw,W)[0]; t=rnd.uniform(.05,1.04); j=size*.32; px,py=x+math.cos(a)*r*t+rnd.gauss(0,j),y+math.sin(a)*r*t+rnd.gauss(0,j); L.append((math.hypot(px-S/2,py-S/2),px,py,a))
    L.sort(key=lambda q:-q[0]+rnd.gauss(0,S*.09))
    for j,(d,x,y,a) in enumerate(L):
        z=size*rnd.uniform(.7,1.2); m=S/2-abs(x-S/2),S/2-abs(y-S/2)
        if min(m)<size*.45: continue
        z=min(z,min(m)*1.02); ce.put(rnd.choice(sets),x,y,z,a+math.pi/2+rnd.gauss(0,.6),lum=(.46+.66*(j/len(L)))*rnd.uniform(.8,1.2),sx=rnd.choice((-1,1))*rnd.uniform(.6,1))
    return ce
A=load('LeafSet010'); B=load('LeafSet024'); C14=load('LeafSet014'); SP=load('LeafSet019'); D=load('LeafSet022'); O=load('LeafSet016'); F13=load('LeafSet013',800); G1=load('Foliage001',800); G6=load('Foliage006',800); R5=load('LeafSet005',800)
# twig base side: thicker/denser alpha column near base
BASE=.0 if SP[1][1][:,:40].sum()<SP[1][1][:,-40:].sum() else 1.
def spray(sets,size,side,per,drop=.35,stem=6):
    # vetvička s jednotlivými listami a medzerami, stonka ide zdola nahor
    ce=Cell(); L=[]; bend=rnd.uniform(-.10,.10); P=lambda t:(S*(.5+bend*math.sin(t*2.6)+.02*math.sin(t*9)),S*(.97-.78*t)); q=[P(t) for t in np.linspace(0,1,12)]
    for u,v in zip(q,q[1:]): ce.line(u,v,stem*.6)
    for i in range(side):
        t=.10+.84*i/(side-1); x,y=P(t); sd=1 if i%2 else -1; a=-math.pi/2+sd*rnd.uniform(.75,1.15)*(1-.35*t); l=S*rnd.uniform(.34,.47)*(1.08-.62*t)*(.75+.5*min(1,t*4)); n=max(2,round(per*l/(S*.4)*rnd.uniform(.8,1.2))); w=rnd.uniform(-.35,.35)
        pts=[(x+math.cos(a+w*k)*l*k,y+math.sin(a+w*k)*l*k+S*.05*k*k*drop) for k in np.linspace(0,1,7)]
        for u,v in zip(pts,pts[1:]): ce.line(u,v,2.2)
        for k in range(n):
            f=(k+.6)/n; f=min(1,f); m=min(5,int(f*6)); g=f*6-m; px=pts[m][0]+(pts[m+1][0]-pts[m][0])*g; py=pts[m][1]+(pts[m+1][1]-pts[m][1])*g; e=(1 if k%2 else -1); L.append((px,py,a+w*f+e*rnd.uniform(.45,1.1)*(1-.55*f),size*rnd.uniform(.72,1.18)*(1.05-.25*f),rnd.random()))
    for k in range(5): L.append((P(.8+.05*k)[0],P(.8+.05*k)[1],-math.pi/2+rnd.uniform(-.9,.9),size*rnd.uniform(.7,1),rnd.random()))
    rnd.shuffle(L)
    for i,(x,y,a,z,h) in enumerate(L):
        co,si=math.cos(a),math.sin(a); r=min(S-6-x if co>0 else x-6,1e9)/max(.05,abs(co)),(S-6-y if si>0 else y-6)/max(.05,abs(si)); z=min(z,min(r))
        if z<size*.4: continue
        ce.put(rnd.choice(sets),x,y,z,a+math.pi/2,lum=(.62+.5*i/len(L))*(.82+.36*h),sx=rnd.choice((-1,1))*rnd.uniform(.5,1))
    return ce
def c0(): return spray(A+A+B,78,11,7)
def c1(): return spray(B+C14,64,13,9)
def c3(): return spray(R5+F13+C14,58,14,9)
# 2 walnut: compound leaves
def c2():
    ce=Cell()
    for i in range(13):
        a=-math.pi/2+(i/12-.5)*5.2*(1 if i%2 else .8)+rnd.uniform(-.15,.15); r0=rnd.uniform(0,.16)*S; x0,y0=S/2+math.cos(a)*r0,S*.56+math.sin(a)*r0; ln=S*rnd.uniform(.26,.34); lum=.6+.5*i/13; b=rnd.uniform(-.4,.4); p=[(x0+math.cos(a+b*t)*ln*t,y0+math.sin(a+b*t)*ln*t) for t in np.linspace(0,1,6)]
        for u,v in zip(p,p[1:]): ce.line(u,v,3,(.06,.14,.12))
        for k,(x,y) in enumerate(p[1:]):
            for s in((-1,1) if k<4 else (0,)):
                z=58*(1 if k<3 else .85); q=a+b*k/5+s*1.05; co,si=math.cos(q),math.sin(q); z=min(z,(S-6-x if co>0 else x-6)/max(.05,abs(co)),(S-6-y if si>0 else y-6)/max(.05,abs(si)))
                if z>20: ce.put(rnd.choice(D+B[:3]),x,y,z,q+math.pi/2,lum*rnd.uniform(.85,1.15),sx=rnd.uniform(.6,.9))
    return ce
# 4 spruce bough
def c4():
    ce=Cell(); ce.line((S*.5,S*.98),(S*.5,S*.06),7,(.04,.07,.10))
    for i in range(34):
        t=i/34; y=S*(.95-.86*t); sd=1 if i%2 else -1; z=S*(.50-.36*t)*rnd.uniform(.9,1.08); a=-(.35+.35*t)+rnd.uniform(-.08,.08)
        ang=a if sd>0 else math.pi-a; ce.put(rnd.choice(SP[1:]),S*.5,y,z,ang,lum=.55+.5*t+rnd.uniform(-.12,.12),anchor=(BASE,.5),sx=1 if BASE<.5 else -1)
    ce.put(SP[1],S*.5,S*.2,S*.2,-math.pi/2,lum=1.1,anchor=(BASE,.5),sx=1 if BASE<.5 else -1)
    return ce
# 5 thuja sprays: recursive scale-like fronds
def c5():
    ce=Cell()
    def frond(x,y,a,l,d,lum):
        n=max(3,int(l/7)); 
        for k in range(n):
            t=k/n; px,py=x+math.cos(a)*l*t,y+math.sin(a)*l*t; q=(px+math.cos(a)*l/n,py+math.sin(a)*l/n); g=lum*(.8+.5*t); ce.line((px,py),q,max(2,(5.5-d)*(1.2-t*.5)),(.10*g,.42*g,.22*g))
            if d<3 and k>0:
                for s in(-1,1): frond(px,py,a+s*rnd.uniform(.5,.75),l*(.46-.28*t),d+1,lum*rnd.uniform(.85,1.15))
    for i in range(11): frond(S/2+rnd.uniform(-90,90),S*rnd.uniform(.72,.97),-math.pi/2+rnd.gauss(0,.33),S*rnd.uniform(.42,.62),1,.45+.6*i/11)
    return ce
# 6 grass tuft, 7 weeds with dandelions
def tuft(n,h0,h1,flowers=0):
    ce=Cell(); gs=[g for g in G1 if g[1].shape[0]>g[1].shape[1]*2]
    for i in range(n):
        x=S*(.5+rnd.gauss(0,.16)); x=min(max(x,40),S-40); z=S*rnd.uniform(h0,h1); an=(x-S/2)/S*1.5+rnd.gauss(0,.16); z=min(z,(S-8)/max(.3,math.cos(an)),abs((S-6 if an>0 else 6)-x)/max(.05,abs(math.sin(an)))); g=rnd.choice(gs); ce.put(g,x,S-1,z,an,lum=(.55+.6*i/n)*rnd.uniform(.8,1.2),sx=rnd.choice((-1,1))*1.25,anchor=(.5,.985))
    for i in range(flowers):
        x=S*rnd.uniform(.2,.8); y=S*rnd.uniform(.25,.6); ce.line((x,S-1),(x+rnd.uniform(-20,20),y),4,(.04,.2,.12)); 
        for k in range(70):
            an=rnd.uniform(0,6.283); r=rnd.uniform(4,19); ce.line((x+math.cos(an)*r*.25,y+math.sin(an)*r*.2),(x+math.cos(an)*r,y+math.sin(an)*r*.8),3.2,(.01,.36*rnd.uniform(.8,1.2),.62*rnd.uniform(.85,1.2)))
    return ce
def c6(): return tuft(46,.45,.95)
def c7(): return tuft(30,.35,.7,5)
import sys,os
if sys.argv[1]!='join':
    i=int(sys.argv[1]); rnd.seed(i*17+3); c=[c0,c1,c2,c3,c4,c5,c6,c7][i](); np.savez(f'cell{i}.npz',c=c.c,a=c.a); print('cell',i,flush=True); os._exit(0)
cells=[]
for i in range(8):
    z=np.load(f'cell{i}.npz'); q=Cell(); q.c=z['c']; q.a=z['a']; cells.append(q)
W=np.zeros((2*S,4*S,3),np.float32); AA=np.zeros((2*S,4*S),np.float32)
for i,c in enumerate(cells):
    f,a=c.done(1. if i==7 else .8); y,x=(i//4)*S,(i%4)*S; W[y:y+S,x:x+S]=f; AA[y:y+S,x:x+S]=a
rgb=(np.sqrt(np.clip(W/4,0,1))*255).astype(np.uint8)
from PIL import Image
Image.fromarray(rgb[...,::-1]).save('out/leaf_c.webp',quality=78,method=6); Image.fromarray((AA*255).astype(np.uint8)).save('out/leaf_a.webp',quality=80,method=6)
pv=(rgb.astype(np.float32)*np.array([.6,1.25,.8])).clip(0,255); pv=pv*AA[...,None]+235*(1-AA[...,None]); cv2.imwrite('leafprev.jpg',pv.astype(np.uint8)); import os; print(os.path.getsize('out/leaf_c.webp')//1024,os.path.getsize('out/leaf_a.webp')//1024,'KB',[round(float((c.a>.5).mean()),2) for c in cells])
