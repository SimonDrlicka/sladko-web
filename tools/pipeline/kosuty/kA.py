# krok A: sieť ciest a spevnené plochy južne od y=-2800; staré hrany ostávajú, len sa rozdelia tam, kde sa na ne napája nová cesta
from k_common import *
import numpy as np,cv2
t0=time.time(); N,W,R,NT=union(); old=pickle.load(open(UP+'/A.pkl','rb')); T=json.load(open(TOWN)); names=list(T['names']); nid={}
for i,n in enumerate(names): nid.setdefault(n,i)
def ni(s):
    if s not in nid: nid[s]=len(names); names.append(s)
    return nid[s]
DRIV={'primary':(10.5,0),'primary_link':(5.6,0),'secondary':(8,1),'secondary_link':(5.5,1),'tertiary':(6.8,1),'tertiary_link':(5.5,1),'residential':(5.0,2),'living_street':(4.6,2),'unclassified':(5.2,2),'service':(4.0,3),'track':(2.8,4),'construction':(5,3)}
geom=lambda w:[N[i] for i in w['nodes'] if i in N]
hw=lambda w:w.get('tags',{}).get('highway')
# --- šírka a odtieň vozovky zo snímky (rovnako ako roadmeas.py)
RES=.3; x0,y0,x1,y1=VIL; im=ortho(x0,y0,x1,y1,RES,18).astype(np.float32); b,g,r=im[...,0],im[...,1],im[...,2]; L_=(r+g+b)/3; exg=(2*g-r-b)/(r+g+b+1)
def samp(A,x,y): u=np.clip(((x-x0)/RES-.5).round().astype(int),0,A.shape[1]-1); v=np.clip(((y1-y)/RES-.5).round().astype(int),0,A.shape[0]-1); return A[v,u]
meas={}
for wid,w in W.items():
    if hw(w) not in DRIV or hw(w)=='track': continue
    p=np.array(geom(w)); m=(p[:,0]>x0+15)&(p[:,0]<x1-15)&(p[:,1]>y0+15)&(p[:,1]<y1-15)
    if len(p)<2 or m.mean()<.5: continue
    p=p[m]; 
    if len(p)<2: continue
    seg=np.diff(p,axis=0); l=np.hypot(seg[:,0],seg[:,1])+1e-9; s=np.r_[0,np.cumsum(l)]
    if s[-1]<12: continue
    q=np.arange(4,s[-1]-3,2.5); k=np.clip(np.searchsorted(s,q)-1,0,len(l)-1); f=(q-s[k])/l[k]; PP=p[k]+seg[k]*f[:,None]; Tn=seg[k]/l[k][:,None]; Nn=np.stack([-Tn[:,1],Tn[:,0]],1); o=np.arange(-9,9.01,.3); XX=PP[:,0:1]+Nn[:,0:1]*o; YY=PP[:,1:2]+Nn[:,1:2]*o; LL=samp(L_,XX,YY); EE=samp(exg,XX,YY); c=len(o)//2; ws=[];tn=[]
    for i in range(len(q)):
        core=slice(c-3,c+4); lc=np.median(LL[i,core])
        if lc<85: continue
        ec=np.median(EE[i,core]); ok=(np.abs(LL[i]-lc)<30)&(EE[i]<ec+.04); a=c
        while a>0 and (ok[a-1] or (a>1 and ok[a-2])): a-=1
        b2=c
        while b2<len(o)-1 and (ok[b2+1] or (b2<len(o)-2 and ok[b2+2])): b2+=1
        ws.append((b2-a+1)*.3); tn.append(lc)
    if len(ws)>=4: meas[wid]=(float(np.percentile(ws,40)),0,float(np.median(tn)),len(ws),hw(w))
for h in('tertiary','residential','service'): v=[m for m in meas.values() if m[4]==h]; print(h,len(v),'sirka',np.percentile([m[0] for m in v],[10,50,90]).round(1),'jas',np.percentile([m[2] for m in v],[10,50,90]).round(0))
def width(w):
    t=w['tags']; h=t['highway']; d,_=DRIV[h]
    if h=='primary': return 9.5 if t.get('ref')=='62' else 8.0
    if t.get('service')=='driveway': d=3.4
    if t.get('service')=='parking_aisle': d=5.6
    m=meas.get(w['id'])
    if m and h!='track':
        lo,hi={'tertiary':(6.2,7.2),'residential':(4.2,6.0),'living_street':(3.8,5),'service':(3.2,6)}.get(h,(d*.85,d*1.2)); k=min(1,m[3]/12); d=d*(1-k)+min(hi,max(lo,m[0]))*k
    return round(d,2)
def tint(w): m=meas.get(w['id']); return m[2] if m else {'primary':128,'secondary':140,'tertiary':150}.get(hw(w),176)
OW={e[7]:e[4] for e in old['gedges']}; wd=lambda w:OW.get(w['id'],None) or width(w)
# --- graf
oldw=set(OW); ways=[w for w in W.values() if hw(w) in DRIV and w['tags'].get('area')!='yes']; use=collections.Counter()
for w in ways:
    for i in w['nodes']: use[i]+=1
    use[w['nodes'][0]]+=1; use[w['nodes'][-1]]+=1
key=lambda p:(round(p[0],2),round(p[1],2)); gn={key(p):i for i,p in enumerate(old['gnodes'])}; n0=len(old['gnodes']); nodes=[]; edges=[]; split={}
def gnode(p):
    k=key(p)
    if k not in gn: gn[k]=n0+len(nodes); nodes.append(p)
    return gn[k]
U={key(N[i]) for i,c in use.items() if c>1 and i in N}
for i,e in enumerate(old['gedges']):
    p=e[6]; c=[k for k in range(1,len(p)-1) if key(p[k]) in U and p[k][1]<-2300]
    if not c: continue
    q=[0,*c,len(p)-1]; split[i]=[(gnode(p[a]),gnode(p[b]),p[a:b+1]) for a,b in zip(q,q[1:])]
print('rozdelene stare hrany',{i:[(s[0],s[1],round(LineString(s[2]).length)) for s in v] for i,v in split.items()})
neww=[]
for w in ways:
    if w['id'] in oldw: continue
    L=LineString(geom(w)) if len(geom(w))>1 else None
    if L is None or not L.intersects(WB): continue
    neww.append(w); t=w['tags']; h=t['highway']; cls=DRIV[h][1]; W_=width(w); ow=1 if t.get('oneway') in('yes','1','true') or t.get('junction')=='roundabout' else (-1 if t.get('oneway')=='-1' else 0)
    fl=(1 if ow else 0)|(2 if t.get('junction')=='roundabout' else 0)|(4 if t.get('service') in('driveway','parking_aisle') else 0)|(8 if t.get('bridge') else 0)|(16 if h=='track' else 0)
    nm=t.get('name') or {'62':'Cesta I/62','75':'Cesta I/75'}.get(t.get('ref'),'')
    ns=[i for i in w['nodes'] if i in N]; s=0; parts=[]
    for k in range(1,len(ns)):
        if use[ns[k]]>1 or k==len(ns)-1: parts.append([N[i] for i in ns[s:k+1]]); s=k
    for p in parts:
        g=LineString(p)
        if not WO.contains(g):
            g=g.intersection(WO); g=max(lns(g),key=lambda q:q.length) if lns(g) else None
            if g is None: continue
        p=list(g.coords)
        if ow<0: p=p[::-1]
        if LineString(p).length<.3: continue
        edges.append((gnode(p[0]),gnode(p[-1]),cls,ni(nm),W_,fl,p,w['id'],float(t['maxspeed']) if str(t.get('maxspeed','')).isdigit() else (90 if cls==0 else 50)))
print('nove cesty',len(neww),'uzly',len(nodes),'hrany',len(edges),collections.Counter(e[2] for e in edges)); hi=[(w['id'],hw(w),w['tags'].get('ref',''),round(max(p[1] for p in geom(w)))) for w in neww if max(p[1] for p in geom(w))>-2800]; print('nad hranicou',hi)
# --- spevnené plochy z ciest starých aj nových, ktoré siahajú na juh
NB=box(X0,Y0-60,X1,-2560); S_=[w for w in ways if len(geom(w))>1 and LineString(geom(w)).intersects(NB)]
buf=lambda w,cap:LineString(geom(w)).buffer(wd(w)/2,cap_style=cap,join_style='round',quad_segs=4); closeR=lambda g,r:g.buffer(r,quad_segs=5).buffer(-r,quad_segs=5)
pri=[[],[],[],[]]; UNP=('ground','dirt','grass','gravel','unpaved','earth','compacted','fine_gravel')
for w in S_:
    h=hw(w); c=DRIV[h][1]
    if h in('track','construction') or (c==3 and w['tags'].get('surface','') in UNP): continue
    pri[c].append((buf(w,'flat' if c<3 else 'round'),tint(w),w))
allroads=closeR(unary_union([p for c in pri[:3] for p,_,_ in c]),3.2); serv=closeR(unary_union([p for p,_,_ in pri[3]]+[allroads]),1.6)
matof=lambda t:0 if t<146 else(1 if t<172 else 2); groups=[[],[],[]]
for c in(0,1,2):
    for p,t,w in pri[c]: groups[matof(t) if c else 0].append((c,p.buffer(.02)))
taken=Polygon(); surf=[]
for m,c in[(m,c) for c in(0,1,2) for m in(0,1,2)]:
    g=[p for cc,p in groups[m] if cc==c]
    if not g: continue
    u=unary_union(g); u=closeR(u,2.5) if c<2 else u; u=u.difference(taken); surf.append((m,u)); taken=unary_union([taken,u])
rest=allroads.difference(taken); surf.append((1,rest)); taken=unary_union([taken,rest]); park=[]
for w in W.values():
    t=w.get('tags',{})
    if t.get('amenity')=='parking' and w['nodes'][0]==w['nodes'][-1] and t.get('parking') not in('underground','street_side') and len(geom(w))>3:
        q=clean(Polygon(geom(w)))
        if q.intersects(NB): park.append((w,q))
sv=unary_union([serv]+[q for _,q in park]).difference(taken); surf.append((3,sv)); taken=unary_union([taken,sv]); print('plochy',[(m,round(q.area)) for m,q in surf],'parkoviska',[(w['id'],round(q.area),round(q.centroid.x),round(q.centroid.y)) for w,q in park])
FW={'footway':1.7,'cycleway':2.4,'path':1.1,'pedestrian':3,'steps':1.6}; fw=[];pth=[]
for w in W.values():
    t=w.get('tags',{}); h=t.get('highway'); q=geom(w)
    if h not in FW and not(h=='platform' and t.get('area')=='yes') or len(q)<2: continue
    if not LineString(q).intersects(NB): continue
    if t.get('area')=='yes' and len(q)>3: fw.append(clean(Polygon(q))); continue
    if t.get('footway')=='crossing' or h not in FW: continue
    s=t.get('surface',''); (pth if h=='path' or s in('ground','dirt','grass','earth','gravel') else fw).append(LineString(q).buffer(FW[h]/2,cap_style='square',quad_segs=3))
walk=closeR(unary_union(fw),.8).difference(taken); surf.append((4,walk)); t2=unary_union([taken,walk]); paths=unary_union(pth).difference(t2) if pth else Polygon(); surf.append((6,paths))
tracks=unary_union([LineString(geom(w)).buffer(1.5,cap_style='round') for w in S_ if hw(w) in('track','construction') or (hw(w)=='service' and w['tags'].get('surface','') in UNP)]).difference(t2).difference(paths); surf.append((5,tracks.intersection(NB)))
print('chodniky',round(walk.area),'cesticky',round(paths.area),'polne',round(tracks.area))
pickle.dump(dict(names=names,n0=n0,nodes=nodes,edges=edges,split=split,surf=surf,roads=allroads,paved=taken,walk=walk,park=[(w['id'],w['tags'],q) for w,q in park],paths=paths,tracks=tracks),open(P('A.pkl'),'wb')); print(round(time.time()-t0,1),'s')
