# krok I: spevnené dvory a parkoviská zo snímky (klasifikátor z mesta, hard1/hard3) -> galanta_2.json
from g_common import *
import shutil
shutil.copy(SRC+'/hard.npz',UP+'/hard.npz'); os.chdir(UP); import hard1; NEW=json.load(open(P('galanta_1.json'))); hard1.d=NEW
bc=np.array([[np.mean(b[11][::2])/100,np.mean(b[11][1::2])/100] for b in NEW['b']]); BX=[]
for x in range(3400,9200,600):
    for y in range(-3000,4000,600):
        q=box(x,y,min(x+600,9200),min(y+600,4000))
        if q.intersection(WB).area<1e4 or not DET.intersects(q): continue
        if ((bc[:,0]>x)&(bc[:,0]<x+600)&(bc[:,1]>y)&(bc[:,1]<y+600)).sum()>4: BX.append((x,y,x+600,y+600))
src=open(SRC+'/hard3.py').read(); a=src.index('BOXES=['); b=src.index('\n',a); src=src[:a]+'BOXES='+repr(BX)+src[b:]; a=src.index('IND=unary_union('); b=src.index('\n]])',a)+4
# aj nespevnené parkoviská, dvory škôl a sídliská sú väčšinou plochy, nie tráva
C=pickle.load(open(P('C2.pkl'),'rb')); YARD=[c['p'].buffer(14) for c in C if c['ty']==4 and c['area']>400]
src=src[:a]+'IND=unary_union(zones()+YARD)'+src[b:]
src=src.replace('from hard1 import *','from hard1 import *\nd=NEW').replace("d['hard']=REC; json.dump(d,open(OUT,'w'),separators=(',',':'),ensure_ascii=False)",'HARD=REC').replace("mp.get_context('fork').Pool(4)","__import__('multiprocessing.pool').pool.ThreadPool(6)")
ns={'__name__':'__main__','NEW':NEW,'YARD':YARD}; exec(compile(src,'hard3g','exec'),ns); NEW['hard']=[q for q in ns['HARD'] if INW(q[2],q[3])]; s=json.dumps(NEW,ensure_ascii=False,separators=(',',':')); open(P('galanta_2.json'),'w').write(s); print('vyrezy',len(BX),'spevnene',len(NEW['hard']),len(s)//1024,'KB')
