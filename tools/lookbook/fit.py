# For each new lookbook photo: does Moses's reference show it whole, and at what size? Else find the crop it shows.
import numpy as np, json, sys
from PIL import Image
from numpy.lib.stride_tricks import sliding_window_view as swv
ref=np.asarray(Image.open('/mnt/project-files/lookbook/reference-grid-15dec.jpg').convert('RGB')).astype(np.float32)
RW=ref.shape[1]
boxes=json.load(open('/home/claude/lbtools/refboxes.json'))
def whole(key,path):
    b=boxes[key]['box']; bw=b[2]-b[0]+1; bh=b[3]-b[1]+1
    im=Image.open(path).convert('RGB'); im.thumbnail((600,600))
    ar=im.width/im.height; best=None
    # scaled photo must cover the detected box
    for hs in range(int(bh*0.9), int(bh*1.6)+1):
        ws=round(hs*ar)
        if ws<bw*0.9: continue
        P=np.asarray(im.resize((ws,hs),Image.LANCZOS)).astype(np.float32)
        y0=max(0,b[3]-hs+3); y1=min(ref.shape[0]-hs,b[1]-3)
        x0=max(0,b[2]-ws+3); x1=min(RW-ws,b[0]-3)
        if y1<y0 or x1<x0:
            y0=y1=max(0,(b[1]+b[3])//2-hs//2); x0=x1=max(0,min(RW-ws,(b[0]+b[2])//2-ws//2))
        R=ref[y0:y1+hs,x0:x1+ws]
        W=swv(R,(hs,ws,3))[:,:,0]
        e=((W-P)**2).mean(axis=(2,3,4))
        iy,ix=np.unravel_index(e.argmin(),e.shape)
        if best is None or e[iy,ix]<best[0]: best=(float(e[iy,ix]),hs,ws,x0+ix,y0+iy)
    return best
def crop(key,path,ars=None):
    b=boxes[key]['box']; bw=b[2]-b[0]+1; bh=b[3]-b[1]+1
    im=Image.open(path).convert('RGB'); im.thumbnail((700,700))
    T=ref[b[1]:b[3]+1,b[0]:b[2]+1]; best=None
    for s in np.linspace(bw/im.width*1.0, bw/im.width*3.2, 60):
        sw,sh=round(im.width*s),round(im.height*s)
        if sw<bw or sh<bh: continue
        P=np.asarray(im.resize((sw,sh),Image.LANCZOS)).astype(np.float32)
        Wv=swv(P,(bh,bw,3))[:,:,0]
        e=((Wv-T)**2).mean(axis=(2,3,4))
        iy,ix=np.unravel_index(e.argmin(),e.shape)
        if best is None or e[iy,ix]<best[0]: best=(float(e[iy,ix]),s,ix/s/im.width,iy/s/im.height,bw/s/im.width,bh/s/im.height)
    return best  # err, scale, crop x,y,w,h as fractions of the photo
if __name__=='__main__':
    for arg in sys.argv[1:]:
        key,path=arg.split('=')
        w=whole(key,path); c=crop(key,path)
        hv=round(w[1]/RW*100,1)
        print(key, 'WHOLE err %.0f h=%dpx (%.1fvw) w=%d at %d,%d'%(w[0],w[1],hv,w[2],w[3],w[4]), '| CROP err %.0f box x%.2f y%.2f w%.2f h%.2f'%(c[0],c[2],c[3],c[4],c[5]), '| ref h %.1fvw'%boxes[key]['hvw'])
