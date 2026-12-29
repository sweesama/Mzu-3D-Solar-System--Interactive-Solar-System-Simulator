"""Deterministic independent periodic volume for small unresolved weather features.
Build a 64^3 texture. Values have no physical or meteorological units.
"""
from pathlib import Path
import argparse,hashlib
import numpy as np
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('dest',type=Path)
args=p.parse_args()
rng=np.random.Generator(np.random.PCG64(1433704))
N=64
def value_noise(cells):
    # Smoothed periodic scalar field. Expand one axis at a time to keep it small.
    a=rng.random((cells,)*3)*2-1
    for axis in range(3):
        x=(np.arange(N)+.5)*(cells/N)
        i=x.astype(np.int32)
        u=(x-i)
        t=(u*u*(3-2*u)).reshape(tuple(N if k==axis else 1 for k in range(3)))
        a=np.take(a,i,axis=axis)*(1-t)+np.take(a,(i+1)%cells,axis=axis)*t
    return a
def cellular(cells):
    grid=rng.uniform(.08,.92,(cells,cells,cells,3))
    x=(np.arange(N)+.5)*(cells/N)
    idx=x.astype(np.int32)
    best=np.full((N,)*3,9.)
    for j in np.ndindex(3,3,3):
        delta=np.array(j)-1
        axes=[idx+d for d in delta]
        centres=grid[np.ix_(*[i%cells for i in axes])]
        r2=sum((centres[:,:,:,k]+(axes[k]-x).reshape(tuple(N if u==k else 1 for u in range(3))))**2
               for k in range(3))
        best=np.minimum(best,r2)
    return .58-np.sqrt(best)
f=.55*cellular(7)+.29*cellular(13)+.16*cellular(23)
f+=.25*value_noise(4)+.19*value_noise(10)+.09*value_noise(20)+.045*value_noise(36)
data=np.clip(np.rint(128+(f-f.mean())*47/f.std()),0,255).astype(np.uint8)
payload=data.tobytes()
args.dest.write_bytes(payload)
print(args.dest.name,len(payload),hashlib.sha256(payload).hexdigest(),np.percentile(data,[5,50,95]))
