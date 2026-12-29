"""Measure coarse, unoriented texture directions in the two mapped-colour
Webb releases. Reproducible artistic constraints, not a calibrated sky map.
No luminance, colour or directional distance is written.

Measurements adapted from the ESA/Webb large editions, CC BY 4.0.
weic2218a, NASA, ESA, CSA, STScI, J. DePasquale (STScI), A. Pagan (STScI)
weic2218d, NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI).
See models/pillars/README.md for provenance, assumptions and reproduction.
"""
import hashlib,sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image

def read(root,name,digest):
    path=root/('weic2218'+name+'.jpg')
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:raise ValueError('Check '+path.name)
    with Image.open(path) as im:return np.asarray(im,np.float32)[:,:1931]

def measure(root,dest):
    a=read(root,'a','0dfaa2d4f5d1b1a6cde9b1b146c79439adc516e33b09501ccf7566b3402ea469')
    b=read(root,'d','545b8c4ead5bc51de6d88ceb5a6614995e755c469a8ded38f09e6f080c665f5c')
    # Both plates share the top left and the same height. Reject isolated
    # peaks, the red background on the mid-IR plate and the blue sky
    # on the near-IR plate. The thresholds apply only to these JPEGs.
    co=gaussian_filter(a[:,:,2]-a[:,:,0],6.)
    ni=gaussian_filter(b[:,:,0]-b[:,:,2],7.)
    footprint=.58*np.clip((co+18)/38,0,1)+.42*np.clip((ni+25)/51,0,1)
    weight=np.clip((footprint-.22)*2.5,0,1)
    stats=[]
    for window,radius in ((4,14),(11,28),(21,47)):
        def axes(a,n):
            f=gaussian_filter(a,window)[::4,::4]
            dy,dx=np.gradient(f)
            q=dx*dx+dy*dy
            # Cap the influence of stars and hard contours. Store a
            # double angle because the orientation has no preferred sign.
            scale=weight[::4,::4]/np.maximum(q,n)
            t=gaussian_filter((dx*dx-dy*dy)*scale,radius/4)
            u=gaussian_filter((2*dx*dy)*scale,radius/4)
            v=gaussian_filter(q*scale,radius/4)
            return np.stack([t,u,v],axis=2)
        mi=axes(a[:,:,1]+.37*a[:,:,2],13)
        nir=axes(b[:,:,0]+.38*b[:,:,1],29)
        stats.append(mi+nir*.27)
    tensor=stats[0]*.63+stats[1]+stats[2]*1.23
    axis=-tensor[:,:,:2]/(.094+tensor[:,:,2:])
    # Final sampling interval is 16 JPEG pixels. No original pixel values
    # are kept, just two signed 8-bit coefficients per orientation cell.
    code=np.rint(axis[::4,::4]*127).astype('i1')
    assert code.shape==(114,121,2)
    b=code.tobytes()
    dest.write_bytes(b)
    print('orientations',code.shape,len(b),hashlib.sha256(b).hexdigest())
    print('directional coherence percentiles',np.percentile(np.linalg.norm(code.astype(float)/127,axis=2),[0,25,50,90,99,100]))
if __name__=='__main__':measure(Path(sys.argv[1]),Path(sys.argv[2]))
