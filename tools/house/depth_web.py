"""Turns the raw depth estimates (out/depth) into the small maps the site loads (public/depth)."""
import glob
import os
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
PUBLIC = os.path.abspath(os.path.join(HERE, '..', '..', 'public'))
WIDTH = 960


def snap(depth, rgb, r=5, colour=0.055, reach=4.0):
    """Moves depth edges onto the photo's own edges: each pixel takes the depth of nearby pixels of its colour."""
    h, w = depth.shape
    total, weight = np.zeros_like(depth), np.full_like(depth, 1e-6)
    d = cv2.copyMakeBorder(depth, r, r, r, r, cv2.BORDER_REPLICATE)
    c = cv2.copyMakeBorder(rgb, r, r, r, r, cv2.BORDER_REPLICATE)
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            if x * x + y * y > r * r:
                continue
            window = np.s_[r + y : r + y + h, r + x : r + x + w]
            diff = c[window] - rgb
            k = cv2.exp(-(diff * diff).sum(2) / (2 * colour**2) - (x * x + y * y) / (2 * reach**2))
            total += k * d[window]
            weight += k
    return total / weight


def convert(path):
    cv2.setNumThreads(1)
    slug, name = os.path.basename(path)[:-4].split('__')
    depth = cv2.imread(path, cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535
    size = (WIDTH, round(WIDTH * depth.shape[0] / depth.shape[1] / 2) * 2)
    rgb = cv2.resize(cv2.imread(f'{PUBLIC}/projects/{slug}/{name}.jpg'), size, interpolation=cv2.INTER_AREA)
    rgb = rgb.astype(np.float32) / 255
    depth = cv2.resize(depth, size, interpolation=cv2.INTER_LINEAR)
    depth = snap(snap(depth, rgb), rgb)
    # grow what is in front a little, so any stretching falls on the wall behind it, where it is invisible
    depth = cv2.dilate(depth, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    depth = cv2.GaussianBlur(depth, (0, 0), 1.0)
    depth = (depth - depth.min()) / (depth.max() - depth.min())
    os.makedirs(f'{PUBLIC}/depth/{slug}', exist_ok=True)
    out = f'{PUBLIC}/depth/{slug}/{name}.webp'
    cv2.imwrite(out, (depth * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
    return os.path.getsize(out)


if __name__ == '__main__':
    with ProcessPoolExecutor() as pool:
        sizes = list(pool.map(convert, sorted(glob.glob(f'{OUT}/depth/*__*.png'))))
    print(len(sizes), 'maps,', sum(sizes) // 1024, 'KB, average', sum(sizes) // len(sizes) // 1024, 'KB')
