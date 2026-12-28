# krok C: domy: krídla, farba strechy, výška z tieňa, adresa, strana do ulice, spoločné steny; beží v 6 procesoch po štvorcoch
from g_common import *
from shapely import STRtree,affinity,contains_xy
import multiprocessing as mp
t0=time.time(); N,W,R,NT=union(); A=pickle.load(open(P('A.pkl'),'rb')); T=stara(); geom=lambda w:[N[i] for i in w['nodes'] if i in N]
OLD={b[14] for b in T['b']}; OE=[(0,0,e[2],e[3],e[4]/100,e[5],[(e[7][k]/100,e[7][k+1]/100) for k in range(0,len(e[7]),2)]) for e in T['edges'] if OKRAJ(e[7])]
E=OE+[tuple(e[:7]) for e in A['edges']]; roads=[LineString(e[6]) for e in E]; rt=STRtree(roads); B=[]
def addb(ring,t,oid,holes=[]):
    p=Polygon(ring,holes)
    if not p.is_valid: p=p.buffer(0)
    if p.geom_type!='Polygon':
        if p.is_empty: return
        p=max(p.geoms,key=lambda g:g.area)
    if p.area<6 or oid in OLD or not WB.contains(p.centroid) or t.get('location')=='underground' or t.get('building') in('no','ruins') and p.area<20: return
    p=p.simplify(.12)
    if not p.exterior.is_ccw: p=Polygon(p.exterior.coords[::-1],[list(i.coords) for i in p.interiors])
    B.append(dict(id=oid,t=t,p=p))
for w in W.values():
    t=w.get('tags',{})
    if 'building' in t and w['nodes'][0]==w['nodes'][-1] and len(w['nodes'])>3 and len(geom(w))>3: addb(geom(w),t,w['id'])
for r in R:
    if 'building' in r.get('tags',{}):
        def rings(role):
            ls=[LineString(geom(W[m['ref']])) for m in r['members'] if m['type']=='way' and(m['role'] or 'outer')==role and m['ref'] in W and len(geom(W[m['ref']]))>1]
            if not ls: return []
            g=linemerge(ls) if len(ls)>1 else ls[0]; return [list(x.coords) for x in getattr(g,'geoms',[g]) if x.is_ring]
        for o in rings('outer'): addb(o,r['tags'],-r['id'],[i for i in rings('inner') if Polygon(o).contains(Point(i[0]))])
# prekrývajúce sa stavby (časť v časti): menšia vnútri väčšej sa vynechá, ak nemá vlastnú výšku
tr=STRtree([b['p'] for b in B]); drop=set()
for i,b in enumerate(B):
    for j in tr.query(b['p']):
        if j!=i and j not in drop and B[j]['p'].area>=b['p'].area and i not in drop and(B[j]['p'].area>b['p'].area or j<i) and B[j]['p'].intersection(b['p']).area>.8*b['p'].area: drop.add(i); break
B=[b for i,b in enumerate(B) if i not in drop]; print('domy',len(B),'vynechane prekryte',len(drop)); tr=STRtree([b['p'] for b in B])
def principal(p):
    c=np.array(p.exterior.coords); d=np.diff(c,axis=0); l=np.hypot(d[:,0],d[:,1]); a=np.arctan2(d[:,1],d[:,0]); return np.angle((l*l*np.exp(4j*a)).sum())/4
def wings(p):
    a=principal(p); q=affinity.rotate(p,-math.degrees(a),origin=(0,0)); c=np.array(q.exterior.coords)[:-1]; d=np.diff(np.r_[c,c[:1]],axis=0); l=np.hypot(d[:,0],d[:,1]); ang=np.abs(np.degrees(np.arctan2(d[:,1],d[:,0])))%90; off=np.minimum(ang,90-ang); skew=(l*(off>14)).sum()/l.sum()
    def snap(v):
        v=np.sort(v); g=[[v[0]]]
        for x in v[1:]:
            if x-g[-1][-1]<.75: g[-1].append(x)
            else: g.append([x])
        return np.array([np.mean(k) for k in g])
    xs,ys=snap(c[:,0]),snap(c[:,1])
    if len(xs)<2 or len(ys)<2: return None,skew
    nx,ny=len(xs)-1,len(ys)-1
    if nx*ny>400: return None,skew
    M=np.zeros((nx,ny),bool)
    for i in range(nx):
        for j in range(ny): cell=box(xs[i],ys[j],xs[i+1],ys[j+1]); M[i,j]=q.intersection(cell).area>.5*cell.area
    if not M.any(): return None,skew
    cov=np.zeros_like(M); out=[]; tot=sum((xs[i+1]-xs[i])*(ys[j+1]-ys[j]) for i in range(nx) for j in range(ny) if M[i,j])
    for _ in range(6):
        best=None
        for i0 in range(nx):
            for i1 in range(i0,nx):
                for j0 in range(ny):
                    if not M[i0:i1+1,j0].all(): continue
                    for j1 in range(j0,ny):
                        if not M[i0:i1+1,j1].all(): break
                        ar=(xs[i1+1]-xs[i0])*(ys[j1+1]-ys[j0]); new=sum((xs[i+1]-xs[i])*(ys[j+1]-ys[j]) for i in range(i0,i1+1) for j in range(j0,j1+1) if not cov[i,j]); s=new+ar*.12
                        if new>.02*tot and(best is None or s>best[0]): best=(s,i0,i1,j0,j1)
        if best is None: break
        _,i0,i1,j0,j1=best; cov[i0:i1+1,j0:j1+1]=True; out.append((xs[i0],ys[j0],xs[i1+1],ys[j1+1]))
        if (M&~cov).sum()==0: break
    ca,sa=math.cos(a),math.sin(a); r=[]
    for x0,y0,x1,y1 in out:
        cx,cy=(x0+x1)/2,(y0+y1)/2; w,h=x1-x0,y1-y0; X=cx*ca-cy*sa; Y=cx*sa+cy*ca; r.append((X,Y,ca,sa,w,h) if w>=h else(X,Y,-sa,ca,h,w))
    return r,skew
SD=np.array([-.16,.987]); SK=.65
def tien(sm,p,big,az,el):
    """snímka z iného dňa: slnko má iný smer a výšku a vysoké domy sú na nej naklonené, takže strecha zakrýva začiatok tieňa"""
    a=math.radians(az+180); D=np.array([math.sin(a),math.cos(a)]); c=np.array(p.exterior.coords); res=[]; t=np.arange(.6,46 if big else 14,.3)
    for a,b in zip(c,c[1:]):
        d=b-a; l=np.hypot(*d)
        if l<2 or np.array([d[1],-d[0]])@D/l<.45: continue
        for s in np.arange(.8,l-.6,.9 if l<40 else 2.5):
            Q=a+d*s/l+np.outer(t,D); v=sm(Q[:,0],Q[:,1]); L=v.mean(1); dk=((v[:,0]+4)/(v[:,2]+4)>1.2)&(L<100)&(L>0); m=(0,0,0); k=0
            while k<len(t) and k*.3<14:
                if not dk[k]: k+=1; continue
                j=k
                while j<len(t)-4 and dk[j:j+5].any(): j+=1
                if j-k>m[0]: m=(j-k,k,j)
                k=j+1
            if m[0]>3 and m[1]<=.58*m[2]+2 and m[2]<len(t)-5: res.append(m[2]*.3+.6)      # tmavé až po koniec dosahu je pole alebo les, nie tieň
    return res
def modus(s):
    """najčastejšia dĺžka: kde sa k tieňu domu pridá tieň stromu, sú dĺžky rozhádzané, hrana strechy dá veľa rovnakých"""
    s=np.array(s); n=(np.abs(s[:,None]-s)<.8).sum(1)/np.sqrt(np.maximum(s,3)); e=s[n>=n.max()*.999].min(); return float(s[np.abs(s-e)<.8].mean())
def shadow(sm,p,big):
    c=np.array(p.exterior.coords); res=[]; t=np.arange(.6,62 if big else 30,.3)
    for a,b in zip(c,c[1:]):
        d=b-a; l=np.hypot(*d)
        if l<2: continue
        n=np.array([d[1],-d[0]])/l
        if n@SD<.45: continue
        for s in np.arange(.8,l-.6,.9 if l<40 else 2.5):
            q=a+d*s/l; Q=q+np.outer(t,SD); v=sm(Q[:,0],Q[:,1]); L=v.mean(1); br=(v[:,0]+4)/(v[:,2]+4); dark=(br>1.27)&(L<112)&(L>0); k0=next((i for i in range(0,14) if dark[i] and dark[i+1]),None)
            if k0 is None: res.append(0); continue
            k=k0
            while k<len(L)-3 and(dark[k] or dark[k+1] or dark[k+2]): k+=1
            res.append(k*.3+.6)
    return res
def one(sm,idx):
    b=B[idx]; p,t=b['p'],b['t']; r=dict(area=p.area,c=(p.centroid.x,p.centroid.y)); r['w'],r['skew']=wings(p); best=None
    for j in rt.query(p.buffer(45)):
        if E[j][2]>3 or E[j][5]&16: continue
        d=p.distance(roads[j])-E[j][4]/2; pen=0 if E[j][2]<3 else 6
        if best is None or d+pen<best[0]: best=(d+pen,d,j)
    r['rd']=best[1] if best else 99; r['road']=best[2] if best else -1; nb=None
    for j in rt.query(p.buffer(120)):
        if A['names'][E[j][3]] and E[j][2]<=3:
            d=p.distance(roads[j])
            if nb is None or d<nb[0]: nb=(d,E[j][3])
    r['nmroad']=nb[1] if nb else 0
    c=np.array(p.exterior.coords); mids=(c[1:]+c[:-1])/2; f=-1
    if best:
        dd=[]
        for(x,y),d in zip(mids,np.diff(c,axis=0)):
            l=np.hypot(*d); q=roads[best[2]].interpolate(roads[best[2]].project(Point(x,y))); v=np.array([q.x-x,q.y-y]); vl=np.hypot(*v)+1e-6; n=np.array([d[1],-d[0]])/(l+1e-6); dd.append((v@n/vl)*min(l,8)/8*2-vl/25 if v@n>0 else -9)
        f=int(np.argmax(dd)) if max(dd)>-9 else -1
    r['f']=f; pw=[]; near=[j for j in tr.query(p.buffer(.4)) if j!=idx]
    for k in range(len(c)-1):
        s=LineString([c[k],c[k+1]])
        if s.length<1.2: pw.append(0); continue
        pw.append(1 if sum(B[j]['p'].buffer(.35).intersection(s).length for j in near)>.6*s.length else 0)
    r['pw']=pw; inn=p.buffer(-.9)
    if inn.is_empty or inn.area<4: inn=p.buffer(-.4)
    if inn.is_empty: inn=p
    x0,y0,x1,y1=inn.bounds; st=.35 if p.area<3000 else 1.0; gx,gy=np.meshgrid(np.arange(x0,x1,st),np.arange(y0,y1,st)); m=contains_xy(inn,gx,gy); X,Y=gx[m],gy[m]; r['col']=None; r['h']=None
    if len(X)>5 and DET.contains(p):
        v=sm(X,Y); L=v.mean(1)
        if L.max()>8:
            hi=v[(L>=np.percentile(L,45))&(L<=np.percentile(L,92))]; r['col']=np.median(hi,0)[::-1]; r['std']=float(L.std())
            if p.area>35:
                z=SLNKO and SLNKO(*r['c']); s=tien(sm,p,p.area>150,*z) if z else shadow(sm,p,p.area>150)
                if len(s)>=3: r['h']=modus(s)*math.tan(math.radians(z[1]))-.9 if z else float(np.percentile(s,40))*SK; r['hs']=len(s)      # 0,9 m pridá presah strechy
                if z and r['h'] and p.area<260 and r['h']>10: r['h']=None      # pri malom dome je to tieň stromu
    # tvar strechy podľa osvetlenia strán
    r['fits']=[rooffit(sm,x) for x in(r['w'] or [])] if DET.contains(p) else []
    return idx,r
def luc(az,el): az,el=math.radians(az),math.radians(el); return np.array([math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)])
SV0=luc(170.8,34)
def rooffit(sm,w):
    cx,cy,ux,uy,L,Wd=w; z=SLNKO and SLNKO(cx,cy); SV=luc(*z) if z else SV0
    if Wd<3 or L>90: return 0,0,0
    a=np.arange(-L/2+.7,L/2-.6,.35); b=np.arange(-Wd/2+.7,Wd/2-.6,.35)
    if len(a)<4 or len(b)<4: return 0,0,0
    aa,bb=np.meshgrid(a,b); v=sm(cx+ux*aa-uy*bb,cy+uy*aa+ux*bb); l=v.mean(2); pt=math.radians(36); nu=np.array([ux,uy]); nv=np.array([-uy,ux])
    def sh(n2): n=np.array([n2[0]*math.sin(pt),n2[1]*math.sin(pt),math.cos(pt)]); return max(.0,float(n@SV))
    sv=np.where(bb>0,sh(nv),sh(-nv)); de=L/2-np.abs(aa); dv=Wd/2-np.abs(bb); hip=np.where(de<dv,np.where(aa>0,sh(nu),sh(-nu)),sv); lo,hi=np.percentile(l,[4,96]); q=np.clip(l,lo,hi).ravel(); c=lambda m:0 if m.std()<1e-3 or q.std()<1e-3 else float(np.corrcoef(q,m.ravel())[0,1]); return c(sv),c(hip),float(q.std()/(q.mean()+1e-3))
def tile(L):
    sm=Smp(.3,18,240,14); return [one(sm,i) for i in L]
if __name__=='__main__':
    G_=collections.defaultdict(list)
    for i,b in enumerate(B): c=b['p'].centroid; G_[(int(c.x//400),int(c.y//400))].append(i)
    with mp.get_context('fork').Pool(6) as pool:
        for L in pool.imap_unordered(tile,sorted(G_.values(),key=len,reverse=True)):
            for i,r in L: B[i].update(r)
    pickle.dump(B,open(P('C.pkl'),'wb')); hs=[b['h'] for b in B if b['h']]; print('vysky',len(hs),np.percentile(hs,[5,25,50,75,90,95,99]).round(1)); print('kridla',collections.Counter(len(b['w']) if b['w'] else 0 for b in B),'sikme',sum(b['skew']>.2 for b in B))
    # overenie smeru a dĺžky tieňa: domy so známym počtom podlaží
    q=[(int(b['t']['building:levels']),b['h']) for b in B if b['h'] and b['t'].get('building:levels','').isdigit() and b['area']>150]
    for n in(1,2,3,4,6,8,10,12): v=[h for l,h in q if l==n]; print('podlazia',n,len(v),np.percentile(v,[20,50,80]).round(1) if v else '')
    print(round(time.time()-t0,1),'s')
