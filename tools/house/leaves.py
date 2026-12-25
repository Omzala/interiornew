# The branch whose shadow moves across the facade.  Usage: leaves.py <folder>
import numpy as np, cv2, sys
from PIL import Image
rng=np.random.default_rng(23); n=1400; im=np.zeros((n,n),np.float32)
def bez(p,k=40):
    t=np.linspace(0,1,k)[:,None]; p=np.array(p,float); return (1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*(1-t)*t*t*p[2]+t**3*p[3]
def leaf(c,a,L,W):
    t=np.linspace(0,1,18); w=np.sin(np.pi*t**.85)**.9*(1-.18*t); tip=np.where(t>.86,(1-t)/.14*.35+.0,1); w=np.where(t>.86,np.minimum(w,tip*.42),w)
    x=np.concatenate([t,t[::-1]])*L; y=np.concatenate([w,-w[::-1]])*W/2; p=np.stack([c[0]+x*np.cos(a)-y*np.sin(a),c[1]+x*np.sin(a)+y*np.cos(a)],1); cv2.fillPoly(im,[np.round(p*8).astype(np.int32)],1.,cv2.LINE_AA,3)
def branch(p,wd,nl,L):
    q=bez(p); cv2.polylines(im,[np.round(q*8).astype(np.int32)],False,1.,wd,cv2.LINE_AA,3)
    for i in range(nl):
        u=.12+.88*i/(nl-1); k=min(38,int(u*39)); d=q[k+1]-q[k]; a=np.arctan2(d[1],d[0]); s=1 if i%2 else -1; ll=L*rng.uniform(.75,1.1)*(1-.25*u)
        leaf(q[k],a+s*rng.uniform(.55,1.05)*(1-.45*u),ll,ll*rng.uniform(.4,.52))
    leaf(q[-1],a,L*.7,L*.32); return q
main=bez([(1420,140),(1130,250),(830,420),(470,860)],60); cv2.polylines(im,[np.round(main*8).astype(np.int32)],False,1.,13,cv2.LINE_AA,3)
for i,u in enumerate(np.linspace(.12,.97,13)):
    k=int(u*58); d=main[k+1]-main[k]; a=np.arctan2(d[1],d[0]); s=1 if i%2 else -1; l=rng.uniform(300,460)*(1-.25*abs(u-.5)); b=a+s*rng.uniform(.5,1.0); p0=main[k]; e=p0+l*np.array([np.cos(b),np.sin(b)]); m1=p0+l*.35*np.array([np.cos(a+s*.25),np.sin(a+s*.25)]); m2=p0+l*.7*np.array([np.cos(b),np.sin(b)])
    branch([p0,m1,m2,e+np.array([0,rng.uniform(10,60)])],5,9,rng.uniform(120,165))
f=np.ones(n); f[:60]=np.linspace(0,1,60); f[-60:]=np.linspace(1,0,60)
im=cv2.GaussianBlur(im,(0,0),5)*f[:,None]*np.where(np.arange(n)<60,f,1)[None]; im=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA); Image.fromarray((im*255).astype(np.uint8)).save(sys.argv[1]+'/leaves.avif',quality=70,speed=4)
