# krok G: typy a strechy domov, reliéf pri vode, zabalenie do rovnakého tvaru ako town.json; uzly, hrany a domy majú už celkové poradie (staré + nové) -> galanta_1.json
from g_common import *
import shapely
from shapely import STRtree,clip_by_rect,contains_xy,distance,points
t0=time.time(); A=pickle.load(open(P('A.pkl'),'rb')); Bb=pickle.load(open(P('B.pkl'),'rb')); C=pickle.load(open(P('C.pkl'),'rb')); T=pickle.load(open(P('D.pkl'),'rb')); F=pickle.load(open(P('E.pkl'),'rb')); N,W,R,NT=union(); OLD=json.load(open(TOWN)); names=A['names']; nid={}
for i,n in enumerate(names): nid.setdefault(n,i)
def ni(s):
    if s not in nid: nid[s]=len(names); names.append(s)
    return nid[s]
nE,nB,nN=len(OLD['edges']),len(OLD['b']),len(OLD['nodes'])//2
iU=unary_union([clean(Polygon(l[3])) for l in Bb['luall'] if l[0] in('indus','retail') and len(l[3])>3]); shapely.prepare(iU)
TY={'garage':1,'garages':1,'shed':1,'cabin':1,'static_caravan':1,'apartments':2,'industrial':3,'warehouse':3,'greenhouse':3,'commercial':4,'office':4,'retail':4,'supermarket':4,'civic':4,'public':4,'hospital':4,'hotel':4,'train_station':4,'sports_hall':4,'church':5,'chapel':5,'kindergarten':4,'school':4,'townhall':4,'roof':8,'farm_auxiliary':3,'service':1,'transformer_tower':1,'grandstand':3,'house':0,'detached':0,'semidetached_house':0}
RSH={'flat':0,'gabled':1,'hipped':2,'mansard':1,'skillion':3,'half-hipped':2,'pyramidal':2,'round':0}
FIX=json.load(open(KOD+'/fix.json')); stats=collections.Counter(); RF=1.2; FAR=None
def roofcol(p):
    global FAR
    if FAR is None: FAR=Smp(1.2,16,960,60)
    q=p.buffer(-1.2); q=q if not q.is_empty else p; x0,y0,x1,y1=q.bounds; gx,gy=np.meshgrid(np.arange(x0,x1+.1,.8),np.arange(y0,y1+.1,.8)); m=contains_xy(q,gx,gy)
    if m.sum()<4: return None
    o=FAR(gx[m],gy[m])[:,::-1]; o=o[o.sum(1)>9]
    if len(o)<4: return None
    o=o[np.argsort(o.sum(1))][len(o)//3:]; return np.median(o,0)
for b in C:
    t=b['t']; p=b['p']; a=b['area']; ty=TY.get(t['building']); h=b.get('h') or 0; adr=t.get('addr:streetnumber') or t.get('addr:conscriptionnumber') or t.get('addr:housenumber'); lv=int(t['building:levels']) if t.get('building:levels','').isdigit() else 0
    if t.get('amenity') or t.get('shop') or t.get('office') or t.get('tourism') in('hotel','museum','attraction','guest_house') or t.get('historic')=='manor' or t.get('leisure') in('sports_centre','fitness_centre'): ty=4 if ty not in(5,8,2) else ty
    if ty is None: ty=1 if a<30 and not adr else 2 if lv>=4 and a>140 else 3 if(iU.contains(p.centroid) and not(adr and a<260)) or(a>450 and not adr) else 2 if(h>8.2 and a>260 and lv!=1 and lv!=2) else 0 if(adr or a>62) else 1
    fits=b.get('fits') or []; col=b['col'] if b['col'] is not None else roofcol(p); c=np.array(col if col is not None else [165,120,95.] if ty==0 else [170,175,172.],float); mx,mn=c.max(),c.min(); sat=(mx-mn)/(mx+1); L=c.mean(); warm=c[0]>c[2]*1.12; main=fits[0] if fits else(0,0,0); pit=max(main[0],main[1])
    if ty==1: rt=0 if(t['building'] in('garage','garages','service') or not warm or a<14) else(1 if pit>.25 else 3)
    elif ty==8: rt=0
    elif ty in(2,3,4) and((not warm and pit<.45) or lv>=5): rt=0
    elif ty==0 and not warm and L>135 and pit<.38: rt=0
    elif pit<.12 and not warm and sat<.12: rt=0
    else: rt=2 if main[1]>main[0]+.015 else 1
    if ty==5: rt=1
    if t.get('roof:shape') in RSH: rt=RSH[t['roof:shape']]
    g=c*np.array([1.17,1.05,.95]); m=g.mean(); sf=1.45 if warm else 1.0; g=np.clip(m+(g-m)*sf,18,250)*(.93 if warm else .96); mat=(4 if(sat>.26 and warm and L>118) else 5) if rt in(1,2) and warm else(9 if rt==0 and ty!=3 else(7 if L>150 else(8 if ty==3 or rt==0 else 5)))
    if rt==3 and not warm: mat=7
    st=1
    if ty==0: st=2 if h>=4.9 else 1
    elif ty==2: st=int(np.clip(round((max(h,5.8)-.6)/2.9),2,8))
    elif ty==4: st=int(np.clip(round((h+.6)/3.4),1,4)) if h else 1
    if lv: st=lv
    if ty==3 and not lv: st=1
    if ty==0 and rt==0 and a>300: ty=4; st=max(1,lv or int(np.clip(round((h+.6)/3.4),1,3)))
    f=FIX.get(str(b['id']),{}); ty=f.get('ty',ty); st=f.get('st',st); rt=f.get('rt',rt); mat=f.get('mat',mat); b['w']=f.get('w',b['w']); g=np.array(f['rgb'],float) if 'rgb' in f else g; b.update(ty=ty,rt=rt,mat=mat,rgb=g,st=st,pit=pit,h2=f.get('h',h if not(lv>=4) else 0)); stats[(ty,rt)]+=1
print('typy/strechy',sorted(stats.items()),'podlazia',sorted(collections.Counter(b['st'] for b in C).items()))
adrN=[(N[n['id']],n['tags']) for n in NT if 'addr:housenumber' in n['tags']]; at=STRtree([Point(q[0]) for q in adrN])
# pomenované budovy, na ktoré sa hra odvoláva (skutočné mestské stavby; firmy a obchody dostanú vymyslené mená až v hre)
NAM={'Neogotický kaštieľ':'Neogotický kaštieľ','Južná veža':'Južná veža kaštieľa','Renesančný kaštieľ':'Renesančný kaštieľ','Kostol sv. Štefana kráľa':'Kostol sv. Štefana kráľa','Vlastivedné múzeum Galanta':'Vlastivedné múzeum','Kaštieľ Hody':'Kaštieľ Hody','Mestské kultúrne stredisko':'Mestské kultúrne stredisko','Galantská knižnica':'Galantská knižnica','Kostol Svätej rodiny':'Kostol Svätej rodiny','Kaplnka sv. Anny':'Kaplnka sv. Anny','Kaplnka Panny Márie':'Kaplnka Panny Márie','Zemianska kúria':'Zemianska kúria','Kaštieľ Nebojsa':'Kaštieľ Nebojsa','Obchodný dom Mladosť':'Obchodný dom Mladosť','OD Univerzál':'Obchodný dom Univerzál'}
BO=[]; NS=0
for b in C:
    t=b['t']; p=b['p']; tt=t if t.get('addr:housenumber') else next((adrN[j][1] for j in at.query(p.buffer(1)) if p.buffer(1).contains(Point(adrN[j][0]))),t); hn=tt.get('addr:streetnumber') or(tt.get('addr:housenumber','').split('/')[-1]) or tt.get('addr:conscriptionnumber') or ''; stn=tt.get('addr:street',''); si=ni(stn) if stn else 0
    if hn and not si and b['c'][1]<1350 and b['nmroad']: si=b['nmroad']
    NS+=1 if si else 0; rgb=b['rgb']; col=(int(rgb[0])<<16)|(int(rgb[1])<<8)|int(rgb[2]); pw=''.join(map(str,b['pw'])); nm=NAM.get(t.get('name',''),''); b['hn']=hn
    BO.append([b['ty'],b['st'],cm(b['h2'] or 0),b['rt'],b['mat'],col,b['f'],hn,si,ni(nm) if nm else 0,cm(min(b['rd'],99)),ring(list(p.exterior.coords)[:-1]),int(pw[::-1] or '0',2) if len(pw)<30 else 0,[[cm(v) if k in(0,1,4,5) else round(v,4) for k,v in enumerate(w)] for w in(b['w'] or [])],b['id'],[ring(list(x.coords)[:-1]) for x in p.interiors]])
print('s cislom',sum(1 for b in BO if b[7]),'s ulicou',NS)
# plochy po blokoch
CELL=[(cx,cy) for cx in range(X0//CH,X1//CH) for cy in range(Y0//CH,Y1//CH) if INW(cx,cy)]; CS=set(CELL); SF=[]
for m,g in list(Bb['surf'])+[(8,Bb['ballast'])]:
    g=g.simplify(.04 if m!=5 else .25)
    for p in polysof(g):
        x0,y0,x1,y1=p.bounds
        for cx in range(math.floor(x0/CH),math.floor(x1/CH)+1):
            for cy in range(math.floor(y0/CH),math.floor(y1/CH)+1):
                if(cx,cy) not in CS: continue
                for z in polysof(clean(clip_by_rect(p,cx*CH,cy*CH,(cx+1)*CH,(cy+1)*CH))): SF.append([m,cx,cy,ring(list(z.exterior.coords)[:-1]),*[ring(list(k.coords)[:-1]) for k in z.interiors if Polygon(k).area>.05]])
pav=unary_union([g for m,g in Bb['surf'] if m in(0,1,2,3)]).simplify(.05); wk=unary_union([g for m,g in Bb['surf'] if m in(4,7)]); bd=pav.boundary.intersection(WB); shapely.prepare(pav); PK=[q for _,_,q in A['park']]
kz=unary_union([wk.buffer(1.1)]+[g.buffer(.5) for g in PK]); mg=lambda g:lns(linemerge(lns(g))) if len(lns(g))>1 else lns(g); kerb=mg(bd.intersection(kz)); verge=mg(bd.difference(kz)); rr=lambda l:ring(l.simplify(.05).coords)
def left(l):
    c=list(l.coords); k=min(len(c)//2,len(c)-2); a,b=c[k],c[k+1]; d=math.dist(a,b) or 1; return 1 if pav.contains(Point((a[0]+b[0])/2-(b[1]-a[1])/d*.15,(a[1]+b[1])/2+(b[0]-a[0])/d*.15)) else 0
# stromy: kukurica a plodiny preč, ihriská a voda bez stromov, hustý porast ako les
fld=unary_union([clean(Polygon(l[3])) for l in Bb['luall'] if l[0]=='field' and len(l[3])>3]).buffer(-3); RD=unary_union([LineString(e[6]) for e in A['edges'] if e[2]<=2]+[LineString([(e[7][k]/100,e[7][k+1]/100) for k in range(0,len(e[7]),2)]) for e in OLD['edges'] if e[2]<=2 and max(e[7][::2])>330000]); n0=len(T); T=T[T[:,7]<=.86]; dr=distance(RD,points(T[:,0],T[:,1])); inF=contains_xy(fld,T[:,0],T[:,1]); deep=contains_xy(fld.buffer(-6),T[:,0],T[:,1]); rows=unary_union([LineString(l[3]).buffer(9) for l in Bb['luall'] if l[0]=='treerow' and len(l[3])>1]); T=T[~(((inF&(dr>14)&((T[:,5]<.10)|(T[:,4]>=90)|(T[:,2]>3.6)))|deep)&~contains_xy(rows,T[:,0],T[:,1]))]
bl=unary_union([clean(Polygon(l[3])).buffer(-1) for l in Bb['luall'] if l[0] in('pitch','track','pool') and len(l[3])>3]+[q.buffer(.5) for q,_,_ in Bb['wat']]); T=T[~contains_xy(bl,T[:,0],T[:,1])]
wood=unary_union([clean(Polygon(l[3])) for l in Bb['luall'] if l[0] in('forest','scrub') and len(l[3])>3]); w=contains_xy(wood,T[:,0],T[:,1])&(T[:,2]>1.4)&(distance(RD,points(T[:,0],T[:,1]))>5); T[w,7]=.5; T[w,6]=np.minimum(T[w,6],1.06)
# mimo mesta a dediny stačí menej: kríky na medziach sa preriedia
town=unary_union([clean(Polygon(l[3])) for l in Bb['luall'] if l[0] in('resid','indus','park','cemetery','retail') and len(l[3])>3]).buffer(40); it=contains_xy(town,T[:,0],T[:,1]); rnd=np.random.RandomState(7); T=T[it|(rnd.rand(len(T))<np.where(T[:,2]>2.6,.8,.45))]; print('stromy',n0,'->',len(T),'v meste',int(contains_xy(town,T[:,0],T[:,1]).sum()),'lesne',int((T[:,7]==.5).sum()))
trees=[k for t in T for k in(int(round(t[0]*10)),int(round(t[1]*10)),int(t[2]*10),int(min(t[3],24)*10),int(np.clip(t[4],0,255)),int(np.clip(t[5]*500+50,0,255)),int(np.clip(t[6]*100,0,255)),int(np.clip(t[7]*100,0,255)))]
# reliéf: brehy tokov a jazier, priekopy, mostovky (nádrže čističky sú betónové, tie stavia hra)
ZW=WB.buffer(30); lakes=unary_union([q for q,k,_ in Bb['wat'] if k!='wastewater']); big=unary_union([Bb['river'],lakes]).intersection(ZW).buffer(0).simplify(.5); dit=clean(unary_union(polysof(Bb['ditch'],0)).intersection(ZW)).simplify(.4).difference(big.buffer(4)); BB,BD=3.6,1.7
bank=big.buffer(BB,join_style=1,quad_segs=2).simplify(.4); dbank=dit.buffer(1.8,quad_segs=2).simplify(.3).difference(bank); BR=unary_union([LineString([N[i] for i in w['nodes'] if i in N]).buffer(1.4 if w['tags']['highway'] in('path','footway','cycleway') else 2.4) for w in W.values() if w.get('tags',{}).get('bridge') and w['tags'].get('highway') in('path','footway','cycleway','track','steps') and len([1 for i in w['nodes'] if i in N])>1]); road=unary_union([g for m,g in Bb['surf'] if m<=4 or m==7]+[BR]).intersection(WB); gnd=[];slope=[];deck=[];wat=[]; RG=lambda r:[int(round(v*100)) for p in list(r.coords)[:-1] for v in p]; pl=lambda g:polysof(g,.4); parts=pl(unary_union([bank,dbank])); tr=STRtree(parts)
for cx,cy in CELL:
    b=box(cx*CH,cy*CH,(cx+1)*CH,(cy+1)*CH)
    if not any(parts[i].intersects(b) for i in tr.query(b)): continue
    b2=b.buffer(12); lb,ld,lw,lq=[g.intersection(b2) for g in(bank,dbank,big,dit)]; g=b.difference(lb).difference(ld); gnd.append([cx,cy]+[[RG(p.exterior)]+[RG(h) for h in p.interiors if Polygon(h).area>.5] for p in pl(g)])
    def add(area,inner,depth,wid):
        for p in pl(area.difference(inner).intersection(b)):
            p=p.segmentize(12); rs=[p.exterior]+[h for h in p.interiors if Polygon(h).area>.3]; hs=[[int(round(100*depth*(1-min(1,Point(q).distance(inner)/wid)))) for q in list(r.coords)[:-1]] for r in rs]; slope.append([cx,cy]+[[RG(r),h] for r,h in zip(rs,hs)])
    if not lb.is_empty: add(lb,lw,-BD,BB)
    if not ld.is_empty: add(ld,lq,-.8,1.8)
    for k,g2 in((0,lw),(1,lq)):
        for p in pl(g2.intersection(b)): wat.append([cx,cy,k]+[RG(r) for r in [p.exterior]+list(p.interiors)])
    for p in pl(road.intersection(b).intersection(unary_union([lb.buffer(.6),ld.buffer(.6)]))):
        if p.area>3: deck.append([cx,cy]+[RG(r) for r in [p.exterior,*p.interiors]])
print('blokov',len(CELL),'s vodou',len(gnd),'svahy',len(slope),'mostovky',len(deck),'plochy',len(SF))
g=lambda i:i+nB
West=box(3400,-9e3,9e3,9e3); PL=[(k,list(q.coords)) for k,c in Bb['plines'] for q in lns(LineString(c).intersection(West))]
D=dict(v=1,old=[nN,nE,nB,len(OLD['names'])],bounds=[[3400,-3000,9200,1400],[4800,1400,7400,4000]],names=names[len(OLD['names']):],nodes=[k for p in A['nodes'] for k in(cm(p[0]),cm(p[1]))],edges=[[e[0],e[1],e[2],e[3],cm(e[4]),e[5],int(e[8]),ring(LineString(e[6]).simplify(.05).coords)] for e in A['edges']],split={i:[[s[0],s[1],ring(LineString(s[2]).simplify(.05).coords)] for s in v] for i,v in A['split'].items()},
 refs=[[k,*v] for k,v in A['refs'].items()],surf=SF,kerb=[[left(l),*rr(l)] for l in kerb],verge=[[left(l),*rr(l)] for l in verge],marks=[[m[0],cm(m[1]),cm(m[2]),cm(m[3]),*ring(m[4])] for m in Bb['marks']],cross=[[cm(c[0]),cm(c[1]),c[2],c[3],cm(c[4]),c[5],c[6]] for c in Bb['cross']],signs=[[s[0],cm(s[1]),cm(s[2]),s[3],s[4],cm(s[5]),s[6]] for s in Bb['signs']],sem=[[cm(v) for v in s] for s in Bb['sem']],b=BO,trees=trees,
 fences=[[g(f[0]),f[2],*ring(f[1])] for f in F['fences']],side=[[g(f[0]),*ring(f[1])] for f in F['side']],gates=[[cm(q[0]),cm(q[1]),cm(q[2]),cm(q[3]),g(q[4]),*q[5:]] for q in F['gates']],hedges=[],poles=[[p[0] if p[0][1:].isdigit() is False else '',p[1],[[cm(q[0]),cm(q[1]),q[2],q[3]] for q in p[2]]] for p in F['poles']],
 rails=[[r[0],r[1],r[2],*ring(r[3].simplify(.04).coords)] for r in Bb['rails']],railmain=[ring(LineString(l).simplify(.03).coords) for l in Bb['railmain']],plat=[ring(list(q.simplify(.1).exterior.coords)[:-1]) for _,q in Bb['platf']],lc=[[cm(p[0]),cm(p[1])] for p in Bb['lc']],
 lu=[[l[0],l[1],'',ring(LineString(l[3]).simplify(.5).coords)[:-2] if len(l[3])>3 else ring(l[3])]+[ring(i) for i in l[4]] for l in Bb['lu']],walls=[['fence' if w[0] in('retaining_wall','guard_rail') else 'wall' if w[0]=='city_wall' else w[0],w[1],*ring(w[3])] for w in Bb['walls']],bus=[[cm(b[0][0]),cm(b[0][1]),b[1],b[2]] for b in Bb['bus']],opoles=[[cm(p[0][0]),cm(p[0][1]),0 if p[1]=='pole' else 1] for p in Bb['pole']],plines=[[0 if k=='minor_line' else 1,*ring(c)] for k,c in PL],park=[[abs(int(i)),t.get('surface',''),*[ring(list(q.exterior.coords)[:-1]) for q in polysof(q0)][:1]] for i,t,q0 in A['park'] if polysof(q0)],
 basin=[[abs(i),*ring(list(q.simplify(.1).exterior.coords)[:-1])] for q,k,i in Bb['wat'] if k=='wastewater'],gnd=gnd,slope=slope,deck=deck,wat=wat,hard=[],graves=[])
pickle.dump(C,open(P('C2.pkl'),'wb')); s=json.dumps(D,ensure_ascii=False,separators=(',',':')); open(P('galanta_1.json'),'w').write(s); print({k:len(json.dumps(v,ensure_ascii=False,separators=(',',':')))//1024 for k,v in D.items()},len(s)//1024,'KB',round(time.time()-t0,1),'s')
