# Third pass (15 Dec 12:29): the shell (n08) and the woman floating above the desk (n19), sent in chat.
import sys
sys.path.insert(0,'/home/claude/lbtools')
from make_assets import frame, save, A, N
from PIL import Image
out=[]; full=[]
for k,f,r in (('n08','n08_E13',0.68),('n19','n19_R01_08',0.8)):
    im=Image.open(N+f+'.jpg').convert('RGB'); fi=im.copy(); fi.thumbnail((1600,1600),Image.LANCZOS); save(fi,A+'vn-lb-'+k+'.jpg')
    full.append('%s:%d:%d'%(k,fi.width,fi.height))
    t,box=frame(k,N+f+'.jpg',r); print(k,box)
    t.thumbnail((2000,600),Image.LANCZOS); save(t,A+'vn-lb-'+k+'-600.jpg',82); out.append('%s:%d:%d'%(k,t.width,t.height))
print('FULL','|'.join(full)); print('THUMB','|'.join(out))
