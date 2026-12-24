import numpy as np,os,json
from PIL import Image,ImageDraw
from concurrent.futures import ProcessPoolExecutor
# name, src, ao strength, saturation of relative variation
LAY=[('plasterA','Plaster001',0,.4),('plasterB','PaintedPlaster017',0,.5),('plasterOld','Plaster007',.6,.8),('concrete','Concrete034',0,.6),('tile','RoofingTiles012A',.9,.7),('tileFlat','RoofingTiles013A',.9,.5),('eternit','RoofingTiles001',.4,.6),('corrugated','CorrugatedSteel005',.8,.3),('brick','Bricks101',.8,1),('brickOld','Bricks094',.8,1),('stone','Bricks075A',.8,1),('planksH','Planks021',.8,.7),('woodV','WoodFloor041',.8,.8),('concreteOld','Concrete042A',.6,.8),
('asphalt','Asphalt031',.5,.6),('asphaltWorn','Road012B',.5,.8),('asphaltCracked','Road015C',.6,.8),('concreteRoad','Concrete047A',.5,.8),('pavers','PavingStones099',0,.8),('concreteStain','Concrete036',0,.8),('grass','Grass004',.8,.8),('grassDry','Ground037',.6,1),('soil','Ground103',.7,1),('gravel','Gravel041',.8,1),('ballast','Gravel022',.8,1),('dirt','Ground085',.7,1),('grassPaver','PavingStones036',.7,1),('bark','Bark012',.8,1),('barkGrey','Bark014',.8,.8),('barkPlane','Bark009',.5,1)]
S=512; os.makedirs('out',exist_ok=True)
def rd(s,k,mode='RGB'):
    f=f'src/{s}/{s}_1K-JPG_{k}.jpg'
    return np.asarray(Image.open(f).convert(mode).resize((S,S),Image.LANCZOS),np.float32)/255 if os.path.exists(f) else None
def job(a):
    i,(n,s,ao,sat)=a; c=rd(s,'Color'); lin=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
    A=rd(s,'AmbientOcclusion','L')
    if A is not None and ao>0: lin=lin*(1-ao+ao*A[...,None])
    # remove very low frequency brightness so tiling is less visible
    from PIL import ImageFilter
    L=lin.mean(2); k=np.fft.fft2(L); f=np.hypot(*np.meshgrid(np.fft.fftfreq(S)*S,np.fft.fftfreq(S)*S)); m=(f>0)&(f<2.5); low=np.fft.ifft2(np.where(m,k,0)).real; lin*=np.clip((L-low*.8)/np.maximum(L,1e-3),.4,2.2)[...,None]
    mean=lin.reshape(-1,3).mean(0); rel=lin/mean; g=rel.mean(2,keepdims=True); rel=g+(rel-g)*sat
    Image.fromarray((np.sqrt(np.clip(rel/4,0,1))*255).astype(np.uint8)).save(f'out/{n}_c.webp',quality=72,method=6)
    N=rd(s,'NormalGL'); R=rd(s,'Roughness','L'); 
    pk=np.concatenate([N[...,0],N[...,1],R],1); Image.fromarray((pk*255).astype(np.uint8),'L').save(f'out/{n}_n.webp',quality=62,method=6)
    srgb=np.where(mean<=.0031308,mean*12.92,1.055*mean**(1/2.4)-.055)
    return n,[int(v*255) for v in srgb],round(float(R.mean()),2),os.path.getsize(f'out/{n}_c.webp')//1024,os.path.getsize(f'out/{n}_n.webp')//1024
if __name__=='__main__':
    with ProcessPoolExecutor(6) as ex: r=list(ex.map(job,enumerate(LAY)))
    for x in r: print(*x)
    print('total KB',sum(x[3]+x[4] for x in r)); json.dump([[x[0],x[1],x[2]] for x in r],open('out/layers.json','w'))
    im=Image.new('RGB',(10*200,3*214),'white'); d=ImageDraw.Draw(im)
    for i,(n,s,_,_) in enumerate(LAY):
        im.paste(Image.open(f'src/{s}/{s}_1K-JPG_Color.jpg').convert('RGB').resize((200,200)),((i%10)*200,(i//10)*214)); d.text(((i%10)*200+2,(i//10)*214+201),n,fill='black')
    im.save('t4.jpg',quality=88)
