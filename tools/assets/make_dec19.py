# 19 Dec 2026: phone versions of the homepage photos with the bag in the middle (vn-pc-<n>-750/1170.jpg).
# Each is an upright 1:2 frame: the bag (or, for the two clutches, the sofa they sit on) a set share of the width,
# the bag's middle at 54% of the height (the middle of the screen under the header). Prints the bag box for data-bag-m.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from phone_center import phone_crop

A = '/home/claude/vn-src/assets/'
U = '/mnt/user-data/uploads/'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bagm/out/'
os.makedirs(OUT, exist_ok=True)
soft = {'soften': 0.35, 'darken': 0.0}

JOBS = [
    # name, source, bag box (px), options
    ('16953', A + 'vn-hp-16953-864.jpg', (164, 248, 803, 788),
     dict(bag_w=0.90, ext={'top': (95, 0, 30), 'bottom': (150, 0, 50)})),
    ('16977', A + 'vn-hp-16977-864.jpg', (173, 157, 596, 572),
     dict(bag_w=0.85, ext={'top': (120, 0, 40)})),
    ('17076', A + 'vn-hp-17076-864.jpg', (138, 410, 596, 896),
     dict(bag_w=0.85, ext={'bottom': (160, 0, 50)})),
    ('17036', U + '0e6a4bbd-image.jpg', (1456, 690, 2700, 1710),
     dict(bag_w=0.86, ext={'top': (52, 0, 18, {'mirror': True, 'soften': 0.9, 'darken': 0.35})})),
    # the clutches: zoom set by the sofa (86% of the width), centred on the sofa across, on the bag up and down
    ('17162', U + 'cd384c9e-image.jpg', (1298, 2079, 1859, 2935),
     dict(bag_w=0.86, size_w=1839, cx=1626, ext={'top': (160, 0, 60, soft), 'bottom': (160, 0, 60, soft)})),
    ('17163', U + '3f43d0cd-image.jpg', (714, 1957, 2182, 2813),
     dict(bag_w=0.86, size_w=1973, cx=1622, ext={'top': (160, 0, 60, soft), 'bottom': (160, 0, 60, soft)})),
]

for n, src, box, opt in JOBS:
    if len(sys.argv) > 2 and n not in sys.argv[2:]:
        continue
    im = Image.open(src); im.load(); im = im.convert('RGB')
    out, fb, ext = phone_crop(im, box, aspect=0.5, **opt)
    for w in (750, 1170):
        o = out if out.width == w else out.resize((w, round(out.height * w / out.width)), Image.LANCZOS)
        if out.width < w and w == 1170 and out.width < 1000:
            o = out.resize((w, round(out.height * w / out.width)), Image.LANCZOS)
        o.save(OUT + f'vn-pc-{n}-{w}.jpg', 'JPEG', quality=82, optimize=True, progressive=True)
    ar = out.width / out.height
    print(n, out.size, 'ext', ext, 'data-bag-m="%.3f %.3f %.3f %.3f %.3f 1"' % (*fb, ar))
