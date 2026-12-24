import json,math,os,collections
import numpy as np
lat0,lon0=48.2030,17.6420; kx=math.cos(math.radians(lat0))*111320; ky=111132
ROOT='.'
def xy(la,lo): return ((lo-lon0)*kx,(la-lat0)*ky)
def ll(x,y): return (lat0+y/ky, lon0+x/kx)
_d=None
def osm():
    global _d
    if _d is None:
        d=json.load(open(ROOT+'/geo/osm.json'))['elements']
        N={e['id']:xy(e['lat'],e['lon']) for e in d if e['type']=='node'}
        W={}
        for e in d:
            if e['type']=='way' and (e['id'] not in W or 'tags' in e): W[e['id']]=e
        R=[e for e in d if e['type']=='relation']
        NT=[e for e in d if e['type']=='node' and 'tags' in e]
        _d=(N,W,R,NT)
    return _d
def ortho(x0,y0,x1,y1,res,z):
    """returns BGR image, row 0 = y1 (north up)"""
    import cv2
    w=int(round((x1-x0)/res)); h=int(round((y1-y0)/res)); n=2**z
    xs=x0+(np.arange(w)+.5)*res; ys=y1-(np.arange(h)+.5)*res
    lon=lon0+xs/kx; lat=lat0+ys/ky
    px=(lon+180)/360*n*256; py=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n*256
    tx0,tx1=int(px.min()//256),int(px.max()//256); ty0,ty1=int(py.min()//256),int(py.max()//256)
    M=np.zeros(((ty1-ty0+1)*256,(tx1-tx0+1)*256,3),np.uint8)
    for tx in range(tx0,tx1+1):
        for ty in range(ty0,ty1+1):
            p=f'{ROOT}/tiles/{z}/{tx}/{ty}.jpg'
            if os.path.exists(p):
                t=cv2.imread(p)
                if t is not None: M[(ty-ty0)*256:(ty-ty0+1)*256,(tx-tx0)*256:(tx-tx0+1)*256]=t
    mx=np.repeat((px-tx0*256-.5)[None,:],h,0).astype(np.float32); my=np.repeat((py-ty0*256-.5)[:,None],w,1).astype(np.float32)
    return cv2.remap(M,mx,my,cv2.INTER_AREA if False else cv2.INTER_CUBIC)
