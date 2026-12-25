import os; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); os.makedirs(OUT, exist_ok=True)
# Depth for every project photo. Usage: depth.py <shard> <shards> <threads>
import onnxruntime as ort, numpy as np, cv2, glob, os, sys, time
S=OUT; root=ROOT+'/public/projects'; os.makedirs(S+'/depth',exist_ok=True)
shard,shards,th=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])
so=ort.SessionOptions(); so.intra_op_num_threads=th
sess=ort.InferenceSession(f'{S}/depth_anything_vitl14.onnx',so,providers=['CPUExecutionProvider'])
files=sorted(f for f in glob.glob(f'{root}/*/*.jpg') if not f.endswith(('-320.jpg','-1000.jpg')))[shard::shards]
mean=np.array([.485,.456,.406],np.float32); std=np.array([.229,.224,.225],np.float32)
for f in files:
    out=f"{S}/depth/{os.path.basename(os.path.dirname(f))}__{os.path.basename(f)[:-4]}.png"
    if os.path.exists(out): continue
    t=time.time(); im=cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB); h,w=im.shape[:2]
    k=714/min(h,w); H,W=round(h*k/14)*14,round(w*k/14)*14
    x=(cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255-mean)/std
    d=sess.run(None,{'image':x.transpose(2,0,1)[None].astype(np.float32)})[0][0,0]
    lo,hi=np.percentile(d,[.2,99.8]); d=np.clip((d-lo)/(hi-lo+1e-6),0,1)
    cv2.imwrite(out,(d*65535).astype(np.uint16)); print(os.path.basename(out),d.shape,round(time.time()-t,1),flush=True)
print('DONE')
