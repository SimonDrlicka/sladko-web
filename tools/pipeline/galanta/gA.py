# krok A: sieť ciest a spevnené plochy; cesty, ktoré už stará mapa má (presahy cez hranicu), sa druhýkrát nepridávajú, len sa rozdelia v nových križovatkách
from g_common import *
from shapely import STRtree
from shapely.ops import substring
from scipy.spatial import cKDTree
t0=time.time(); N,W,R,NT=union(); T=stara(); names=list(T['names']); nid={}
for i,n in enumerate(names): nid.setdefault(n,i)
def ni(s):
    s=PREMENUJ.get(s,s)
    if s not in nid: nid[s]=len(names); names.append(s)
    return nid[s]
DRIV={'motorway':(11.4,0),'motorway_link':(5.8,0),'primary':(10.5,0),'primary_link':(5.6,0),'secondary':(8,1),'secondary_link':(5.5,1),'tertiary':(6.8,1),'tertiary_link':(5.5,1),'residential':(5.6,2),'living_street':(5,2),'unclassified':(5.4,2),'service':(4.0,3),'track':(2.8,4),'construction':(5,3)}
geom=lambda w:[N[i] for i in w['nodes'] if i in N]; hw=lambda w:w.get('tags',{}).get('highway')
ways=[w for w in W.values() if hw(w) in DRIV and w['tags'].get('area')!='yes' and len(geom(w))>1 and w['tags'].get('tunnel') not in('yes',) and w['id'] not in VYNECHAJ and LineString(geom(w)).intersects(WO)]
# --- šírka a odtieň vozovky zo snímky
sm=Smp(.3); meas={}
def measure(w):
    p=np.array(geom(w)); seg=np.diff(p,axis=0); l=np.hypot(seg[:,0],seg[:,1])+1e-9; s=np.r_[0,np.cumsum(l)]
    if s[-1]<12: return
    q=np.arange(4,s[-1]-3,2.5)[:160]; k=np.clip(np.searchsorted(s,q)-1,0,len(l)-1); f=(q-s[k])/l[k]; PP=p[k]+seg[k]*f[:,None]; Tn=seg[k]/l[k][:,None]; Nn=np.stack([-Tn[:,1],Tn[:,0]],1); o=np.arange(-9,9.01,.3); v=sm(PP[:,0:1]+Nn[:,0:1]*o,PP[:,1:2]+Nn[:,1:2]*o); LL=v.mean(2); EE=(2*v[...,1]-v[...,2]-v[...,0])/(v.sum(2)+1); c=len(o)//2; ws=[];tn=[]
    for i in range(len(q)):
        core=slice(c-3,c+4); lc=np.median(LL[i,core])
        if lc<85: continue
        ec=np.median(EE[i,core]); ok=(np.abs(LL[i]-lc)<30)&(EE[i]<ec+.04); a=c
        while a>0 and (ok[a-1] or (a>1 and ok[a-2])): a-=1
        b=c
        while b<len(o)-1 and (ok[b+1] or (b<len(o)-2 and ok[b+2])): b+=1
        ws.append((b-a+1)*.3); tn.append(lc)
    if len(ws)>=4: meas[w['id']]=(float(np.percentile(ws,40)),float(np.median(tn)),len(ws))
for w in sorted(ways,key=lambda w:(geom(w)[0][0]//240,geom(w)[0][1])):
    if hw(w)!='track' and DET.contains(Point(geom(w)[len(geom(w))//2])): measure(w)
for h in('motorway','motorway_link','primary','secondary','tertiary','residential','service'):
    v=[meas[w['id']] for w in ways if hw(w)==h and w['id'] in meas]
    if v: print(h,len(v),'sirka',np.percentile([m[0] for m in v],[10,50,90]).round(1),'jas',np.percentile([m[1] for m in v],[10,50,90]).round(0))
def width(w):
    t=w['tags']; h=t['highway']; d,_=DRIV[h]
    s=SIRKA(t,meas.get(w['id']))
    if s: return s
    if h=='primary': return 7.5 if t.get('oneway')=='yes' or t.get('junction') else 8.0
    if h=='secondary' and int(t.get('lanes','2') if t.get('lanes','2').isdigit() else 2)>=3: return 10.5
    if t.get('service')=='driveway': d=3.4
    if t.get('service')=='parking_aisle': d=5.6
    if t.get('oneway')=='yes' and h in('residential','living_street'): d=4.4
    m=meas.get(w['id'])
    if m and h!='track':
        lo,hi={'secondary':(7,9.2),'tertiary':(6.2,7.6),'residential':(4.4,6.6),'living_street':(3.8,5.4),'service':(3.2,6)}.get(h,(d*.85,d*1.2)); k=min(1,m[2]/12); d=d*(1-k)+min(hi,max(lo,m[0]))*k
    return round(d,2)
def tint(w): m=meas.get(w['id']); return m[1] if m else {'primary':128,'secondary':134,'tertiary':140}.get(hw(w),160)
# --- graf: staré uzly a hrany z mapy mesta
ON=np.array(T['nodes'],float).reshape(-1,2)/100; kd=cKDTree(ON); OE=[(i,LineString(np.array(e[7],float).reshape(-1,2)/100),e) for i,e in enumerate(T['edges']) if OKRAJ(e[7])]; ot=STRtree([o[1] for o in OE]); print('stare hrany na okraji',[(o[0],round(o[1].length)) for o in OE])
use=collections.Counter()
for w in ways:
    for i in w['nodes']: use[i]+=1
    use[w['nodes'][0]]+=1; use[w['nodes'][-1]]+=1
n0=len(ON); nodes=[]; edges=[]; gn={}; cutat=collections.defaultdict(list); key=lambda p:(cm(p[0]),cm(p[1]))
def gnode(p):
    k=key(p)
    if k in gn: return gn[k]
    d,i=kd.query(p)
    if d<.5: gn[k]=int(i); return gn[k]
    gn[k]=n0+len(nodes); nodes.append((round(p[0],2),round(p[1],2)))
    for j in ot.query(Point(p).buffer(.6)):
        if OE[j][1].distance(Point(p))<.6: s=OE[j][1].project(Point(p)); cutat[OE[j][0]].append((s,gn[k])); break
    return gn[k]
def prekryta(L):
    q=[L.interpolate(L.length*f) for f in(.05,.3,.5,.7,.95)]; b=None
    for j in ot.query(L.buffer(1)):
        if all(OE[j][1].distance(x)<.7 for x in q): b=OE[j]
    return b
def zvysok(g): # kde sa stará hrana končí uprostred novej cesty, tam sa cesta rozdelí; prekrytý kus sa potom vynechá
    c=[]
    for j in ot.query(g.buffer(1)) if ODREZ else []:
        L=OE[j][1]; k=min(2,L.length/2)
        for q,v in((L.coords[0],k),(L.coords[-1],L.length-k)):
            if g.distance(Point(q))<.3 and g.distance(L.interpolate(v))<.3: c.append(round(g.project(Point(q)),2))
    c=sorted({s for s in c if .5<s<g.length-.5}); return [substring(g,a,b) for a,b in zip([0,*c],[*c,g.length])] if c else [g]
newids=set(); OW={}; todo=[]
for w in ways:
    L=LineString(geom(w)); t=w['tags']; h=t['highway']
    if not L.intersects(WB): continue
    cls=DRIV[h][1]; W_=width(w); ow=1 if t.get('oneway') in('yes','1','true') or t.get('junction')=='roundabout' else(-1 if t.get('oneway')=='-1' else 0)
    fl=(1 if ow else 0)|(2 if t.get('junction')=='roundabout' else 0)|(4 if t.get('service') in('driveway','parking_aisle') else 0)|(8 if t.get('bridge') else 0)|(16 if h=='track' else 0)|(32 if h=='motorway' else 64 if h=='motorway_link' else 0)
    nm='' if t.get('name') in BEZ_MENA else t.get('name') or CESTY.get(t.get('ref'),''); ns=[i for i in w['nodes'] if i in N]; s=0; parts=[]
    for k in range(1,len(ns)):
        if use[ns[k]]>1 or k==len(ns)-1: parts.append([N[i] for i in ns[s:k+1]]); s=k
    for p in parts:
        g0=LineString(p)
        if g0.length<.3: continue
        for g in zvysok(g0):
            o=prekryta(g)
            if o: OW[w['id']]=o[2][4]/100; continue
            if not WO.contains(g):
                if not g.intersects(WB): continue
                g=g.intersection(WO); g=max(lns(g),key=lambda q:q.length) if lns(g) else None
                if g is None: continue
            q=list(g.coords); q=q[::-1] if ow<0 else q; todo.append((q,cls,nm,W_,fl,w,t))
for p,cls,nm,W_,fl,w,t in todo:
    newids.add(w['id']); edges.append((gnode(p[0]),gnode(p[-1]),cls,ni(nm),W_,fl,p,w['id'],float(t['maxspeed']) if str(t.get('maxspeed','')).isdigit() else(90 if cls==0 else 50)))
split={}
for i,L,e in OE:
    c=sorted((s,n) for s,n in cutat.get(i,[]) if 1<s<L.length-1)
    if not c: continue
    q=[(0,e[0]),*c,(L.length,e[1])]; split[i]=[(a[1],b[1],list(substring(L,a[0],b[0]).coords)) for a,b in zip(q,q[1:])]
print('nove hrany',len(edges),'uzly',len(nodes),collections.Counter(e[2] for e in edges),'km',round(sum(LineString(e[6]).length for e in edges)/1000,1),'rozdelene stare',{i:[(s[0],s[1],round(LineString(s[2]).length)) for s in v] for i,v in split.items()},'prekryte cesty',len(OW))
# súvislosť: koľko nových hrán je spojených so starou sieťou
par=list(range(n0+len(nodes)))
def find(a):
    while par[a]!=a: par[a]=par[par[a]]; a=par[a]
    return a
for i,e in enumerate(T['edges']):
    for s in split.get(i,[(e[0],e[1],0)]): par[find(s[0])]=find(s[1])
for e in edges: par[find(e[0])]=find(e[1])
main=find(T['edges'][0][0]); print('nespojene hrany',[(e[7],e[2],names[e[3]],round(e[6][0][0]),round(e[6][0][1])) for e in edges if find(e[0])!=main and e[2]<=2])
# --- spevnené plochy
wd=lambda w:OW.get(w['id']) or width(w); S_=[w for w in ways if LineString(geom(w)).intersects(WB)]
buf=lambda w,cap:LineString(geom(w)).buffer(wd(w)/2,cap_style=cap,join_style='round',quad_segs=4); closeR=lambda g,r:g.buffer(r,quad_segs=5).buffer(-r,quad_segs=5)
pri=[[],[],[],[]]; UNP=('ground','dirt','grass','gravel','unpaved','earth','compacted','fine_gravel')
for w in S_:
    h=hw(w); c=DRIV[h][1]
    if h in('track','construction') or(c==3 and w['tags'].get('surface','') in UNP): continue
    pri[c].append((buf(w,'flat' if c<3 else 'round'),tint(w),w))
allroads=closeR(unary_union([p for c in pri[:3] for p,_,_ in c]),3.2); serv=closeR(unary_union([p for p,_,_ in pri[3]]+[allroads]),1.6)
matof=lambda t:0 if t<146 else(1 if t<172 else 2); groups=[[],[],[]]
for c in(0,1,2):
    for p,t,w in pri[c]: groups[(0 if w['tags'].get('surface')!='concrete' else 2) if c==0 else 2 if w['tags'].get('surface') in('concrete','concrete:plates') else 7 if False else min(1,matof(t))].append((c,p.buffer(.02)))
taken=Polygon(); surf=[]
for m,c in[(m,c) for c in(0,1,2) for m in(0,1,2)]:
    g=[p for cc,p in groups[m] if cc==c]
    if not g: continue
    u=unary_union(g); u=closeR(u,2.5) if c<2 else u; u=u.difference(taken); surf.append((m,u)); taken=unary_union([taken,u])
rest=allroads.difference(taken); surf.append((1,rest)); taken=unary_union([taken,rest]); park=[]
def rings(r,role):
    ls=[LineString(geom(W[m['ref']])) for m in r['members'] if m['type']=='way' and(m['role'] or 'outer')==role and m['ref'] in W and len(geom(W[m['ref']]))>1]
    if not ls: return []
    g=linemerge(ls) if len(ls)>1 else ls[0]; return [list(x.coords) for x in getattr(g,'geoms',[g]) if x.is_ring]
AREA=[(w['id'],w.get('tags',{}),clean(Polygon(geom(w)))) for w in W.values() if w.get('tags') and w['nodes'][0]==w['nodes'][-1] and len(geom(w))>3]+[(-r['id'],r['tags'],clean(Polygon(o,[i for i in rings(r,'inner') if Polygon(o).contains(Point(i[0]))]))) for r in R if r.get('tags',{}).get('type')=='multipolygon' for o in rings(r,'outer')]
for i,t,q in AREA:
    if t.get('amenity')=='parking' and t.get('parking') not in('underground','street_side','multi-storey') and 'building' not in t and q.intersects(WB): park.append((i,t,q))
sv=unary_union([serv]+[q for _,t,q in park if t.get('surface','') not in UNP]).difference(taken); surf.append((3,sv)); taken=unary_union([taken,sv]); print('plochy',[(m,round(q.area)) for m,q in surf],'parkoviska',len(park),round(sum(q.area for _,_,q in park)))
FW={'footway':1.8,'cycleway':2.4,'path':1.3,'pedestrian':4,'steps':1.8,'corridor':1.6}; fw=[];pth=[];zam=[]; PAV=('paving_stones','sett','cobblestone','bricks','unhewn_cobblestone')
for w in W.values():
    t=w.get('tags',{}); h=t.get('highway'); q=geom(w)
    if h not in FW or len(q)<2 or not LineString(q).intersects(WB) or t.get('indoor')=='yes' or t.get('area')=='yes': continue
    if t.get('footway')=='crossing' or t.get('cycleway')=='crossing' or t.get('path')=='crossing': continue
    s=t.get('surface',''); b=LineString(q).buffer((float(t['width']) if t.get('width','').replace('.','',1).isdigit() else FW[h])/2,cap_style='square',quad_segs=3); (pth if(h=='path' and s not in('asphalt','paved','concrete',*PAV)) or s in UNP else zam if h=='pedestrian' and s in PAV else fw).append(b)
for i,t,q in AREA:
    if not q.intersects(WB) or 'building' in t: continue
    if t.get('highway') in('pedestrian','footway','platform') or t.get('area:highway') or t.get('place')=='square' and 'surface' in t: (zam if t.get('surface') in PAV or(t.get('highway')=='pedestrian' and not t.get('surface')) else pth if t.get('surface') in UNP else fw).append(q)
zm=closeR(unary_union(zam),.8).difference(taken); surf.append((7,zm)); taken2=unary_union([taken,zm]); walk=closeR(unary_union(fw),.8).difference(taken2); surf.append((4,walk)); t2=unary_union([taken2,walk]); paths=unary_union(pth).difference(t2) if pth else Polygon(); surf.append((6,paths))
unpk=[q for _,t,q in park if t.get('surface','') in UNP]; tracks=unary_union([LineString(geom(w)).buffer(SIR_STAVBA/2 if hw(w)=='construction' else 1.5,cap_style='round') for w in S_ if hw(w) in('track','construction') or(hw(w)=='service' and w['tags'].get('surface','') in UNP)]+unpk).difference(t2).difference(paths); surf.append((5,tracks.intersection(WB)))
print('zamkova dlazba',round(zm.area),'chodniky',round(walk.area),'cesticky',round(paths.area),'polne',round(tracks.area))
refs=collections.defaultdict(list)
for i,e in enumerate(edges):
    r=W[e[7]]['tags'].get('ref')
    if r and e[2]<=1 and r.isdigit() and len(r)!=2: refs[('III/' if len(r)==4 else 'II/')+r].append(i)
print('cisla ciest',{k:len(v) for k,v in refs.items()},'mena ulic',len({e[3] for e in edges}))
pickle.dump(dict(names=names,n0=n0,nodes=nodes,edges=edges,split=split,surf=[(m,clean(g.intersection(WB))) for m,g in surf],roads=allroads,paved=taken,walk=walk,park=park,paths=paths,tracks=tracks,refs=dict(refs),oldw=OW,newids=newids),open(P('A.pkl'),'wb')); print(round(time.time()-t0,1),'s')
