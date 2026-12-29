// A compact, seamless 3D warp. Incompressible shears pull two periodic
// scalar dye fields into bent sheets on several scales. No screen-space UVs.
#include "gas.hpp"
struct PeriodicNoise {
    const Turbulence& f;
    float operator()(Vec p,int m) const {
        Vec v=p*float(m);
        int a=int(floor(v.x)),b=int(floor(v.y)),c=int(floor(v.z));
        float x=cubic(v.x-a),y=cubic(v.y-b),z=cubic(v.z-c);
        auto id=[&](int i){return (i%m+m)%m;};
        int i=id(a),u=id(a+1),j=id(b)*64,l=id(b+1)*64,k=id(c)*4096,h=id(c+1)*4096;
        auto &t=f.t;
        return mix(mix(mix(t[i+j+k],t[u+j+k],x),mix(t[i+l+k],t[u+l+k],x),y),
                   mix(mix(t[i+j+h],t[u+j+h],x),mix(t[i+l+h],t[u+l+h],x),y),z);
    }
};
const PeriodicNoise cell{fractal};
Vec flow(Vec q,int count,float amp){
    // Each shear is divergence free. Their composition is volume preserving.
    q.x+=amp*cell(V(q.y,q.z,.18f),count);
    q.y+=amp*cell(V(.64f,q.x,q.z),count);
    q.z+=amp*cell(V(q.x,.47f,q.y),count);
    return q;
}
float stripe(Vec q){
    return cell(q,5)+.512f*cell(q,11)+.31f*cell(q,19)+.185f*cell(q,31);
}
int main(int argc,char** args){
    if(argc!=2)return 1;
    constexpr int K=64;
    std::vector<Pixel> v(K*K*K);
    #pragma omp parallel for
    for(int i=0;i<K*K*K;i++){
        Vec q=V(i%K+.5f,i/K%K+.5f,i/(K*K)+.5f)*(1.f/K);
        Vec x=flow(q,14,.018f);
        Vec y=flow(x,7,.041f);
        Vec z=flow(y,3,.139f);
        float r=.78f*stripe(z)+.22f*cell(q,4);
        float g=.79f*stripe(y.yzx()+V(.32f,.67f,.15f))+.21f*cell(x,3);
        float b=.8f*stripe(z.zxy()+V(.24f,.78f,.21f))+.2f*cell(q,8);
        float a=.75f*stripe(x+V(.33f,.71f,.22f))+.25f*cell(q.yzx(),4);
        v[i]={encode(.5f+.44f*r),encode(.5f+.44f*g),encode(.5f+.44f*b),encode(.5f+.44f*a)};
    }
    save(args[1],v.data(),4*v.size());
}
