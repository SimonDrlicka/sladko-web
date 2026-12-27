# Výšky haldy niklovky z modelu Copernicus DEM GLO-30 (radar, 30 m, roky 2011 až 2015). Z verejného úložiska stiahne len dlaždicu s haldou a uloží výrez.
# Spúšťa sa z priečinka work/sered, píše glo30.npz: a = výšky v m n. m., r = riadok a stĺpec výrezu v dlaždici N48 E017.
# Uvádza sa: © DLR e.V. 2010-2014 a © Airbus Defence and Space GmbH 2014-2018, poskytnuté v programe COPERNICUS Európskou úniou a ESA.
import math,os,struct,sys,urllib.request,zlib
import numpy as np
U='https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N48_00_E017_00_DEM/Copernicus_DSM_COG_10_N48_00_E017_00_DEM.tif'
LA,LO,KX=48.2030,17.6420,math.cos(math.radians(48.2030))*111320; X0,Y0,X1,Y1=6100,6400,7400,7900     # počiatok hry a výrez v metroch
def cast(a,n): return urllib.request.urlopen(urllib.request.Request(U,headers={'User-Agent':'osm-extract-script/1.0','Range':'bytes=%d-%d'%(a,a+n-1)}),timeout=60).read()
def hlavicka():
    H=cast(0,65536); o=struct.unpack('<I',H[4:8])[0]; T={}; V={1:1,2:1,3:2,4:4,11:4,12:8}; F={1:'B',3:'H',4:'I',11:'f',12:'d'}
    for i in range(struct.unpack('<H',H[o:o+2])[0]):
        t,f,c,v=struct.unpack('<HHII',H[o+2+i*12:o+14+i*12]); n=V[f]*c; p=o+10+i*12 if n<=4 else v; b=H[p:p+n] if p+n<=len(H) else cast(p,n); T[t]=struct.unpack('<%d%s'%(c,F[f]),b) if f in F else b
    return T
def dlazdica(T,i,j):
    n,m=T[322][0],T[323][0]; k=j*((T[256][0]+n-1)//n)+i; a=np.frombuffer(zlib.decompress(cast(T[324][k],T[325][k])),np.uint8).reshape(m,n*4)
    return np.cumsum(a,1,dtype=np.uint8).reshape(m,4,n)[:,::-1,:].transpose(0,2,1).copy().view('<f4')[...,0]     # desatinné čísla po bajtoch, PREDICTOR=3
def index(T,x,y): sx,sy=T[33550][:2]; return (LA+y/111132-T[33922][4])/-sy,(LO+x/KX-T[33922][3])/sx              # riadok a stĺpec, hodnota platí pre stred bodu
if __name__=='__main__':
    if os.path.exists('glo30.npz') and '--znova' not in sys.argv: print('glo30.npz už je'); sys.exit()
    T=hlavicka(); n=T[322][0]; r0,c0=(int(math.floor(v)) for v in index(T,X0,Y1)); r1,c1=(int(math.ceil(v)) for v in index(T,X1,Y0)); D={(i,j):dlazdica(T,i,j) for i in range(c0//n,c1//n+1) for j in range(r0//n,r1//n+1)}
    a=np.array([[D[c//n,r//n][r%n,c%n] for c in range(c0,c1+1)] for r in range(r0,r1+1)],np.float32); np.savez('glo30.npz',a=a,r=np.array([r0,c0])); print('výrez',a.shape,'od',a.min().round(1),'do',a.max().round(1),'m n. m.')
