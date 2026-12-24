# STEP J2: vyčistenie hrobov (chodníky, trávnik, koruny stromov, strechy) + ulozenie do cem_out.json
import sys,json,math,cv2,numpy as np
sys.path.insert(0,'.'); from geo_common import *
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
r=json.load(open('cem.json')); d=json.load(open('town_prev.json')); R=.1
PATH=unary_union([LineString(l).buffer(w) for l,w in[([(-403.5,389.5),(-352.5,436.5)],.95),([(-389.5,372),(-339,419.5)],.95),([(-356,362),(-318,397)],.95),([(-352.5,436.5),(-305,383),(-297,373)],1.05),([(-345,330),(-305,364),(-297,371)],1.5),([(-418,340),(-408.5,347.5)],1.6),([(-417,340),(-402,328),(-372,301)],1.1),([(-468,380),(-436,355)],1.9),([(-196,491),(-171,470)],.8)]])
BL=unary_union([Polygon([(b[11][i]/100,b[11][i+1]/100) for i in range(0,len(b[11]),2)]).buffer(.4) for b in d['b'] if -500<b[11][0]/100<430 and 270<b[11][1]/100<2100])
IN={'A':Polygon([(-485,363),(-467,383),(-450,402),(-388,465),(-307,410.5),(-218,526),(-183,511),(-125,466),(-196,380),(-210,378),(-243,397),(-257,389),(-283,372),(-388,282)]).buffer(-1.6),'B':Polygon([(246,2085),(332,2065),(420,2055),(419,2033),(372,2022),(258,2014)]).buffer(-1.4)}
out={}
for k in r:
    x0,y0,x1,y1=IN[k].bounds; x0-=6; y0-=6; x1+=6; y1+=6; im=ortho(x0,y0,x1,y1,R,20); f=im.astype(np.float32); vis=im.copy(); O=[]; REJ=[]; n=[0,0]
    for X,Y,a,w,_ in r[k]:
        u=(math.sin(a),math.cos(a)); v=(u[1],-u[0]); pts=[]; ring=[]
        for i in np.linspace(-.42,.42,7):
            for j in np.linspace(-.42,.42,5): pts.append((X+u[0]*2.1*i+v[0]*w*j,Y+u[1]*2.1*i+v[1]*w*j))
        px=np.array([[int((q[0]-x0)/R),int((y1-q[1])/R)] for q in pts]); c=f[np.clip(px[:,1],0,im.shape[0]-1),np.clip(px[:,0],0,im.shape[1]-1)]; m=np.median(c,0); L=m.mean(); g=(2*m[1]-m[0]-m[2])/(m.sum()+1); br=m[0]/(m[2]+1)
        cx,cy=int((X-x0)/R),int((y1-Y)/R); s=f[max(0,cy-45):cy+45,max(0,cx-45):cx+45].mean(2); lo=np.percentile(s,35); p=Point(X,Y); sun=L>104
        ok=IN[k].contains(p) and not PATH.contains(p) and not BL.contains(p) and g<.045 and ((sun and L>lo*1.22) or (not sun and br>1.14 and L>lo*1.18 and L>44 and g<.02))
        ok=bool(ok); n[int(ok)]+=1; b=[(int((X+u[0]*1.05*i+v[0]*w/2*j-x0)/R),int((y1-(Y+u[1]*1.05*i+v[1]*w/2*j))/R)) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]; cv2.polylines(vis,[np.array(b)],True,(0,255,255) if ok else (0,0,255),1,cv2.LINE_AA)
        G=[X,Y,a,w,round(float(L)),round(float(br),2)]
        if ok: O.append(G)
        elif IN[k].contains(p) and not PATH.contains(p) and not BL.contains(p) and g<.07: REJ.append(G)
    A0=np.array([o[:2] for o in O]); add=[]
    for q in REJ:
        dd=np.hypot(A0[:,0]-q[0],A0[:,1]-q[1]); 
        if (dd<4.2).sum()>=3 and dd.min()>.9: add.append(q)
    for q in add:
        if all(math.hypot(q[0]-o[0],q[1]-o[1])>.95 for o in O): O.append(q); X,Y,a,w=q[:4]; u=(math.sin(a),math.cos(a)); v=(u[1],-u[0]); b=[(int((X+u[0]*1.05*i+v[0]*w/2*j-x0)/R),int((y1-(Y+u[1]*1.05*i+v[1]*w/2*j))/R)) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]; cv2.polylines(vis,[np.array(b)],True,(0,255,0),1,cv2.LINE_AA)
    print('pridane',len(add)); out[k]=O; print(k,'ok',n[1],'von',n[0]); cv2.imwrite(f'./cem{k}.jpeg',cv2.resize(vis,None,fx=.5 if k=='A' else .8,fy=.5 if k=='A' else .8,interpolation=cv2.INTER_AREA),[1,88])
json.dump(out,open('cem_out.json','w'))
