# Second pass (15 Dec): five more photos that Moses's grid shows trimmed, framed the same way for the grid thumbnail.
import sys
sys.path.insert(0,'/home/claude/lbtools')
from make_assets import frame, save, A, N
from PIL import Image
todo={'n02':(N+'n02_0985.jpg',1.39,'vn-lb-n02-600.jpg'),'n06':(N+'n06_0659.jpg',0.72,'vn-lb-n06-600.jpg'),'n11':(N+'n11_0003.jpg',1.38,'vn-lb-n11-600.jpg'),
      'a08':(A+'vn-ao-08.jpg',1.41,'vn-lb-c-a08-600.jpg'),'16967':(A+'vn-os-16967-864.jpg',0.73,'vn-lb-c-16967-600.jpg')}
out=[]
for k,(src,r,name) in todo.items():
    t,box=frame(k,src,r); print(k,box)
    t.thumbnail((2000,600),Image.LANCZOS); save(t,A+name,82); out.append('%s:%d:%d'%(k,t.width,t.height))
print('|'.join(out))
