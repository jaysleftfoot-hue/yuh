# python3 tools/tests/strict_diff.py <new tags> <original tags> [dir]: counts pixels where a new run differs from every original run.
# A pixel counts as changed only if the new run differs from every one of the original runs at that pixel.
import sys,glob,numpy as np
from PIL import Image
D=sys.argv[3] if len(sys.argv)>3 else 'ex'
new=sys.argv[1].split(',');olds=sys.argv[2].split(',')
tot=0
for f in sorted(glob.glob(f'{D}/{olds[0]}-*.png')):
    name=f.split(olds[0]+'-',1)[1]
    O=[np.asarray(Image.open(f'{D}/{o}-{name}').convert('RGB'),int) for o in olds]
    for n in new:
        N=np.asarray(Image.open(f'{D}/{n}-{name}').convert('RGB'),int)
        m=np.all([np.abs(N-o).max(2)>0 for o in O],axis=0);c=int(m.sum());tot+=c
        if c: ys,xs=np.nonzero(m);print(n,name,c,'px',list(zip(xs[:6].tolist(),ys[:6].tolist())))
print('total changed px:',tot)
