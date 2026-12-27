# krok Z: zápis výsledku do hry
from g_common import *
import shutil
DST=DATA; shutil.copy(P(MENO+'_5.json'),DST+'/'+MENO+'.json')
for f in sorted(os.listdir(P('out'))): shutil.copy(P('out/'+f),DST+'/'+f); print(f,os.path.getsize(DST+'/'+f)//1024,'KB')
print(MENO+'.json',os.path.getsize(DST+'/'+MENO+'.json')//1024,'KB')
