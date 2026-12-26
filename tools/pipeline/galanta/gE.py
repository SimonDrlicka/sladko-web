# krok E: predné ploty, brány, bočné ploty a stĺpy pozdĺž ulíc; ulice podľa mena, bezmenné podľa cesty
from g_common import *
import random,cv2,multiprocessing as mp
from shapely.ops import substring
from shapely import STRtree
N,W,_,_=union(); A=pickle.load(open(P('A.pkl'),'rb')); Bb=pickle.load(open(P('B.pkl'),'rb')); C=pickle.load(open(P('C.pkl'),'rb')); E=[tuple(e) for e in A['edges']]; names=A['names']; RS=.3
CT=STRtree([b['p'] for b in C]); SF=[(m,g) for m,g in Bb['surf']]; BL=[Bb['ballast'],Bb['river'].buffer(2),Bb['lakes'].buffer(2),Bb['ditch'].buffer(1)]+[clean(Polygon(l[3])) for l in Bb['luall'] if l[0] in('cemetery','pitch','park','playground','track') and len(l[3])>3]
# pri týchto domoch plot nebýva: bytovky, verejné a priemyselné budovy, obchody
NOF={i for i,b in enumerate(C) if b['t']['building'] in('apartments','retail','commercial','office','church','chapel','school','kindergarten','hospital','train_station','public','civic','garages','garage','hotel','sports_centre','kiosk','roof','service','warehouse','industrial','transportation') or b['t'].get('amenity') or b['t'].get('shop') or b['t'].get('office') or b['t'].get('tourism') or(b['t'].get('building:levels','').isdigit() and int(b['t']['building:levels'])>3) or b['area']>420}
class Ras:
    def __init__(s,r):
        s.r=r; s.w=int((r[2]-r[0])/RS); s.h=int((r[3]-r[1])/RS); s.bx=box(*r); s.b=np.zeros((s.h,s.w,3),np.uint8); s.m=np.zeros((s.h,s.w),np.uint8)
        for i in CT.query(s.bx):
            b=C[i]
            if b['area']>=20: k=int(i)+1; cv2.fillPoly(s.b,[s.px(b['p'].exterior.coords)],(k&255,(k>>8)&255,0),cv2.LINE_8,3)
        s.idx=s.b[...,0].astype(np.int32)|(s.b[...,1].astype(np.int32)<<8); del s.b
        def add(g,bit):
            m=np.zeros((s.h,s.w),np.uint8); g=g.intersection(s.bx)
            for p in getattr(g,'geoms',[g]):
                if p.geom_type=='Polygon' and not p.is_empty: cv2.fillPoly(m,[s.px(p.exterior.coords)]+[s.px(q.coords) for q in p.interiors],1,cv2.LINE_8,3)
            s.m|=m*bit
        add(A['roads'],1)
        for m,g in SF:
            if m==3: add(g,2)
            if m in(4,7): add(g,4)
            if m==6: add(g,8)
        for g in BL:
            if g.intersects(s.bx): add(g,16)
    def px(s,c): return np.array([((a[0]-s.r[0])/RS*8,(s.r[3]-a[1])/RS*8) for a in c],np.int32)
    def at(s,X,Y): u=((X-s.r[0])/RS).astype(int).clip(0,s.w-1); v=((s.r[3]-Y)/RS).astype(int).clip(0,s.h-1); return s.idx[v,u],s.m[v,u]
by=collections.defaultdict(list)
for e in E:
    if e[2] in(1,2) and not e[5]&2:
        L=LineString(e[6]).intersection(DET.buffer(-1))
        for q in lns(L,6): by[names[e[3]] or 'c%d'%e[7]].append((q,e[4],e[2]))
def runs(ok): d=np.diff(np.r_[0,ok.astype(int),0]); return list(zip(np.where(d==1)[0],np.where(d==-1)[0]))
def walkline(R,pts,forb,skipb=True):
    L=LineString(pts)
    if L.length<.4: return []
    s=np.arange(0,L.length+1e-6,.25); q=np.array([L.interpolate(x).coords[0] for x in s]) if len(pts)>2 else np.outer(1-s/L.length,pts[0])+np.outer(s/L.length,pts[1]); b,m=R.at(q[:,0],q[:,1]); ok=(m&forb)==0
    if skipb: ok&=(b==0)
    return [list(LineString(q[a:e]).simplify(.1).coords) for a,e in runs(ok) if(e-a)*.25>.7]
steps=np.arange(0,46,.3)
def street(job):
    key,v=job; fences=[];gates=[];side=[];poles=[]; rnd=random.Random(sum(map(ord,key))*7); mg=linemerge([x[0] for x in v]) if len(v)>1 else v[0][0]; W0=float(np.median([x[1] for x in v])); cls=v[0][2]
    for L0 in getattr(mg,'geoms',[mg]):
        if L0.length<18: continue
        for k0 in range(max(1,round(L0.length/500))):   # dlhé ulice po kusoch, nech raster ostane malý
            K=max(1,round(L0.length/500)); L=substring(L0,L0.length*k0/K,L0.length*(k0+1)/K); x0,y0,x1,y1=L.bounds; R=Ras((x0-55,y0-55,x1+55,y1+55)); n=int(L.length); t=np.linspace(.5,L.length-.5,n); P_=np.array([L.interpolate(x).coords[0] for x in t]); Q=np.array([L.interpolate(min(x+.8,L.length)).coords[0] for x in t])-np.array([L.interpolate(max(x-.8,0)).coords[0] for x in t]); T=Q/np.hypot(Q[:,0],Q[:,1])[:,None]; info={}
            for sd in(1,-1):
                Nn=np.stack([-T[:,1],T[:,0]],1)*sd; X=P_[:,0:1]+Nn[:,0:1]*steps; Y=P_[:,1:2]+Nn[:,1:2]*steps; bi,mk=R.at(X,Y); hb=bi>0; D=np.where(hb.any(1),steps[hb.argmax(1)],99.); H=np.where(hb.any(1),bi[np.arange(n),hb.argmax(1)]-1,-1)
                rd=(mk&1)>0; own=np.minimum.accumulate(rd|(steps<W0/2),axis=1); oth=rd&~own; od=np.where(oth.any(1),steps[oth.argmax(1)],99.); wk=((mk&4)>0)&(steps<13)&(steps<od[:,None]); si=np.where(wk.any(1),steps[wk.argmax(1)],99.); so=np.where(wk.any(1),steps[len(steps)-1-wk[:,::-1].argmax(1)],0.); e0=np.zeros(n)
                w2=((mk&(4|8))>0)&(steps>W0/2+1.2)&(steps<27)&(steps<od[:,None])&(steps<(D+.6)[:,None]); f2=np.where(w2.any(1),steps[w2.argmax(1)],np.nan); l2=np.where(w2.any(1),steps[len(steps)-1-w2[:,::-1].argmax(1)],np.nan); s2=si.copy(); t2=so.copy()
                for i in range(n):
                    a,b=max(0,i-30),min(n,i+31); fa,la=f2[a:b],l2[a:b]
                    for vv,kind in((la,1),(fa,0)):
                        q=vv[~np.isnan(vv)]
                        if len(q)<(b-a)*.5: continue
                        m=np.median(q)
                        if(np.abs(q-m)<1.1).mean()<.62: continue
                        if kind: t2[i]=max(t2[i],m)
                        else: s2[i]=min(s2[i],m)
                e0=np.where((t2>so+.01)&(s2<90),1.,0.); si=np.where(e0>0,s2,si); so=np.where(e0>0,t2,so); hit=(D<30)&(D<od)
                if hit.sum()<6: info[sd]=(si,None); continue
                p=np.full(n,np.nan)
                for i in range(n):
                    a,b=max(0,i-28),min(n,i+29); h=hit[a:b]
                    if h.sum()<4: continue
                    k=np.percentile(D[a:b][h],14); sw=so[a:b]; sw=np.percentile(sw[sw>0],80 if not e0[i] else 50)+.35 if(sw>0).sum()>8 else 0; p[i]=max(W0/2+1.6,min(k-.05,W0/2+9.5),sw)
                ps=p.copy()
                for i in range(n):
                    w=p[max(0,i-8):i+9]; w=w[~np.isnan(w)]
                    if len(w): ps[i]=np.median(w)
                idx=np.where(hit)[0]; j=np.searchsorted(idx,np.arange(n)); lo=idx[np.clip(j-1,0,len(idx)-1)]; hi=idx[np.clip(j,0,len(idx)-1)]; c=np.where(np.abs(np.arange(n)-lo)<=np.abs(hi-np.arange(n)),lo,hi); par=np.where(np.abs(np.arange(n)-c)<=14,H[c],-1); ok=(~np.isnan(ps))&(par>=0)&(ps<od-1.0)&~np.isin(par,list(NOF)); info[sd]=(si,ps); i=0
                while i<n:
                    if not ok[i]: i+=1; continue
                    j=i
                    while j+1<n and ok[j+1] and par[j+1]==par[i] and abs(ps[j+1]-ps[j])<1.3: j+=1
                    if j>i:
                        a=i-1 if i>0 and ok[i-1] and abs(ps[i]-ps[i-1])<1.3 else i; pts=[tuple(P_[k]+Nn[k]*ps[k]) for k in range(a,j+1)]; pid=int(par[i]); hbp=np.array(C[pid]['p'].exterior.coords); sg=walkline(R,list(LineString(pts).simplify(.12).coords),1|2|8|16)
                        if sg:
                            big=max(sg,key=lambda s:LineString(s).length)
                            for s in sg:
                                l=LineString(s)
                                if s is big and l.length>4.2:
                                    d0=np.hypot(*(hbp-np.array(s[0])).T).min(); d1=np.hypot(*(hbp-np.array(s[-1])).T).min()
                                    if d1<d0: l=LineString(s[::-1])
                                    g0=.5; gw=3.4 if l.length>5.4 else 2.9; ww=1.0 if l.length>6.8 else 0; a0=l.interpolate(g0); a1=l.interpolate(g0+gw)
                                    gates.append((round(a0.x,2),round(a0.y,2),round(a1.x,2),round(a1.y,2),pid,round(float(-Nn[i][0]),3),round(float(-Nn[i][1]),3),round(float(ps[i]-W0/2),1),round(float(ps[i]-si[i]),1) if e0[i] else 0,0)); fences.append((pid,list(substring(l,0,g0).coords),0)); e=g0+gw
                                    if ww: fences.append((pid,list(substring(l,e+.25,e+.25+ww).coords),2)); e+=.25+ww
                                    if l.length-e>.3: fences.append((pid,list(substring(l,e,l.length).coords),0))
                                else: fences.append((pid,s,0))
                        if j+1<n and par[j+1]>=0 and par[j+1]!=par[i]:
                            dep=min(34,od[j]/2-1 if od[j]<90 else 34)
                            if dep>8:
                                for s in walkline(R,[tuple(P_[j]+Nn[j]*(ps[j]+.1)),tuple(P_[j]+Nn[j]*(ps[j]+dep))],1|2|4|8|16):
                                    if LineString(s).length>2.5: side.append((pid,s))
                    i=j+1
            best=None
            for sd in(1,-1):
                si,ps=info[sd]; rr=np.where(si<90,si,ps if ps is not None else 6.); room=(np.nanmedian(rr) if not np.isnan(rr).all() else 6.)-W0/2
                if best is None or room>best[0]: best=(room,sd)
            sd=best[1]; Nn=np.stack([-T[:,1],T[:,0]],1)*sd; row=[]; x=8+rnd.random()*6; off=W0/2+min(1.5,max(.7,best[0]*.4))
            while x<L.length-4:
                for dx in(0,3,-3,6,-6):
                    k=int(np.clip(x+dx,0,n-1)); q=P_[k]+Nn[k]*off; b,m=R.at(q[0]+np.array([0,.4,-.4,0,0]),q[1]+np.array([0,0,0,.4,-.4]))
                    if not(m&(1|2|16)).any() and not(b>0).any(): row.append((round(q[0],2),round(q[1],2),round(float(-Nn[k][0]),3),round(float(-Nn[k][1]),3))); break
                x+=rnd.uniform(31,37)
            if len(row)>1: poles.append((key,cls,row))
    return fences,gates,side,poles
if __name__=='__main__':
    t0=time.time(); F=[];Gt=[];Si=[];Po=[]
    with mp.get_context('fork').Pool(6) as pool:
        for f,g,s,p in pool.imap(street,sorted(by.items()),chunksize=4): F+=f; Gt+=g; Si+=s; Po+=p
    print('ulice',len(by),'ploty',len(F),round(sum(LineString(f[1]).length for f in F)),'brany',len(Gt),'bocne',len(Si),'rady stlpov',len(Po),sum(len(r[2]) for r in Po),round(time.time()-t0,1),'s'); pickle.dump(dict(fences=F,gates=Gt,side=Si,hed=[],poles=Po),open(P('E.pkl'),'wb'))
