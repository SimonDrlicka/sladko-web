# krok R: čísla ciest (III/1333…) podľa OSM pre misie a navigáciu + modrá tabuľa Sládkovičovo na ceste z Košút, ktorú OSM nemá
from k_common import *
N,W,R,NT=union(); A=pickle.load(open(P('A.pkl'),'rb')); OA=pickle.load(open(UP+'/A.pkl','rb')); d=json.load(open(P('town_out.json'))); ref=collections.defaultdict(list)
way=[e[7] for e in OA['gedges']]; W2=way+[way[205]]+[e[7] for e in A['edges']]; assert len(W2)==len(d['edges'])   # hrana 205 je rozdelená na dve
for i,w in enumerate(W2):
    r=W[w].get('tags',{}).get('ref') if w in W else None
    if r and d['edges'][i][2]<=1 and r.isdigit() and (len(r)==4 or r=='507'): ref[('III/' if len(r)==4 else 'II/')+r].append(i)
d['refs']=[[k,*v] for k,v in ref.items()]; d['signs'].append(["city",30,-66310,-.37,.93,620,"Sládkovičovo"])
print([(r[0],len(r)-1) for r in d['refs']]); json.dump(d,open(P('town_out.json'),'w'),ensure_ascii=False,separators=(',',':'))
