# Finds the photo boxes in Moses's reference grid and maps them to the layout keys (reading order).
import numpy as np, json, sys
from PIL import Image
from collections import deque
ref=Image.open('/mnt/project-files/lookbook/reference-grid-15dec.jpg').convert('RGB')
A=np.asarray(ref).astype(int); H,W,_=A.shape
m=(A.min(axis=2)<238)|((A.max(axis=2)-A.min(axis=2))>14)
# dilate 2px
d=m.copy()
for dy in (-2,-1,0,1,2):
    for dx in (-2,-1,0,1,2):
        d|=np.roll(np.roll(m,dy,0),dx,1)
seen=np.zeros_like(d); boxes=[]
for y in range(H):
    for x in range(W):
        if d[y,x] and not seen[y,x]:
            q=deque([(y,x)]); seen[y,x]=1; y0=y1=y; x0=x1=x; n=0
            while q:
                cy,cx=q.popleft(); n+=1
                y0=min(y0,cy); y1=max(y1,cy); x0=min(x0,cx); x1=max(x1,cx)
                for ny,nx in ((cy+1,cx),(cy-1,cx),(cy,cx+1),(cy,cx-1)):
                    if 0<=ny<H and 0<=nx<W and d[ny,nx] and not seen[ny,nx]:
                        seen[ny,nx]=1; q.append((ny,nx))
            if n>150: boxes.append([x0+2,y0+2,x1-2,y1-2])
boxes.sort(key=lambda b:(b[1]+b[3])/2)
rows=[]
for b in boxes:
    cy=(b[1]+b[3])/2
    if rows and abs(cy-rows[-1]['cy'])<40: rows[-1]['b'].append(b); rows[-1]['cy']=(rows[-1]['cy']+cy)/2
    else: rows.append({'cy':cy,'b':[b]})
layout=sys.argv[1]
keys=[]
for row in layout.split(';'):
    for place in row.split(','):
        if place=='-': continue
        for ph in place.split('~')[0].split('@')[0].split('+'):
            keys.append(ph.split(':')[0])
flat=[]
for r in rows: flat+=sorted(r['b'],key=lambda b:b[0])
print(len(rows),'rows',len(flat),'boxes',len(keys),'keys')
out={}
lrows=[[ph.split(':')[0] for place in row.split(',') if place!='-' for ph in place.split('~')[0].split('@')[0].split('+')] for row in layout.split(';')]
for i,(r,lr) in enumerate(zip(rows,lrows)):
    print(i+1,len(r['b']),len(lr),int(r['cy']),[ (b[0],b[2]) for b in sorted(r['b'],key=lambda b:b[0])],lr)
pairs=[]
for r,lr in zip(rows,lrows):
    bs=sorted(r['b'],key=lambda b:b[0])
    if len(bs)==len(lr): pairs+=list(zip(lr,bs))
    elif 'strip' in lr:
        # strip = the five small boxes in the middle column: merge them
        mid=[b for b in bs if 160<(b[0]+b[2])/2<330]
        rest=[b for b in bs if b not in mid]
        sb=[min(b[0] for b in mid),min(b[1] for b in mid),max(b[2] for b in mid),max(b[3] for b in mid)]
        bs2=sorted(rest+[sb],key=lambda b:b[0]); pairs+=list(zip(lr,bs2))
    else: print('MISMATCH row',lr)
for k,b in pairs:
    w=b[2]-b[0]+1; h=b[3]-b[1]+1
    out[k]={'box':b,'ar':round(w/h,3),'wvw':round(w/W*100,1),'hvw':round(h/W*100,1)}
json.dump(out,open('/home/claude/lbtools/refboxes.json','w'),indent=0)
for k,v in out.items():
    if k.startswith('n') or k in('a07','a10','17163','n15'): print(k,v)
