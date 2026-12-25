import numpy as np, cv2, os, sys
from PIL import Image
O=sys.argv[1]; os.makedirs(O,exist_ok=True); rng=np.random.default_rng(7)
def tnoise(n,fx,fy,oct=4,seed=0):
    """tileable value noise; fx, fy = cells across the tile"""
    r=np.random.default_rng(seed); out=np.zeros((n,n),np.float32); amp=1; tot=0
    for o in range(oct):
        gx,gy=max(1,int(fx*2**o)),max(1,int(fy*2**o)); g=r.random((gy,gx)).astype(np.float32); x=np.arange(n)/n*gx; y=np.arange(n)/n*gy
        x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); tx=x-x0; ty=y-y0; tx=tx*tx*(3-2*tx); ty=(ty*ty*(3-2*ty))[:,None]
        a=g[np.ix_(y0%gy,x0%gx)]; b=g[np.ix_(y0%gy,(x0+1)%gx)]; c=g[np.ix_((y0+1)%gy,x0%gx)]; d=g[np.ix_((y0+1)%gy,(x0+1)%gx)]
        out+=amp*((a*(1-tx)+b*tx)*(1-ty)+(c*(1-tx)+d*tx)*ty); tot+=amp; amp*=.5
    return out/tot
def save(name,im,q): f=f'{O}/{name}.avif'; im=np.clip(im,0,255).astype(np.uint8); Image.fromarray(im if im.ndim==2 else im[...,::-1]).save(f,quality=q,subsampling='4:4:4',speed=4); print(name,im.shape,os.path.getsize(f)//1024,'KB')
n=512
# timber: grain along v
base=tnoise(n,5,1,3,1); warp=tnoise(n,3,1,2,2); x=np.arange(n)[None]/n
rings=.5+.5*np.sin(2*np.pi*(9*x+2.2*warp+1.2*base)); fine=tnoise(n,96,3,3,3); pore=(tnoise(n,170,9,2,4)>.66).astype(np.float32)
w=.86+.12*(rings-.5)+.16*(fine-.5)+.1*(base-.5)-.1*cv2.GaussianBlur(pore,(1,5),0); save('wood',w/w.max()*250,82)
# boucle: loops
b=np.full((256*3,256*3),.8,np.float32); m=256
for i in range(2600):
    cx,cy=rng.integers(0,m,2); r=rng.uniform(2.5,5.5); v=float(rng.uniform(.72,1.0)); th=int(rng.integers(1,3))
    for ox in (0,m,2*m):
        for oy in (0,m,2*m): cv2.circle(b,(int(cx+ox),int(cy+oy)),int(r),v,th,cv2.LINE_AA)
save('boucle',b[m:2*m,m:2*m]*255,80)
# terrazzo: marble chips in the house colours, calm at a distance
n=1024; t=np.zeros((n*3,n*3,3),np.float32); hx=lambda h: np.array([int(h[i:i+2],16) for i in (4,2,0)],np.float32)
t[:]=hx('d9d0c4'); cols=[(hx(c),p) for c,p in (('efe8dd',.34),('c6b9aa',.26),('a9b9ab',.14),('d9b4a6',.12),('8a6a72',.07),('b99a6e',.07))]; ps=np.array([p for _,p in cols]); ps/=ps.sum()
for i in range(2100):
    c=cols[rng.choice(len(cols),p=ps)][0]; cx,cy=rng.integers(0,n,2); r=rng.uniform(3,7) if rng.random()<.72 else rng.uniform(8,17); k=rng.integers(5,8); a=np.sort(rng.uniform(0,2*np.pi,k)); rr=r*rng.uniform(.65,1.15,k); pts=np.stack([cx+rr*np.cos(a),cy+rr*np.sin(a)*rng.uniform(.6,1)],1)
    for ox in (0,n,2*n):
        for oy in (0,n,2*n): cv2.fillPoly(t,[np.round((pts+[ox,oy])*8).astype(np.int32)],c.tolist(),cv2.LINE_AA,3)
t=t[n:2*n,n:2*n]*(.97+.06*tnoise(n,6,6,3,9))[...,None]; save('terrazzo',cv2.resize(t,(768,768),interpolation=cv2.INTER_AREA),80)
# rug: hand-tufted arcs, after the Hiya Horizon living room
n=768; y,x=np.mgrid[0:n,0:n]/n*2-1; d=np.full((n,n),9.,np.float32); idx=np.zeros((n,n)); 
for k,(cx,cy) in enumerate(((-.62,-.95),(.55,-.28),(-.5,.38),(.62,1.0),(1.25,-1.1),(-1.3,-.2),(-1.2,1.2))):
    q=np.hypot(x-cx,y-cy); idx=np.where(q<d,k,idx); d=np.minimum(d,q)
r=.5+.5*np.sin(d*2*np.pi*11.5); r=np.clip((r-.32)*2.2,0,1); tuft=tnoise(n,150,150,2,5); pale,warm=hx('eee4d5'),hx('c9ad8a'); g=(warm[None,None]*(1-r[...,None])+pale[None,None]*r[...,None])*(.9+.2*tuft[...,None]); rad=np.hypot(x,y); g=np.where((rad>.955)[...,None],warm*.92,g); save('rug',cv2.resize(g,(512,512),interpolation=cv2.INTER_AREA),80)

# hand-trowelled plaster: broad clouding plus a little grain, no visible repeat
n=512; pl=.5*tnoise(n,3,3,4,31)+.3*tnoise(n,9,6,3,32)+.2*tnoise(n,120,120,2,33); pl=(pl-pl.min())/(pl.max()-pl.min()); save('plaster',90+150*pl,82)
