"""encode.py <srcres> <outdir> <out sizes,comma> <quality> : denoise lightmaps, store sqrt(x/scale) as WebP + meta.json"""
import os; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); os.makedirs(OUT, exist_ok=True)
import sys, json, os, numpy as np, cv2, glob
from concurrent.futures import ThreadPoolExecutor
S = OUT; res = int(sys.argv[1]); out = sys.argv[2]; sizes = [int(x) for x in sys.argv[3].split(',')]; q = int(sys.argv[4])
os.makedirs(out, exist_ok=True)
import pyoidn
def denoise(c):
    c = np.ascontiguousarray(c, np.float32); h, w = c.shape[:2]; o = np.zeros_like(c)
    try:
        d = pyoidn.Device(); d.commit(); f = pyoidn.Filter(d, pyoidn.OIDN_FILTER_TYPE_RT_LIGHTMAP)
        f.set_image(pyoidn.OIDN_IMAGE_COLOR, c, pyoidn.OIDN_FORMAT_FLOAT3, w, h); f.set_image(pyoidn.OIDN_IMAGE_OUTPUT, o, pyoidn.OIDN_FORMAT_FLOAT3, w, h); f.commit(); f.execute()
        e = d.get_error() if hasattr(d, 'get_error') else None
        if o.max() > 0: return o
        print('denoise returned empty', e)
    except Exception as ex: print('denoise failed', type(ex).__name__, ex)
    return c
def dilate(c, m, n=10):  # n = reach in texels
    """Push edge colours outwards so bilinear filtering never picks up black gutters."""
    c = c.copy(); m = m.astype(np.float32); k = np.ones((3, 3), np.float32)
    for _ in range(n):
        s = cv2.filter2D(c*m[..., None], -1, k, borderType=cv2.BORDER_REPLICATE); w = cv2.filter2D(m, -1, k, borderType=cv2.BORDER_REPLICATE); hole = (m < .5) & (w > 0); c[hole] = s[hole]/w[hole][:, None]; m[hole] = 1
    return c
meta = json.load(open(out+'/meta.json')) if os.path.exists(out+'/meta.json') else {}
def valid(atlas):
    """Texels that sit inside other objects never see light, even at noon. Treat them as holes so they cannot bleed."""
    f = f'{S}/raw_{atlas}_noon_{res}.npy'
    if not os.path.exists(f): return None
    a = np.load(f).astype(np.float32); cov = a[..., 3] > .5; l = a[..., :3].mean(-1); bad = cov & (l < .032)
    bad = cv2.dilate(bad.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; return cov & ~bad
VALID = {k: valid(k) for k in ('arch', 'furn')}
for p in sorted(glob.glob(f'{S}/raw_*_{res}.npy')):
    _, atlas, mood, _r = os.path.basename(p)[:-4].split('_'); a = np.load(p).astype(np.float32); m = a[..., 3] > .5; c = np.nan_to_num(a[..., :3], nan=0, posinf=0, neginf=0)
    if VALID[atlas] is not None: m &= VALID[atlas]
    c = denoise(dilate(c, m, 26)); scale = float(np.clip(np.percentile(c[m], 99.7), .25, 6)); lum = c[m].mean()
    e = np.sqrt(np.clip(c/scale, 0, 1)); meta[f'{atlas}_{mood}'] = round(scale, 4)
    for s in sizes:
        im = cv2.resize(e, (s, s), interpolation=cv2.INTER_AREA if s < res else cv2.INTER_CUBIC) if s != res else e; im = np.clip(im*255+np.random.default_rng(1).uniform(-.5, .5, im.shape), 0, 255).round().astype(np.uint8)
        f = f'{out}/{atlas}-{mood}-{s}.webp'; cv2.imwrite(f, im[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q]); print(os.path.basename(f), os.path.getsize(f)//1024, 'KB', 'scale', round(scale, 3), 'mean', round(float(lum), 3))
json.dump(meta, open(out+'/meta.json', 'w'))
