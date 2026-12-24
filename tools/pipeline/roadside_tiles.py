# dlazdice z18 popri cestach mimo mesta (setrne: 3 vlakna, pauza)
import os,time,pickle,urllib.request,urllib.error,collections,concurrent.futures as cf
root='./tiles'; z=18; C,miss=pickle.load(open('./corr.pkl','rb'))
def get(t):
    x,y=t; p=f'{root}/{z}/{x}/{y}.jpg'
    if os.path.exists(p) and os.path.getsize(p)>0: return 'cached'
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for k in range(4):
        try:
            r=urllib.request.Request(f'https://ofmozaika.tiles.freemap.sk/{z}/{x}/{y}.jpg',headers={'User-Agent':'osm-extract-script/1.0'}); b=urllib.request.urlopen(r,timeout=30).read(); open(p,'wb').write(b); time.sleep(.25); return 'ok'
        except urllib.error.HTTPError as e:
            if e.code==404: return '404'
            time.sleep(2*(k+1))
        except Exception: time.sleep(2*(k+1))
    return 'fail'
t0=time.time(); c=collections.Counter()
with cf.ThreadPoolExecutor(3) as ex:
    for r in ex.map(get,sorted(miss)): c[r]+=1
print(len(miss),dict(c),round(time.time()-t0),'s')
