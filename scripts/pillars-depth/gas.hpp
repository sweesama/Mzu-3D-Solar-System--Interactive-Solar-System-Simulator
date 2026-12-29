#pragma once
#include "geometry.hpp"
// Deterministic value turbulence in model space. Rotate the lattice per octave.
// The three source axes are only used for physical orientation of the reference shape.
struct Turbulence {
    float t[64*64*64];
    explicit Turbulence(uint32_t seed){
        for(auto &a:t){
            seed=1664525u*seed+1013904223u;
            uint32_t x=seed;
            x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15;
            x *= 0x846ca68bu; x ^= x >> 16;
            a=float(x>>8)*(1.f/8388608.f)-1.f;
        }
    }
    float operator()(Vec p)const{
        int a=int(floor(p.x)),b=int(floor(p.y)),c=int(floor(p.z));
        float x=cubic(p.x-a),y=cubic(p.y-b),z=cubic(p.z-c);
        int i=a&63,u=(a+1)&63,j=(b&63)*64,v=((b+1)&63)*64,k=(c&63)*4096,l=((c+1)&63)*4096;
        return mix(mix(mix(t[i+j+k],t[u+j+k],x),mix(t[i+v+k],t[u+v+k],x),y),
                   mix(mix(t[i+j+l],t[u+j+l],x),mix(t[i+v+l],t[u+v+l],x),y),z);
    }
    static Vec turn(Vec p){
        return V(.8f*p.y+.6f*p.z,-.8f*p.x+.36f*p.y-.48f*p.z,-.6f*p.x-.48f*p.y+.64f*p.z);
    }
    float fb(Vec p,int oct=4)const{
        float tot=0,a=1;
        for(int i=0;i<oct;i++){
            tot+=a*(*this)(p);
            p=turn(p)*2.061f+V(12.31f,7.53f,17.12f);
            a*=.556f;
        }
        return tot;
    }
    Vec vector(Vec q,int oct=2)const{
        return V(fb(q,oct),fb(q+V(17,21,37),oct),fb(q+V(30,14,9),oct));
    }
};
static const Turbulence fractal(3271409);
inline Grid coreGrid(){return Grid(160,256,208,2.f/3,V(-160.f/3,-256.f/3,-80.f/3));}
inline Grid reachGrid(){return Grid(112,128,96,2.25f,V(-126,-144,-42));}
const Vec sun1=V(19.f,38.f,102.f),sun2=V(-3.f,15.f,82.f),sun3=V(41.f,-43.f,81.f);
inline float ridge(float d,float sigma) {
    return 1/(1+sq(d/sigma));
}
// Unoriented tangent statistics from two Webb images. The sky footprint is
// approximate. No photographed colour or depth is projected onto the clouds.
struct Directions {
    int8_t pairs[114][121][2];
    void read(const char* name){
        std::ifstream f(name,std::ios::binary);
        if(!f.read((char*)pairs,sizeof(pairs))||f.peek()!=EOF)throw std::runtime_error("Check directions");
    }
    Vec sample(Vec p)const{
        Vec r=p-V(5,0,61);
        // Common angular fit to a loose footprint, not an astrometric solution.
        float x=(1343+17.81f*dot(r,V(.74982f,-.00203f,.66164f)))/16;
        float y=(925+17.81f*dot(r,V(.66153f,-.01643f,-.74974f)))/16;
        if(x<0||x>=120||y<0||y>=113)return V(0,0,0);
        int i=int(x),j=int(y);float a=x-i,b=y-j;
        auto channel=[&](int k){return mix(mix(pairs[j][i][k],pairs[j][i+1][k],a),
            mix(pairs[j+1][i][k],pairs[j+1][i+1][k],a),b)/127;};
        float tx=channel(0),ty=channel(1);
        float gain=smooth(.027f,.47f,sqrt(tx*tx+ty*ty));
        gain*=smooth(0,9,min(min(x,120-x),min(y,113-y)));
        return V(tx,ty,gain);
    }
};
// Orient an existing volume without adding extra noise. Smooth along the local
// ridge and allow a weaker cross-ridge contrast term. The two principal axes
// are undirected and estimated only where the measurements are coherent.
inline void arrange(const Grid& base,Grid& rho,Grid& level,const Directions& directions) {
    const Grid oldRho=rho,oldLevel=level;
    #pragma omp parallel for schedule(dynamic,256)
    for(int i=0;i<rho.n;i++){
        float s=oldLevel.data[i];
        if(s>5.5f||s<-7.f)continue;
        Vec p=rho.pos(i);
        Vec measured=directions.sample(p);
        float w=min(1.f,measured.z*1.34f)*smooth(5.5f,3.f,s)*smooth(-7.f,-3.5f,s);
        if(w<.005f)continue;
        float t=.5f*std::atan2(measured.y,measured.x);
        float dx=std::cos(t),dy=std::sin(t);
        float a=.74982f*dx+.66153f*dy,b=.66164f*dx-.74974f*dy;
        Vec n=V(0,0,0);
        for(float r:{1.75f,3.6f}){
            auto d=[&](Vec step){return base.interp(p+step,16)-base.interp(p-step,16);};
            n=n+V(d(V(r,0,0)),d(V(0,r,0)),d(V(0,0,r)))*(.25f/r);
        }
        // Incline toward the estimated tangent plane, limiting the extra
        // depth near a silhouette. The unknown back side carries a weaker bias.
        auto slope=[&](float x,float z){
            return -(n.x*x+n.z*z)*n.y/(.24f+n.y*n.y);
        };
        Vec along=V(a,slope(a,b),b),across=V(-b,slope(-b,a),a);
        w*=.87f-.22f*clamp(n.y*2);
        Vec delta=V(0,0,0);
        auto sample=[&](Vec r,float weight){
            float side=oldLevel.interp(p+r,12.f);
            if(side>6.5f)return;
            float diff=side-s;
            float d=base.interp(p+r,16.f)-base.interp(p,16.f);
            float gain=weight*ridge(diff,.98f+abs(d)*.82f);
            delta=delta+V(diff-.41f*d,oldRho.interp(p+r)-oldRho.data[i],1.f)*gain;
        };
        for(auto h:{-1.f,1.f}){
            for(float scale:{.69f,1.36f,2.1f,2.9f,3.8f})
                sample(along*(h*scale),1.f/(1.f+sq(scale*.57f)));
            sample(across*(1.3f*h),-.42f);
        }
        level.data[i]+=1.04f*w*delta.x/max(.88f,delta.z);
        float r=oldRho.data[i]+.92f*w*delta.y/max(.81f,delta.z);
        rho.data[i]=min(.77f,max(.0f,r));
    }
}

inline float density(const Grid& base,Vec p,float d,float& distance){
    if(d>=10)return 0.f;
    // Distort the distance in the direction of the gas flow before eroding it.
    Vec q=V(p.x-.19f*p.z,p.y+.21f*p.z,.58f*p.z);
    Vec g=fractal.vector(p*.084f,3);
    Vec u=q*.158f+g*.83f;
    Vec f=fractal.vector(u,3);
    Vec q2=u*2.48f+f*.82f;
    float swirl=fractal.fb(q2,3);
    float sheet=fractal.fb(q2*.76f+V(19,11,5),3);
    float w=fractal.fb(u+V(8,1,14),3);
    Vec warp=g*1.32f+f*.94f;
    float s=.86f*base.interp(p+warp,16)+.14f*d+.48f*swirl;
    // Material ablated from each cloud is clumped into folds outside the cold core.
    // The four interiors come from the original positions SDF; all peripheral gas
    // follows its distance field. These knots are illustrative, not new data.
    Vec q3=q*.094f+g*.55f;
    float clump=fractal.fb(q3+V(3,5,20),4);
    float reach=smooth(9.f,80.f,p.z);
    float crown=blob(p,V(15,2,78),V(10,13,9))+blob(p,V(-12,53,96),V(15,12,8));
    float wake=.48f+1.46f*reach*smooth(-.78f,.65f,clump+.45f*f.z)+1.66f*crown;
    float ledge=ridge(.78f*w+.44f*sheet-.26f*clump+.16f*s,.352f);
    float ice=smooth(-1.9f,1.23f,s);
    // Folded density extends out from the marked heads and frays
    // in the channels carved through the outer layers.
    float channel=smooth(-.68f,.57f,fractal.fb(q3*1.51f+f*.49f+V(11,23,8),3));
    float billow=wake*(.146f+.68f*channel+.63f*ledge+.32f*swirl);
    billow*=.85f+.39f*clamp(crown)+.33f*g.z;
    billow=min(3.95f,billow);
    // Shallow recesses eroded along preferential paths through
    // the envelope. The cloud interior remains anchored to the STL.
    Vec path=(p-V(17,11,84))*V(.163f,.125f,.062f)+V(-.037f,.029f,0)*(p.z-62);
    Vec current=fractal.vector(path+g*.71f,3);
    float ridgeLine=fractal.fb(path*2.56f+current*.94f+g*.45f,3);
    float wall=fractal.fb(path*1.14f+current*.74f+V(8,3,6),3);
    float ledges=sq(ridge(ridgeLine+.42f*current.z-.19f*wall,.22f));
    float recess=smooth(-.31f,.63f,.92f*current.y+.64f*wall-.57f*clump+.35f*g.z);
    float spire=smooth(-.17f,.65f,.66f*current.x+.57f*sheet+.67f*current.z-.51f*g.y);
    float edge=smooth(-4.1f,-1.35f,s)*smooth(7.5f,4.f,s);
    float flute=(.21f+1.65f*recess-.61f*spire)*(.59f+.59f*ledges+.41f*wall)
        -1.39f*spire*(.38f+.88f*ledges)-.43f*current.x;
    distance=s-ice*billow+edge*flute;
    s=distance;
    float channels=.3f+1.11f*w+.57f*swirl+.54f*g.x;
    float mass=(.24f+.87f*smooth(-.47f,.9f,channels))*(.74f+.64f*ridge(sheet,.33f)+.21f*swirl);
    float skin=1/(1+exp(4.5f*(s-.15f)));
    float dust=mass*skin*(1.f-.49f*ice);
    dust*=1.f+edge*(.46f*spire+.37f*ledges-.55f*recess);
    // Ripples compressed against the optical front. Small collapsing pockets
    // remain in the low density gas without filling all the air with them.
    float smoke=exp(-1.52f*max(0.f,s))*(.0008f+.035f*ridge(.7f*sheet+.24f*w+.27f*s,.18f));
    float wind=fractal.fb(q*V(.46f,.53f,.17f)+f*.63f+g*.48f);
    float lane=sq(ridge(wind+.22f*sheet,.23f))*smooth(-.48f,.74f,w);
    float tail=exp(-.48f*max(0.f,s))*.049f*lane;
    float survival=smooth(-21,-4,p.z+5*g.z);
    return survival*smooth(9,6,d)*min(.77f,dust+smoke+tail);
}
inline float direct(const Grid& rho,Vec p,Vec src,float maxTau){
    Vec r=src-p;float distance=norm(r);
    int steps=int(distance/.58f)+1;
    Vec step=r*(1.f/steps);
    float tau=0;
    Vec x=p+step*.5f;
    float ds=distance/steps;
    for(int i=0;i<steps&&tau<maxTau;i++,x=x+step)tau+=rho.interp(x)*ds;
    return exp(-1.98f*tau);
}
// Approximate the intercepted light on a corrugated ionisation front:
// integrate the gradient of its signed distance over three support radii.
// Keep a broad-angle illumination term for volume around the surface.
inline float frontLight(const Grid& rho,const Grid& surface,Vec p,Vec src,float maxTau){
    float transmission=direct(rho,p,src,maxTau);
    if(transmission<.003f)return transmission;
    Vec axis=(src-p)*(1.f/max(.001f,norm(src-p)));
    auto tilt=[&](float h){
        return clamp(.5f*(surface.interp(p+axis*h,10)-surface.interp(p-axis*h,10))/h);
    };
    float mu=.39f*tilt(.66f)+.39f*tilt(1.42f)+.22f*tilt(2.72f);
    // Narrower lobes on directly irradiated surfaces. Steep facets collect
    // more light than deep hollows. Use a broad residual for exposed gas.
    return transmission*(.086f+.43f*mu+.83f*mu*mu);
}
// Selected image peaks provide angular cues for potential small light
// sources. Depths and powers are freely chosen within the model. Lamp
// positions round the depth.js peak directions to within 0.02 model units
// on this grid with a cell size of 2/3. They have no astrometric meaning.
inline float lamps(const Grid& rho,const Grid& surface,Vec p){
    auto lamp=[&](Vec src,float power,float radius){
        Vec v=src-p;
        float r2=dot(v,v);
        if(r2>600)return 0.f;
        float attenuation=power*smooth(600,240,r2)/(radius*radius+r2);
        float lattice=frontLight(rho,surface,p,src,6.f);
        return attenuation*lattice;
    };
    return lamp(V(17.59f,-9.31f,83.42f),43.5f,4.85f)
         + lamp(V(-7.64f,46.68f,99.19f),3.08f,2.6f)
         + lamp(V(-16.51f,53.93f,66.41f),5.73f,2.21f)
         + lamp(V(5.66f,-.71f,69.88f),7.3f,2.46f)
         + lamp(V(-27.8f,23.69f,31.58f),4.65f,2.75f);
}
inline float illuminate(const Grid& rho,const Grid& surface,Vec p){
    // Broad sources stay fixed in model space. They give the irradiated
    // edge and lee side different profiles. None is a measured 3D vector.
    auto beam=[&](Vec lamp,float radius,float power){
        Vec r=lamp-p;
        float q=radius*radius;
        return power*q/(dot(r,r)+q)*frontLight(rho,surface,p,lamp,5);
    };
    return beam(sun1,29,1.36f) + beam(sun2,19,.77f)
        + beam(V(4,73,81),16,.42f) + beam(V(-16,3,99),23,.27f)
        + beam(V(-31,56,111),19,.91f)
        + beam(V(25,-46,73),16,.84f)
        + beam(sun3,24,.49f)+.57f*lamps(rho,surface,p);
}
inline float diffuse(const Grid& rho,const Grid& directField,Vec p){
    // A sparse, deterministic one-bounce estimate plus a weak hemispherical
    // incident field. Every direction sees attenuation along its full segment.
    static const Vec shell[]={
        { .26f, .16f,.95f},{-.28f,-.44f,.85f},{-.17f,.78f,.61f},{ .63f,-.55f,.54f},
        {-.88f, .04f,.47f},{ .81f, .52f,.26f},{-.41f,-.91f,.03f},{-.42f, .89f,-.16f},
        { .97f,-.17f,-.17f},{-.75f,-.32f,-.57f},{ .22f, .71f,-.67f},{ .23f,-.57f,-.79f}
    };
    float diffuse=0;
    for(Vec r:shell){
        float t=1,local=0;
        Vec u=p;
        float length=.53f;
        for(int i=0;i<15&&t>.011f;i++){
            Vec x=u+r*(length*.5f);
            float tau=rho.interp(x)*length;
            if(tau>.001f){
                float rad=directField.interp(x);
                float opacity=1-exp(-tau);
                local+=t*opacity*rad;
                t*=1-opacity;
            }
            u=u+r*length;
            length*=1.148f;
        }
        float sky=.015f+.089f*clamp(.24f+.76f*r.z+.49f*r.y+.36f*r.x);
        diffuse+=local+t*sky;
    }
    return diffuse*(1.f/12);
}
// Transfer a thin, irradiated material layer out into the cavity.
inline Vec unit(Vec v){return v*(1.f/sqrt(.0001f+dot(v,v)));}
inline Grid transport(const Grid& envelope,const Grid& level,const Grid& light,const Grid& rho){
    Grid previous=coreGrid(),source=coreGrid(),next=coreGrid();
    struct Cell{int index; Vec upstream; float survival;};
    std::vector<Cell> active;
    for(int i=0;i<previous.n;i++){
        float d=level.data[i];
        if(d< -2.3f||d>6.23f)continue;
        Vec p=previous.pos(i);
        auto deriv=[&](Vec e){return envelope.interp(p+e,20)-envelope.interp(p-e,20);};
        Vec n=unit(V(deriv(V(2,0,0)),deriv(V(0,2,0)),deriv(V(0,0,2))));
        Vec bend=fractal.vector(p*.159f,2);
        Vec cluster=p.y> -25.5f?
             unit(unit(sun1-p)*.81f+unit(sun2-p)*.51f):unit(sun3-p);
        Vec wind=unit(n*.75f+cluster*.76f+bend*.53f);
        Vec velocity=unit(wind+fractal.vector(p*.34f+bend*.44f,2)*.28f);
        float v=.05f+.78f*clamp(light.data[i]);
        float crease=fractal.fb(p*.368f+bend*.78f,2);
        float compression=exp(.82f*bend.x+.53f*crease)*(ridge(crease+.77f*bend.z,.22f)*1.55f+.35f);
        float ion=light.data[i]*ridge(d-.29f-.39f*bend.y,.33f)*v*compression;
        float rate=clamp(.71f+.24f*bend.x+.19f*bend.y-.81f*rho.data[i]);
        active.push_back({i,p-velocity*(.71f+.155f*bend.z),rate});
        previous.data[i]=source.data[i]=min(1.52f,ion);
    }
    for(int pass=0;pass<8;pass++){
        #pragma omp parallel for schedule(static)
        for(int j=0;j<int(active.size());j++){
            const auto& c=active[j];
            next.data[c.index]=source.data[c.index]+previous.interp(c.upstream)*c.survival;
        }
        previous.data.swap(next.data);
    }
    return previous;
}
// Transfer photon emissivity from the irradiated fluid to the larger
// nebula grid. Smooth on three mean-free-path scales in model space.
// This is a diffusion approximation, not an image-space convolution.
struct Emission {
    Grid close=reachGrid(),middle=reachGrid(),wide=reachGrid();
    static void propagate(Grid& lattice,float distance){
        const int sizes[]={lattice.w,lattice.h,lattice.d};
        double falloff=exp(-double(lattice.step)/distance);
        double gain=(1-falloff)/(1+falloff);
        int stride=1;
        for(int axis=0;axis<3;axis++){
            int count=sizes[axis];
            #pragma omp parallel for
            for(int j=0;j<lattice.n/count;j++){
                int key=j%stride+(j/stride)*stride*count;
                double a[128],left=0,right=0;
                assert(count<=128);
                for(int i=0;i<count;i++){
                    float value=lattice.data[key+i*stride];
                    left=left*falloff+value;
                    a[i]=left;
                }
                for(int i=count-1;i>=0;i--){
                    auto &value=lattice.data[key+i*stride];
                    float next=float(gain*(a[i]+right));
                    right=(right+value)*falloff;
                    value=next;
                }
            }
            stride*=count;
        }
    }
    Emission(const Grid& level,const Grid& light,const Grid& vapour){
        float ratio=level.step/close.step;
        for(int i=0;i<level.n;i++){
            float distance=level.data[i];
            if(abs(distance)>5.6f)continue;
            Vec p=level.pos(i);
            float high=smooth(31,82,p.z-.17f*p.y);
            if(high<.01f)continue;
            float lit=light.data[i];
            float hot=vapour.data[i];
            float energy=ratio*ratio*ratio*high*(.61f*hot/(.44f+hot)+.93f*lit*ridge(distance-.55f,.69f));
            Vec x=(p-close.low)*(1/close.step)-V(.5f,.5f,.5f);
            int u=int(x.x),v=int(x.y),w=int(x.z);
            assert(u>=0&&v>=0&&w>=0&&u+1<close.w&&v+1<close.h&&w+1<close.d);
            for(int z=0;z<2;z++)for(int y=0;y<2;y++)for(int k=0;k<2;k++){
                float weight=(1-abs(x.x-u-k))*(1-abs(x.y-v-y))*(1-abs(x.z-w-z));
                close.data[close.id(u+k,v+y,w+z)]+=weight*energy;
            }
        }
        middle.data=wide.data=close.data;
        propagate(close,2.7f);
        propagate(middle,6.2f);
        propagate(wide,13.6f);
    }
};
struct Pixel {byte r,g,b,a;};
inline Pixel medium(const Grid& base, const Grid& rho, const Emission& halo, Vec p){
    float d=base.interp(p,18);
    Vec q=V(p.x+p.y*.31f,p.y*.98f,p.z-.31f*p.x+.18f*p.y);
    Vec g=fractal.vector(q*.021f,3);
    Vec f=fractal.vector(q*.064f+g*.76f);
    Vec bend=g*14+f*5.f;
    Vec x=p+bend;
    float fade=smooth(122,74,abs(p.x))*smooth(140,93,abs(p.y))*smooth(168,123,p.z)*smooth(-39,0,p.z);
    float r0=fractal.fb(q*.079f+g*1.24f,4);
    float r1=fractal.fb(q*.167f+g*.73f+f*.79f,3);
    float brush=clamp(.45f+.88f*r0+.32f*r1);
    float fray=.15f+.56f*brush+1.48f*ridge(r0+.43f*r1,.219f)+.36f*ridge(f.y+.32f*r0,.106f);
    float scar=fractal.fb(q*V(.066f,.049f,.125f)+f*.73f);
    // A ragged edge of the bubble near the highest caps, then a pair of
    // incomplete, folded, much broader sheets behind the cloud complex.
    float radius=norm((x-V(8,27,119))*V(1,.67f,1.f));
    float veil=ridge(radius-41+6*r1,6.5f);
    float back=blob(x,V(-12,82,63),V(67,18,46));
    float arch=blob(x,V(14,34,68),V(36,15,25));
    float flank=blob(x,V(41,8,36),V(30,77,25));
    float far=blob(x,V(-42,49,53),V(27,41,46));
    // Curve and feather the opening where an observer sees the bubble edge-on.
    float rim=p.y+g.y*12.f+f.x*4.f+.16f*(p.z-92.f)+.006f*sq(p.x-3.f);
    float hole=smooth(16,57,rim);
    float belt=.55f*back+.54f*arch+.33f*flank+.26f*far;
    float billow=ridge(p.y-79+g.z*16+f.x*5,2.7f)+.68f*ridge(p.z-37+.48f*p.x-g.y*18-f.y*7,3.4f);
    float wrinkle=ridge(x.z-66-.36f*x.x-7*r0,1.58f);
    float sheet=(belt+.31f*veil*hole)*fray*exp(.92f*scar)*(.16f+1.28f*billow+1.61f*veil+.89f*wrinkle);
    // Track the shadows through the space between the clouds, not only on their skins.
    float shadow=.51f*direct(rho,p,sun1,5)+.31f*direct(rho,p,sun2,5)+.18f*direct(rho,p,V(-16,3,99),5);
    float lagoon=blob(x,V(5,65,75),V(20,11,24));
    float blue=(.95f*sheet+.59f*lagoon*(.53f+.64f*brush))*(.08f+.92f*shadow);
    // A diffuse bed below the cropped ends of the print model. Keep it
    // separate from the actual density and light grid of the four pillars.
    Vec foot=p+g*6.3f+f*3.8f;
    float flankGlow=blob(foot,V(37,-51,47),V(29,24,32));
    blue+=flankGlow*(.10f+.18f*fray)*(.19f+brush)*(.36f+billow);
    float w=blob(foot,V(24,-72,26),V(11,14,20));
    float outwash=1.33f*w+1.2f*blob(foot,V(-14,26,3),V(19,19,21))
                +blob(foot,V(0,-19,-7),V(23,26,20))+blob(foot,V(-15,64,2),V(23,22,19));
    float baseBed=blob(x,V(-8,5,-5),V(41,116,25))+1.31f*outwash;
    float line=ridge(r0+f.x*.27f+r1*.28f+.14f, .12f);
    float fold=ridge(p.z-7+14*g.x+6*f.z+.19f*p.x,3.f);
    float stems=smooth(40,-11,foot.z+9*f.z);
    float mist=(baseBed*stems*(.14f+1.42f*fold+.65f*line)+.19f*belt*sq(smooth(-.12f,.7f,r1-r0)))*fray*exp(1.23f*r1+.52f*scar);
    // Fine print-model filaments end higher. Carry faint swept dust beneath
    // the small cloud, independently of the dense, geometrically registered core.
    Vec skirt=p+g*3.f+f*3.8f-V(-.22f,.39f,0)*(p.z-34.f);
    float silk=blob(skirt,V(27,-71,28),V(8.45f,9.6f,18.f));
    float thread=ridge(.66f*f.x+.39f*f.y-.42f*r0+.17f*scar,.19f);
    mist+=silk*(1.16f+3.87f*thread)*(.37f+fray);
    blue=blue*(.29f+.55f*line+.57f*ridge(scar+.36f*fray-.23f,.24f));
    // Layered ionisation zone, tilted with respect to all four columns.
    // The upper cavity and the more distant sheet have separate tangents.
    Vec r=p+g*6.4f+f*3.1f;
    Vec span=V(r.x+.34f*(r.y-28),r.y-28,r.z-75-.27f*(r.y-28));
    float flow=fractal.fb(span*V(.057f,.118f,.091f)+f*.48f);
    float wave=fractal.fb(span*V(.117f,.224f,.17f)+g*.9f+f*.47f);
    float zone=blob(span,V(4,0,0),V(22,49,23));
    float wound=ridge(r.x-12.f+span.z*.33f+.13f*r.y-6*flow,4.f);
    float drape=ridge(r.z-81.f-.32f*r.y-.27f*r.x+5*wave,4.6f);
    float inner=zone*(.28f+.83f*wound+.74f*drape);
    float throat=blob(span,V(5,0,7),V(9,27,11));
    float field=blob(r,V(28,8,56),V(26,68,28))+.69f*blob(r,V(12,45,41),V(33,37,34));
    float wall=ridge(span.z+16-.48f*r.x+9*flow,3.18f)+.83f*ridge(span.x-14+.47f*span.z+7*flow,3.8f);
    float veil2=ridge(span.x-1.f+.24f*span.z+4*wave,2.81f)+.27f*ridge(flow+.27f*wave,.16f);
    float heat=exp(.78f*flow+.46f*wave-.4f);
    float excited=(.96f*inner+1.24f*throat+.30f*field*(.38f+wall+.78f*veil2))*heat;
    blue=.49f*blue+excited*(.055f+.945f*shadow);
    // Sparser gas absorbs and re-emits some of the radiation that has
    // escaped the columns. The local density breaks the different lobes.
    Vec parcel=p+(g*.92f+f*1.74f);
    float fieldNear=halo.close.interp(parcel);
    float fieldMiddle=halo.middle.interp(p+f*2.5f+g*1.86f);
    float fieldWide=halo.wide.interp(x);
    float influence=2.6f*fieldNear+5.2f*fieldMiddle+7.2f*fieldWide;
    float lane=ridge(.59f*wave-.51f*flow+.28f*g.z+.21f*scar, .15f);
    float streak=exp(.52f*wave+.4f*flow-.24f)*(.3f+.51f*brush+.61f*lane+.77f*veil2);
    float rimlight=shadow*streak;
    float corona=influence*(.11f+1.18f*rimlight);
    float ionLight=corona+.035f*throat*heat;
    blue+=fieldWide*(.6f+wall)*8.2f*heat;
    mist+=.042f*fray*sq(1-brush)*field;
    // A second layer of cold swept material obscures the far face.
    float feather=ridge(f.y-.51f*g.z+.36f*r0+.29f*r1,.17f);
    float chain=blob(r,V(7,47,43),V(54,32,25));
    float cut=ridge(p.y-62+21*g.y+7*f.x+.24f*(p.z-81)+4*r0,1.95f);
    float warp=ridge(p.z-31-.38f*p.x+11*g.y+8*f.z+10*flow,3.7f);
    mist=.58f*mist+.33f*(.21f*chain+field)*fray*(.16f+feather)*(.05f+.83f*cut+.79f*warp);
    // A broad fan of displaced ionised gas and narrow shock sheets between the heads.
    float fold3=ridge(r.z-76+5*wave-.52f*(r.y-37)+.21f*r.x,1.9f);
    float breakUp=.25f+.69f*lane+.83f*feather+.73f*wall;
    float longSheet=blob(r,V(4,36,82),V(21,72,17));
    float contour=blob(r,V(-13,61,88),V(19,15,22));
    blue+=.57f*longSheet*(.37f+1.68f*fold3)*shadow*breakUp;
    ionLight+=.48f*influence*shadow*breakUp*(.36f+2.1f*fold3+1.65f*contour);

    // Shape a wind-swept opening and some deeper shadowed material.
    float curl=fractal.fb(q*V(.049f,.052f,.035f)+g*1.35f+f*.68f,4);
    float cut2=fractal.fb(q*V(.13f,.083f,.114f)+f*.73f+g*.58f,3);
    Vec plume=p+f*5.1f+g*14.7f+V(4.f,9.f,-2.f)*curl;
    Vec trough=V(plume.x+.135f*plume.y,plume.y-18.f,plume.z-.13f*plume.y-.31f*plume.x);
    float slab=blob(trough,V(3,-1,60),V(18,64,17));
    float column=blob(trough,V(3,39,55),V(10,16,32));
    float tail=blob(trough,V(-18,32,41),V(9,41,23));
    float shearFall=ridge(5*flow+curl*4-1.3f+.068f*trough.x,1.67f);
    float filament=ridge(curl+.28f*cut2+.36f*f.x,.132f);
    float edge=ridge(trough.z-59+9*wave+.36f*trough.x+.16f*trough.y,1.74f);
    float side=blob(trough,V(-28,53,42),V(32,18,31));
    float crest=sq(smooth(-.47f,.58f,.8f*f.y-.36f*flow+.54f*curl+.48f*cut2));
    float turbulent=(.13f+.81f*filament+1.23f*edge+.56f*shearFall)*exp(.72f*wave-.71f*f.x+.48f*cut2-.54f);
    float ice=blob(trough,V(21,12,49),V(29,72,25));
    float cool=ice+side*.62f+tail*.88f;
    float fog=(.4f+.77f*lane+.86f*fray+.42f*feather);
    blue=.72f*blue+.74f*(.36f*slab+.45f*column+1.21f*cool)*turbulent*(.1f+1.5f*crest)*fog*shadow;
    float throatLit=.36f*slab+.67f*column;
    ionLight=.8f*ionLight+.89f*throatLit*shadow*influence*(.36f+2.82f*edge+.77f*filament+.49f*shearFall);
    mist+=.055f*cool*(1-crest)*fog*sq(filament)*fray;
    return {encode(sqrt(blue*fade*.47f)),encode(sqrt(mist*fade*.54f)),encode(sqrt(ionLight*fade)),encode(max(0.f,d/18.f))};
}
