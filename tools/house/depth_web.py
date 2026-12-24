import os; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); os.makedirs(OUT, exist_ok=True)
import cv2, numpy as np, glob, os
from concurrent.futures import ThreadPoolExecutor
S=OUT; P=ROOT+'/public'
def guided(I,p,r,e):
    b=lambda x: cv2.boxFilter(x,-1,(r,r)); mI,mp=b(I),b(p); a=(b(I*p)-mI*mp)/(b(I*I)-mI*mI+e); return b(a)*I+b(mp-a*mI)
def go(f):
    slug,i=os.path.basename(f)[:-4].split('__'); d=cv2.imread(f,cv2.IMREAD_UNCHANGED).astype(np.float32)/65535
    rgb=cv2.imread(f'{P}/projects/{slug}/{i}-1000.jpg',0); g=cv2.resize(rgb,(d.shape[1],d.shape[0]),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    d=.35*guided(g,d,9,.002)+.65*d
    # grow foreground slightly so parallax tears happen in the background, where they are invisible
    d=cv2.dilate(d,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))); d=cv2.GaussianBlur(d,(0,0),1.1)
    # spread values so mid depths get their share of the range
    d=(d-d.min())/(d.max()-d.min()); w=512; h=round(w*d.shape[0]/d.shape[1]/2)*2; d=cv2.resize(d,(w,h),interpolation=cv2.INTER_AREA)
    os.makedirs(f'{P}/depth/{slug}',exist_ok=True); o=f'{P}/depth/{slug}/{i}.webp'; cv2.imwrite(o,(d*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,93]); return os.path.getsize(o)
with ThreadPoolExecutor(3) as ex: r=list(ex.map(go,sorted(glob.glob(S+'/depth/*.png'))))
print(len(r),'maps, total',sum(r)//1024,'KB, avg',sum(r)//len(r)//1024,'KB')
