#include "geometry.hpp"
int main(int argc,char**args){
    if(argc!=3)return 1;
    Grid base(216,368,312,.5f,V(-54,-92,-32));
    base.scan(args[1]);
    save(args[2],base.data.data(),base.n*sizeof(float));
}
