import sys,pickle; sys.path.insert(0,'.')
from geo_common import *
from shapely.geometry import LineString,box,Point
from shapely.ops import unary_union
import os,math
A=pickle.load(open('A.pkl','rb')); REG=[(-1750,-1150,-300,-100),(-300,-1150,1150,-100),(-1750,-100,-300,950),(-300,-100,1150,950),(1900,50,2750,950),(-750,1700,800,2600),(-3850,750,-2950,1750)]
R=unary_union([box(*r) for r in REG]); W=box(-4000,-2800,3400,2800)
L=[LineString(e[6]) for e in A['gedges'] if e[2]<=2 and len(e[6])>1]; print(A['gedges'][0][:6]); U=unary_union(L).intersection(W).difference(R); print('dlzka ciest mimo',round(U.length)); C=U.buffer(70); print('plocha km2',C.area/1e6)
z=18; n=2**z; need=set()
x0,y0,x1,y1=C.bounds; st=60
import numpy as np
from shapely import contains_xy
xs=np.arange(x0,x1,st); ys=np.arange(y0,y1,st); X,Y=np.meshgrid(xs,ys); m=contains_xy(U.buffer(110),X,Y)
for x,y in zip(X[m],Y[m]):
    lon=lon0+x/kx; lat=lat0+y/ky; px=(lon+180)/360*n; py=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n; need.add((int(px),int(py)))
miss=[t for t in need if not os.path.exists(f'tiles/{z}/{t[0]}/{t[1]}.jpg')]; print('dlazdic',len(need),'chyba',len(miss)); pickle.dump((C,miss),open('corr.pkl','wb'))
