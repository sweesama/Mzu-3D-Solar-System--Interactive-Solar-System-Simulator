"""Pack numeric optical fields from separately acquired Solar System Scope data.
All four input files are distributed under CC BY 4.0. See the accompanying readme.
No web requests. Requires numpy, Pillow, ImageMagick with WebP.
"""
from pathlib import Path
import argparse,gzip,hashlib,subprocess
import numpy as np
from PIL import Image
IN={
'8k_earth_daymap.jpg':'88ab060b6e7d241cfc590c69f528fab2b3247b738d40124cb590999a6fe44abc',
'8k_earth_clouds.jpg':'c792eca228989d36ebb45d3ea6ff1198be5e21a25d70d2fbcb2124ffd14ba7f5',
'8k_earth_normal_map.tif':'79d6dbbde340c653f435f5a012c026a9bed94bdcfd9714e77885f4cba046635a',
'8k_earth_specular_map.tif':'194e67ef7f14dd50b402a1a6f8c7ed55810e16515b95f7736091951efe8dc3fb'
}
def h(data):return hashlib.sha256(data).hexdigest()
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('inputs',type=Path)
p.add_argument('dest',type=Path)
args=p.parse_args()
source=args.inputs;dest=args.dest
dest.mkdir(exist_ok=False,parents=True)
for name,digest in IN.items():
    data=(source/name).read_bytes()
    if h(data)!=digest:raise ValueError('Unexpected source '+name)
    print(name,len(data),digest,flush=True)
width=4096;height=width//2
ratio=8192//width
# Average local slope components over the same texel footprints as the mask.
def mip(f,components):
    a=np.asarray(Image.open(source/f))
    if a.shape!=(4096,8192,3):raise ValueError('Unexpected grid '+f)
    return a[:,:,:components].reshape(height,ratio,width,ratio,components).mean(axis=(1,3),dtype=np.float32)
normal=mip('8k_earth_normal_map.tif',2)
water=mip('8k_earth_specular_map.tif',1)[:,:,0]
atlas=np.empty((height,width,3),np.uint8)
atlas[:,:,:2]=np.clip(128+np.rint((normal-128)*.5)*2,0,255)
atlas[:,:,2]=np.rint(water/17)*17
# Pixel rows are ordered south to north for a DataTexture without flipY.
atlas=atlas[::-1].copy()
# Keep the four source-resolution coverage decisions at every coast. The
# high four bits store the mean. Low bits address SW, SE, NW, NE in order.
shore=np.asarray(Image.open(source/'8k_earth_specular_map.tif'))[::-1,:,0]>=128
wet=shore.reshape(height,2,width,2).transpose(0,2,1,3).reshape(height,width,4)
fine=np.sum(wet*np.array([1,2,4,8],np.uint8),axis=2,dtype=np.uint8)
inland=atlas[:,:,2].copy()
atlas[:,:,2]=(inland & 240)|fine
assert np.array_equal(atlas[:,:,2]>>4,inland//17)
assert np.array_equal((atlas[:,:,2,None]>>np.arange(4))&1,wet)
error=np.abs(atlas[:,:,2].astype(np.int16)-inland)
print('coasts',wet.size,'wet samples checked, filtered mask errors (max, mean)',error.max(),error.mean())
decoded=atlas.tobytes()
print('decoded relief',len(decoded),h(decoded),flush=True)
with (dest/'relief.bin').open('wb') as fp:
    with gzip.GzipFile(filename='',mode='wb',compresslevel=6,fileobj=fp,mtime=0) as stream:
        stream.write(decoded)
for src,out,quality in [('8k_earth_clouds.jpg','coverage.webp',78),('8k_earth_daymap.jpg','day.webp',86)]:
    # Decode through Pillow to keep the JPEG XMP parser independent of
    # ImageMagick revisions. The two source ICC profiles describe sRGB.
    with Image.open(source/src) as im:
        if im.mode!='RGB' or im.size!=(8192,4096):raise ValueError(src)
        pixels=im.tobytes()
    subprocess.run(['magick','-limit','thread','1','-size','8192x4096','-depth','8','rgb:-','-strip','-filter','Lanczos','-resize',f'{width}x{height}!',
                    '-quality',str(quality),'-define','webp:method=5',dest/out],input=pixels,check=True)
for f in sorted(dest.iterdir()):print(f.name,f.stat().st_size,h(f.read_bytes()),flush=True)
