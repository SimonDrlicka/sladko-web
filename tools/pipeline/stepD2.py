# STEP D2: stromy popri cestách mimo podrobne spracovaných častí (rovnaká detekcia ako stepD, pás 70 m)
import pickle,sys,numpy as np
from multiprocessing import Pool
from shapely.geometry import box
from shapely import contains_xy
from stepD import work,REG
if __name__=='__main__':
    C,_=pickle.load(open('corr.pkl','rb')); x0,y0,x1,y1=C.bounds; S=300; cells=[]
    for i in range(int((x1-x0)//S)+1):
        for j in range(int((y1-y0)//S)+1):
            r=(x0+i*S,y0+j*S,x0+(i+1)*S,y0+(j+1)*S)
            if box(*r).intersects(C): cells.append(r)
    print('buniek',len(cells))
    with Pool(6) as p: res=p.map(work,cells,chunksize=2)
    T=np.array([t for r in res for t in r]); m=contains_xy(C,T[:,0],T[:,1])
    for r in REG: m&=~((T[:,0]>r[0])&(T[:,0]<r[2])&(T[:,1]>r[1])&(T[:,1]<r[3]))
    T=T[m]; print('stromov',len(T)); print(np.percentile(T[:,2],[5,25,50,75,95]).round(2),np.percentile(T[:,3],[5,25,50,75,95]).round(2)); pickle.dump(T,open('D2.pkl','wb'))
