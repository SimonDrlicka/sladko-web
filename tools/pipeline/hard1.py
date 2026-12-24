# klasifikátor spevnených plôch: učí sa na cestách (áno) a na tráve, poliach a korunách (nie)
import json,math,sys,cv2,numpy as np
from geo_common import *
TJ='../src/assets/data/town.json'
d=json.load(open(TJ)); res=.5
def feats(im):
    f=im.astype(np.float32)+1; out=[]
    for s in(.9,2.5):
        g=cv2.GaussianBlur(f,(0,0),s); S=g.sum(2); out+= [S/3,(2*g[...,1]-g[...,0]-g[...,2])/S,(g[...,2]-g[...,0])/S]
    y=f.mean(2); m=cv2.GaussianBlur(y,(0,0),2.2); v=np.sqrt(np.maximum(0,cv2.GaussianBlur(y*y,(0,0),2.2)-m*m)); out+=[v,v/(m+8)]
    m=cv2.GaussianBlur(y,(0,0),7); out+=[y-m,m]
    return np.stack(out,-1).astype(np.float32)
def masks(x0,y0,x1,y1,H,W):
    F=lambda x,y:((x-x0)/res*16,(y1-y)/res*16); ring=lambda a:np.array([F(a[k]/100,a[k+1]/100) for k in range(0,len(a)-1,2)],np.int32); z=lambda:np.zeros((H,W),np.uint8)
    inb=lambda a:not(max(a[0::2])/100<x0-5 or min(a[0::2])/100>x1+5 or max(a[1::2])/100<y0-5 or min(a[1::2])/100>y1+5)
    B=z(); R=z(); G=z()
    for b in d['b']:
        if len(b[11])>=6 and inb(b[11]): cv2.fillPoly(B,[ring(b[11])],255,cv2.LINE_AA,4)
    for s in d['surf']:
        if inb(s[3]): cv2.fillPoly(R,[ring(s[3])]+[ring(h) for h in s[4:]],255,cv2.LINE_AA,4)
    for l in d['lu']:
        if l[0] in('field','meadow','forest','grass','pitch','scrub','cemetery','park','orchard') and len(l[3])>=8 and inb(l[3]): cv2.fillPoly(G,[ring(l[3])],255,cv2.LINE_AA,4)
    return B,R,G
def prob(f):
    q=np.load('hard.npz'); x=np.clip((f.reshape(-1,f.shape[-1])-q['mu'])/q['sd'],-5,5)
    for i in range(3): x=x@q[f'w{i}']+q[f'b{i}']; x=np.maximum(x,0) if i<2 else x
    return (1/(1+np.exp(-x[:,0]))).reshape(f.shape[:2]).astype(np.float32)
if __name__=='__main__':
    X=[];Y=[]; rnd=np.random.RandomState(3)
    for bx in [(-1100,-700,-500,-100),(-500,-300,100,300),(100,-150,700,450),(-500,300,100,900),(-1200,-500,-700,0),(-200,-800,300,-300),(-2300,-1500,-1700,-900),(300,300,1000,800)]:
        im=ortho(*bx,res,18); H,W=im.shape[:2]; f=feats(im); B,R,G=masks(*bx,H,W); bd=cv2.dilate(B,np.ones((9,9),np.uint8)); ok=(im.sum(2)>0)&(bd<20)
        # cesty: vnútro bez korún a tmavých tieňov
        ex=f[...,4]; pos=(cv2.erode(R,np.ones((5,5),np.uint8))>200)&ok&(ex<.075)&(f[...,3]>52); neg=(cv2.dilate(R,np.ones((9,9),np.uint8))<20)&ok&(G>200)
        neg2=(cv2.dilate(R,np.ones((9,9),np.uint8))<20)&ok&(ex>.10)
        for m,y,n in((pos,1,9000),(neg,0,9000),(neg2,0,5000)):
            q=np.flatnonzero(m.ravel()); q=rnd.choice(q,min(n,len(q)),False); X.append(f.reshape(-1,f.shape[-1])[q]); Y.append(np.full(len(q),y,np.int32))
        print(bx,pos.sum(),neg.sum(),neg2.sum())
    X=np.concatenate(X); Y=np.concatenate(Y); p=rnd.permutation(len(X)); X=X[p]; Y=Y[p].astype(np.float32); n=int(len(X)*.85); mu,sd=X.mean(0),X.std(0); Z=np.clip((X-mu)/sd,-5,5)
    D=[Z.shape[1],40,20,1]; Wt=[rnd.randn(a,b)*math.sqrt(2/a) for a,b in zip(D,D[1:])]; Bi=[np.zeros(b) for b in D[1:]]; M=[np.zeros_like(w) for w in Wt+Bi]; V=[np.zeros_like(w) for w in Wt+Bi]; T=0
    def fwd(x):
        h=[x]
        for i,(w,b) in enumerate(zip(Wt,Bi)): x=x@w+b; x=np.maximum(x,0) if i<2 else x; h.append(x)
        return h
    for ep in range(14):
        q=rnd.permutation(n)
        for k in range(0,n,512):
            i=q[k:k+512]; h=fwd(Z[i]); pr=1/(1+np.exp(-h[-1][:,0])); e=((pr-Y[i])/len(i))[:,None]; gW=[0]*3; gB=[0]*3
            for j in(2,1,0): gW[j]=h[j].T@e; gB[j]=e.sum(0); e=(e@Wt[j].T)*(h[j]>0)
            T+=1; lr=.004*(.75**ep)
            for a,g in enumerate(gW+gB):
                w=(Wt+Bi)[a]; M[a]=.9*M[a]+.1*g; V[a]=.999*V[a]+.001*g*g; w-=lr*M[a]/(1-.9**T)/(np.sqrt(V[a]/(1-.999**T))+1e-8)
        pr=fwd(Z[n:])[-1][:,0]>0; print(ep,'presnost',round((pr==(Y[n:]>.5)).mean(),4))
    np.savez('hard.npz',mu=mu,sd=sd,**{f'w{i}':w for i,w in enumerate(Wt)},**{f'b{i}':b for i,b in enumerate(Bi)})
