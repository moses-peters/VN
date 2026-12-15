# Builds the lookbook assets for Moses's new photos (15 Dec): a whole photo for the click (long side 1600) and a grid
# thumbnail (600 high) framed as in his reference grid. Prints the Liquid lists.
import sys, json
sys.path.insert(0,'/home/claude/lbtools')
from fit import crop
from PIL import Image
A='/home/claude/vn-src/assets/'; N='/home/claude/lb-new/'
new={'n01':'n01_12245','n02':'n02_0985','n03':'n03_12252','n04':'n04_VN3','n05':'n05_0008','n06':'n06_0659','n07':'n07_0023',
 'n09':'n09a_0929','n10':'n10_2617','n11':'n11_0003','n12':'n12_2924','n13':'n13_7121','n14':'n14_12253','n15':'n15_7303',
 'n16':'n16_12248','n17':'n17_12261','n18':'n18_0013','n20':'n20_E7','n21':'n21_0032','n22':'n22_0026'}
# framed (trimmed) in the reference: key -> target shape (w/h)
framed={'n09':0.8,'n17':0.8,'n20':0.8,'a05':0.8,'a06':0.8,'17161':2/3,'a22':2/3}
old_src={'a05':A+'vn-ao-05.jpg','a06':A+'vn-ao-06.jpg','17161':A+'vn-os-17161-1000.jpg','a22':A+'vn-ao-22.jpg'}
def save(im,path,q=84):
    im.save(path,'JPEG',quality=q,optimize=False,progressive=True)
def frame(key,path,r):
    im=Image.open(path).convert('RGB'); W,H=im.size
    e,s,x,y,w,h=crop(key,path)
    cx=(x+w/2)*W; cy=(y+h/2)*H; ch=h*H; cw=ch*r
    if cw>W: cw=W; ch=cw/r
    if ch>H: ch=H; cw=ch*r
    x0=min(max(0,cx-cw/2),W-cw); y0=min(max(0,cy-ch/2),H-ch)
    return im.crop((round(x0),round(y0),round(x0+cw),round(y0+ch))),(round(x0/W,3),round(y0/H,3),round(cw/W,3),round(ch/H,3))
def main():
  pass
if __name__ == "__main__":
    full_list=[]; thumb_list=[]
    for k,f in new.items():
        im=Image.open(N+f+'.jpg').convert('RGB')
        fi=im.copy(); fi.thumbnail((1600,1600),Image.LANCZOS); save(fi,A+'vn-lb-'+k+'.jpg')
        full_list.append('%s:%d:%d'%(k,fi.width,fi.height))
        if k in framed:
            t,box=frame(k,N+f+'.jpg',framed[k]); print(k,'framed',box)
        else: t=im
        t=t.copy(); t.thumbnail((2000,600),Image.LANCZOS); save(t,A+'vn-lb-'+k+'-600.jpg',82)
        if k in framed: thumb_list.append('%s:%d:%d'%(k,t.width,t.height))
    for k,p in old_src.items():
        t,box=frame(k,p,framed[k]); print(k,'framed',box)
        t.thumbnail((2000,600),Image.LANCZOS); save(t,A+'vn-lb-c-'+k+'-600.jpg',82)
        thumb_list.append('%s:%d:%d'%(k,t.width,t.height))
    print('FULL', '|'.join(full_list)); print('THUMB','|'.join(thumb_list))
