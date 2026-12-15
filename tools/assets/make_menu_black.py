# Shop menu photo (Moses, 15 Dec 2026): the black patent Gioda on the walnut table, the whole photo, not cropped
# ("use the full image, dont crop"). It is 16:9 like the menu frame. python3 make_menu_black.py <his 4160x2340 upload>
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
for w in (1280, 1920, 2560):
    im.resize((w, round(w * im.size[1] / im.size[0])), Image.LANCZOS).save(f'/home/claude/vn-src/assets/vn-hz-black-{w}.jpg', quality=84, progressive=True, optimize=True)
