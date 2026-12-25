# krok I: spevnené dvory zo snímky (klasifikátor z mesta), hroby a raster plodín pre juh -> town_out.json, fields_out.webp
import sys,os
from k_common import *
os.chdir(UP); import hard1; NEW=json.load(open(P('town_new.json'))); hard1.d=NEW
src=open(SRC+'/hard3.py').read(); a=src.index('BOXES=['); b=src.index('\n',a)
src=src[:a]+"BOXES=[(400,-3400,1000,-2800),(1000,-3400,1600,-2800),(1600,-3400,2200,-2800),(400,-4000,1000,-3400),(1000,-4000,1600,-3400),(1600,-4000,2200,-3400),(1100,-4480,1600,-4000)]"+src[b:]
a=src.index('IND=unary_union('); b=src.index('\n]])',a)+4
YARD=[[(1372,-3424),(1392,-3402),(1412,-3384),(1440,-3398),(1420,-3412),(1398,-3432)],[(1214,-3402),(1222,-3380),(1236,-3352),(1262,-3362),(1262,-3392),(1246,-3418)],[(1268,-4262),(1268,-4206),(1340,-4206),(1340,-4262)],[(1356,-3470),(1408,-3432),(1424,-3452),(1384,-3484)],[(1500,-3412),(1512,-3376),(1546,-3384),(1540,-3412)]]
src=src[:a]+"IND=unary_union(zones()+[Polygon(p) for p in YARD])"+src[b:]
src=src.replace('from hard1 import *','from hard1 import *\nd=NEW').replace("d['hard']=REC; json.dump(d,open(OUT,'w'),separators=(',',':'),ensure_ascii=False)","HARD=REC").replace("mp.get_context('fork').Pool(4)","__import__('multiprocessing.pool').pool.ThreadPool(4)")
ns={'__name__':'__main__','NEW':NEW,'YARD':YARD}; exec(compile(src,'hard3k','exec'),ns); HARD=[q for q in ns['HARD'] if q[3]<=-15]
NEW['hard']+=HARD; NEW['graves']+=json.load(open(P('graves_k.json'))); s=json.dumps(NEW,ensure_ascii=False,separators=(',',':')); open(P('town_out.json'),'w').write(s); print('spevnene',len(HARD),'hroby',len(NEW['graves']),len(s)//1024,'KB')
