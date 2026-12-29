"""Sparse orbital nighttime samples from the 2016 NASA Black Marble grayscale JPEG.
Preprocess numerical texture channels for the Earth shader. Values are for
visualization only. Small values are clipped to exclude JPEG background noise.
"""
from pathlib import Path
import argparse,hashlib,gzip
from PIL import Image
import numpy as np
def digest(b):return hashlib.sha256(b).hexdigest()
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('source',type=Path)
p.add_argument('dest',type=Path)
a=p.parse_args()
data=a.source.read_bytes()
source='3fbc8aae3529dc1ebfcf3aa9361bd3dfc11d19950a6af6d8ed2df61bd8b0134d'
if digest(data)!=source:raise ValueError('Unexpected 3 km source')
print('Black Marble 2016, 3 km grayscale',len(data),source)
Image.MAX_IMAGE_PIXELS=13500*6750
with Image.open(a.source) as im:
    if im.size!=(13500,6750) or im.mode!='L':raise ValueError('Source layout')
    signal=np.asarray(im)[::-1]
curve=np.maximum(0,np.arange(256)-11)
values=curve[signal].astype('uint8')
# Each tile stores its eastern and northern neighbour as a one-sample
# apron, so even empty cells support hardware bilinear interpolation.
v=np.pad(values,((0,1),(0,1)),'edge')
v[:,-1]=v[:,0]
tiles=np.lib.stride_tricks.sliding_window_view(v,(11,11))[::10,::10]
visible=(tiles.max(axis=(2,3))>0)
n=int(np.sum(visible))
if n>=65536:raise ValueError('Page count exceeds atlas')
ids=np.arange(1,n+1)
pages=np.zeros((675,1350,3),dtype='uint8')
pages[visible,0]=(ids%256)
pages[visible,1]=(ids//256)
# Pre-filter for lateral minification, keep sub-code values as sqrt(mean).
mean=values.reshape(675,10,1350,10).mean(axis=(1,3))
pages[:,:,2]=np.rint(np.sqrt(mean/244.)*255)
atlas=np.zeros((65536,11,11),dtype='uint8')
atlas[ids]=tiles[visible]
indices=pages[:,:,0].astype('int32')+256*pages[:,:,1].astype('int32')
for j in range(0,675,45):
    section=slice(j,j+45)
    if not np.array_equal(atlas[indices[section]],tiles[section]):
        raise ValueError('Non-invertible atlas')
table=atlas.reshape(256,256,11,11).transpose(0,2,1,3).reshape(2816,2816)
print('Active pages',n,'of',visible.size,'non-zero',np.count_nonzero(values),'all 110,261,250 page samples compared')
print('signal after clipping, S to N',digest(values.tobytes()))
print('index',pages.shape,digest(pages.tobytes()),'samples',table.shape,digest(table.tobytes()))
payload=pages.tobytes()+table.tobytes()
with a.dest.open('xb') as fp:
    with gzip.GzipFile(filename='',mode='wb',fileobj=fp,compresslevel=6,mtime=0) as stream:
        stream.write(payload)
print('decoded',len(payload),digest(payload))
print('stored',a.dest.stat().st_size,digest(a.dest.read_bytes()))
