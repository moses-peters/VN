# 19 Dec 2026 (Moses: "the images on the homepage in the mobile version are not centered to the bag"):
# upright phone versions of the homepage photos with the bag in the middle. Where a photo ends too close to the bag
# (the bag sits high or low in the frame), the room is continued past that edge by repeating the band of background
# next to it, cross-faded, slightly softened and darkened away from the photo, so a phone screen can be centred on the bag.
import numpy as np
from PIL import Image, ImageFilter

def tile_extend(a, side, E, band, ov=40, soften=0.8, darken=0.3, start=0, mirror=False):
    """Continue image a (H x W x 3 float) by E rows above (side='top') or below ('bottom'), repeating the band of
    `band` rows that starts `start` rows from that edge, with an `ov`-row cross-fade at each joint."""
    if E <= 0:
        return a
    if side == 'bottom':
        return tile_extend(a[::-1], 'top', E, band, ov, soften, darken, start, mirror)[::-1]
    tile0 = a[start:start + band]
    k = 0
    cur = a.copy()
    added = 0
    w = np.linspace(0, 1, ov)[:, None, None]
    while added < E:
        # mirror: every other copy upside down, so a narrow band joins itself without a seam
        tile = tile0[::-1] if (mirror and k % 2 == 0) else tile0
        k += 1
        blend = tile[-ov:] * (1 - w) + cur[:ov] * w
        cur = np.concatenate([tile[:-ov], blend, cur[ov:]], axis=0)
        added += band - ov
    cur = cur[added - E:]
    im = Image.fromarray(np.clip(cur, 0, 255).astype(np.uint8))
    b = np.asarray(im.filter(ImageFilter.GaussianBlur(5)), dtype=np.float32)
    out = cur.copy()
    for y in range(E):
        d = (E - y) / E
        out[y] = (cur[y] * (1 - d * soften) + b[y] * d * soften) * (1 - darken * d)
    return out

def phone_crop(im, box, aspect=0.5, bag_w=0.85, cy=0.54, ext=None, cx=None, size_w=None):
    """Crop (and continue where needed) so the bag box (x0 y0 x1 y1 in px) is centred: x in the middle, y at cy,
    the bag `bag_w` of the width, the frame `aspect` (w/h). ext: per side dict of (band, start, ov) for continuing."""
    a = np.asarray(im.convert('RGB'), dtype=np.float32)
    H, W, _ = a.shape
    x0, y0, x1, y1 = box
    # size_w: the width that sets the zoom (the bag by default; e.g. the sofa under a small clutch); cx: the middle
    cw = (size_w or (x1 - x0)) / bag_w
    cw = min(cw, W)
    ch = cw / aspect
    cx = (x0 + x1) / 2 if cx is None else cx
    top = (y0 + y1) / 2 - cy * ch
    L = int(round(min(max(cx - cw / 2, 0), W - cw)))
    T = int(round(top)); B = int(round(top + ch))
    et = max(0, -T); eb = max(0, B - H)
    ext = ext or {}
    if et:
        band, start, ov, *more = ext.get('top', (120, 0, 40))
        a = tile_extend(a, 'top', et, band, ov, start=start, **(more[0] if more else {}))
    if eb:
        band, start, ov, *more = ext.get('bottom', (120, 0, 40))
        a = tile_extend(a, 'bottom', eb, band, ov, start=start, **(more[0] if more else {}))
    T += et
    B += et
    out = a[max(T, 0):B, L:L + int(round(cw))]
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    # the bag box inside the new frame, as fractions
    fx0 = (x0 - L) / img.width; fx1 = (x1 - L) / img.width
    fy0 = (y0 + et - max(T, 0)) / img.height; fy1 = (y1 + et - max(T, 0)) / img.height
    return img, (fx0, fy0, fx1, fy1), (et, eb)
