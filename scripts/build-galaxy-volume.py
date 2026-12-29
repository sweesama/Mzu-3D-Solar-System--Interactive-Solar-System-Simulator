"""Generate an illustrative barred spiral independently. No sky map is an input."""
import argparse,hashlib,gzip,io
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import map_coordinates,gaussian_filter
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--write',action='store_true',help='Rewrite the checked-in field after checking its decoded bytes')
output=Path(__file__).resolve().parents[1]/'models'/'galaxy'/'density.bin'
args=p.parse_args()
rng=np.random.Generator(np.random.PCG64(3209186))
N=1024
D=38.4

def save(data):
    digest=hashlib.sha256(data).hexdigest()
    if len(data)!=4456448 or digest!='9eb2b9853b9fb7f8511964fe3e0a136e703cf8120d0d2c8ad65ac3cbc777aec5':
        raise ValueError("Unexpected model. Check the pinned scientific Python versions and floating-point platform.")
    raw=io.BytesIO()
    with gzip.GzipFile(filename='',mode='wb',compresslevel=7,mtime=0,fileobj=raw) as f:
        f.write(data)
    packed=raw.getvalue()
    if args.write:
        output.write_bytes(packed)
    shipped=output.read_bytes()
    if gzip.decompress(shipped)!=data:
        raise ValueError("Decoded model differs from generated field")
    print("decoded",len(data),digest)
    print("shipped",len(shipped),hashlib.sha256(shipped).hexdigest())
    print("gzip byte match",packed==shipped)

def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0.,1.)
    return t*t*(3.-2.*t)

def gaussian(q):return np.exp(-.5*q*q)

def texture(x,y,frequencies):
    field=np.zeros_like(x)
    for f,amp in frequencies:
        arr=rng.normal(size=(f,f)).astype('f')
        q=map_coordinates(arr,[y*f/D,x*f/D],order=3,mode='grid-wrap')
        field+=amp*q
    return (field-field.mean())/max(1.e-5,field.std())

def turbulence(x,y,base,n,decay):
    return texture(x,y,[(base*2**i,decay**i) for i in range(n)])

def knots(weight,n,sigma):
    # H II regions are sampled in groups. None denotes an observed object.
    pdf=weight.astype(np.float64).ravel()
    k=rng.choice(len(pdf),size=n,p=pdf/pdf.sum())
    peaks=np.zeros_like(weight)
    amp=np.minimum(7.,np.exp(rng.normal(0,.88,n)))
    np.add.at(peaks.ravel(),k,amp)
    return gaussian_filter(peaks,sigma)*np.float32(2*np.pi*sigma*sigma)

def arms():
    # +X toward the Galactic centre, +Y toward l=90. Plane centred on
    # the diagram centre, units kpc. Texel rows ascend from negative Y.
    u=((np.arange(N,dtype='f')+.5)/N-.5)*D
    x,y=np.meshgrid(u,u)
    r=np.hypot(x,y)
    theta=np.arctan2(y,x)
    a=np.deg2rad(154.)
    axis=x*np.cos(a)+y*np.sin(a)
    ortho=y*np.cos(a)-x*np.sin(a)
    # Fractal wrinkles follow broad spiral flow rather than a rectangular grid.
    drift=3.91*np.log(1.+r)
    flowX=x*np.cos(drift)+y*np.sin(drift)
    flowY=y*np.cos(drift)-x*np.sin(drift)
    irregular=turbulence(flowX,flowY,6,6,.62)
    split=turbulence(flowX,flowY,11,6,.59)
    islands=turbulence(x,y,15,6,.8)
    coarse=turbulence(x,y,7,4,.54)
    broken=turbulence(flowX,flowY,34,5,.79)
    tangle=turbulence(x,y,55,5,.81)
    rx=x+.147*irregular+.054*split
    ry=y+.201*coarse+.039*broken
    dist=np.hypot(rx,ry)
    phi=np.arctan2(ry,rx)
    ripple=turbulence(flowX,flowY,19,5,.57)
    streak=turbulence(flowX,flowY,53,4,.66)
    old=np.zeros_like(x)
    young=np.zeros_like(x)
    lane=np.zeros_like(x)
    # Distances are illustrative. Each track is an unwrapped sweep in the
    # plane. log(radius) is interpolated in azimuth, allowing changes in
    # pitch and long branches without imposing a line of symmetry.
    tracks=[
        # Two strong arms approach the opposite ends of the bar.
        (2.49,.86,1.29,[(0,3.36),(.28,4.69),(.8,5.84),(1.29,6.41),(1.93,8.64),(2.25,9.23),(3.18,11.46),(3.39,12.68),(4.31,15.77),(4.71,16.96)]),
        (-.68,.91,1.17,[(0,3.31),(.26,4.24),(.64,5.17),(1.33,6.88),(1.69,7.9),(2.42,8.48),(3.03,10.76),(3.46,11.49),(4.47,15.28),(4.99,16.3)]),
        # Less prominent arcs contain more young stars and gas.
        (1.65,.416,.44,[(0,4.17),(.43,5.16),(.78,5.42),(1.43,6.72),(1.92,7.26),(2.73,8.51),(3.29,9.82),(4.18,12.7)]),
        (-1.63,.33,.49,[(0,4.87),(.58,5.98),(1.24,6.37),(1.83,7.49),(2.38,8.32),(3.03,9.42),(3.59,11.52),(4.17,12.54),(4.62,14.2)]),
        # Smaller arms, local spur and disjointed outer star formation.
        (2.49,.26,.42,[(0,7.35),(.38,7.63),(.67,8.18),(.98,8.45),(1.32,8.98)]),
        (2.10,.19,.28,[(0,6.03),(.43,6.78),(.92,7.42),(1.31,8.94)]),
        (.71,.3,.339,[(0,10.16),(.76,11.73),(1.17,12.43),(1.45,13.66)]),
        (-3.12,.24,.47,[(0,12.08),(.56,12.83),(.89,14.21),(1.32,14.79)]),
        (-1.83,.26,.33,[(0,11.16),(.41,12.05),(.89,13.75),(1.57,15.71)]),
        (1.61,.21,.26,[(0,10.78),(.74,12.86),(1.15,13.25),(1.85,14.73)]),
        (.63,.21,.38,[(0,7.41),(.48,8.72),(1.11,9.17)]),
        (-2.87,.23,.43,[(0,8.33),(.21,8.69),(.56,9.86),(.97,10.75)])
    ]
    # Angles are radians and lengths are kpc. A positive radial
    # residual points toward the centre relative to a given ridge.
    for i,(start,width,strength,nodes) in enumerate(tracks):
        angles,radii=np.array(nodes).T
        end=angles[-1]
        v=(phi-start+.29)%(2.*np.pi)-.29
        model=PchipInterpolator(angles,np.log(radii))
        u=np.clip(v,0.,end)
        ridge=np.exp(model(u)).astype('f')
        pitch=model.derivative()(u).astype('f')
        radial=(ridge-dist)/np.hypot(1.,pitch)
        fade=smooth(0.,min(.38,end*.31),v)*smooth(end,end-min(.79,end*.28),v)
        w=width*(.76+.24*np.sin(v*3.4+i)+.012*dist+.24*smooth(-1.8,1.6,coarse))
        depth=.5+.5*np.cos(2.83*v+i+coarse*.42)
        body=strength*fade*(.57+.54*depth)
        if i>=2:
            body*=.09+1.21*smooth(-.48,.91,.48*islands+.38*irregular+.41*coarse+.83*np.cos(3.1*v+i))
        if i >=4:
            body*=smooth(-1.5,.52,ripple+.74*split)
        d=radial-.067*split+.063*coarse+.057*ripple
        shear=body*gaussian(d/(w*1.24))
        old+=shear*(1.32 if i<2 else .57)
        patches=.16+.98*smooth(-1.66,1.47,.54*islands+.43*coarse+.14*broken+.64*np.sin(v*6.+i))
        ridgeA=body*gaussian(d/(w*.72))
        ridgeB=body*gaussian((d+.74*w+.097*irregular)/(w*.28))
        kink=gaussian((d+1.89*w-.115*irregular+.15*ripple)/(w*.21))
        fan=gaussian((d+1.56*w-.12*split+.071*ripple)/(w*.92))
        young+=(ridgeA+.63*ridgeB+.154*shear+(.58*kink+.25*fan)*body)*patches
        # The inner edge of each ridge carries a dust filament and
        # intermittent offshoots. Streaks continue across empty regions.
        q=(radial-.23*w-.063*irregular-.031*broken+.048*split)/w
        strand=gaussian((q+.17*ripple)*5.85)
        fork=gaussian((q-1.07+.39*coarse+.18*streak)*6.39)
        branch=gaussian((q+1.31-.22*islands+.18*ripple)*6.57)
        throat=gaussian((q+.09*coarse+.07*split)*2.77)
        lane+=body*(2.31*strand+.65*fork+.968*branch+.43*throat)
    # Leading dust arcs overshoot the bar before streaming inwards. The
    # short nuclear winding stays disjoint from the main lanes.
    rBar=np.hypot(axis,ortho*1.79)
    ring=gaussian((rBar-4.15-.17*coarse)/.34)
    shear=ortho-.18*np.tanh(.76*axis)-.035*axis+.071*split+.028*islands
    laneBar=np.zeros_like(x)
    for sign in [-1.,1.]:
        u=sign*axis
        v=sign*shear
        bend=.45+.10*u+.11*np.tanh(2.*u)-.49*smooth(2.68,4.74,u)
        span=smooth(-.35,1.21,u)*smooth(5.41,3.3,u)
        d=(v-bend+.027*streak+.043*broken)/(.058+.018*np.abs(u))
        laneBar+=span*(2.15*gaussian(d)+.48*gaussian(d*.41)
                       +.74*gaussian(1.17*(d+2.13+.49*islands)))
    old+=.11*ring+.64*gaussian(rBar/3.44)
    young+=.11*ring*smooth(-1.,.68,islands)+.034*laneBar
    turn=2.18*np.log(.12+r)+1.39*r+.42*irregular+.23*ripple-2.*theta+1.38
    azimuth=smooth(-.16,.94,np.sin(turn))
    narrow=smooth(.48,.995,np.sin(2.*turn+.175*streak))
    weight=gaussian(rBar/2.31)*smooth(.16,.53,r)
    lane+=laneBar+.21*ring+(1.83*azimuth**2+.73*narrow)*weight
    lane+=.109*gaussian(rBar/4.7)*smooth(-1.1,.65,coarse)
    # Advect the knots along short trailing arcs. Work backward from
    # each point, taking longer angular steps near the bar. The tapers
    # and pitch are illustrative and have no measured velocity scale.
    pitch=.074+.157*smooth(2.,7.,r)+.052*coarse+.041*irregular
    phase=np.maximum(r,1.23)
    def trail(src,distances):
        out=np.zeros_like(src)
        for length in distances:
            turn=length/phase
            cs=np.cos(turn)
            sn=np.sin(turn)
            shrink=1.-turn*pitch
            xi=(x*cs+y*sn)*shrink
            yi=(y*cs-x*sn)*shrink
            out+=map_coordinates(src,[(yi/D+.5)*N-.5,(xi/D+.5)*N-.5],order=1)
        return out/len(distances)
    tangles=gaussian((ripple+.116*tangle+.31*broken)/.236)
    festoon=gaussian((split-.164*islands+.159*streak)/.202)
    channel=(.45*tangles+.73*festoon)*(.43+.67*smooth(-1.,1.,irregular))
    knots2=young*(.14+.76*channel)*smooth(-1.,.58,broken+.54*streak)
    passage=trail(knots2,[.025,.09,.17,.27,.37,.52,.71])
    fan=trail(young,[.117,.34,.59,.83,1.19])
    # Smooth unresolved starlight bridges the spaces between bright knots.
    old+=(.49*fan+.73*passage)*smooth(1.4,4.2,r)
    young=(.52*young+2.86*passage)*np.maximum(.18,.86+.44*channel+.19*broken)
    condensate=(.065+.7*lane+.19*old)*channel
    clouds=trail(condensate,[-.09,.0,.087,.165,.249,.331])
    lane=.76*lane+1.32*clouds+.43*condensate
    # Follow the compression wave at high resolution independently
    # of the diffuse dust, resolving thin curved lanes at small radii.
    f=gaussian((ripple+.24*irregular-.38*broken)/.248)
    lanes=trail(lane*f,[-.31,-.25,-.19,-.11,-.04,.03,.11,.18,.24,.32,.40,.49])
    lane+=lanes*2.49
    gate=smooth(18.1,14.3,r)
    innerGate=.28+.72*smooth(.31,3.19,r)
    scatter=np.exp(np.clip(.18*irregular+.39*islands+.31*tangle+.26*streak+.28*ripple,-2.45,1.54))
    old=old*(.86+.27*coarse+.21*tangle+.286*streak+.19*broken)*gate
    young=(young+.006+.011*gaussian(r/9.))*scatter*gate*innerGate
    # Diffuse stars coexist with dense clusters of young stars.
    clumps=knots(young**1.04,1060,2.1)+1.08*knots(young**1.24,4300,1.05)
    young=young*(.86+.82*clumps)
    shoal=.143*gaussian((irregular+.25*tangle)/.32)*gaussian(r/10.8)
    dust=(lane+.015+.036*old+shoal)*gate*innerGate
    dust*=np.exp(np.clip(.21*irregular+.34*broken+.33*tangle+.43*streak,-2.6,1.55))
    # Ongoing star formation highlights the downstream side of the
    # lane. Multi-scale shadows and clumps break up the arm's edges.
    filament=gaussian((streak+.52*split-.18*broken)/.46)
    arc=trail(filament*lane,[-.16,-.08,.0,.05,.11,.18,.27,.38])
    flank=trail(young,[-.53,-.37,-.29,-.18,-.09])
    contrast=smooth(.23,1.24,arc+.22*tangle)
    lanes=(.14+.77*contrast)*smooth(1.,4.,r)
    young=(young+.62*flank*(1.-contrast))*(1.-.49*lanes)
    dust*=.58+1.16*contrast
    # A few central clouds extend over the bar, leaving a compact core.
    dust+=.31*laneBar*gaussian((streak-.22*coarse)/.92)
    old*=1.-.33*lanes
    old+=.38*gaussian(axis/3.27)*gaussian(ortho/.75)*np.maximum(0.,1.+.38*split+.13*broken)
    seed=(young/(.5+young))**2.07*gate**2
    emission=knots(seed,2640,.444)+.107*knots(seed,562,.94)
    emission*=smooth(-1.3,.71,split+.82*tangle)
    old=np.maximum(old,0.)
    dust*=.28+.72*smooth(.16,.64,r)
    # Compress unresolved knots without removing their internal variation.
    # The reference density units are arbitrary for all four fields.
    old=1.63*old/(1.53+old)
    young=2.98*young/(3.26+young)
    dust=3.26*dust/(2.78+dust)
    return np.maximum(0.,np.stack((old,young,dust,emission),axis=-1))

def fog():
    # Periodic 3D modulation also evaluated in the near field.
    n=64
    u,v,w=np.mgrid[:n,:n,:n].astype('f')/n
    data=u*0.
    for i,k in enumerate([4,9,19,38]):
        a=rng.normal(size=(k,k,k)).astype('f')
        data+=.74**i*map_coordinates(a,[u*k,v*k,w*k],order=3,mode='grid-wrap')
    return np.clip(np.rint(128+46*(data-data.mean())/data.std()),0,255).astype('uint8')

if __name__=='__main__':
    raw=arms()
    print(np.quantile(raw.reshape(-1,4),[.1,.5,.8,.95,.99,.999,1],axis=0))
    maxima=np.array([1.45,2.71,3.15,2.38])
    # Per-channel scalar companding for dark regions. Quantization keeps
    # I/O bounded, and can be reversed without any colour-space transform.
    field=np.rint(np.sqrt(np.clip(raw/maxima,0,1))*119).astype('uint8')
    data=field.tobytes()+fog().tobytes()
    save(data)
