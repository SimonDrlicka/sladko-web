# STEP J3: na ktorom konci hrobu stojí pomník (tieň pomníka padá na sever) -> cem_fin.json
import sys,json,math,cv2,numpy as np
sys.path.insert(0,'.'); from geo_common import *
r=json.load(open('cem_out.json')); R=.1; SD=(-.16,.987); OUT=[]
def part(k,X,Y): return k+('1' if (X<-290 if k=='A' else X<300) else '2')
for k in r:
    xs=[g[0] for g in r[k]]; ys=[g[1] for g in r[k]]; x0,x1,y0,y1=min(xs)-8,max(xs)+8,min(ys)-8,max(ys)+8; L=ortho(x0,y0,x1,y1,R,20).astype(np.float32).mean(2)
    s=lambda x,y:L[int(np.clip((y1-y)/R,0,L.shape[0]-1)),int(np.clip((x-x0)/R,0,L.shape[1]-1))]; V={}
    for g in r[k]:
        X,Y,a,w=g[:4]; u=(math.sin(a),math.cos(a)); v=(u[1],-u[0]); D=[]
        for e in(1,-1):
            q=[]
            for t in(.35,.6,.85):
                for b in(-.3,0,.3): q.append(s(X+u[0]*e*1.05+SD[0]*t+v[0]*b*w,Y+u[1]*e*1.05+SD[1]*t+v[1]*b*w))
            D.append(float(np.mean(q)))
        V.setdefault(part(k,X,Y),[]).append((D[0]-D[1],a))
    for p,l in V.items():
        d=np.array([q[0] for q in l]); a=l[0][1]; print(p,len(l),'uhol',round(math.degrees(a)),'smer +u',(round(math.sin(a),2),round(math.cos(a),2)),'tmavsi +koniec u',round(float((d<0).mean()),2),'median',round(float(np.median(d)),1))
