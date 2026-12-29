// Convert the full NASA/STScI reference mesh to a numeric grid. No print bases.
// The transform matches scripts/build-pillars.cjs; keep the lower sections too.
#pragma once
#include <algorithm>
#include <array>
#include <vector>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <cassert>
#include <stdexcept>

using std::min;
using std::max;
using std::sqrt;
using std::abs;
using std::exp;
using std::floor;
using byte=unsigned char;
struct Vec {
    float x,y,z;
    Vec operator+(Vec b)const{return {x+b.x,y+b.y,z+b.z};}
    Vec operator-(Vec b)const{return {x-b.x,y-b.y,z-b.z};}
    Vec operator*(float b)const{return {x*b,y*b,z*b};}
    Vec operator*(Vec b)const{return {x*b.x,y*b.y,z*b.z};}
    Vec yzx()const{return {y,z,x};}
    Vec zxy()const{return {z,x,y};}
};
constexpr Vec V(float x,float y,float z){return {x,y,z};}
inline float dot(Vec a, Vec b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline float sq(float x){return x*x;}
inline float norm(Vec x){return sqrt(dot(x,x));}
inline float clamp(float x){return min(1.f,max(0.f,x));}
inline float cubic(float x){return x*x*(3-2*x);}
inline float smooth(float a,float b,float x){return cubic(clamp((x-a)/(b-a)));}
inline float mix(float a,float b,float x){return a+(b-a)*x;}
inline float blob(Vec p,Vec at,Vec r){
    Vec q=p-at;
    return exp(-sq(q.x/r.x)-sq(q.y/r.y)-sq(q.z/r.z));
}
inline byte encode(float value){return byte(clamp(value)*255+.5f);}
inline void save(const char *name,const void *buffer,size_t count){
    std::ofstream f(name,std::ios::binary);
    if(!f.write((const char*)buffer,count))throw std::runtime_error("Failed to write field");
}
struct Grid {
    const int w,h,d,n;
    const float step;
    const Vec low;
    std::vector<float> data;
    Grid(int w,int h,int d,float step,Vec lo):
        w(w),h(h),d(d),n(w*h*d),step(step),low(lo),data(n,0){}
    int id(int i,int j,int k) const{return (k*h+j)*w+i;}
    Vec pos(int i)const{return low+V(i%w+.5f,(i/w)%h+.5f,i/(w*h)+.5f)*step;}
    inline float interp(Vec p, float outside=0) const{
        Vec local=(p-low)*(1/step);
        float x=local.x-.5f,y=local.y-.5f,z=local.z-.5f;
        if(x<0||y<0||z<0||x>=w-1||y>=h-1||z>=d-1)return outside;
        int i=int(x),j=int(y),k=int(z);
        x-=i;y-=j;z-=k;
        const auto v=&data[id(i,j,k)],r=v+w*h;
        return mix(mix(mix(v[0],v[1],x),mix(v[w],v[w+1],x),y),
                   mix(mix(r[0],r[1],x),mix(r[w],r[w+1],x),y),z);
    }
    void edt(){
        // Lower envelope of parabolas for each line; compare the squared
        // distances with double-precision roots and integral samples.
        for(int axis=0;axis<3;axis++){
            const int along=axis==0?w:axis==1?h:d;
            const int stride=axis==0?1:axis==1?w:w*h;
            if(along>512)throw std::runtime_error("line length");
            #pragma omp parallel for
            for(int line=0;line<n/along;line++){
                int start=(line/stride)*stride*along+line%stride;
                float values[512];int site[512];double mid[513];
                int last=0;
                site[0]=0;mid[0]=-1e30;mid[1]=1e30;
                values[0]=data[start];
                for(int x=1;x<along;x++){
                    values[x]=data[start+x*stride];
                    double crossing;
                    for(;;){
                        int u=site[last];
                        crossing=(x*x+values[x]-u*u-values[u])/(2.*(x-u));
                        if(crossing>mid[last])break;
                        --last;
                    }
                    last++;site[last]=x;mid[last]=crossing;mid[last+1]=1e30;
                }
                int j=0;
                for(int x=0;x<along;x++){
                    while(mid[j+1]<x)++j;
                    data[start+x*stride]=values[site[j]]+sq(float(x-site[j]));
                }
            }
        }
    }
    void scan(const char *path){
        std::ifstream f(path,std::ios::binary);
        int32_t nt=0;f.seekg(80);f.read((char*)&nt,4);
        if(!f||nt!=737170)throw std::runtime_error("Use positions STL 737170");
        std::vector<byte> hits(n);
        for(int t=0;t<nt;t++){
            char record[50];float source[9];
            if(!f.read(record,50))throw std::runtime_error("short STL");
            std::memcpy(source,record+12,sizeof(source));
            double ax=source[0]*1.74-low.x, ay=source[1]*1.74+30-low.y,az=source[2]*1.74+25-low.z;
            double bx=source[3]*1.74-low.x-ax,by=source[4]*1.74+30-low.y-ay,bz=source[5]*1.74+25-low.z-az;
            double cx=source[6]*1.74-low.x-ax,cy=source[7]*1.74+30-low.y-ay,cz=source[8]*1.74+25-low.z-az;
            double det=by*cz-bz*cy;if(abs(det)<1.e-10)continue;
            int y0=int(std::ceil((ay+min(0.,min(by,cy)))/step-.5)), y1=int(floor((ay+max(0.,max(by,cy)))/step-.5));
            int z0=int(std::ceil((az+min(0.,min(bz,cz)))/step-.5)), z1=int(floor((az+max(0.,max(bz,cz)))/step-.5));
            if(y0<0||z0<0||y1>=h||z1>=d)throw std::runtime_error("footprint outside");
            for(int z=z0;z<=z1;z++)for(int y=y0;y<=y1;y++){
                double dy=(y+.5)*step-ay,dz=(z+.5)*step-az;
                double u=(dy*cz-dz*cy)/det,v=(dz*by-dy*bz)/det;
                if(u<0||v<0||u+v>1)continue;
                int x=int(std::ceil((ax+u*bx+v*cx)/step-.5));
                if(x<=0||x>=w-1)throw std::runtime_error("mesh exceeds x");
                hits[id(x,y,z)]^=1;
            }
        }
        int inside=0,same=0;
        for(int i=0;i<n;i+=w){
            int crossing=0;
            for(int x=0;x<w;x++){
                crossing^=hits[i+x];hits[i+x]=byte(crossing);
                inside+=crossing;
                if(pos(i+x).z>=18)same+=crossing;
                data[i+x]=crossing?0:1000000.f;
            }
            if(crossing)throw std::runtime_error("scanline not closed");
        }
        std::printf("triangles %d inside %d shared upper %d\n",nt,inside,same);
        if(same!=328188)throw std::runtime_error("original shape check");
        edt();
        std::vector<float> ext;
        data.swap(ext);data.resize(n);
        for(int i=0;i<n;i++)data[i]=hits[i]?1000000.f:0;
        edt();
        for(int i=0;i<n;i++)data[i]=(hits[i]?(.5f-sqrt(data[i])):(sqrt(ext[i])-.5f))*step;
    }
};
