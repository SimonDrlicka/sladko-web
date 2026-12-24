# výška domu z dĺžky tieňa: 75. percentil vzoriek pozdĺž strán otočených k tieňu (H = 0.65 * dĺžka)
import sys,json,pickle; sys.path.insert(0,'.')
from geo_common import *
import cv2
d=json.load(open('../src/assets/data/town.json')); SD=np.array([-.16,.987])
def meas(b,z=19):
    p=np.array(b[11],float).reshape(-1,2)/100; x0,y0=p.min(0)-3; x1,y1=p.max(0)+[3,22]; x0-=5; res=.15; im=ortho(x0,y0,x1,y1,res,z).astype(float); 
    if (im.sum(2)==0).mean()>.15: return None
    im=cv2.GaussianBlur(im,(0,0),1.0); h,w=im.shape[:2]; n=len(p); area=sum(p[i][0]*p[(i+1)%n][1]-p[(i+1)%n][0]*p[i][1] for i in range(n)); out=[]
    for i in range(n):
        a,c=p[i],p[(i+1)%n]; v=c-a; l=np.hypot(*v)
        if l<2: continue
        nn=np.array([v[1],-v[0]])/l*(1 if area>0 else -1)
        if nn@SD<.35: continue
        for s in np.arange(.8,l-.6,.6):
            q=a+v*s/l; t=np.arange(.3,20,.15); P=q+np.outer(t,SD); u=((P[:,0]-x0)/res).astype(int); r=((y1-P[:,1])/res).astype(int); ok=(u>=0)&(u<w)&(r>=0)&(r<h); V=im[r[ok],u[ok]]; L=V.mean(1); br=(V[:,0]+4)/(V[:,2]+4); dark=(br>1.22)&(L<105)
            k0=next((k for k in range(0,20) if dark[k:k+3].all()),None)
            if k0 is None: continue
            k=k0; miss=0
            while k<len(L) and miss<4: miss=0 if dark[k] else miss+1; k+=1
            out.append((k-miss)*.15+.3)
    return out
if __name__=='__main__':
    H={}
    for i,b in enumerate(d['b']):
        if b[0] in (0,2,4):
            s=meas(b,19) or meas(b,18)
            if s and len(s)>=4: H[i]=(float(np.percentile(s,50))*.65,float(np.percentile(s,75))*.65,len(s))
    pickle.dump(H,open('shad.pkl','wb')); 
    for nm,f in (('kocky st1',lambda b:b[0]==0 and b[3]==0 and b[1]==1),('kocky st2',lambda b:b[0]==0 and b[3]==0 and b[1]==2),('sikme st1',lambda b:b[0]==0 and b[3]>0 and b[1]==1),('sikme st2',lambda b:b[0]==0 and b[3]>0 and b[1]==2),('panel 3',lambda b:b[0]==2 and b[1]==3),('panel 5+',lambda b:b[0]==2 and b[1]>=5)):
        v=[H[i] for i,b in enumerate(d['b']) if i in H and f(b)]; v and print(nm,len(v),'p50:',np.percentile([a[0] for a in v],[10,25,50,75,90]).round(1),'p75:',np.percentile([a[1] for a in v],[10,25,50,75,90]).round(1))
