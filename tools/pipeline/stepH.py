# STEP H: terrain relief – river banks, dykes, bridge decks, clipped per chunk; appended to town.json
import json,pickle,time,shapely
from shapely.geometry import Polygon,box,Point,LineString
from shapely.ops import unary_union
from shapely import STRtree
t0=time.time(); d=json.load(open('out/town.json')); B=pickle.load(open('B.pkl','rb')); A=pickle.load(open('A.pkl','rb')); CH=200; X0,Y0,X1,Y1=d['bounds']
W=box(X0,Y0,X1,Y1); polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>.4]
big=unary_union([B['river'],B['lakes']]).intersection(W).buffer(0).simplify(.5); dit=B['ditch'].intersection(W).buffer(0).simplify(.4).difference(big.buffer(4))
BB,BD=3.6,1.7   # breh rieky: šírka, hĺbka; priekopa 1.8/0.8
bank=big.buffer(BB,join_style=1,quad_segs=2).simplify(.4); dbank=dit.buffer(1.8,quad_segs=2).simplify(.3).difference(bank)
roads=A['roads']; blds=None
C=pickle.load(open('C.pkl','rb')); cut=unary_union([c['p'].buffer(1) for c in C if c['p'].distance(bank)<8]) if True else None
dy=[LineString(p) if not hasattr(p,'geom_type') else p for p in B['dyke']]; dyl=unary_union(dy)
near=[LineString(e[6]).buffer(e[4]/2+7) for e in A['gedges'] if LineString(e[6]).distance(dyl)<20]; nr=unary_union(near+[B['ballast'].buffer(8)]+[c['p'].buffer(4) for c in C if c['p'].distance(dyl)<14])
crest=dyl.buffer(1.4,cap_style=2).difference(nr).difference(bank.buffer(5)); crest=unary_union([p for p in polys(crest) if p.area>30]).simplify(.3); toe=crest.buffer(5.2,quad_segs=2).difference(bank).difference(unary_union(near)).simplify(.4); HD=2.1
print('prep',round(time.time()-t0,1),'dyke crest',round(crest.area),'bank',round(bank.area))
gnd=[];slope=[];deck=[];wat=[]
R=lambda r:[int(round(v*100)) for p in list(r.coords)[:-1] for v in p]
wetall=unary_union([bank,dbank,toe]); parts=polys(wetall); T=STRtree(parts)
def clip(g,b): return shapely.clip_by_rect(g,*b.bounds) if not g.is_empty else g
for cx in range(X0//CH,X1//CH):
    for cy in range(Y0//CH,Y1//CH):
        b=box(cx*CH,cy*CH,(cx+1)*CH,(cy+1)*CH)
        if not any(parts[i].intersects(b) for i in T.query(b)): continue
        b2=b.buffer(12); loc=lambda g: g.intersection(b2)
        lb,ld,lt,lw,lq,lc=[loc(g) for g in(bank,dbank,toe,big,dit,crest)]
        g=b.difference(lb).difference(ld).difference(lt); gnd.append([cx,cy]+[[R(p.exterior)]+[R(h) for h in p.interiors if Polygon(h).area>.5] for p in polys(g)])
        def add(area,inner,depth,wid):
            for p in polys(area.difference(inner).intersection(b)):
                p=p.segmentize(12); rs=[p.exterior]+[h for h in p.interiors if Polygon(h).area>.3]
                hs=[[int(round(100*depth*(1-min(1,Point(q).distance(inner)/wid)))) for q in list(r.coords)[:-1]] for r in rs]; slope.append([cx,cy]+[[R(r),h] for r,h in zip(rs,hs)])
        if not lb.is_empty: add(lb,lw,-BD,BB)
        if not ld.is_empty: add(ld,lq,-.8,1.8)
        if not lt.is_empty:
            add(lt,lc,HD,5.2)
            for p in polys(lc.intersection(b)): slope.append([cx,cy]+[[R(r),[int(HD*100)]*(len(r.coords)-1)] for r in [p.exterior]+list(p.interiors)])
        for k,g2 in((0,lw),(1,lq)):
            for p in polys(g2.intersection(b)): wat.append([cx,cy,k]+[R(r) for r in [p.exterior]+list(p.interiors)])
        rd=roads.intersection(b).intersection(unary_union([lb.buffer(.6),ld.buffer(.6)]))
        for p in polys(rd):
            if p.area>3: deck.append([cx,cy]+[R(r) for r in [p.exterior]+[h for h in p.interiors]])
d['gnd']=gnd; d['slope']=slope; d['deck']=deck; d['wat']=wat; d.pop('water',None); d.pop('dykes',None)
s=json.dumps(d,ensure_ascii=False,separators=(',',':')); open('out/town.json','w').write(s); print('chunks',len(gnd),'slope',len(slope),'deck',len(deck),'wat',len(wat),len(s)//1024,'KB',round(time.time()-t0,1),'s')
