# STEP C: buildings -> wings, roof colour, height from shadow, address, facing edge
from k_common import *
import pickle, numpy as np, cv2
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import unary_union
from shapely import STRtree, affinity
N,W,R,NT=union(); A=pickle.load(open(P('A.pkl'),'rb')); OG=pickle.load(open(UP+'/A.pkl','rb'))['gedges']; E=[e for e in OG if min(q[1] for q in e[6])<-2400]+[tuple(e) for e in A['edges']]
BB=unary_union([WB,box(1500,-2800,2000,-2570)])
geom=lambda w:[N[i] for i in w['nodes'] if i in N]
# ortho regions
REG=[VIL]; RES=.3
IM=[ortho(*r,RES,18) for r in REG]
def smp(x,y):
    for r,im in zip(REG,IM):
        if r[0]<=x.min() and x.max()<r[2] and r[1]<=y.min() and y.max()<r[3]:
            u=((x-r[0])/RES).astype(int).clip(0,im.shape[1]-1); v=((r[3]-y)/RES).astype(int).clip(0,im.shape[0]-1); return im[v,u].astype(float)
    return None
B=[]
def addb(ring,t,oid,holes=[]):
    p=Polygon(ring,holes); 
    if not p.is_valid: p=p.buffer(0)
    if p.geom_type!='Polygon': p=max(p.geoms,key=lambda g:g.area)
    if p.area<6 or not BB.contains(p.centroid): return
    p=p.simplify(.12); 
    if not p.exterior.is_ccw: p=Polygon(p.exterior.coords[::-1],[list(i.coords) for i in p.interiors])
    B.append(dict(id=oid,t=t,p=p))
for w in W.values():
    t=w.get('tags',{})
    if 'building' in t and w['nodes'][0]==w['nodes'][-1] and len(w['nodes'])>3: addb(geom(w),t,w['id'])
for r in R:
    if 'building' in r.get('tags',{}):
        o=[geom(W[m['ref']]) for m in r['members'] if m['role']=='outer' and m['ref'] in W]; i=[geom(W[m['ref']]) for m in r['members'] if m['role']=='inner' and m['ref'] in W]
        if o and o[0][0]==o[0][-1]: addb(o[0],r['tags'],-r['id'],[x for x in i if x[0]==x[-1]])
print('buildings',len(B))
tr=STRtree([b['p'] for b in B])
roads=[LineString(e[6]) for e in E]; rt=STRtree(roads)
def principal(p):
    c=np.array(p.exterior.coords); d=np.diff(c,axis=0); l=np.hypot(d[:,0],d[:,1]); a=np.arctan2(d[:,1],d[:,0])
    z=(l*l*np.exp(4j*a)).sum(); return np.angle(z)/4
def wings(p):
    """decompose into rectangles: list of (cx,cy,ux,uy,L,W) with long axis u; returns (list, coverage)"""
    a=principal(p); q=affinity.rotate(p,-math.degrees(a),origin=(0,0)); c=np.array(q.exterior.coords)[:-1]
    d=np.diff(np.r_[c,c[:1]],axis=0); l=np.hypot(d[:,0],d[:,1]); ang=np.abs(np.degrees(np.arctan2(d[:,1],d[:,0])))%90; off=np.minimum(ang,90-ang)
    skew=(l*(off>14)).sum()/l.sum()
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
        for j in range(ny):
            cell=box(xs[i],ys[j],xs[i+1],ys[j+1]); M[i,j]=q.intersection(cell).area>.5*cell.area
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
                        ww=xs[i1+1]-xs[i0]; hh=ys[j1+1]-ys[j0]; ar=ww*hh
                        new=sum((xs[i+1]-xs[i])*(ys[j+1]-ys[j]) for i in range(i0,i1+1) for j in range(j0,j1+1) if not cov[i,j])
                        s=new+ar*.12
                        if new>.02*tot and (best is None or s>best[0]): best=(s,i0,i1,j0,j1,new)
        if best is None: break
        _,i0,i1,j0,j1,new=best; cov[i0:i1+1,j0:j1+1]=True
        out.append((xs[i0],ys[j0],xs[i1+1],ys[j1+1]))
        if (M&~cov).sum()==0: break
    ca,sa=math.cos(a),math.sin(a); r=[]
    for x0,y0,x1,y1 in out:
        cx,cy=(x0+x1)/2,(y0+y1)/2; w,h=x1-x0,y1-y0; X=cx*ca-cy*sa; Y=cx*sa+cy*ca
        r.append((X,Y,ca,sa,w,h) if w>=h else (X,Y,-sa,ca,h,w))
    return r,skew
SD=np.array([-.16,.987]); SK=.65
def shadow(p,others):
    c=np.array(p.exterior.coords); res=[]
    for a,b in zip(c,c[1:]):
        d=b-a; l=np.hypot(*d); 
        if l<2: continue
        n=np.array([d[1],-d[0]])/l
        if n@SD<.45: continue
        for s in np.arange(.8,l-.6,.9):
            q=a+d*s/l; t=np.arange(.6,30,.3); P=q+np.outer(t,SD); v=smp(P[:,0],P[:,1])
            if v is None: return None
            L=v.mean(1); br=(v[:,0]+4)/(v[:,2]+4); dark=(br>1.27)&(L<112)
            k0=next((i for i in range(0,14) if dark[i] and dark[i+1]),None)
            if k0 is None: res.append(0); continue
            k=k0
            while k<len(L)-3 and (dark[k] or dark[k+1] or dark[k+2]): k+=1
            res.append(k*.3+.6)
    return res
adr=collections.defaultdict(list)
for n in NT:
    if 'addr:housenumber' in n['tags'] or 'addr:conscriptionnumber' in n['tags']: adr['n'].append((Point(N[n['id']]),n['tags']))
nms=A['names']
for idx,b in enumerate(B):
    p,t=b['p'],b['t']; b['area']=p.area; b['c']=(p.centroid.x,p.centroid.y)
    wg,sk=wings(p); b['w']=wg; b['skew']=sk
    # nearest named road + distance
    best=None
    for j in rt.query(p.buffer(45)):
        if E[j][2]>3 or E[j][5]&16: continue
        d=p.distance(roads[j])-E[j][4]/2; pen=0 if E[j][2]<3 else 6
        if best is None or d+pen<best[0]: best=(d+pen,d,j)
    b['rd']=best[1] if best else 99; b['road']=best[2] if best else -1
    c=np.array(p.exterior.coords); mids=(c[1:]+c[:-1])/2; f=-1
    if best:
        dd=[]
        for (x,y),d in zip(mids,np.diff(c,axis=0)):
            l=np.hypot(*d); q=roads[best[2]].interpolate(roads[best[2]].project(Point(x,y))); v=np.array([q.x-x,q.y-y]); vl=np.hypot(*v)+1e-6; n=np.array([d[1],-d[0]])/(l+1e-6)
            dd.append((v@n/vl)*1.0*min(l,8)/8*2 - vl/25 if v@n>0 else -9)
        f=int(np.argmax(dd)) if max(dd)>-9 else -1
    b['f']=f
    # party walls
    pw=[]
    nb=[j for j in tr.query(p.buffer(.4)) if j!=idx]
    for k in range(len(c)-1):
        s=LineString([c[k],c[k+1]]); 
        if s.length<1.2: pw.append(0); continue
        m=0
        for j in nb:
            m+=B[j]['p'].buffer(.35).intersection(s).length
        pw.append(1 if m>.6*s.length else 0)
    b['pw']=pw
    # colour
    inn=p.buffer(-.9); 
    if inn.is_empty or inn.area<4: inn=p.buffer(-.4)
    if inn.is_empty: inn=p
    x0,y0,x1,y1=inn.bounds; gx,gy=np.meshgrid(np.arange(x0,x1,.35),np.arange(y0,y1,.35)); 
    from shapely import contains_xy
    m=contains_xy(inn,gx,gy); X,Y=gx[m],gy[m]; b['col']=None; b['h']=None
    if len(X)>5:
        v=smp(X,Y)
        if v is not None:
            L=v.mean(1); hi=v[(L>=np.percentile(L,45))&(L<=np.percentile(L,92))]; b['col']=np.median(hi,0)[::-1]; b['std']=L.std(); b['cols']=(np.percentile(L,15),np.percentile(L,85))
            if p.area>35:
                s=shadow(p,None)
                if s and len(s)>=3: b['h']=float(np.percentile(s,40))*SK; b['hs']=len(s)
pickle.dump(B,open(P('C.pkl'),'wb'))
hs=[b['h'] for b in B if b['h']]; print('with h',len(hs),np.percentile(hs,[5,25,50,75,90,95,99]).round(1))
print('wings',collections.Counter(len(b['w']) if b['w'] else 0 for b in B)); print('skew>.2',sum(b['skew']>.2 for b in B))
def show(oid):
    for b in B:
        if b['id']==oid: print(oid,b['t'].get('name',b['t'].get('building')),round(b['area']),'h',b['h'],'col',b['col'],'w',len(b['w'] or []))
for w in W.values():
    n=w.get('tags',{}).get('name','')
    if 'building' in w.get('tags',{}) and n: show(w['id'])
