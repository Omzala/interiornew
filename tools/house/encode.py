"""Turns the raw bakes (out/raw_*.npy) into the light the site loads.

    python encode.py <bake size> <output folder> <sizes, comma separated> <AVIF quality>

Denoises each lightmap, stores it as sqrt(light / scale) and writes the scales to meta.json.
"""
import glob
import json
import multiprocessing
import os
import sys

import cv2
import numpy as np
import pyoidn
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('HOUSE_OUT', os.path.join(HERE, 'out'))


def denoise(c):
    c = np.ascontiguousarray(c, np.float32)
    h, w = c.shape[:2]
    o = np.zeros_like(c)
    try:
        d = pyoidn.Device()
        d.commit()
        f = pyoidn.Filter(d, pyoidn.OIDN_FILTER_TYPE_RT_LIGHTMAP)
        f.set_image(pyoidn.OIDN_IMAGE_COLOR, c, pyoidn.OIDN_FORMAT_FLOAT3, w, h)
        f.set_image(pyoidn.OIDN_IMAGE_OUTPUT, o, pyoidn.OIDN_FORMAT_FLOAT3, w, h)
        f.commit()
        f.execute()
        if o.max() > 0:
            return o
        print('denoise returned nothing')
    except Exception as ex:
        print('denoise failed', type(ex).__name__, ex)
    return c


def dilate(c, m, n=10):
    """Pushes edge colours outwards by n texels, so filtering never picks up black gutters."""
    c = c.copy()
    m = m.astype(np.float32)
    k = np.ones((3, 3), np.float32)
    for _ in range(n):
        s = cv2.filter2D(c * m[..., None], -1, k, borderType=cv2.BORDER_REPLICATE)
        w = cv2.filter2D(m, -1, k, borderType=cv2.BORDER_REPLICATE)
        hole = (m < 0.5) & (w > 0)
        c[hole] = s[hole] / w[hole][:, None]
        m[hole] = 1
    return c


def steady(c, m, sigma, thick=22):
    """Narrow pieces (mouldings, rails, slats) give the denoiser little to go on, so average them within themselves."""
    n, lab = cv2.connectedComponents(m.astype(np.uint8), connectivity=4)
    d = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 3)
    mx = np.zeros(n, np.float32)
    np.maximum.at(mx, lab.ravel(), d.ravel())
    thin = (mx[lab] * 2048 / len(c) < thick) & m
    s = sigma * len(c) / 2048
    w = cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)
    b = cv2.GaussianBlur(c * m[..., None], (0, 0), s) / np.maximum(w, 1e-4)[..., None]
    c = c.copy()
    c[thin] = b[thin]
    return c


def lit(atlas, res):
    """Texels that sit inside other objects never see light, even at noon. Treat them as holes so they cannot bleed."""
    f = f'{OUT}/raw_{atlas}_noon_{res}.npy'
    if not os.path.exists(f):
        return True
    a = np.load(f).astype(np.float32)
    covered = a[..., 3] > 0.5
    dark = covered & (a[..., :3].mean(-1) < 0.032)
    reach = 5 if atlas == 'arch' else 3  # texels partly under a rail show up as dark ticks on the wall
    dark = cv2.dilate(dark.astype(np.uint8), np.ones((reach, reach), np.uint8)) > 0
    return covered & ~dark


def encode(path, out, res, sizes, quality):
    _, atlas, mood, _ = os.path.basename(path)[:-4].split('_')
    a = np.load(path).astype(np.float32)
    m = (a[..., 3] > 0.5) & lit(atlas, res)
    c = np.nan_to_num(a[..., :3], nan=0, posinf=0, neginf=0)
    # denoise first (blurring earlier would hide the grain from the denoiser), then even out the narrow pieces;
    # lamplight is noisier than sunlight but has no hard edges, so it can be averaged over a longer stretch
    c = denoise(dilate(c, m, 26))
    c = dilate(steady(c, m, 6 if mood in ('evening', 'night') else 3), m, 12)
    scale = float(np.clip(np.percentile(c[m], 99.7), 0.25, 6))
    e = np.sqrt(np.clip(c / scale, 0, 1))
    for s in sizes:
        im = e if s == res else cv2.resize(e, (s, s), interpolation=cv2.INTER_AREA if s < res else cv2.INTER_CUBIC)
        dither = np.random.default_rng(1).uniform(-0.5, 0.5, im.shape)
        im = np.clip(im * 255 + dither, 0, 255).round().astype(np.uint8)
        f = f'{out}/{atlas}-{mood}-{s}.avif'
        Image.fromarray(im).save(f, quality=quality, subsampling='4:4:4', speed=4)
        print(os.path.basename(f), os.path.getsize(f) // 1024, 'KB', 'scale', round(scale, 3), flush=True)
    meta_file = f'{out}/meta.json'
    meta = json.load(open(meta_file)) if os.path.exists(meta_file) else {}
    meta[f'{atlas}_{mood}'] = round(scale, 4)
    json.dump(meta, open(meta_file, 'w'), sort_keys=True)


if __name__ == '__main__':
    res, out = int(sys.argv[1]), sys.argv[2]
    sizes, quality = [int(x) for x in sys.argv[3].split(',')], int(sys.argv[4])
    os.makedirs(out, exist_ok=True)
    # the denoiser keeps its memory until the process ends, so every lightmap gets a process of its own
    for path in sorted(glob.glob(f'{OUT}/raw_*_{res}.npy')):
        p = multiprocessing.Process(target=encode, args=(path, out, res, sizes, quality))
        p.start()
        p.join()
        if p.exitcode:
            sys.exit(f'{os.path.basename(path)} failed ({p.exitcode})')
    print('done')
