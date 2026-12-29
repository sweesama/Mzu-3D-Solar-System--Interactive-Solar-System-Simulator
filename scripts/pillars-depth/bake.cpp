#include "gas.hpp"
#include <chrono>
#include <string>
int main(int argc,char**args){
    if(argc!=4)return 1;
    Directions directions;
    directions.read(args[3]);
    auto start=std::chrono::steady_clock::now();
    auto info=[&](const char*label){std::printf("%s %.3f s\n",label, std::chrono::duration<double>(std::chrono::steady_clock::now()-start).count()); std::fflush(stdout);};
    Grid base(216,368,312,.5f,V(-54,-92,-32));
    if(!std::ifstream(args[1],std::ios::binary).read((char*)base.data.data(),base.n*sizeof(float)))return 3;
    Grid rho=coreGrid(),directLight=coreGrid();
    Grid level=coreGrid();
    auto& surface=level.data;
    std::fill(surface.begin(),surface.end(),12.f);
    std::vector<Pixel> core(rho.n);
    std::string dest=args[2];
    #pragma omp parallel for schedule(dynamic,512)
    for(int i=0;i<rho.n;i++){
        Vec p=rho.pos(i);float d=base.interp(p,20);
        rho.data[i]=density(base,p,d,surface[i]);
    }
    info("Core density");
    arrange(base,rho,level,directions);
    info("Ridge guidance");
    #pragma omp parallel for schedule(dynamic,256)
    for(int i=0;i<rho.n;i++){
        Vec p=rho.pos(i);
        if(rho.data[i]>.00032f||surface[i]<6.21f)directLight.data[i]=illuminate(rho,level,p);
    }
    info("Direct light");
    Grid vapour=transport(base,level,directLight,rho);
    info("Outflow");
    #pragma omp parallel for schedule(dynamic,128)
    for(int i=0;i<rho.n;i++){
        Vec p=rho.pos(i);
        float value=rho.data[i];
        if(value>.00032f||surface[i]<6.21f){
            float light=directLight.data[i];
            float bounce=diffuse(rho,directLight,p);
            float ambient=sqrt(bounce*.9f+.74f*vapour.data[i]/(1+vapour.data[i]));
            core[i]={encode(sqrt(value/.78f)),encode(sqrt(light/1.5f)),encode(ambient),encode((6-surface[i])*.1f)};
        }
    }
    save((dest+"-core").c_str(),core.data(),4*core.size());
    info("Core attenuation");
    Emission halo(level,directLight,vapour);
    Grid reach=reachGrid();std::vector<Pixel> bulk(reach.n);
    #pragma omp parallel for schedule(dynamic,128)
    for(int i=0;i<reach.n;i++)bulk[i]=medium(base,rho,halo,reach.pos(i));
    save((dest+"-sky").c_str(),bulk.data(),4*bulk.size());
    info("HII and diffuse dust");
}
