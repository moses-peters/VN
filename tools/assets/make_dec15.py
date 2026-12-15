# 15 Dec: Moses's higher-resolution homepage photos (17036, 17162, 17163) and his Our Story photos.
import sys
sys.path.insert(0, '/tmp/vnwork')
import numpy as np
from PIL import Image
from extend import extend, gauss1d

U = '/mnt/user-data/uploads/'
D = '/tmp/claude-tool-results/309a3052-bbed-5756-9d75-6e87df2bc52c/'
OUT = '/tmp/vnwork/out15/'

def load(p):
    im = Image.open(p); im.load(); return im.convert('RGB')

def save(im, name, w, q=82):
    if im.width != w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(OUT + name, 'JPEG', quality=q, optimize=True, progressive=True)
    print(name, im.size)

# --- Homepage 17036: the whole photo, larger; a phone crop centred on the bag (bag x 1460-2723, full height)
p36 = load(U + '0e6a4bbd-image.jpg')            # 4160 x 2773
for w in (1600, 2400, 3200): save(p36, f'vn-wd-17036-{w}.jpg', w, q=80)
for w in (720, 1080): save(p36, f'vn-os-17036-{w}.jpg', w)
cx, cw = 2092, 1664
m36 = p36.crop((cx - cw // 2, 0, cx + cw // 2, p36.height))   # 1664 x 2773, 0.6
for w in (750, 1170): save(m36, f'vn-wd-17036-m-{w}.jpg', w)

# --- Homepage 17162 / 17163: squares (wall continued at the sides) and tall phone versions (wall up, floor down)
def pad_v(a, n, top, rng):
    h, w, _ = a.shape
    s = max(8, int(h * 0.015))
    strip = a[:s] if top else a[h - s:]
    base = gauss1d(strip.mean(axis=0), max(6.0, w / 120), axis=0)
    hp = strip - gauss1d(gauss1d(strip, 2.0, 0), 2.0, 1)
    sd = hp.reshape(-1, 3).std(axis=0)
    fill = np.repeat(base[None, :, :], n, axis=0)
    g = rng.normal(0, 1, (n, w, 1)).astype(np.float32)
    g = gauss1d(gauss1d(g, 0.7, 0), 0.7, 1)
    g /= g.std() + 1e-6
    fill += g * sd[None, None, :] * 0.9
    return fill

def tall(im):
    im = im.resize((1300, round(im.height * 1300 / im.width)), Image.LANCZOS)
    a = np.asarray(im, dtype=np.float32)
    h, w, _ = a.shape
    add = w * 2 - h
    top_n = int(add * 0.72); bot_n = add - top_n
    rng = np.random.default_rng(7)
    top = pad_v(a, top_n, True, rng); bot = pad_v(a, bot_n, False, rng)
    f = 24; a2 = a.copy()
    for i in range(f):
        t = (f - i) / f * 0.5
        a2[i] = a[i] * (1 - t) + top[-1] * t
        a2[h - 1 - i] = a[h - 1 - i] * (1 - t) + bot[0] * t
    return Image.fromarray(np.clip(np.concatenate([top, a2, bot], axis=0), 0, 255).astype(np.uint8))

for n, f in (('17162', 'cd384c9e'), ('17163', '3f43d0cd')):
    im = load(U + f + '-image.jpg')               # 3261 x 4077
    sq, L = extend(im, im.size[1])
    for w in (1000, 1600, 2200): save(sq, f'vn-sq-{n}-{w}.jpg', w, q=80)
    t = tall(im)
    for w in (750, 1170): save(t, f'vn-tl-{n}-{w}.jpg', w, q=80)
    sq.resize((500, 500)).save(f'/tmp/hp/prev-sq-{n}.jpg', quality=85)
    t.resize((400, 800)).save(f'/tmp/hp/prev-tl-{n}.jpg', quality=85)

# --- Our Story screen 1: the white armchair in the garden (film border trimmed on the left)
ch = load(U + 'aa25c953-image.jpg').crop((12, 0, 1600, 1067))   # 1588 x 1067
for w in (1280, 1588): save(ch, f'vn-st-chair-{w}.jpg', w)
mw = round(ch.height * 0.6631)                                    # upright phone crop, chair and bag in the middle
mx = round(0.552 * 1600) - 12 - mw // 2
chm = ch.crop((mx, 0, mx + mw, ch.height))
print('chair m crop x', mx, mw, chm.size)
for w in (750, 1170): save(chm, f'vn-st-chair-m-{w}.jpg', w)

# --- Our Story screen 4: the green equestrian bag under the prints, and the close-up of its print
for k, src in (('green', D + 'mcp-Google_Drive-blob-1796938410048-opj83w-b648890e.jpg'),
               ('detail', D + 'mcp-Google_Drive-blob-1796938467485-1e0gle-6338a15e.jpg')):
    im = load(src)
    for w in (600, 1000, 1500): save(im, f'vn-st-{k}-{w}.jpg', w)
