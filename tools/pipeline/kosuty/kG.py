# krok G: typy a strechy domov, balenie do formátu town.json (len nové územie) -> K.pkl
from k_common import *
import numpy as np,cv2,shapely
from shapely import STRtree,clip_by_rect,contains_xy,distance,points
t0=time.time(); A=pickle.load(open(P('A.pkl'),'rb')); Bb=pickle.load(open(P('B.pkl'),'rb')); C=pickle.load(open(P('C.pkl'),'rb')); T=pickle.load(open(P('D.pkl'),'rb')); F=pickle.load(open(P('E.pkl'),'rb')); N,W,R,NT=union(); OG=pickle.load(open(UP+'/A.pkl','rb'))['gedges']; OLD=json.load(open(TOWN)); names=A['names']; nid={}
for i,n in enumerate(names): nid.setdefault(n,i)
def ni(s):
    if s not in nid: nid[s]=len(names); names.append(s)
    return nid[s]
RES=.3; IM=ortho(*VIL,RES,18).astype(np.float32)
def smp(x,y):
    r=VIL
    if r[0]<=x.min() and x.max()<r[2] and r[1]<=y.min() and y.max()<r[3]: return IM[((r[3]-y)/RES).astype(int).clip(0,IM.shape[0]-1),((x-r[0])/RES).astype(int).clip(0,IM.shape[1]-1)]
az,el=math.radians(170.8),math.radians(34); S=np.array([math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)])
def rooffit(w):
    cx,cy,ux,uy,L,Wd=w
    if Wd<3: return 0,0,0
    a=np.arange(-L/2+.7,L/2-.6,.35); b=np.arange(-Wd/2+.7,Wd/2-.6,.35)
    if len(a)<4 or len(b)<4: return 0,0,0
    aa,bb=np.meshgrid(a,b); v=smp(cx+ux*aa-uy*bb,cy+uy*aa+ux*bb)
    if v is None: return 0,0,0
    l=v.mean(2); pt=math.radians(36); nu=np.array([ux,uy]); nv=np.array([-uy,ux])
    def sh(n2): n=np.array([n2[0]*math.sin(pt),n2[1]*math.sin(pt),math.cos(pt)]); return max(.0,float(n@S))
    sv=np.where(bb>0,sh(nv),sh(-nv)); de=L/2-np.abs(aa); dv=Wd/2-np.abs(bb); hip=np.where(de<dv,np.where(aa>0,sh(nu),sh(-nu)),sv); lo,hi=np.percentile(l,[4,96]); q=np.clip(l,lo,hi).ravel(); c=lambda m:0 if m.std()<1e-3 or q.std()<1e-3 else float(np.corrcoef(q,m.ravel())[0,1])
    return c(sv),c(hip),float(q.std()/q.mean())
iU=unary_union([Polygon(l[3]).buffer(0) for l in Bb['luall'] if l[0] in('indus','retail') and len(l[3])>3])
TY={'garage':1,'garages':1,'shed':1,'apartments':2,'industrial':3,'warehouse':3,'commercial':4,'office':4,'retail':4,'church':5,'chapel':5,'kindergarten':4,'school':4,'townhall':4,'roof':8,'farm_auxiliary':3,'service':1,'grandstand':3,'house':0,'detached':0,'semidetached_house':0,'residential':0}
# čo OSM nevie alebo hovorí inak: podľa Street View a snímky (typ, podlažia, tvar strechy, krytina)
FIX=json.load(open(KOD+'/fix.json'))
stats=collections.Counter()
# mimo snímky z18: farba strechy z riedkej snímky z16
RF=1.2; FAR=ortho(X0,Y0,X1,Y1+300,RF,16); fmiss=[0]
def roofcol(p):
    q=p.buffer(-1.2); q=q if not q.is_empty else p; x0,y0,x1,y1=q.bounds; o=[]
    for y in np.arange(y0,y1+.1,.8):
        for x in np.arange(x0,x1+.1,.8):
            if q.contains(Point(x,y)):
                j=int((x-X0)/RF); i=int((Y1+300-y)/RF)
                if 0<=i<FAR.shape[0] and 0<=j<FAR.shape[1] and FAR[i,j].sum()>0: o.append(FAR[i,j][::-1])
    if len(o)<4: fmiss[0]+=1; return None
    o=np.array(o,float); o=o[np.argsort(o.sum(1))][len(o)//3:]; return np.median(o,0)
for b in C:
    t=b['t']; p=b['p']; a=b['area']; ty=TY.get(t['building']); h=b.get('h') or 0; adr=t.get('addr:conscriptionnumber') or t.get('addr:housenumber')
    if t.get('amenity') in('school','clinic','bank','funeral_hall','community_centre','fire_station','townhall','kindergarten') or t.get('shop') or t.get('historic')=='manor': ty=4
    if t.get('historic')=='tomb': ty=5
    if ty is None: ty=1 if a<30 and not adr else 3 if (iU.contains(p.centroid) and not adr) or (a>450 and not adr) else 2 if h>8.2 and a>260 else 0 if (adr or a>62) else 1
    fits=[rooffit(x) for x in (b['w'] or [])]; col=b['col'] if b['col'] is not None else roofcol(p); c=np.array(col if col is not None else [165,120,95.] if ty==0 else [170,175,172.],float); mx,mn=c.max(),c.min(); sat=(mx-mn)/(mx+1); L=c.mean(); warm=c[0]>c[2]*1.12; main=fits[0] if fits else (0,0,0); pit=max(main[0],main[1])
    if ty==1: rt=0 if (t['building'] in('garage','garages') or not warm or a<14) else (1 if pit>.25 else 3)
    elif ty==8: rt=0
    elif ty in(2,3,4) and not warm and pit<.45: rt=0
    elif ty==0 and not warm and L>135 and pit<.38: rt=0
    elif pit<.12 and not warm and sat<.12: rt=0
    else: rt=2 if main[1]>main[0]+.015 else 1
    if ty==5: rt=1
    g=c*np.array([1.17,1.05,.95]); m=g.mean(); sf=1.45 if warm else 1.0; g=np.clip(m+(g-m)*sf,18,250)*(.93 if warm else .96)
    mat=(4 if(sat>.26 and warm and L>118) else 5) if rt in(1,2) and warm else(9 if rt==0 and ty!=3 else(7 if L>150 else(8 if ty==3 or rt==0 else 5)))
    if rt==3 and not warm: mat=7
    st=1
    if ty==0: st=2 if h>=4.9 else 1
    elif ty==2: st=int(np.clip(round((max(h,5.8)-.6)/2.9),2,4))
    elif ty==4: st=int(np.clip(round((h+.6)/3.4),1,3)) if h else 1
    if t.get('building:levels','').isdigit(): st=int(t['building:levels'])
    f=FIX.get(str(b['id']),{}); ty=f.get('ty',ty); st=f.get('st',st); rt=f.get('rt',rt); mat=f.get('mat',mat); g=np.array(f['rgb'],float) if 'rgb' in f else g
    b.update(ty=ty,rt=rt,mat=mat,rgb=g,st=st,pit=pit,h2=f.get('h',h)); stats[(ty,rt)]+=1
adrN=[(N[n['id']],n['tags']) for n in NT if ('addr:conscriptionnumber' in n['tags'] or 'addr:housenumber' in n['tags']) and N[n['id']][1]<-2500]
NAM={'Kostol sv. Floriána':'Kostol sv. Floriána','Kaplnka sv. Jána evanjelistu':'Kaplnka sv. Jána evanjelistu','Kultúrny dom':'Kultúrny dom Košúty','Obecný úrad Košúty':'Obecný úrad Košúty','DHZO Košúty':'Hasičská zbrojnica','Kaštieľ Košúty':'Kaštieľ Košúty','Základná Škola':'Základná škola Košúty','Dom smútku':'Dom smútku','Kúria rodu Fekete':'Stará kúria','Kúria Ábrahámffyovcov':'Materská škola Košúty'}
BO=[]
for b in C:
    t=b['t']; p=b['p']; hn=t.get('addr:conscriptionnumber') or t.get('addr:housenumber') or ''
    if not hn:
        for q,tt in adrN:
            if p.buffer(1).contains(Point(q)): hn=tt.get('addr:conscriptionnumber') or tt.get('addr:housenumber'); break
    rgb=b['rgb']; col=(int(rgb[0])<<16)|(int(rgb[1])<<8)|int(rgb[2]); pw=''.join(map(str,b['pw'])); nm=NAM.get(t.get('name',''),'')
    BO.append([b['ty'],b['st'],cm(b['h2'] or 0),b['rt'],b['mat'],col,b['f'],hn,0,ni(nm) if nm else 0,cm(min(b['rd'],99)),ring(list(p.exterior.coords)[:-1]),int(pw[::-1] or '0',2) if len(pw)<30 else 0,[[cm(v) if k in(0,1,4,5) else round(v,4) for k,v in enumerate(w)] for w in(b['w'] or [])],b['id'],[ring(list(x.coords)[:-1]) for x in p.interiors]])
print('bez farby',fmiss[0]); print('typy/strechy',sorted(stats.items()),'s cislom',sum(1 for b in BO if b[7]))
# plochy po blokoch
SF=[]
for m,g in Bb['surf']:
    g=g.simplify(.04 if m!=5 else .25)
    for p in polysof(g):
        x0,y0,x1,y1=p.bounds
        for cx in range(math.floor(x0/CH),math.floor(x1/CH)+1):
            for cy in range(math.floor(y0/CH),math.floor(y1/CH)+1):
                if not(X0<=cx*CH<X1 and Y0<=cy*CH<Y1): continue
                q=clip_by_rect(p,cx*CH,cy*CH,(cx+1)*CH,(cy+1)*CH); q=q if q.is_valid else q.buffer(0)
                for z in polysof(q): SF.append([m,cx,cy,ring(list(z.exterior.coords)[:-1]),*[ring(list(k.coords)[:-1]) for k in z.interiors if Polygon(k).area>.05]])
print('plochy',len(SF))
pav=unary_union([g for m,g in Bb['surf'] if m in(0,1,2,3)]).simplify(.05); wk=unary_union([g for m,g in Bb['surf'] if m==4]); bd=pav.boundary.intersection(WB); shapely.prepare(pav)
kz=unary_union([wk.buffer(1.1)]+[g.buffer(.5) for _,_,g in A['park']]); mg=lambda g:lns(linemerge(lns(g))) if len(lns(g))>1 else lns(g); kerb=mg(bd.intersection(kz)); verge=mg(bd.difference(kz)); rr=lambda l:ring(l.simplify(.05).coords)
def left(l):
    c=list(l.coords); k=min(len(c)//2,len(c)-2); a,b=c[k],c[k+1]; d=math.dist(a,b) or 1; return 1 if pav.contains(Point((a[0]+b[0])/2-(b[1]-a[1])/d*.15,(a[1]+b[1])/2+(b[0]-a[0])/d*.15)) else 0
# stromy: polia kukurice preč, výšky pri ceste, hustý porast ako les
fld=unary_union([Polygon(l[3]).buffer(0) for l in Bb['luall'] if l[0]=='field' and len(l[3])>3]).buffer(-3); RD=unary_union([LineString(e[6]) for e in A['edges'] if e[2]<=2]+[LineString(e[6]) for e in OG if e[2]<=2 and min(q[1] for q in e[6])<-2500]); TR=[T]
if os.path.exists(P('D2.pkl')): TR.append(pickle.load(open(P('D2.pkl'),'rb')))
T=np.concatenate(TR); n0=len(T); T=T[(T[:,7]<=.86)&(T[:,1]<(-2600))]; dr=distance(RD,points(T[:,0],T[:,1])); inF=contains_xy(fld,T[:,0],T[:,1]); T=T[~(inF&(dr>14)&((T[:,5]<.10)|(T[:,4]>=90)|(T[:,2]>3.6)))]; pit=unary_union([Polygon(l[3]).buffer(-1) for l in Bb['luall'] if l[0]=='pitch' and len(l[3])>3]); T=T[~contains_xy(pit,T[:,0],T[:,1])]
wood=unary_union([Polygon(l[3]).buffer(0) for l in Bb['luall'] if l[0] in('forest','scrub') and len(l[3])>3]); w=contains_xy(wood,T[:,0],T[:,1])&(T[:,2]>1.4)&(distance(RD,points(T[:,0],T[:,1]))>5); T[w,7]=.5; T[w,6]=np.minimum(T[w,6],1.06); print('stromy',n0,'->',len(T),'lesne',int(w.sum()))
trees=[k for t in T for k in(int(round(t[0]*10)),int(round(t[1]*10)),int(t[2]*10),int(min(t[3],24)*10),int(np.clip(t[4],0,255)),int(np.clip(t[5]*500+50,0,255)),int(np.clip(t[6]*100,0,255)),int(np.clip(t[7]*100,0,255)))]
K=dict(names=names,nodes=[k for p in A['nodes'] for k in(cm(p[0]),cm(p[1]))],edges=[[e[0],e[1],e[2],e[3],cm(e[4]),e[5],int(e[8]),ring(LineString(e[6]).simplify(.05).coords)] for e in A['edges']],split={i:[[s[0],s[1],ring(LineString(s[2]).simplify(.05).coords)] for s in v] for i,v in A['split'].items()},surf=SF,kerb=[[left(l),*rr(l)] for l in kerb],verge=[[left(l),*rr(l)] for l in verge],
 marks=[[m[0],cm(m[1]),cm(m[2]),cm(m[3]),*ring(m[4])] for m in Bb['marks']],cross=[[cm(c[0]),cm(c[1]),c[2],c[3],cm(c[4]),c[5],c[6]] for c in Bb['cross']],signs=[[s[0],cm(s[1]),cm(s[2]),s[3],s[4],cm(s[5]),s[6]] for s in Bb['signs']],b=BO,trees=trees,
 fences=[[C[f[0]]['id'],f[2],*ring(f[1])] for f in F['fences']],side=[[C[f[0]]['id'],*ring(f[1])] for f in F['side']],gates=[[cm(g[0]),cm(g[1]),cm(g[2]),cm(g[3]),C[g[4]]['id'],*g[5:]] for g in F['gates']],poles=[['Košúty',p[1],[[cm(q[0]),cm(q[1]),q[2],q[3]] for q in p[2]]] for p in F['poles']],
 lu=[[l[0],l[1],'',ring(LineString(l[3]).simplify(.5).coords)[:-2] if len(l[3])>3 else ring(l[3])]+[ring(i) for i in l[4]] for l in Bb['lu']],walls=[['fence' if w[0]=='retaining_wall' else w[0],w[1],*ring(w[3])] for w in Bb['walls']],bus=[[cm(b[0][0]),cm(b[0][1]),b[1],b[2]] for b in Bb['bus']],opoles=[[cm(p[0][0]),cm(p[0][1]),0 if p[1]=='pole' else 1] for p in Bb['pole']],plines=[[0 if k=='minor_line' else 1,*ring(g)] for k,g in Bb['plines']])
pickle.dump(K,open(P('K.pkl'),'wb')); pickle.dump(C,open(P('C2.pkl'),'wb')); print({k:len(json.dumps(v,ensure_ascii=False))//1024 for k,v in K.items()},round(time.time()-t0,1),'s')
