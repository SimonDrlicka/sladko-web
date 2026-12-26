# krok Z: zápis výsledku do hry
from g_common import *
import shutil
DST=os.path.dirname(TOWN); shutil.copy(P('galanta_5.json'),DST+'/galanta.json')
for f in sorted(os.listdir(P('out'))): shutil.copy(P('out/'+f),DST+'/'+f); print(f,os.path.getsize(DST+'/'+f)//1024,'KB')
print('galanta.json',os.path.getsize(DST+'/galanta.json')//1024,'KB')
