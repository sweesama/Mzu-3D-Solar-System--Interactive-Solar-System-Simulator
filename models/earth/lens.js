import {earthFragment,radiusKm} from './optics.js?v=2026122904';

// Render the paused Earth from an independent low-orbit camera. Projection
// is computed in Earth's local frame. This path owns no second GL context.
export function orbitalCamera(T,renderer,mesh,material,catalog,maps){
    const stage=new T.Scene(),view=new T.PerspectiveCamera(52,1,.01,14000);
    const V=T.Vector3;
    const uniforms=Object.fromEntries(Object.entries(material.uniforms).map(([key,{value}])=>
        [key,{value:value?.isTexture?value:value?.clone?.()||value}]));
    const rotation=uniforms.weather.value*Math.PI*2;
    for(const [k,value] of Object.entries({
        dayMap:maps.day,weatherMap:maps.weather,reliefMap:maps.relief,
        puffs:maps.noise,grid:maps.index,lamps:maps.tiles,cloudScale:1,
        drift:new T.Vector2(Math.cos(rotation),Math.sin(rotation)),across:new V(),above:new V()
    }))uniforms[k]={value};
    // This Earth-only study draws the Sun at its typical angular size. Do
    // not project an enlarged planetarium Moon into this field of view.
    uniforms.occult.value.w=0;
    const screen=new T.ShaderMaterial({
        defines:{ORBITAL:1},uniforms,
        vertexShader: `
            uniform vec3 eye,axis,across,above;
            varying vec3 vPosition;
            void main(){
                vPosition=eye+axis+position.x*across+position.y*above;
                gl_Position=vec4(position.xy,0.,1.);
            }`,
        fragmentShader:earthFragment(weatherLayer),depthWrite:false,depthTest:false,premultipliedAlpha:true,transparent:true
    });
    const pane=new T.Mesh(new T.PlaneGeometry(2,2),screen);
    pane.frustumCulled=false;
    pane.name="EarthOrbitLens";
    stage.add(pane);
    const stars=catalog&&new T.Points(catalog.geometry,catalog.material.clone());
    if(stars){
        stars.renderOrder=-3;
        stars.frustumCulled=false;
        stars.material.uniforms.uSpikes.value=0;
        stage.add(stars);
    }
    const spin=mesh.getWorldQuaternion(new T.Quaternion());
    const sun=uniforms.star.value;
    const guide=new V(0,1,0),toward=new V(),up=new V(),tangent=new V();
    const right=new V(),vertical=new V(),back=new V(),basis=new T.Matrix4();
    const axis=uniforms.axis.value;
    const rad=Math.PI/180;
    const gl=renderer.getContext();
    let checked=false, nextCheck=0;
    function show({arc,altitude=410,bearing=0,plane=0,down=5,fov=52},moving=false,cloudScale=1){
        if(gl.isContextLost())throw Error('Earth orbit context lost');
        const surface=1+altitude/radiusKm;
        const angle=arc*rad,pitch=Math.acos(1/surface)+down*rad;
        toward.crossVectors(sun,guide).normalize().applyAxisAngle(sun,plane*rad);
        up.copy(sun).multiplyScalar(Math.cos(angle)).addScaledVector(toward,Math.sin(angle)).normalize();
        tangent.copy(toward).multiplyScalar(Math.cos(angle)).addScaledVector(sun,-Math.sin(angle)).applyAxisAngle(up,bearing*rad);
        axis.copy(tangent).multiplyScalar(Math.cos(pitch)).addScaledVector(up,-Math.sin(pitch)).normalize();
        right.crossVectors(axis,up).normalize();
        vertical.crossVectors(right,axis);
        basis.makeBasis(right,vertical,back.copy(axis).negate());
        view.quaternion.setFromRotationMatrix(basis).premultiply(spin);
        // The viewport stays fixed while the motion buffer rounds down to
        // whole pixels. Changing the projection here shifts the limb on release.
        view.aspect=innerWidth/innerHeight;
        view.fov=fov;
        view.updateProjectionMatrix();
        const tangentY=Math.tan(fov*rad*.5);
        uniforms.cloudScale.value=cloudScale;
        uniforms.eye.value.copy(up).multiplyScalar(surface);
        uniforms.across.value.copy(right).multiplyScalar(tangentY*view.aspect);
        uniforms.above.value.copy(vertical).multiplyScalar(tangentY);
        if(stars){
            stars.material.uniforms.uPixelRatio.value=Math.min(renderer.getPixelRatio(),1.6);
            stars.material.uniforms.uFade.value=.008+.17*Math.max(0.,-sun.dot(up));
        }
        if(!checked){
            renderer.compile(stage,view);
            const props=renderer.properties.get(screen);
            const program=props.currentProgram?.program||props.program?.program;
            if(!program||!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Orbit view shader link');
        }
        renderer.render(stage,view);
        // Check each still, with a bounded cadence in motion.
        if(!checked||!moving||performance.now()>=nextCheck){
            if(gl.getError()!==gl.NO_ERROR)throw Error('Orbit view draw failed');
            checked=true;
            nextCheck=performance.now()+1000;
        }
    }
    function dispose(){
        pane.geometry.dispose();screen.dispose();
        stars?.material.dispose(); // The main scene owns the BSC5 geometry.
    }
    return {show,dispose,departure:()=>({eye:uniforms.eye.value.toArray(),up:vertical.toArray(),axis:axis.toArray(),fov:view.fov})};
}

// Compiled in the station only. Distances in kilometres.
const weatherLayer=`
uniform vec2 drift;
uniform float cloudScale;
const float ceiling=13.;
const float weatherTop=ceiling*(2.*R+ceiling);
float rawCover(vec3 n,float footprint){
    vec2 uv=geo(n);
    uv.x-=weather;
    uv.y=clamp(uv.y,.00048,.99952);
    float w=max(.23,length(n.xz));
    float level=log2(max(.125,footprint/(TAU*R/4096.*w)));
    return textureLod(weatherMap,uv,level).r;
}
// Distinct anvils over shallow banks. The weather map describes
// coverage only. Use two scales of cellular erosion on the domes.
float mass(vec3 p,float h,float mask,float fine){
    if(h<.39||h>ceiling||mask<.065)return 0.;
    vec2 q=mat2(drift.x,drift.y,-drift.y,drift.x)*p.xz;
    vec3 u=vec3(q.x,p.y,q.y);
    vec3 basePoint=u/(1.+h/R);
    float broad=textureLod(puffs,basePoint.yxz/405.,0.).r-.5;
    float tower=textureLod(puffs,(basePoint*.56+u*.44)/105.,0.).r-.5;
    float buds=textureLod(puffs,u.zxy/41.56,0.).r-.5;
    float edge=fine>.0?textureLod(puffs,u.yzx/12.37,0.).r-.5:.0;
    // Broad coverage sets the height of the bank. Let only organised
    // cells punch through it. Small eddies break up the surface without
    // raising every speck of the cloud field into a separate tower.
    float gain=smoothstep(.028,.29,mask);
    float field=mask+gain*(.84*broad+.46*tower);
    float core=field+gain*(.63*tower+.27*buds);
    float base=.81+1.24*smoothstep(-.16,.22,broad);
    float floorMask=smoothstep(base-.42,base+.41,h);
    float cap=smoothstep(.345,1.15,core);
    float shelf=1.35+3.82*smoothstep(.16,1.,field);
    float detail=buds+.62*fine*edge;
    // Round off the tallest cells inside the shell. A hard cut at 13 km
    // exposes the first sliced sample as parallel lines on sunlit peaks.
    float top=base+shelf+5.14*cap+(3.16+2.64*cap)*detail;
    float excess=max(0.,top-10.65);
    top-=excess*excess/(excess+1.67);
    float upper=1.-smoothstep(-1.04,.62,h-top);
    float energy=field+gain*(.45*tower+.51*detail);
    return .71*floorMask*upper*smoothstep(.102,.77,energy);
}
// For close views integrate a spherical slab along the ray. Air in front of
// each sample is handled via path transmission instead of an additive sprite.
vec4 bank(vec3 foot,vec3 ray,float g,float footprint,float mu,out vec3 transmission){
    // March on planes shared by adjoining rays. A fixed number
    // of shell fractions becomes a visible comb near grazing angles.
    float altitude=R*(length(eye)-1.);
    float plane=max(.25,dot(axis,ray));
    float q=-dot(eye,ray)*R;
    float first=q-root(weatherTop-g);
    float last=q-root(-g);
    float ratio=1.+.884/altitude;
    float unit=log2(ratio);
    float t=altitude/plane*exp2(floor(log2(first*plane/altitude)/unit)*unit);
    float fine=1.-smoothstep(.36,2.25,footprint);
    vec3 total=vec3(0.);
    vec3 weight=vec3(0.);
    float keep=1.;
    float fwd=pow(max(0.,mu),16.);
    for(int i=0;i<72;i++){
        if(t>=last)break;
        float l=max(first,t);
        t*=ratio;
        float width=min(last,t)-l;
        float s=l+.5*width-q;
        float h=(g+s*s)/(R+root(R*R+g+s*s));
        vec3 p=foot*R+ray*s;
        float mask=rawCover(p/(R+h),footprint);
        if(mask<.065)continue;
        // Integrate attenuation at two Gauss positions. Use the centroid
        // of the scattered component for the more expensive source term.
        float d=width*.28867513;
        float dh=d*s/(R+h);
        float a=mass(p-ray*d,h-dh,mask,fine);
        float b=mass(p+ray*d,h+dh,mask,fine);
        float density=.5*(a+b);
        if(density<.0003)continue;
        float lost=1.-exp(-density*width);
        float entering=1.-exp(-a*.5*width);
        float delta=d*(1.-2.*entering/max(1.e-7,lost));
        p+=delta*ray;
        h+=delta*s/(R+h);
        s+=delta;
        float u=dot(p,star)/(R+h);
        float incident=smoothstep(-.062,.16,u);
        float base=pow(max(.0,u+.042),.47);
        float distantMask=rawCover(normalize(p+star*9.2),max(footprint,2.12));
        float shadow=mass(p+star*.86,h+u*.86,mask,fine)*1.78+
                     mass(p+star*3.12,h+u*3.12,mix(mask,distantMask,.28),fine)*3.25+
                     mass(p+star*7.4,h+u*7.4,mix(mask,distantMask,.85),.25)*5.78;
        if(h+u*16.2<ceiling)shadow+=mass(p+star*16.2,h+u*16.2,distantMask,0.)*9.74;
        // Direct sun and a softer penumbra share the same optical path.
        // Keep low, sheltered cloud cool and let exposed tops take sky light.
        float openSky=smoothstep(1.,9.5,h);
        float soft=exp(-shadow*.28);
        float direct=(exp(-shadow*1.34)*1.12+.26*soft)*(.54+.55*openSky);
        vec3 sunT=toSpace(h,root(g+s*s),u*(R+h));
        vec3 skyT=toSpace(h,root(g+s*s),-s);
        vec3 diff=vec3(.24,.36,.58)*(.012+incident*(.16+.42*openSky+.19*soft));
        vec3 radiance=direct*sunT*base*vec3(1.74,1.71,1.61)*(1.+1.79*fwd)*eclipse(p/R)+diff;
        float alpha=lost;
        weight+=keep*alpha*skyT;
        total+=keep*alpha*radiance*skyT;
        keep*=1.-alpha;
        if(keep<.012)break;
    }
    transmission=weight/max(.0001,1.-keep);
    return vec4(total*exposure,1.-keep);
}


// Solar extinction to the surface and a point in the low atmosphere.
// Sample inside the cloud slab only. Avoid extending shadows beyond the
// horizon or projecting them through the whole column of air.
float attenuateCloud(vec3 point,float footprint,int count,float base){
    float depth=0.;
    float unit=(12.8-base)/float(count);
    float start=dot(point,star);
    for(int j=0;j<count;j++){
        float h=base+unit*(float(j)+.5);
        float range=(h-base)*(2.*R+h+base);
        float crossing=root(start*start+range);
        float d=range/(crossing+start);
        vec3 p=point+star*d;
        float mask=rawCover(p/(R+h),max(footprint,2.3));
        if(mask<.065)continue;
        float scale=(R+h)/crossing;
        depth+=mass(p,h,mask,.0)*(unit*scale);
        if(depth>5.)break;
    }
    return exp(-.81*depth);
}
// Angular radius for an average 1 au separation. Finite disc with limb
// darkening. The atmosphere attenuates it once, along the actual view ray.
vec3 sunlight(vec3 ray,float angle1){
    const float solarRadius=.00465;
    float a=max(.000015,.52*angle1);
    float d=length(ray-star);
    float disc=1.-smoothstep(solarRadius-a,solarRadius+a,d);
    float r=max(1.,d/solarRadius);
    float drop=1./(r*r);
    float limb=.44+.56*root(1.-sq(d/solarRadius));
    float scatter=.57*drop*sqrt(drop)+.012*drop;
    return (vec3(1.,.915,.79)*(16.*disc*limb)+vec3(1.11,.914,.72)*scatter)*exposure;
}

// March across the horizon as well as down through it. At a tangent,
// fixed-height sheets abruptly cover the solar disc at one elevation.
vec4 limbCloud(vec3 foot,vec3 ray,float g,float stop,float mu,float footprint,out vec3 transmission){
    float edge=root(weatherTop-g);
    float l=-edge;
    float plane=max(.25,dot(axis,ray));
    float q=-dot(eye,ray)*R;
    float last=min(edge,stop);
    float increment=5.1/plane;
    float start=increment*floor((q+l)/increment)-q;
    float keep=1.;
    vec3 total=vec3(0.),weight=vec3(0.);
    for(int i=0;i<164;i++){
        float planeStart=start+increment*float(i);
        if(planeStart>=last)break;
        float width=min(planeStart+increment,last)-max(planeStart,l);
        float s=max(planeStart,l)+.5*width;
        float p2=g+s*s;
        float h=p2/(R+root(R*R+p2));
        vec3 p=foot*R+ray*s;
        vec3 n=p/(R+h);
        float cover=rawCover(n,max(footprint,width*.29));
        if(cover<.065)continue;
        float density=mass(p,h,cover,.11);
        if(density<.0001)continue;
        float u=dot(star,n);
        float rho=root(p2);
        float t=dot(p,star);
        float visible=smoothstep(-.004,.007,(t+rho)/R);
        vec3 sunlit=visible*toSpace(h,rho,t);
        float brightness=1.57*pow(max(0.,u+.028),.58);
        vec3 diff=vec3(.073,.126,.18)*(.024+.85*smoothstep(-.025,.22,u));
        vec3 radiance=sunlit*brightness*exp(-density*1.6)+diff;
        vec3 viewT=toSpace(h,rho,-s);
        float opacity=1.-exp(-density*width*.67);
        total+=keep*opacity*radiance*viewT;
        weight+=keep*opacity*viewT;
        keep*=1.-opacity;
        if(keep<.009)break;
    }
    transmission=weight/max(1.e-6,1.-keep);
    return vec4(total*exposure,1.-keep);
}
`;
