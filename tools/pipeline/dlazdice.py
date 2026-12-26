# dlaždice ortofota v obdĺžniku: dlazdice.py z x0,y0,x1,y1 … (metre v miestnych súradniciach); ukladá do tiles/z/x/y.jpg v pracovnom priečinku
# šetrne: 3 vlákna, pauza, opakovanie; čo už je stiahnuté, sa neberie znova
import sys,os,time,math,urllib.request,urllib.error,collections,concurrent.futures as cf
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from geo_common import ll
z=int(sys.argv[1]); n=2**z; T=set()
def t(x,y): la,lo=ll(x,y); return int((lo+180)/360*n),int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
for a in sys.argv[2:]:
    x0,y0,x1,y1=map(float,a.split(',')); p,q=t(x0,y1),t(x1,y0); T|={(i,j) for i in range(p[0],q[0]+1) for j in range(p[1],q[1]+1)}
def get(k):
    x,y=k; p=f'tiles/{z}/{x}/{y}.jpg'
    if os.path.exists(p) and os.path.getsize(p)>0: return 'mame'
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for i in range(4):
        try:
            r=urllib.request.Request(f'https://ofmozaika.tiles.freemap.sk/{z}/{x}/{y}.jpg',headers={'User-Agent':'osm-extract-script/1.0'}); b=urllib.request.urlopen(r,timeout=30).read(); open(p,'wb').write(b); time.sleep(.25); return 'ok'
        except urllib.error.HTTPError as e:
            if e.code==404: return '404'
            time.sleep(2*(i+1))
        except Exception: time.sleep(2*(i+1))
    return 'chyba'
t0=time.time(); c=collections.Counter()
with cf.ThreadPoolExecutor(3) as ex:
    for i,r in enumerate(ex.map(get,sorted(T))):
        c[r]+=1
        if i%200==199: print(i+1,'/',len(T),dict(c),round(time.time()-t0),'s',flush=True)
print('z',z,len(T),dict(c),round(time.time()-t0),'s')
