# STEP D3: vyradí falošné stromy v poliach (kukurica, repa) a uloží stromy popri cestách pre krok I (lesy ďalej od ciest dopĺňa hra: data.ts woods())
import pickle,json,numpy as np,random,math
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
from shapely import contains_xy,distance,points
T=pickle.load(open('D2.pkl','rb')); d=json.load(open('town_prev.json')); A=pickle.load(open('A.pkl','rb')); C,_=pickle.load(open('corr.pkl','rb'))
F={}
for l in d['lu']:
    k,r=l[0],l[3]
    if len(r)>=8: F.setdefault(k,[]).append(Polygon([(r[i]/100,r[i+1]/100) for i in range(0,len(r)-1,2)]).buffer(0))
F={k:unary_union(v) for k,v in F.items()}; E=Polygon(); field=F.get('field',E); wood=unary_union([F.get(k,E) for k in('forest','scrub','treerow')])
R=unary_union([LineString(e[6]) for e in A['gedges'] if e[2]<=2 and len(e[6])>1])
ok=(T[:,5]>=.10)&(T[:,7]<=.84)&(T[:,4]<90); T=T[ok]; print('farba',len(T))
dr=distance(R,points(T[:,0],T[:,1])); inf=contains_xy(field,T[:,0],T[:,1]); inw=contains_xy(wood.buffer(4),T[:,0],T[:,1])
m=inw|~inf|(dr<13); T=T[m]; dr=dr[m]; print('po vyradeni poli',len(T))
# výška: rady pri ceste aspoň 1,5 násobok polomeru, les vyšší
T[:,3]=np.maximum(T[:,3],np.clip(T[:,2]*1.9,3.2,11)); inw=contains_xy(wood.buffer(2),T[:,0],T[:,1]); T[inw,3]=np.maximum(T[inw,3],8.5)
# hustý porast (les, remízka): aspoň 4 susedia do 9 m alebo plocha lesa -> lesný strom s korunou až po zem (r/g = 0.50 je značka pre hru)
from scipy.spatial import cKDTree
kt=cKDTree(T[:,:2]); nb=np.array([len(q)-1 for q in kt.query_ball_point(T[:,:2],9)]); far=distance(R,points(T[:,0],T[:,1])); w=((nb>=4)|contains_xy(wood.buffer(2),T[:,0],T[:,1]))&(far>5); T[w,7]=.5; print('lesnych',int(w.sum()))
T[:,6]=np.minimum(T[:,6],1.06) # v nížinných lesoch a stromoradiach nie sú smreky
o=[]
for x,y,r,h,L,ex,br,rg in T: o+= [round(x*10),round(y*10),round(r*10),round(h*10),round(L),round(ex*500+50),round(br*100),round(rg*100)]
pickle.dump(o,open('D3.pkl','wb')); print('spolu',len(o)//8)
