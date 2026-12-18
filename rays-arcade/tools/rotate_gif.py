# Losslessly rotate a looping GIF so it starts on a given frame (every frame's pixels and delay are kept).
# Used for front-*.gif: each loop must start on the frame its still front-*.png shows (frame 10, or 3 for
# screen 2), so a cabinet's screen starts moving without a jump.
#   python3 tools/rotate_gif.py front-d0.gif /tmp/full.gif 10 && gifsicle -O3 /tmp/full.gif -o front-d0.gif
# gifsicle -O3 shrinks the full frames back losslessly; check with tests/screen-loops.js.
import sys,numpy as np
from PIL import Image
src,dst,start=sys.argv[1],sys.argv[2],int(sys.argv[3])
g=Image.open(src);frames=[];durs=[]
for k in range(g.n_frames):
    g.seek(k);frames.append(np.asarray(g.convert('RGB')).copy());durs.append(g.info['duration'])
frames=frames[start:]+frames[:start];durs=durs[start:]+durs[:start]
pal=[]
for f in frames:
    cols,idx=np.unique(f.reshape(-1,3),axis=0,return_inverse=True)
    assert len(cols)<=256
    im=Image.fromarray(idx.reshape(f.shape[:2]).astype('uint8'),'P')
    im.putpalette(cols.astype('uint8').flatten().tolist()+[0]*(768-3*len(cols)))
    pal.append(im)
pal[0].save(dst,save_all=True,append_images=pal[1:],duration=durs,loop=0,disposal=1,optimize=False)
