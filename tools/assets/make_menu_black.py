# Shop menu photo (Moses, 15 Dec 2026): the black patent Gioda on the walnut table, 16:9 crop centred on the bag.
# python3 make_menu_black.py <his 4160x2340 upload>
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
W = 1973; H = round(W * 9 / 16); cx = 2007; top = 295   # bag measured at x 1720-2295, y 555-1110
c = im.crop((cx - W // 2, top, cx - W // 2 + W, top + H))
for w in (1280, 1920, 2560):
    c.resize((w, round(w * 9 / 16)), Image.LANCZOS).save(f'/home/claude/vn-src/assets/vn-hz-black-{w}.jpg', quality=84, progressive=True, optimize=True)
