# krok N: nadjazdy. Mosty nad cestou alebo traťou dostanú výšku: os, výškový profil, násypy, piliere; spodná úroveň sa pod nimi scelí -> galanta_5.json
from g_common import *
import shapely
from shapely import STRtree,contains_xy
from shapely.ops import substring
N,W_,R,NT=union(); A=pickle.load(open(P('A.pkl'),'rb')); D=json.load(open(P('galanta_4.json'))); E=A['edges']; names=A['names']; T=json.load(open(TOWN)); OBR='--obr' in sys.argv
byw=collections.defaultdict(list)
for i,e in enumerate(E): byw[e[7]].append(i)
# cesty za sebou v smere osi; most = číslo cesty OSM; vrch = [vzdialenosť od začiatku mosta, výška, stúpanie]
KDE=[
 dict(id='galanta-zapad',cesty=[159101216,159101212,727860922,159101215],most=159101212,W=6.0,H=7.8,konce=(38,230),rozp=29,stlpy=(-3.1,3.1)),
 dict(id='galanta-vychod',cesty=[495428003,753592048,495428002,159101210,159101211,1318803756],most=159101210,W=6.0,H=6.9,konce=(38,121),rozp=28,stlpy=(-3.1,3.1)),
 dict(id='galanta-vychod-vetva',cesty=[428044298,486832583,486832582],most=486832583,W=4.0,H=6.9,konce=(34,0),rozp=25,stlpy=(0,),do='galanta-vychod'),
 dict(id='matuskovska',cesty=[498811720,23525137,527068388,527068387,23525136,527068384,23525135],most=527068387,W=6.3,H=7.3,konce=(3,215),rozp=27,stlpy=(-3.4,3.4),chodnik=1,dlhsi=7),
]
def retaz(ids):
    o=[]; used=[]
    for w in ids:
        q=[i for i in byw[w]]
        if len(q)>1: q=sorted(q,key=lambda i:0 if not o else min(math.dist(o[-1][0],E[i][6][0]),math.dist(o[-1][0],E[i][6][-1])))[:1]
        i=q[0]; g=list(E[i][6]); used.append((i,g))
        o.append((g[-1],))
        if len(used)>1:
            a=used[-2][1]; b=used[-1][1]
            if len(used)==2 and min(math.dist(a[0],b[0]),math.dist(a[0],b[-1]))<min(math.dist(a[-1],b[0]),math.dist(a[-1],b[-1])): used[-2]=(used[-2][0],a[::-1]); a=used[-2][1]
            if math.dist(a[-1],b[-1])<math.dist(a[-1],b[0]): b=b[::-1]; used[-1]=(i,b)
            assert math.dist(a[-1],b[0])<.6,(w,a[-1],b[0]); o[-1]=(b[-1],)
    return used
hermit=lambda s,K:next((h0*(2*t**3-3*t*t+1)+h1*(3*t*t-2*t**3)+(s1-s0)*(g0*(t**3-2*t*t+t)+g1*(t**3-t*t)) for (s0,h0,g0),(s1,h1,g1) in zip(K,K[1:]) if s0<=s<=s1 for t in[(s-s0)/(s1-s0)]),0.0)
rl=[(r[0],LineString([(r[k]/100,r[k+1]/100) for k in range(3,len(r),2)])) for r in D['rails']+T['rails'] if len(r)>6]
NAD=[]
for q in KDE:
    U=retaz(q['cesty']); pts=[U[0][1][0]]; b0=b1=None; s=0; SW=[]
    for (i,g),w in zip(U,q['cesty']):
        l=LineString(g).length
        if w==q['most']: b0,b1=s,s+l+q.get('dlhsi',0)
        SW.append((s,s+l,E[i][4])); s+=l; pts+=g[1:]
    L=LineString(pts); kr=.015; H=q['H']; mid=(b0+b1)/2; he=H-kr*(b1-b0)/4
    if q.get('do'):
        M=next(n for n in NAD if n['id']==q['do']); p=L.interpolate(L.length); sm=M['L'].project(p); hs=M['hf'](sm); K=[(q['konce'][0],0,0),(b0,he,kr),(mid,H-.12,0),(L.length,hs,0)]
    else: K=[(q['konce'][0],0,0),(b0,he,kr),(mid,H,0),(b1,he,-kr),(min(b1+q['konce'][1],L.length),0,0)]
    hf=lambda s,K=K:max(0,hermit(min(max(s,K[0][0]),K[-1][0]),K)); s0,s1=K[0][0],K[-1][0]
    if q.get('do'): # pri pripojení má vetva presne výšku hlavnej cesty, inak by ju prekryl jej násyp
        def hf(s,hz=hf,M=M,L=L):
            p=L.interpolate(s); w=min(1,max(0,(20-M['L'].distance(p))/10)); w=w*w*(3-2*w); return hz(s)*(1-w)+M['hf'](M['L'].project(p))*w
    st=sorted({round(v,2) for v in [*np.arange(s0,b0,4),*np.linspace(b0,b1,int(round((b1-b0)/4))+1),*np.arange(s1,b1,-4),s0,s1]}); st=[v for i,v in enumerate(st) if i==0 or v-st[i-1]>.6 or v in(b0,b1)]
    NAD.append(dict(id=q['id'],L=L,hf=hf,b0=b0,b1=b1,s0=s0,s1=s1,st=st,W=q['W'],SW=SW,U=[i for i,_ in U],q=q,most=byw[q['most']][0],g=max(abs(hf(v+1)-hf(v)) for v in np.arange(s0,s1-1,1))))
    print(q['id'],'dlzka',round(L.length),'most',round(b0),round(b1),'profil',[round(k[1],2) for k in K],'najvacsi sklon %.1f %%'%(100*NAD[-1]['g']),'bodov',len(st))
HORE={i for n in NAD for i in n['U']}; MOSTY={n['most'] for n in NAD}
def os_(n,s): a,b=n['L'].interpolate(max(0,s-.6)),n['L'].interpolate(min(n['L'].length,s+.6)); l=math.hypot(b.x-a.x,b.y-a.y); p=n['L'].interpolate(s); return p.x,p.y,(b.x-a.x)/l,(b.y-a.y)/l
def sirka(n,s): # šírka vozovky, na spojoch ciest plynule
    v=0; c=0
    for d in np.arange(-10,10.1,2):
        u=min(max(s+d,0),n['L'].length); w=next(w for a,b,w in n['SW'] if a<=u<=b+1e-6); v+=w; c+=1
    return v/c
# prekážky pre pätu svahu: spodné cesty, koľaje, domy, voda
Z=unary_union([n['L'].buffer(40) for n in NAD]); low=[(i,e,LineString(e[6])) for i,e in enumerate(E) if i not in HORE and LineString(e[6]).intersects(Z)]
# aj cesty zo starej mapy, ktoré zasahujú sem (záporné číslo)
low+=[(-1-i,e,LineString(e[6])) for i,e in enumerate((e[0],e[1],e[2],e[3],e[4]/100,e[5],[(e[7][k]/100,e[7][k+1]/100) for k in range(0,len(e[7]),2)],-1) for e in T['edges']) if max(p[0] for p in e[6])>3400 and LineString(e[6]).intersects(Z)]
print('spodne cesty',len(low)); cesty=unary_union([l.buffer(e[4]/2+(1.0 if e[2]<3 else .5),cap_style='flat') for i,e,l in low]); kol=unary_union([l.buffer(2.4) for k,l in rl if l.intersects(Z)]); dom=unary_union([clean(Polygon([(b[11][k]/100,b[11][k+1]/100) for k in range(0,len(b[11]),2)])).buffer(.8) for b in D['b'] if len(b[11])>=6 and Z.distance(Point(b[11][0]/100,b[11][1]/100))<30]); vod=unary_union([clean(Polygon([(w[3][k]/100,w[3][k+1]/100) for k in range(0,len(w[3]),2)])).buffer(1) for w in D['wat'] if len(w[3])>=6 and Z.distance(Point(w[3][0]/100,w[3][1]/100))<30]); pg=lambda r:clean(Polygon([(r[k]/100,r[k+1]/100) for k in range(0,len(r)-1,2)]))
def poly(s):
    p=pg(s[3])
    for h in s[4:]: p=p.difference(pg(h))
    return p
SP=[(i,s[0],poly(s)) for i,s in enumerate(D['surf'])]; blizko=[(i,m,p) for i,m,p in SP if p.intersects(Z)]; park=unary_union([p for i,m,p in blizko if m==3]).buffer(.2)
ln=lambda f,o:LineString([(f[k]/100,f[k+1]/100) for k in range(o,len(f)-1,2)])
# zábradlie a zvodidlo z mapy, ktoré patrí na nadjazd: postaví ho hra vo výške
def nahore(l):
    for n in NAD:
        q=[p for p in (l.interpolate(t,normalized=True) for t in np.linspace(0,1,21)) if n['L'].distance(p)<n['W']+4 and n['hf'](n['L'].project(p))>.3]
        if len(q)>12: return 1
    return 0
PREC=[i for i,w in enumerate(D['walls']) if len(w)>5 and w[0]=='fence' and ln(w,2).intersects(Z) and nahore(ln(w,2))]; print('zabradlia z mapy prec',PREC)
osi=unary_union([substring(n['L'],n['s0'],n['s1']).buffer(n['W']+1,cap_style='flat') for n in NAD]); plo=unary_union([l.buffer(.25) for l in [ln(w,2) for i,w in enumerate(D['walls']) if len(w)>5 and i not in PREC and w[1]!='noise_barrier']+[ln(f,2) for f in D['fences'] if len(f)>5]+[ln(f,1) for f in D['side'] if len(f)>4] if l.intersects(Z) and not l.intersects(osi)])
PREK=unary_union([cesty,kol,dom,vod,park,plo]); SKLON=1.6
# chodníky pri vozovke (len tam, kde naozaj sú): vnútorný a vonkajší odstup
CHOD=unary_union([p for i,m,p in blizko if m in(4,7)])
def chodn(n,s,sd,w):
    if not n['q'].get('chodnik'): return None
    x,y,tx,ty=os_(n,s); f=lambda d:(x-ty*sd*d,y+tx*sd*d); q=[(LineString([f(0),k.coords[0]]).length,LineString([f(0),k.coords[-1]]).length) for k in lns(LineString([f(w-.4),f(9.2)]).intersection(CHOD),.35)]
    return min(q)[0] if q else None
def okraj(n,s,sd):
    x,y,tx,ty=os_(n,s); nx,ny=-ty*sd,tx*sd; h=n['hf'](s); far=SKLON*h+.4; W=n['Wf'](s,sd); r=LineString([(x+nx*(W-.2),y+ny*(W-.2)),(x+nx*(W+far+.6),y+ny*(W+far+.6))]).intersection(PREK)
    return far if r.is_empty else min(far,max(.15,r.distance(Point(x+nx*(W-.2),y+ny*(W-.2)))-.4))
def hladko(S,v,r): v=np.array(v,float); return np.array([v[abs(S-s)<=r].mean() for s in S])
for n in NAD: # šírky po staniciach: vozovka, chodník, koruna násypu
    S=np.array(n['st']); n['r']=np.array([sirka(n,s)/2 for s in S]); n['ch']={}; n['Wk']={}
    for sd in(1,-1):
        c=[chodn(n,s,sd,w) for s,w in zip(S,n['r'])]
        if any(v is not None for v in c):
            ok=np.array([v is not None for v in c]); v=np.interp(S,S[ok],np.array([k for k in c if k is not None])); v=np.maximum(hladko(S,v,12),n['r']+.02); most=(S>=n['b0'])&(S<=n['b1']); v=np.where(most,np.minimum(v,n['r']+.4),v); n['ch'][sd]=np.maximum(hladko(S,v,6),n['r']+.02)
        w=np.maximum(n['W'],n['r']+1.9)
        if sd in n['ch']: w=np.maximum(w,n['ch'][sd]+1.8+.55)
        w=hladko(S,w,8); lim=[]
        for s,W,r_ in zip(S,w,n['r']):
            if n['b0']-1e-6<=s<=n['b1']+1e-6: lim.append(99); continue
            x,y,tx,ty=os_(n,s); f=lambda d:(x-ty*sd*d,y+tx*sd*d); g=LineString([f(r_-.3),f(W+.5)]).intersection(PREK); lim.append(99 if g.is_empty else r_-.3+g.distance(Point(f(r_-.3)))-.3)
        lim=np.array(lim); lim=np.array([lim[abs(S-s)<7].min() for s in S]); n['Wk'][sd]=np.maximum(np.minimum(w,lim),n['r']+.05)
    n['Wf']=lambda s,sd,n=n,S=S:float(np.interp(s,S,n['Wk'][sd]))
for n in NAD:
    for sd,k in((1,'tl'),(-1,'tr')):
        v=np.array([okraj(n,s,sd) if not n['b0']<s<n['b1'] else 99. for s in n['st']]); far=np.array([SKLON*n['hf'](s)+.4 for s in n['st']]); S=np.array(n['st'])
        m=np.array([v[(abs(S-s)<9)&((S<=n['b0'])==(s<=n['b0']))].min() if not n['b0']<s<n['b1'] else 99 for s in S]); m=np.minimum(m,far); m2=np.array([np.mean(m[(abs(S-s)<9)&((S<=n['b0'])==(s<=n['b0']))]) if not n['b0']<s<n['b1'] else 0 for s in S]); n[k]=np.minimum(m2,np.minimum(v,far)).clip(.15)*(m2>0)
        z=[(round(s),round(float(a),1),round(n['hf'](s),1)) for s,a in zip(S,n[k]) if a>0 and a<.8*n['hf'](s)]; print(n['id'],k,'strme miesta',len(z),z[:12])
    # svah pod koncom mosta: koľko miesta je po najbližšiu spodnú cestu či koľaj
    n['kon']=[]
    for s,d in((n['b0'],1),(n['b1'],-1)):
        c=99
        for o in np.arange(-n['W'],n['W']+.1,1.5):
            x,y,tx,ty=os_(n,s); X,Y=x-ty*o,y+tx*o; r=LineString([(X,Y),(X+tx*d*16,Y+ty*d*16)]).intersection(PREK)
            if not r.is_empty: c=min(c,r.distance(Point(X,Y)))
        n['kon'].append(round(float(max(.3,min(c-.4,SKLON*n['hf'](s)))),2))
    # piliere: rovnomerne, ale nikdy nie na ceste ani v prejazdnom profile koľaje
    B=unary_union([unary_union([l.buffer(e[4]/2+1.5) for i,e,l in low]),unary_union([l.buffer(2.75) for k,l in rl if l.intersects(Z)])]); B2=unary_union([unary_union([l.buffer(e[4]/2+1.1) for i,e,l in low]),unary_union([l.buffer(2.05) for k,l in rl if l.intersects(Z)])]); m=max(1,int(round((n['b1']-n['b0'])/n['q']['rozp']))-1); n['pil']=[]; Lb=n['b1']-n['b0']
    for i in range(1,m+1):
        s0=n['b0']+Lb*i/(m+1); best=None
        for d in sorted(np.arange(-12,12.1,.5),key=abs):
            x,y,tx,ty=os_(n,s0+d)
            if all(not B.contains(Point(x-ty*o,y+tx*o)) for o in n['q']['stlpy']): best=(s0+d,n['q']['stlpy']); break
        if not best: # medzi hustými koľajami stačí užší priestor
            for d in sorted(np.arange(-14,14.1,.25),key=abs):
                x,y,tx,ty=os_(n,s0+d)
                for k in(0,.1,-.1,.2,-.2,.3,-.3,.4,-.4):
                    if all(not B2.contains(Point(x-ty*o+tx*o*k,y+tx*o+ty*o*k)) for o in n['q']['stlpy']): best=(s0+d,n['q']['stlpy'],k); break
                if best: break
        if best: n['pil'].append(best)
        else: print('  !! pilier sa nezmesti',round(s0))
    # ochranná sieť nad koľajami
    n['siet']=[]; bl=substring(n['L'],n['b0'],n['b1'])
    for k,l in rl:
        x=l.intersection(bl)
        if not x.is_empty and k<2: s=n['L'].project(x.representative_point()); n['siet'].append(s)
    n['siet']=[round(min(n['siet'])-6,1),round(max(n['siet'])+6,1)] if n['siet'] else []
    print(n['id'],'konce',n['kon'],'piliere',[(round(float(q[0]-n['b0']),1),len(q[1]),q[2:]) for q in n['pil']],'siet',n['siet'])
# --- mapa pod nadjazdom: vozovka, čiary, krajnice a chodníky hornej cesty preč, spodné cesty súvislé
def pas(n,a,b,f): # plocha po staniciach, f(s, strana) = odstup od osi
    S=[s for s in n['st'] if a-1e-6<=s<=b+1e-6]; l=[];r=[]
    for s in S: x,y,tx,ty=os_(n,s); d=f(s,1); e=f(s,-1); l.append((x-ty*d,y+tx*d)); r.append((x+ty*e,y-tx*e))
    q=[clean(Polygon([l[i],l[i+1],r[i+1],r[i]])) for i in range(len(S)-1)]; return unary_union(q).buffer(.01)
RR=lambda n:(lambda s,sd:float(np.interp(s,n['st'],n['r'])))
RIB=unary_union([pas(n,n['s0'],n['s1'],lambda s,sd,f=RR(n):f(s,sd)+.05) for n in NAD])
KOR=unary_union([pas(n,n['s0'],n['s1'],lambda s,sd,n=n:n['Wf'](s,sd)) for n in NAD])
MOST=unary_union([pas(n,n['b0'],n['b1'],lambda s,sd,n=n:n['Wf'](s,sd)) for n in NAD]); SIR=unary_union([pas(n,n['b0'],n['b1'],lambda s,sd,n=n:n['Wf'](s,sd)+7) for n in NAD])
SVAH=unary_union([pas(n,a,b,lambda s,sd,n=n:n['Wf'](s,sd)+float(np.interp(s,n['st'],n['tl' if sd>0 else 'tr']))) for n in NAD for a,b in((n['s0'],n['b0']),(n['b1'],n['s1'])) if b>a+1])
ZONA=unary_union([KOR,SVAH,SIR]); dol=[(i,e,l) for i,e,l in low if l.intersects(ZONA) and not e[5]&16 and e[2]<4]; CD=unary_union([l.buffer(e[4]/2,cap_style='flat',join_style=1) for i,e,l in dol])
mat={}
for i,e,l in dol: # povrch spodnej cesty podľa toho, aký má mimo nadjazdu
    c=collections.Counter()
    for _,m,p in blizko:
        if m<=3: c[m]+=l.difference(ZONA).intersection(p).length
    mat[i]=c.most_common(1)[0][0] if c and c.most_common(1)[0][1]>1 else 3
novy=[]; zmen={}
for i,m,p in blizko:
    if m in(0,1,2,3): q=p.difference(ZONA.difference(CD.intersection(p)))
    elif m in(4,7): q=p.difference(KOR)
    elif m in(5,6): q=p.difference(unary_union([KOR,SVAH]).difference(MOST))
    else: continue
    if q.symmetric_difference(p).area>.02: zmen[i]=(m,q)
ost=unary_union([q for m,q in zmen.values() if m<=3]+[p for i,m,p in blizko if m<=3 and i not in zmen])
for i,e,l in sorted(dol,key=lambda k:mat[k[0]]):
    q=l.buffer(e[4]/2,cap_style='flat',join_style=1).intersection(ZONA).difference(ost.buffer(.005)); novy.append((mat[i],q)); ost=unary_union([ost,q])
# holá zem pod mostom namiesto mosta odfoteného z lietadla
zem=MOST.difference(unary_union([ost]+[p for i,m,p in blizko if m in(5,6,8)])); novy.append((5,zem))
def kusy(m,g,kam):
    for p in polysof(g,.08):
        x0,y0,x1,y1=p.bounds
        for cx in range(math.floor(x0/CH),math.floor(x1/CH)+1):
            for cy in range(math.floor(y0/CH),math.floor(y1/CH)+1):
                if not INW(cx,cy): continue
                for z in polysof(clean(shapely.clip_by_rect(p,cx*CH,cy*CH,(cx+1)*CH,(cy+1)*CH)),.08): kam.append([m,cx,cy,ring(list(z.exterior.coords)[:-1]),*[ring(list(k.coords)[:-1]) for k in z.interiors if Polygon(k).area>.05]])
SF=[s for i,s in enumerate(D['surf']) if i not in zmen]
for m,q in [*zmen.values(),*novy]: kusy(m,q,SF)
print('plochy',len(D['surf']),'->',len(SF),'zmenene',len(zmen),'spodne cesty',[(i,mat[i]) for i,_,_ in dol]); D['surf']=SF
HD=[]
for q in D['hard']: # spevnené plochy zo snímky: pod mostom je to odfotená mostovka
    g=pg(q[4]) if len(q[4])>5 else None
    if g is None or not g.intersects(SIR): HD.append(q); continue
    for h in q[5:]: g=g.difference(pg(h))
    for p in polysof(g.difference(MOST.buffer(3)),.5): HD.append([*q[:4],ring(list(p.exterior.coords)[:-1]),*[ring(list(k.coords)[:-1]) for k in p.interiors]])
D['hard']=HD
def cary(key,Zx,zp): # obrubník a krajnica
    o=[]
    for f in D[key]:
        if len(f)<5: o.append(f); continue
        l=ln(f,1)
        if not l.intersects(Zx): o.append(f); continue
        o+=[[f[0],*ring(q.coords)] for q in lns(l.difference(Zx),.3)]
    D[key]=o+zp
pav=CD; bd=unary_union([g for g in lns(CD.boundary)] or [CD.boundary]); shapely.prepare(pav)
def left(l):
    c=list(l.coords); k=min(len(c)//2,len(c)-2); a,b=c[k],c[k+1]; d=math.dist(a,b) or 1; return 1 if pav.contains(Point((a[0]+b[0])/2-(b[1]-a[1])/d*.15,(a[1]+b[1])/2+(b[0]-a[0])/d*.15)) else 0
nv=[]
for i,e,l in dol:
    for sd in(1,-1):
        for q in lns(l.offset_curve(sd*e[4]/2)):
            for z in lns(q.intersection(ZONA).difference(unary_union([k.buffer(f[4]/2-.05,cap_style='flat') for j,f,k in dol if j!=i])),.5): nv.append([left(z),*ring(z.simplify(.05).coords)])
cary('verge',ZONA,nv); cary('kerb',unary_union([KOR,SIR]),[])
# čiary: horná cesta ich dostane vo výške, spodným sa doplní prerušená časť (rovnako ako v kroku B)
B=pickle.load(open(P('B.pkl'),'rb')); MK=[]; OE=[(e[0],e[1],e[2],e[3],e[4]/100,e[5],[(e[7][k]/100,e[7][k+1]/100) for k in range(0,len(e[7]),2)],-1) for e in T['edges'] if max(e[7][::2])>330000]
EE=[(e,LineString(e[6])) for i,e in enumerate(E) if i not in HORE]+[(e,LineString(e[6])) for e in OE]; pod=[(i,e,l) for i,e,l in dol if e[2]<=1 and l.intersects(MOST)]; pb=[(l.buffer(e[4]/2+.15),l) for i,e,l in pod]; CIEL=unary_union([RIB.buffer(.35)])
for m in D['marks']:
    l=ln(m,4)
    if not l.intersects(Z): MK.append(m); continue
    if any(b.contains(l) for b,_ in pb): continue
    MK+=[[*m[:4],*ring(q.coords)] for q in (lns(l.difference(CIEL),.6) if l.intersects(CIEL) else [l])]
for i,e,l in pod:
    if i<0: continue
    o=l; oth=[k.buffer(f[4]/2+.3,cap_style='flat') for f,k in EE if f[2]<=2 and f[7]!=e[7] and k.distance(l)<8 and not (e[0] in f[:2] or e[1] in f[:2])]; kon=[k.buffer(f[4]/2+.3,cap_style='flat') for f,k in EE if f[2]<=1 and f[7]!=e[7] and (e[0] in f[:2] or e[1] in f[:2]) and abs(math.cos(0))]; st=unary_union([Point(l.coords[0]).buffer(9),Point(l.coords[-1]).buffer(9)])
    c=unary_union([*oth,*[k.intersection(st) for k in kon]]).buffer(.6)
    if not e[5]&1: MK+=[[1,13,300,600,*ring(q.coords)] for q in lns(l.difference(c),4)]
    if e[2]==0:
        for sd in(1,-1):
            for g in lns(l.offset_curve(sd*(e[4]/2-.28))): MK+=[[0,20,0,0,*ring(q.coords)] for q in lns(g.difference(c),1.5)]
print('ciary',len(D['marks']),'->',len(MK),'spodne',[(names[e[3]] if i>=0 else 'stará',round(l.length),e[4]) for i,e,l in pod]); D['marks']=MK
D['walls']=[w for i,w in enumerate(D['walls']) if i not in PREC]
t=np.array(D['trees']).reshape(-1,8); zle=contains_xy(unary_union([KOR.buffer(.7),MOST.buffer(1.6)]),t[:,0]/10,t[:,1]/10); print('stromy prec',int(zle.sum())); D['trees']=[int(v) for v in t[~zle].ravel()]
D['lc']=[p for p in D['lc'] if not MOST.buffer(6).contains(Point(p[0]/100,p[1]/100))]; print('priecestia',D['lc'])
# zápis nadjazdov: [x, y, smer x, smer y, výška, vozovka, koruna vľavo a vpravo, svah vľavo a vpravo, začiatok chodníka vľavo a vpravo, príznaky]
D['nad']=[]
for n in NAD:
    st=[]; ine=[m for m in NAD if m is not n]; S=n['st']
    for j,s in enumerate(S):
        x,y,tx,ty=os_(n,s); fl=0
        for sd,b in((1,1),(-1,2)):
            p=Point(x-ty*sd*(n['Wk'][sd][j]-.2),y+tx*sd*(n['Wk'][sd][j]-.2)); q=Point(x-ty*sd*(n['r'][j]-.28),y+tx*sd*(n['r'][j]-.28))
            for m in ine: # kde sa spájajú dva nadjazdy, zábradlie ani čiara cez cestu nejde
                for pt,f,add in((p,b,m['W']+.4),(q,b*4,sirka(m,m['L'].project(q))/2+.3)):
                    sm=m['L'].project(pt)
                    if 1<sm<m['L'].length-.01 and m['L'].distance(pt)<add and m['hf'](sm)>1: fl|=f
            if not n['b0']<=s<=n['b1'] and cesty.contains(q): fl|=b*4
        st.append([cm(x),cm(y),round(tx*1e4),round(ty*1e4),cm(n['hf'](s)),cm(n['r'][j]),cm(n['Wk'][1][j]),cm(n['Wk'][-1][j]),cm(n['tl'][j]),cm(n['tr'][j]),cm(n['ch'][1][j]) if 1 in n['ch'] else 0,cm(n['ch'][-1][j]) if -1 in n['ch'] else 0,fl])
    ed=[]
    for i in n['U']: g=LineString(E[i][6]); a=n['L'].project(Point(E[i][6][0])); b=n['L'].project(Point(E[i][6][-1])); ed.append([i,cm(a),cm(b)])
    e=E[n['most']]; D['nad'].append(dict(id=n['id'],e=ed,s=[cm(s) for s in S],st=st,b=[int(np.argmin(abs(np.array(S)-n['b0']))),int(np.argmin(abs(np.array(S)-n['b1'])))],kon=[cm(k) for k in n['kon']],pil=[[cm(q[0]),[cm(o) for o in q[1]],*q[2:]] for q in n['pil']],siet=[cm(v) for v in n['siet']],smer=e[5]&1,cls=e[2]))
s=json.dumps(D,ensure_ascii=False,separators=(',',':')); open(P('galanta_5.json'),'w').write(s); print('nadjazdy',[(q['id'],len(q['st']),sum(1 for k in q['st'] if k[12])) for q in D['nad']],len(s)//1024,'KB')
if OBR:
    import cv2
    for n in NAD:
        x0,y0,x1,y1=n['L'].bounds; x0-=40;y0-=40;x1+=40;y1+=40; r=.35; im=ortho(x0,y0,x1,y1,r,18).copy(); f=lambda x,y:(int((x-x0)/r),int((y1-y)/r))
        for i,e,l in low: cv2.polylines(im,[np.array([f(*p) for p in l.coords])],False,(0,255,0),1)
        for s,a,b in zip(n['st'],n['tl'],n['tr']):
            x,y,tx,ty=os_(n,s); W=n['W']; cv2.line(im,f(x-ty*W,y+tx*W),f(x+ty*W,y-tx*W),(0,0,255) if n['b0']<=s<=n['b1'] else (0,200,255),1)
            if a>0: cv2.line(im,f(x-ty*W,y+tx*W),f(x-ty*(W+a),y+tx*(W+a)),(255,160,0),1); cv2.line(im,f(x+ty*W,y-tx*W),f(x+ty*(W+b),y-tx*(W+b)),(255,160,0),1)
        for s,o,*_ in n['pil']:
            x,y,tx,ty=os_(n,s)
            for d in o: cv2.circle(im,f(x-ty*d,y+tx*d),4,(255,255,255),-1)
        cv2.imwrite(P('nad_'+n['id']+'.jpg'),im); print(im.shape)
