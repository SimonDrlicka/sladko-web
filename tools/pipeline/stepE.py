# STEP E (raster version): front fences / gates / side fences / hedges / poles along streets
from geo_common import *
import pickle, numpy as np, random, cv2, time
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union, linemerge
t0=time.time()
A=pickle.load(open('A.pkl','rb')); Bb=pickle.load(open('B.pkl','rb')); C=pickle.load(open('C.pkl','rb')); E=A['gedges']; nm=A['names']
RS=.3
REG=[(-1750,-1150,1150,950),(-750,1700,800,2600),(-3850,750,-2950,1750)]
class Ras:
    def __init__(s,r):
        s.r=r; s.w=int((r[2]-r[0])/RS); s.h=int((r[3]-r[1])/RS); s.bx=box(*r)
        s.b=np.zeros((s.h,s.w,3),np.uint8); s.m=np.zeros((s.h,s.w),np.uint8)
        for i,b in enumerate(C):
            if b['area']>=20 and s.bx.intersects(b['p']): k=i+1; cv2.fillPoly(s.b,[s.px(b['p'].exterior.coords)],(k&255,(k>>8)&255,0),cv2.LINE_8,3)
        s.idx=s.b[...,0].astype(np.int32)|(s.b[...,1].astype(np.int32)<<8); del s.b
        # bits: 1 road,2 other paved,4 walk,8 path,16 blocked(rail,water,park..)
        def add(g,bit):
            m=np.zeros((s.h,s.w),np.uint8); g=g.intersection(s.bx)
            for p in getattr(g,'geoms',[g]):
                if p.geom_type=='Polygon' and not p.is_empty: cv2.fillPoly(m,[s.px(p.exterior.coords)]+[s.px(q.coords) for q in p.interiors],1,cv2.LINE_8,3)
            s.m|=m*bit
        add(A['roads'],1); 
        for m,g in Bb['surf']:
            if m in(3,7): add(g,2)
            if m==4: add(g,4)
            if m==6: add(g,8)
        bl=[Bb['ballast'],Bb['river'].buffer(2),Bb['lakes'].buffer(2),Bb['ditch'].buffer(1)]+[Polygon(l[3]) for l in Bb['lu'] if l[0] in('cemetery','pitch','park') and len(l[3])>3 and Polygon(l[3]).is_valid]+[Polygon(Bb['green'][0]),Polygon([(85,196),(128,215),(128,232),(200,262),(212,300),(190,300),(118,256),(100,240),(80,220)])]
        for g in bl: add(g,16)
    def px(s,c): return np.array([((a[0]-s.r[0])/RS*8,(s.r[3]-a[1])/RS*8) for a in c],np.int32)
    def at(s,X,Y):
        u=((X-s.r[0])/RS).astype(int).clip(0,s.w-1); v=((s.r[3]-Y)/RS).astype(int).clip(0,s.h-1); return s.idx[v,u],s.m[v,u]
RAS=[Ras(r) for r in REG]; print('raster',round(time.time()-t0,1))
by=collections.defaultdict(list)
for i,e in enumerate(E):
    if e[2] in(1,2) and not e[5]&2 and e[3]>0:
        L=LineString(e[6])
        for k,r in enumerate(REG):
            if L.within(box(*r)) and L.length>6: by[(e[3],k)].append((L,e[4],e[2]))
fences=[];gates=[];side=[];poles=[];hed=[]
import mainstreet as MS
from shapely.geometry import Point
DRV=[]
for ax,LL in((MS.Ax(MS.axis(A)),((MS.NW,1),(MS.SE,-1))),(MS.Ax(MS.axis2(A)),((MS.NW2,1),(MS.SE2,-1)))):
    for T,g in LL:
        for q in T: a,b=(q[3],q[4]) if len(q)>3 else q[:2]; s=(a+b)/2; DRV.append(Point(ax.at(s,g*((23.6 if s>250 else 11) if g>0 else (20 if 289<s<1216 else 11) )))) if ax.L.length>900 else DRV.append(Point(ax.at(s,g*(13 if g>0 else 10))))
def runs(ok):
    d=np.diff(np.r_[0,ok.astype(int),0]); return list(zip(np.where(d==1)[0],np.where(d==-1)[0]))
def walkline(R,pts,forb,skipb=True):
    """sample polyline at .25m and return allowed sub-polylines"""
    L=LineString(pts); 
    if L.length<.4: return []
    s=np.arange(0,L.length+1e-6,.25); q=np.array([L.interpolate(x).coords[0] for x in s]) if len(pts)>2 else np.outer(1-s/L.length,pts[0])+np.outer(s/L.length,pts[1])
    b,m=R.at(q[:,0],q[:,1]); ok=(m&forb)==0
    if skipb: ok&=(b==0)
    out=[]
    for a,e in runs(ok):
        if (e-a)*.25>.7: l=LineString(q[a:e]) if e-a>1 else None; out.append(list(l.simplify(.1).coords))
    return out
steps=np.arange(0,46,.3)
for (key,rk),v in sorted(by.items()):
    R=RAS[rk]; rnd=random.Random(key*7+rk); mg=linemerge([x[0] for x in v]) if len(v)>1 else v[0][0]
    W0=float(np.median([x[1] for x in v])); cls=v[0][2]; street=nm[key]
    for L in getattr(mg,'geoms',[mg]):
        if L.length<18: continue
        n=int(L.length); t=np.linspace(.5,L.length-.5,n)
        P=np.array([L.interpolate(x).coords[0] for x in t]); Q=np.array([L.interpolate(min(x+.8,L.length)).coords[0] for x in t])-np.array([L.interpolate(max(x-.8,0)).coords[0] for x in t]); T=Q/np.hypot(Q[:,0],Q[:,1])[:,None]
        info={}
        for sd in(1,-1):
            Nn=np.stack([-T[:,1],T[:,0]],1)*sd; X=P[:,0:1]+Nn[:,0:1]*steps; Y=P[:,1:2]+Nn[:,1:2]*steps; bi,mk=R.at(X,Y)
            hb=bi>0; D=np.where(hb.any(1),steps[hb.argmax(1)],99.); H=np.where(hb.any(1),bi[np.arange(n),hb.argmax(1)]-1,-1)
            rd=(mk&1)>0; own=np.minimum.accumulate(rd|(steps<W0/2),axis=1); oth=rd&~own; od=np.where(oth.any(1),steps[oth.argmax(1)],99.)
            wk=((mk&4)>0)&(steps<13)&(steps<od[:,None]); si=np.where(wk.any(1),steps[wk.argmax(1)],99.); so=np.where(wk.any(1),steps[len(steps)-1-wk[:,::-1].argmax(1)],0.); e0=np.zeros(n)
            # chodník (aj cyklochodník) za širokým zeleným pásom: plot patrí až za posledný súbežný chodník pred domom
            w2=((mk&(4|8))>0)&(steps>W0/2+1.2)&(steps<27)&(steps<od[:,None])&(steps<(D+.6)[:,None]); f2=np.where(w2.any(1),steps[w2.argmax(1)],np.nan); l2=np.where(w2.any(1),steps[len(steps)-1-w2[:,::-1].argmax(1)],np.nan); s2=si.copy(); t2=so.copy()
            for i in range(n):
                a,b=max(0,i-30),min(n,i+31); fa,la=f2[a:b],l2[a:b]
                for v,kind in((la,1),(fa,0)):
                    q=v[~np.isnan(v)]
                    if len(q)<(b-a)*.5: continue
                    m=np.median(q)
                    if (np.abs(q-m)<1.1).mean()<.62: continue
                    if kind: t2[i]=max(t2[i],m)
                    else: s2[i]=min(s2[i],m)
            e0=np.where((t2>so+.01)&(s2<90),1.,0.); si=np.where(e0>0,s2,si); so=np.where(e0>0,t2,so)
            hit=(D<30)&(D<od)
            if hit.sum()<6: info[sd]=(si,None); continue
            p=np.full(n,np.nan)
            for i in range(n):
                a,b=max(0,i-28),min(n,i+29); h=hit[a:b]
                if h.sum()<4: continue
                k=np.percentile(D[a:b][h],14); sw=so[a:b]; sw=np.percentile(sw[sw>0],80 if not e0[i] else 50)+.35 if (sw>0).sum()>8 else 0
                p[i]=max(W0/2+1.6,min(k-.05,W0/2+9.5),sw)
            ps=p.copy()
            for i in range(n):
                w=p[max(0,i-8):i+9]; w=w[~np.isnan(w)]
                if len(w): ps[i]=np.median(w)
            idx=np.where(hit)[0]; j=np.searchsorted(idx,np.arange(n)); lo=idx[np.clip(j-1,0,len(idx)-1)]; hi=idx[np.clip(j,0,len(idx)-1)]
            c=np.where(np.abs(np.arange(n)-lo)<=np.abs(hi-np.arange(n)),lo,hi); par=np.where(np.abs(np.arange(n)-c)<=14,H[c],-1)
            ok=(~np.isnan(ps))&(par>=0)&(ps<od-1.0); info[sd]=(si,ps)
            i=0
            while i<n:
                if not ok[i]: i+=1; continue
                j=i
                while j+1<n and ok[j+1] and par[j+1]==par[i] and abs(ps[j+1]-ps[j])<1.3: j+=1
                if j>i:
                    a=i-1 if i>0 and ok[i-1] and abs(ps[i]-ps[i-1])<1.3 else i
                    pts=[tuple(P[k]+Nn[k]*ps[k]) for k in range(a,j+1)]; pid=int(par[i]); hbp=np.array(C[pid]['p'].exterior.coords)
                    sg=walkline(R,list(LineString(pts).simplify(.12).coords),1|2|8|16)
                    if sg:
                        big=max(sg,key=lambda s:LineString(s).length)
                        for s in sg:
                            l=LineString(s)
                            if s is big and l.length>4.2:
                                d0=np.hypot(*(hbp-np.array(s[0])).T).min(); d1=np.hypot(*(hbp-np.array(s[-1])).T).min()
                                if d1<d0: l=LineString(s[::-1])
                                from shapely.ops import substring
                                g0=.5; gw=3.4 if l.length>5.4 else 2.9; ww=1.0 if l.length>6.8 else 0
                                if street=='Fučíkova': # brána oproti skutočnému vjazdu
                                    c=[l.project(q) for q in DRV if l.distance(q)<7 and .3<l.project(q)<l.length-.3]
                                    if c: g0=float(np.clip(min(c,key=lambda v:abs(v-2))-gw/2,.4,max(.4,l.length-gw-.4)))
                                    if g0+gw+.25+ww>l.length-.2: ww=0
                                a0=l.interpolate(g0); a1=l.interpolate(g0+gw)
                                gates.append((round(a0.x,2),round(a0.y,2),round(a1.x,2),round(a1.y,2),pid,round(float(-Nn[i][0]),3),round(float(-Nn[i][1]),3),round(float(ps[i]-W0/2),1),round(float(ps[i]-si[i]),1) if e0[i] else 0,1 if street=='Fučíkova' else 0))
                                fences.append((pid,list(substring(l,0,g0).coords),0)); e=g0+gw
                                if ww: fences.append((pid,list(substring(l,e+.25,e+.25+ww).coords),2)); e+=.25+ww
                                if l.length-e>.3: fences.append((pid,list(substring(l,e,l.length).coords),0))
                            else: fences.append((pid,s,0))
                    if j+1<n and par[j+1]>=0 and par[j+1]!=par[i]:
                        dep=min(34,od[j]/2-1 if od[j]<90 else 34)
                        if dep>8:
                            for s in walkline(R,[tuple(P[j]+Nn[j]*(ps[j]+.1)),tuple(P[j]+Nn[j]*(ps[j]+dep))],1|2|4|8|16):
                                if LineString(s).length>2.5: side.append((pid,s))
                i=j+1
        if cls==1 and street=='Fučíkova':
            for sd in(1,-1):
                si,ps=info[sd]; Nn=np.stack([-T[:,1],T[:,0]],1)*sd; i=6
                while i<n-6:
                    ln=rnd.randint(7,20); seg=list(range(i,min(n-6,i+ln))); vw=[si[k]-W0/2 for k in seg if si[k]<90]
                    if len(vw)>len(seg)*.7 and np.median(vw)>3.6 and rnd.random()<.75:
                        off=W0/2+min(2.6,np.median(vw)-1.4)
                        for s in walkline(R,list(LineString([tuple(P[k]+Nn[k]*off) for k in seg]).simplify(.15).coords),1|2|4|8):
                            if LineString(s).length>2.5: hed.append((s,round(rnd.uniform(.7,1.05),2)))
                    i+=ln+rnd.randint(3,8)
        best=None
        for sd in(1,-1):
            si,ps=info[sd]; room=np.nanmedian(np.where(si<90,si,ps if ps is not None else 6.))-W0/2
            if best is None or room>best[0]: best=(room,sd)
        sd=best[1]; Nn=np.stack([-T[:,1],T[:,0]],1)*sd; row=[]; x=8+rnd.random()*6; off=W0/2+min(1.5,max(.7,best[0]*.4))
        while x<L.length-4:
            for dx in(0,3,-3,6,-6):
                k=int(np.clip(x+dx,0,n-1)); q=P[k]+Nn[k]*off; b,m=R.at(q[0]+np.array([0,.4,-.4,0,0]),q[1]+np.array([0,0,0,.4,-.4]))
                if not (m&(1|2|16)).any() and not (b>0).any(): row.append((round(q[0],2),round(q[1],2),round(float(-Nn[k][0]),3),round(float(-Nn[k][1]),3))); break
            x+=rnd.uniform(31,37)
        if len(row)>1: poles.append((street,cls,row))
print('fences',len(fences),round(sum(LineString(f[1]).length for f in fences)),'gates',len(gates),'side',len(side),round(sum(LineString(f[1]).length for f in side)),'hedges',len(hed),'pole rows',len(poles),sum(len(r[2]) for r in poles),round(time.time()-t0,1),'s')
pickle.dump(dict(fences=fences,gates=gates,side=side,hed=hed,poles=poles),open('E.pkl','wb'))
x0,y0,x1,y1=-560,-330,-60,70; res=.33; im=(ortho(x0,y0,x1,y1,res,18)*.8).astype(np.uint8)
P2=lambda c:np.array([((a[0]-x0)/res*8,(y1-a[1])/res*8) for a in c],np.int32)
for f in fences: cv2.polylines(im,[P2(f[1])],False,(0,255,255) if f[2]==0 else (255,0,255),1,cv2.LINE_AA,3)
for f in side: cv2.polylines(im,[P2(f[1])],False,(0,160,255),1,cv2.LINE_AA,3)
for g in gates: cv2.polylines(im,[P2([g[:2],g[2:4]])],False,(0,0,255),2,cv2.LINE_AA,3)
for h in hed: cv2.polylines(im,[P2(h[0])],False,(0,255,0),2,cv2.LINE_AA,3)
for _,_,r in poles:
    for q in r: cv2.circle(im,tuple(int(v)//8 for v in P2([q[:2]])[0]),4,(255,255,255),1,cv2.LINE_AA)
cv2.imwrite('e1.jpg',im,[cv2.IMWRITE_JPEG_QUALITY,88])
