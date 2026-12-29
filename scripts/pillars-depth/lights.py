"""Read-only point measurement of the NASA/ESA/CSA Webb NIRCam JPEG.
Source weic2218d, NASA, ESA, CSA, STScI, J. DePasquale, A. Koekemoer,
A. Pagan (STScI), https://esawebb.org/images/weic2218d/ (CC BY 4.0).
Positions/relative contrast only. Not WCS, physical colours or stellar IDs.
"""
import gzip,hashlib,sys,struct
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import maximum_filter,gaussian_filter
src,dst=map(Path,sys.argv[1:])
if hashlib.sha256(src.read_bytes()).hexdigest()!='545b8c4ead5bc51de6d88ceb5a6614995e755c469a8ded38f09e6f080c665f5c':
    raise ValueError('Use the 1931x1817 NIRCam JPEG in textures/nurseries')
with Image.open(src) as image:
    rgb=np.asarray(image,dtype=np.float32)
h,w=rgb.shape[:2]
a=rgb.mean(axis=2)
narrow=gaussian_filter(a,.85)
contrast=narrow-gaussian_filter(a,5.1)
is_peak=(contrast==maximum_filter(contrast,size=9))&(contrast>=21)&(narrow>=76)
y,x=np.nonzero(is_peak)
valid=(x>=10)&(x<w-10)&(y>=10)&(y<h-10)
x,y=x[valid],y[valid]
dx,dy=np.meshgrid(np.arange(-9,10),np.arange(-9,10))
patch=rgb[y[:,None,None]+dy,x[:,None,None]+dx]
rad=np.hypot(dx,dy)
base=np.median(patch[:,(rad>=7)&(rad<=9)],axis=1)
diff=patch-base[:,None,None,:]
weight=np.maximum(0,diff.mean(axis=3))*(rad<=3.8)
energy=weight.sum(axis=(1,2)).clip(min=1e-8)
def moment(axis):return (axis*weight).sum(axis=(1,2))/energy
cx,cy=moment(dx),moment(dy)
xx,xy,yy=moment(dx*dx)-cx*cx,moment(dx*dy)-cx*cy,moment(dy*dy)-cy*cy
ellip=np.hypot(xx-yy,xy*2)/(xx+yy).clip(min=1e-8)
chosen=(ellip<.39)&(np.hypot(cx,cy)<1.4)&(energy>260)
loc=np.column_stack([x+.5+cx,y+.5+cy])[chosen]
# Saturated compact peaks can have a wider luminous footprint.
power=energy+np.maximum(0,diff.mean(axis=3))[:,(rad>3.8)&(rad<6.8)].sum(axis=1)*.36
brightness=power[chosen]
color=(diff*weight[:,:,:,None]).sum(axis=(1,2))[chosen].clip(min=1)
color/=color.max(axis=1,keepdims=True)
# Some very bright objects are saturated over several pixels. Their local
# contrast peaks sit on the rim rather than the centre. Fit once at a wider
# scale, remove any duplicate components around each broad maximum.
from scipy.spatial import cKDTree
wide=gaussian_filter(a,3.5)
background=gaussian_filter(a,17)
yb,xb=np.nonzero((wide==maximum_filter(wide,size=21))&(wide>203)&(wide-background>45))
broad=np.column_stack([xb+.5,yb+.5])
single=cKDTree(broad).query(loc)[0]>=10
distance=wide[yb,xb]
total=8000+np.minimum(1,(distance-203)/41)**2*2000
value=gaussian_filter(rgb,(6,6,0))[yb,xb]-gaussian_filter(rgb,(20,20,0))[yb,xb]
value=value.clip(min=1)
value/=value.max(axis=1,keepdims=True)
loc=np.vstack([loc[single],broad])
brightness=np.r_[brightness[single],total]
color=np.vstack([color[single],value])
print('wide',len(broad),'replaced',int((~single).sum()))
order=np.argsort(brightness,kind='stable')
print('peaks',len(x),'compact',len(order))
for j in [0,.2,.5,.75,.95,.99,.999,1]:
    print(j,round(float(np.quantile(brightness,j)),1))
b=bytearray()
for i in order:
    u,v=np.rint(loc[i]*16).astype(int)
    illum=round(min(255,255*np.sqrt(brightness[i]/10000)))
    c=np.rint(color[i]*255).astype(int)
    b+=struct.pack('<HHBBBB',u,v,illum,*c)
for i in order[::-1][:15]:
    print('bright',i,loc[i].round(2),round(float(brightness[i])),color[i].round(3))
print('uncompressed',len(b),'sha256',hashlib.sha256(b).hexdigest())
dst.write_bytes(gzip.compress(b,compresslevel=6,mtime=0))
