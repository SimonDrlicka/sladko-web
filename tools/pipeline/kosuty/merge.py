# pripojenie Košút k mape mesta: staré uzly, hrany a domy si nechajú poradie (misie a uložené hry na ne odkazujú), nové idú na koniec
from k_common import *
import shapely
from shapely import STRtree,clip_by_rect,contains_xy
import numpy as np
t0=time.time(); d=json.load(open(TOWN)); K=pickle.load(open(P('K.pkl'),'rb')); A=pickle.load(open(P('A.pkl'),'rb')); B=pickle.load(open(P('B.pkl'),'rb')); C=pickle.load(open(P('C2.pkl'),'rb')); OA=pickle.load(open(UP+'/A.pkl','rb')); YB=-280000
HIDE={'Farma Fauna s.r.o.'}
n0=len(d['names']); d['names']+=K['names'][n0:]; assert len(d['nodes'])//2==940
d['nodes']+=K['nodes']
for i,v in K['split'].items():
    o=d['edges'][i]; a,b=v; assert o[0]==a[0] and o[1]==b[1]
    d['edges'][i]=[a[0],a[1],*o[2:7],a[2]]; d['edges'].append([b[0],b[1],*o[2:7],b[2]])
d['edges']+=K['edges']; assert max(max(e[0],e[1]) for e in d['edges'])<len(d['nodes'])//2
# plochy: celý juh + kúsky nových ciest nad starou hranicou
PG=lambda r,h=():clean(Polygon([(r[i]/100,r[i+1]/100) for i in range(0,len(r)-1,2)],[[(q[i]/100,q[i+1]/100) for i in range(0,len(q)-1,2)] for q in h]))
top=box(X0,Y1,X1,-2500); os=unary_union([PG(s[3]) for s in d['surf'] if s[2] in(-14,-13) and s[0]!=8]); own=unary_union([LineString(e[6]).buffer(e[4]/2,cap_style='flat') for e in A['edges'] if e[7] in(173622049,332725658)]).intersection(top)
extra=[]
for m,g in B['surf']:
    for p in polysof(g.intersection(top).intersection(own.buffer(.3)).difference(os.buffer(.02)),.6):
        x0,y0,x1,y1=p.bounds
        for cx in range(math.floor(x0/CH),math.floor(x1/CH)+1):
            for cy in range(math.floor(y0/CH),math.floor(y1/CH)+1):
                for z in polysof(clean(clip_by_rect(p,cx*CH,cy*CH,(cx+1)*CH,(cy+1)*CH)),.4): extra.append([m,cx,cy,ring(list(z.exterior.coords)[:-1])])
print('male kusy ciest nad hranicou',len(extra)); d['surf']+=K['surf']+extra
for k in('kerb','verge','marks','cross','signs','opoles'): d[k]+=K[k]
d['walls']+=K['walls']; d['bus']+=K['bus']; d['poles']+=K['poles']; d['lu']+=[[l[0],l[1],'' if l[2] in HIDE else l[2],*l[3:]] for l in K['lu']]
d['park']+=[[int(p[0]),p[1].get('surface',''),*[ring(list(q.exterior.coords)[:-1]) for q in polysof(p[2])][:1]] for p in A['park']]
d['plines']=[p for p in d['plines'] if min(p[2::2])>YB+1]+K['plines']
# domy podľa čísla v OSM
ids={b[14]:i for i,b in enumerate(d['b'])}; at={}; ow=0
for b in K['b']:
    if b[14] in ids: i=ids[b[14]]; d['b'][i]=b; ow+=1
    else: i=len(d['b']); d['b'].append(b); ids[b[14]]=i
    at[b[14]]=i
redo={at[b[14]] for b in K['b']}
# verejné budovy nemajú automatický plot
PUB={'Kostol sv. Floriána','Kaplnka sv. Jána evanjelistu','Kultúrny dom','Obecný úrad Košúty','DHZO Košúty','Hostinec Topi','Limesa','PSG Stavebniny','Kaštieľ Košúty','Základná Škola','Dom smútku','Kúria Ábrahámffyovcov','Kúria rodu Fekete','Mauzóleum rodu Kiss','Mauzóleum rodu Fekete','Nábytok NARESP'}; pub={b['id'] for b in C if b['t'].get('name') in PUB}|{308100525,288760490,288760491,308099950}
print('verejne',len(pub))
d['fences']=[f for f in d['fences'] if f[0] not in redo]+[[at[f[0]],*f[1:]] for f in K['fences'] if f[0] not in pub]
d['side']=[f for f in d['side'] if f[0] not in redo]+[[at[f[0]],*f[1:]] for f in K['side'] if f[0] not in pub]
d['gates']=[g for g in d['gates'] if g[4] not in redo]+[[*g[:4],at[g[4]],*g[5:]] for g in K['gates'] if g[4] not in pub]
# stromy
V=VIL; T=np.array(d['trees']).reshape(-1,8); x,y=T[:,0]/10,T[:,1]/10; T=T[~((y<-2800)|((y<-2600)&(x>V[0])&(x<V[2])))]; N=np.array(K['trees']).reshape(-1,8); x,y=N[:,0]/10,N[:,1]/10; N=N[(y<-2800)|((x>V[0])&(x<V[2]))]
d['trees']=[int(v) for v in np.concatenate([T,N]).reshape(-1)]; print('stromy',len(T),'+',len(N))
# reliéf: brehy riek, priekopy, hrádze, mostovky
W=box(X0,Y0-30,X1,Y1+30); big=unary_union([B['river'],B['lakes']]).intersection(W).buffer(0).simplify(.5); dit=clean(unary_union(polysof(B['ditch'],0)).intersection(W)).simplify(.4).difference(big.buffer(4)); BB,BD=3.6,1.7
bank=big.buffer(BB,join_style=1,quad_segs=2).simplify(.4); dbank=dit.buffer(1.8,quad_segs=2).simplify(.3).difference(bank); ED=[(LineString(e[6]),e[4]) for e in A['edges']]+[(LineString(e[6]),e[4]) for e in OA['gedges'] if min(q[1] for q in e[6])<-2790]
dyl=unary_union([p if hasattr(p,'geom_type') else LineString(p) for p in B['dyke']]).intersection(W) if B['dyke'] else Polygon()
near=[l.buffer(w/2+7) for l,w in ED if not dyl.is_empty and l.distance(dyl)<20]; nr=unary_union(near+[c['p'].buffer(4) for c in C if not dyl.is_empty and c['p'].distance(dyl)<14]); HD=2.1
crest=dyl.buffer(1.4,cap_style=2).difference(nr).difference(bank.buffer(5)); crest=unary_union([p for p in polysof(crest) if p.area>30]).simplify(.3); toe=crest.buffer(5.2,quad_segs=2).difference(bank).difference(unary_union(near)).simplify(.4)
road=unary_union([g for m,g in B['surf'] if m<=4]).intersection(W); gnd=[];slope=[];deck=[];wat=[]; R=lambda r:[int(round(v*100)) for p in list(r.coords)[:-1] for v in p]; pl=lambda g:polysof(g,.4); parts=pl(unary_union([bank,dbank,toe])); tr=STRtree(parts)
print('hradza',round(crest.area),'breh',round(bank.area))
for cx in range(X0//CH,X1//CH):
    for cy in range(Y0//CH,Y1//CH):
        b=box(cx*CH,cy*CH,(cx+1)*CH,(cy+1)*CH)
        if not any(parts[i].intersects(b) for i in tr.query(b)): continue
        b2=b.buffer(12); lb,ld,lt,lw,lq,lc=[g.intersection(b2) for g in(bank,dbank,toe,big,dit,crest)]
        g=b.difference(lb).difference(ld).difference(lt); gnd.append([cx,cy]+[[R(p.exterior)]+[R(h) for h in p.interiors if Polygon(h).area>.5] for p in pl(g)])
        def add(area,inner,depth,wid):
            for p in pl(area.difference(inner).intersection(b)):
                p=p.segmentize(12); rs=[p.exterior]+[h for h in p.interiors if Polygon(h).area>.3]; hs=[[int(round(100*depth*(1-min(1,Point(q).distance(inner)/wid)))) for q in list(r.coords)[:-1]] for r in rs]; slope.append([cx,cy]+[[R(r),h] for r,h in zip(rs,hs)])
        if not lb.is_empty: add(lb,lw,-BD,BB)
        if not ld.is_empty: add(ld,lq,-.8,1.8)
        if not lt.is_empty:
            add(lt,lc,HD,5.2)
            for p in pl(lc.intersection(b)): slope.append([cx,cy]+[[R(r),[int(HD*100)]*(len(r.coords)-1)] for r in [p.exterior]+list(p.interiors)])
        for k,g2 in((0,lw),(1,lq)):
            for p in pl(g2.intersection(b)): wat.append([cx,cy,k]+[R(r) for r in [p.exterior]+list(p.interiors)])
        for p in pl(road.intersection(b).intersection(unary_union([lb.buffer(.6),ld.buffer(.6)]))):
            if p.area>3: deck.append([cx,cy]+[R(r) for r in [p.exterior,*p.interiors]])
d['gnd']+=gnd; d['slope']+=slope; d['deck']+=deck; d['wat']+=wat; print('blokov s brehom',len(gnd),'svahy',len(slope),'mostovky',len(deck),'voda',len(wat))
d['bounds']=[X0,Y0,X1,2800]
OUT=P('town_new.json'); s=json.dumps(d,ensure_ascii=False,separators=(',',':')); open(OUT,'w').write(s); print('prepisane domy',ow,'spolu',len(d['b']),'hrany',len(d['edges']),'uzly',len(d['nodes'])//2,len(s)//1024,'KB',round(time.time()-t0,1),'s')
