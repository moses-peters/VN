import sys, json
import numpy as np
from PIL import Image, ImageFilter

def gauss1d(a, sigma, axis=0):
    r = int(3*sigma)+1
    k = np.exp(-0.5*(np.arange(-r, r+1)/sigma)**2); k /= k.sum()
    pad = [(0,0)]*a.ndim; pad[axis] = (r, r)
    ap = np.pad(a, pad, mode='edge')
    out = np.zeros_like(a, dtype=np.float32)
    for i, w in enumerate(k):
        sl = [slice(None)]*a.ndim; sl[axis] = slice(i, i+a.shape[axis])
        out += w*ap[tuple(sl)]
    return out

def extend(im, target_w, strip_frac=0.012, seed=1):
    a = np.asarray(im.convert('RGB'), dtype=np.float32)
    h, w, _ = a.shape
    add = target_w - w
    L = add//2; R = add - L
    s = max(6, int(w*strip_frac))
    rng = np.random.default_rng(seed)
    out = np.zeros((h, target_w, 3), np.float32)
    out[:, L:L+w] = a
    for side in ('l', 'r'):
        strip = a[:, :s] if side == 'l' else a[:, w-s:]
        base = gauss1d(strip.mean(axis=1), max(1.5, h/900), axis=0)   # (h,3) row colour
        # grain: high-pass of the strip, its std per channel
        hp = strip - gauss1d(gauss1d(strip, 2.0, 0), 2.0, 1)
        sd = hp.reshape(-1, 3).std(axis=0)
        n = (L if side == 'l' else R)
        if n <= 0: continue
        fill = np.repeat(base[:, None, :], n, axis=1)
        g = rng.normal(0, 1, (h, n, 1)).astype(np.float32)
        g = gauss1d(gauss1d(g, 0.7, 0), 0.7, 1)
        g /= (g.std()+1e-6)
        fill += g*sd[None, None, :]*0.9
        if side == 'l': out[:, :L] = fill
        else: out[:, L+w:] = fill
    # feather the seams: blend a few px of the original edge with the fill colour row means
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), L

if __name__ == '__main__':
    src, dst, tw = sys.argv[1], sys.argv[2], int(sys.argv[3])
    im = Image.open(src)
    o, L = extend(im, tw)
    o.save(dst, quality=92)
    print(dst, o.size, L)
