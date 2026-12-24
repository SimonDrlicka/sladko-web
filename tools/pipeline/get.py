import sys,os,zipfile,urllib.request,concurrent.futures as cf,time
ids=sys.argv[1:]; t0=time.time()
def g(i):
    d=f'src/{i}'; 
    if os.path.isdir(d) and any(f.endswith('.jpg') or f.endswith('.png') for f in os.listdir(d)): return i,'cached'
    os.makedirs(d,exist_ok=True); z=f'zip_{i}.zip'
    for ext in ('1K-JPG','1K-PNG'):
        try:
            b=urllib.request.urlopen(urllib.request.Request(f'https://ambientcg.com/get?file={i}_{ext}.zip',headers={'User-Agent':'asset-fetch/1.0'}),timeout=45).read(); open(z,'wb').write(b)
            with zipfile.ZipFile(z) as f:
                for n in f.namelist():
                    b2=os.path.basename(n)
                    if b2 and b2==n and b2.lower().endswith(('.jpg','.png')) and not b2.endswith('_PREVIEW.jpg'): open(os.path.join(d,b2),'wb').write(f.read(n))
            os.remove(z); return i,f'{len(b)//1024}KB '+' '.join(x.split('_')[-1] for x in sorted(os.listdir(d)))
        except Exception as e: err=repr(e)[:80]
    return i,'ERR '+err
with cf.ThreadPoolExecutor(8) as ex:
    for r in ex.map(g,ids): print(*r)
print(round(time.time()-t0),'s')
