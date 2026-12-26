# krok L: tie isté záverečné opravy ako v Košútoch (dlhé nájazdy brán, vlasové medzery, ploty pri asfalte) na celej novej mape -> galanta_4.json
from g_common import *
def beh(skript,a,b):
    src=open(os.path.join(SRC,'kosuty',skript)).read().replace('JUH=-230000','JUH=10**9').replace('R.append(p if p.is_valid else p.buffer(0))','R.extend(q for q in getattr(p if p.is_valid else p.buffer(0),"geoms",[p if p.is_valid else p.buffer(0)]) if q.geom_type=="Polygon" and not q.is_empty)'); sys.argv=[skript,P(a),P(b)]; exec(compile(src,skript,'exec'),{'__name__':'__main__'})
beh('kL.py','galanta_2.json','galanta_3.json'); beh('kM.py','galanta_3.json','galanta_4.json')
