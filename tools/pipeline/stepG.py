# STEP G: classify roofs, pack everything to town.json
from geo_common import *
import pickle, numpy as np, json, gzip, colorsys
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import unary_union
from shapely import STRtree, clip_by_rect
import shapely
A=pickle.load(open('A.pkl','rb')); Bb=pickle.load(open('B.pkl','rb')); C=pickle.load(open('C.pkl','rb')); T=pickle.load(open('D.pkl','rb')); F=pickle.load(open('E.pkl','rb')); E=A['gedges']
N,W,R,NT=osm(); CH=200; X0,Y0,X1,Y1=-4000,-2800,3400,2800
cm=lambda v:int(round(v*100)); ring=lambda c:[k for p in c for k in(cm(p[0]),cm(p[1]))]
REG=[(-1750,-1150,1150,950),(1900,50,2750,950),(-750,1700,800,2600),(-3850,750,-2950,1750)]; RES=.3
IM=[ortho(*r,RES,18).astype(np.float32) for r in REG]
def smp(x,y):
    for r,im in zip(REG,IM):
        if r[0]<=x.min() and x.max()<r[2] and r[1]<=y.min() and y.max()<r[3]:
            return im[((r[3]-y)/RES).astype(int).clip(0,im.shape[0]-1),((x-r[0])/RES).astype(int).clip(0,im.shape[1]-1)]
    return None
az,el=math.radians(170.8),math.radians(34); S=np.array([math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)])
def rooffit(w):
    cx,cy,ux,uy,L,Wd=w
    if Wd<3: return 0,0,0
    a=np.arange(-L/2+.7,L/2-.6,.35); b=np.arange(-Wd/2+.7,Wd/2-.6,.35)
    if len(a)<4 or len(b)<4: return 0,0,0
    aa,bb=np.meshgrid(a,b); X=cx+ux*aa-uy*bb; Y=cy+uy*aa+ux*bb; v=smp(X,Y)
    if v is None: return 0,0,0
    l=v.mean(2); pt=math.radians(36); nu=np.array([ux,uy]); nv=np.array([-uy,ux])
    def sh(n2): n=np.array([n2[0]*math.sin(pt),n2[1]*math.sin(pt),math.cos(pt)]); return max(.0,float(n@S))
    sv=np.where(bb>0,sh(nv),sh(-nv)); de=L/2-np.abs(aa); dv=Wd/2-np.abs(bb); hip=np.where(de<dv,np.where(aa>0,sh(nu),sh(-nu)),sv)
    lo,hi=np.percentile(l,[4,96]); q=np.clip(l,lo,hi).ravel()
    c=lambda m:0 if m.std()<1e-3 or q.std()<1e-3 else float(np.corrcoef(q,m.ravel())[0,1])
    return c(sv),c(hip),float(q.std()/q.mean())
indus=[Polygon(l[3]) for l in Bb['lu'] if l[0] in('indus','retail') and len(l[3])>3]; indus=[p if p.is_valid else p.buffer(0) for p in indus]; iU=unary_union(indus)
names=list(A['names']); nid={n:i for i,n in enumerate(names)}
def ni(s):
    if s not in nid: nid[s]=len(names); names.append(s)
    return nid[s]
TY={'garage':1,'shed':1,'apartments':2,'industrial':3,'commercial':4,'office':4,'retail':4,'church':5,'kindergarten':4,'school':4,'townhall':4,'train_station':4,'roof':8,'farm_auxiliary':3,'service':1,'grandstand':3,'house':0,'detached':0,'semidetached_house':0}
stats=collections.Counter(); BO=[]
addrN=[(N[n['id']],n['tags']) for n in NT if 'addr:housenumber' in n['tags']]
for i,b in enumerate(C):
    t=b['t']; p=b['p']; a=b['area']; ty=TY.get(t['building'],None); h=b.get('h') or 0; adr=t.get('addr:housenumber')
    if t.get('amenity') in('school','clinic','bank','funeral_hall') or t.get('tourism')=='hotel' or t.get('shop'): ty=4
    if ty is None:
        if a<30 and not adr: ty=1
        elif iU.contains(p.centroid) and not adr: ty=3
        elif a>450 and not adr: ty=3
        elif h>8.2 and a>260: ty=2
        else: ty=0 if (adr or a>62) else 1
    w=b['w'] or []; fits=[rooffit(x) for x in w]
    col=b['col']; c=col if col is not None else np.array([165,120,95.]) if ty==0 else np.array([170,175,172.])
    c=np.array(c,float); mx,mn=c.max(),c.min(); sat=(mx-mn)/(mx+1); L=c.mean(); warm=c[0]>c[2]*1.12
    main=fits[0] if fits else (0,0,0); pit=max(main[0],main[1])
    if ty in(1,): rt=0 if (t['building']=='garage' or not warm or a<14) else (1 if pit>.25 else 3)
    elif ty==8: rt=0
    elif ty in(2,3,4) and not warm and pit<.45: rt=0
    elif ty==0 and not warm and L>135 and pit<.38: rt=0
    elif pit<.12 and not warm and sat<.12: rt=0
    else: rt=2 if main[1]>main[0]+.015 else 1
    if ty==5: rt=1
    # colour grade
    g=c*np.array([1.17,1.05,.95]); m=g.mean(); sf=1.45 if warm else 1.0; g=np.clip(m+(g-m)*sf,18,250)*(.93 if warm else .96)
    mat=(4 if (sat>.26 and warm and L>118) else 5) if rt in(1,2) and warm else (9 if rt==0 and ty!=3 else (7 if L>150 else (8 if ty==3 or rt==0 else 5)))
    if rt==3 and not warm: mat=7
    st=1
    if ty==0: st=2 if h>=4.9 else 1
    elif ty==2: st=int(np.clip(round((max(h,8.5)-.6)/2.9),3,6)); 
    elif ty==4: st=int(np.clip(round((h+.6)/3.4),1,4)) if h else 1
    if t.get('building:levels','').isdigit(): st=int(t['building:levels'])
    b.update(ty=ty,rt=rt,mat=mat,rgb=g,st=st); stats[(ty,rt)]+=1
# unify attached apartments
tr=STRtree([b['p'] for b in C])
for i,b in enumerate(C):
    if b['ty'] in(2,1):
        q=[j for j in tr.query(b['p'].buffer(.6)) if C[j]['ty']==b['ty']]
        if len(q)>1:
            if b['ty']==2: s=max(C[j]['st'] for j in q); [C[j].update(st=s,rt=0 if any(C[k]['rt']==0 for k in q) else C[j]['rt']) for j in q]
hood=0
for i,b in enumerate(C):
    t=b['t']; p=b['p']; ext=list(p.exterior.coords)[:-1]
    hn=t.get('addr:housenumber',''); s=t.get('addr:street') or t.get('addr:place') or ''
    if not hn:
        for q,tt in addrN:
            if p.buffer(1).contains(Point(q)): hn=tt['addr:housenumber']; s=tt.get('addr:street',''); break
    rgb=b['rgb']; col=(int(rgb[0])<<16)|(int(rgb[1])<<8)|int(rgb[2]); pw=''.join(map(str,b['pw']))
    BO.append([b['ty'],b['st'],cm(b['h'] or 0),b['rt'],b['mat'],col,b['f'],hn,ni(s) if s else 0,ni(t.get('name','')) if t.get('name') else 0,cm(min(b['rd'],99)),ring(ext),int(pw[::-1] or '0',2) if len(pw)<30 else 0,[[cm(v) if k in(0,1,4,5) else round(v,4) for k,v in enumerate(w)] for w in (b['w'] or [])],b['id'],[ring(list(x.coords)[:-1]) for x in p.interiors]])
print('types/roofs',sorted(stats.items()))
# ---- chunked surfaces
def polysof(g): return [p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>.05]
SF=[]
layers=[(m,g) for m,g in Bb['surf']]+[(8,Bb['ballast'])]
for m,g in layers:
    g=g.simplify(.04) if m not in(5,) else g.simplify(.25)
    for p in polysof(g):
        x0,y0,x1,y1=p.bounds
        for cx in range(int(x0//CH),int(x1//CH)+1):
            for cy in range(int(y0//CH),int(y1//CH)+1):
                if not(X0<=cx*CH<X1 and Y0<=cy*CH<Y1): continue
                q=clip_by_rect(p,cx*CH,cy*CH,(cx+1)*CH,(cy+1)*CH) if (x1-x0>CH or y1-y0>CH or int(x0//CH)!=int(x1//CH) or int(y0//CH)!=int(y1//CH)) else p
                if not q.is_valid: q=q.buffer(0)
                for z in polysof(q): SF.append([m,cx,cy,ring(list(z.exterior.coords)[:-1]),*[ring(list(k.coords)[:-1]) for k in z.interiors if Polygon(k).area>.05]])
print('surf polys',len(SF),'verts',sum(sum(len(r) for r in s[3:])//2 for s in SF))
# ---- road edges -> kerb / verge
pav=unary_union([g for m,g in Bb['surf'] if m in(0,1,2,3)]).simplify(.05); wk=unary_union([g for m,g in Bb['surf'] if m in(4,7)]); bd=pav.boundary
kz=unary_union([wk.buffer(1.1),box(-260,-70,480,480).intersection(unary_union([LineString(e[6]).buffer(7) for e in E if e[2]==1])),unary_union([LineString(e[6]).buffer(6) for e in E if A['names'][e[3]]=='Košútska']),unary_union([g.buffer(.5) for _,_,g in A['park']])])
def lns(g): return [l for l in getattr(g,'geoms',[g]) if l.geom_type=='LineString' and l.length>.8]
from shapely.ops import linemerge
def merge(g): 
    l=lns(g); return lns(linemerge(l)) if len(l)>1 else l
kerb=merge(bd.intersection(kz)); verge=merge(bd.difference(kz).intersection(box(X0,Y0,X1,Y1)))
print('kerb',round(sum(l.length for l in kerb)),'verge',round(sum(l.length for l in verge)))
rr=lambda l:ring(l.simplify(.05).coords)
# orientation: is paved on the left?
def left(l):
    c=list(l.coords); k=len(c)//2; k=min(k,len(c)-2); a,b=c[k],c[k+1]; d=math.dist(a,b) or 1; mx,my=(a[0]+b[0])/2,(a[1]+b[1])/2; return 1 if pavp.contains(Point(mx-(b[1]-a[1])/d*.15,my+(b[0]-a[0])/d*.15)) else 0
pavp=pav; shapely.prepare(pavp)
out=dict(v=1,origin=[lat0,lon0],chunk=CH,bounds=[X0,Y0,X1,Y1],names=names,
 nodes=[k for p in A['gnodes'] for k in(cm(p[0]),cm(p[1]))],
 edges=[[e[0],e[1],e[2],e[3],cm(e[4]),e[5],int(e[8]),ring(LineString(e[6]).simplify(.05).coords)] for e in E],
 surf=SF, kerb=[[left(l),*rr(l)] for l in kerb], verge=[[left(l),*rr(l)] for l in verge],
 marks=[[m[0],cm(m[1]),cm(m[2]),cm(m[3]),*ring(m[4])] for m in Bb['marks']], cross=[[cm(c[0]),cm(c[1]),c[2],c[3],cm(c[4]),c[5],c[6]] for c in Bb['cross']],
 signs=[[s[0],cm(s[1]),cm(s[2]),s[3],s[4],cm(s[5]),s[6]] for s in Bb['signs']],
 b=BO,
 trees=[k for t in T for k in(int(round(t[0]*10)),int(round(t[1]*10)),int(t[2]*10),int(min(t[3],24)*10),int(np.clip(t[4],0,255)),int(np.clip(t[5]*500+50,0,255)),int(np.clip(t[6]*100,0,255)),int(np.clip(t[7]*100,0,255)))],
 fences=[[f[0],f[2],*ring(f[1])] for f in F['fences']], side=[[f[0],*ring(f[1])] for f in F['side']], gates=[[cm(g[0]),cm(g[1]),cm(g[2]),cm(g[3]),g[4],g[5],g[6],g[7]] for g in F['gates']],
 hedges=[[cm(h[1]),*ring(h[0])] for h in F['hed']], poles=[[p[0],p[1],[[cm(q[0]),cm(q[1]),q[2],q[3]] for q in p[2]]] for p in F['poles']],
 rails=[[r[0],r[2],r[1],*ring(r[3].simplify(.04).coords)] for r in Bb['rails']], railmain=[ring(l.simplify(.03).coords) for l in Bb['rail_main']], plat=[ring(l.coords) for l in Bb['platlines']], lc=[[cm(p[0]),cm(p[1])] for p in Bb['lc']],
 water=[[k,ring(list(p.exterior.coords)[:-1]),*[ring(list(h.coords)[:-1]) for h in p.interiors]] for k,g in((0,unary_union([Bb['river'],Bb['lakes']]).intersection(box(X0,Y0,X1,Y1)).simplify(.3)),(1,Bb['ditch'].intersection(box(X0,Y0,X1,Y1)).simplify(.2))) for p in polysof(g)],
 dykes=[ring(l.simplify(.4).coords) for d in Bb['dyke'] for l in lns(d)],
 lu=[[l[0],l[1],l[2],ring(LineString(l[3]).simplify(.5).coords)[:-2] if len(l[3])>3 else ring(l[3])]+[ring(i) for i in l[4]] for l in Bb['lu']],
 walls=[[w[0],w[1],*ring(w[3])] for w in Bb['walls']], bus=[[cm(b[0][0]),cm(b[0][1]),b[1],b[2]] for b in Bb['bus']],
 opoles=[[cm(p[0][0]),cm(p[0][1]),0 if p[1]=='pole' else 1] for p in Bb['pole'] if X0<p[0][0]<X1 and Y0<p[0][1]<Y1], plines=[[0 if k=='minor_line' else 1,*ring(LineString(g).intersection(box(X0,Y0,X1,Y1)).coords)] for k,g in Bb['plines'] if LineString(g).intersection(box(X0,Y0,X1,Y1)).geom_type=='LineString' and not LineString(g).intersection(box(X0,Y0,X1,Y1)).is_empty],
 park=[[int(p[0]),p[1].get('surface',''),*[ring(list(q.exterior.coords)[:-1]) for q in polysof(p[2])][:1]] for p in A['park']])
s=json.dumps(out,ensure_ascii=False,separators=(',',':')); open('out/town.json','w').write(s); z=gzip.compress(s.encode(),9); open('out/town.json.gz','wb').write(z)
print('json',len(s)//1024,'KB gz',len(z)//1024,'KB'); print({k:len(json.dumps(v,ensure_ascii=False))//1024 for k,v in out.items()})
