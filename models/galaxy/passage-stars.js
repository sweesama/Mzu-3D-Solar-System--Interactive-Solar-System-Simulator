// Reuse the existing HYG 4.1 subset (David Nash, CC BY-SA 4.0). See sources.html.
// Coordinates are heliocentric. Colours and angular sizes are illustrative.
import {project,lyPerKpc,clamp} from './camera.js?v=2026122721';
export const sunX=-26670/lyPerKpc;
export const ramp=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};

const fieldVertex=`
layout(location=0) in vec3 positionInShell;
layout(location=1) in vec2 shellAndColour;
layout(location=2) in float millimag;
uniform vec3 eyeLY;
uniform vec2 pixels;
uniform float px;
out vec2 where;
out vec4 kernel;
out vec3 power;

void main(){
    // Decode only the visible branch's HYG buffer. Retain ly precision at
    // small distances. The optical-depth field lives in Galactic kpc.
    vec3 star=positionInShell*exp2(6.+shellAndColour.x);
    vec3 d=star-eyeLY;
    float z=dot(d,forward);
    vec2 centre=vec2(dot(d,right),dot(d,above))/max(.1,z)/extent+offset;
    where=vec2(0.);kernel=vec4(0.);power=vec3(0.);
    if(z<.1||any(greaterThan(abs(centre),vec2(1.12)))){
        gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;return;
    }
    gl_Position=vec4(centre,0.,1.);
    where=(centre*.5+.5)*pixels;
    float r=length(d);
    float ref=length(star);
    float flux=clamp((13.-millimag*.001)*.112,.09,1.);
    float peak=pow(flux,17.);
    // Stylised, desaturated B-V ramp. Missing photometry stays neutral.
    float bv=shellAndColour.y*.01-.50;
    vec3 warm=mix(vec3(1.,.94,.83),vec3(1.,.53,.25),smoothstep(.62,1.77,bv));
    vec3 tint=mix(vec3(.45,.68,1.),warm,smoothstep(-.17,.68,bv));
    if(shellAndColour.y>254.)tint=vec3(.91,.94,1.);
    float gain=clamp(sqrt(113.*ref)/max(4.,r),.06,7.);
    // A star crossing the near field subtends a larger angle without
    // bleaching the whole image. The two profiles soften continuously.
    float passage=smoothstep(1.2,5.,ref/max(2.,r))*(1.-smoothstep(110.,430.,r));
    float diameter=(3.1+4.5*peak+2.6*flux)*px*pow(gain,.36)*(1.+1.48*passage);
    float alpha=smoothstep(.3,3.,z)*(1.-smoothstep(1900.,4500.,r));
    float trans=r>55.?screenDust(d/r,r/3261.56,centre*.5+.5):1.;
    tint*=pow(vec3(trans),extinction*(2./extinction.r));
    power=tint*amount*alpha*(.065+.68*flux*flux+5.35*peak)*pow(gain,.68)*(1.+.56*passage);
    vec2 area=vec2(.0084,.064)*square(min(34.,diameter));
    vec2 filtered=area+vec2(.085);
    kernel=vec4(-.5/filtered,vec2(1.,.049+.061*passage)*area/filtered);
    gl_PointSize=clamp(ceil(diameter*1.65+1.),3.,57.);
}`;
export function field(values,{gl,own,link,run,common,point,transmission}){
    const shader=link(common+transmission+fieldVertex,point);
    const n=values.byteLength/10;
    gl.useProgram(shader.program);
    gl.uniform1i(shader.uniforms.nearDepth,3);
    gl.uniform1i(shader.uniforms.farDepth,4);
    const vao=own(gl.createVertexArray(),gl.deleteVertexArray);
    const buffer=own(gl.createBuffer(),gl.deleteBuffer);
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
    // Signed xyz, power-of-two shell and colour index, apparent millimagnitudes.
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,true,10,0);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,10,6);
    gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.UNSIGNED_SHORT,false,10,8);
    gl.bindVertexArray(null);
    return (camera,pose,w,h,probe)=>{
        const ly=pose.span*lyPerKpc;
        // Include one zero-energy vertex in the tiny setup draw. This
        // prepares the foreground shader without altering either probe.
        const amount=probe?0:1-ramp(660,3950,ly);
        if(!amount&&!probe)return;
        const eye=camera.eye.map((x,i)=>(x-(i?0:sunX))*lyPerKpc);
        run(shader,camera,false,pose.dust===false?0:1,amount);
        gl.uniform3fv(shader.uniforms.eyeLY,eye);
        gl.uniform2f(shader.uniforms.pixels,w,h);
        gl.uniform1f(shader.uniforms.px,Math.min(w,h)/815);
        gl.bindVertexArray(vao);gl.drawArrays(gl.POINTS,0,probe?1:n);
    };
}

function sprite(color){
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [stop,tint] of [[0,'#fff'],[.048,'#fff'],[.092,color+'f5'],[.135,color+'90'],
        [.24,color+'38'],[.47,color+'14'],[1,color+'00']])g.addColorStop(stop,tint);
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    return c;
}
export function guides(layer,lang,words){
    const ctx=layer.getContext('2d'),sprites=new Map();
    function glyph(color){
        if(!sprites.has(color))sprites.set(color,sprite(color));
        return sprites.get(color);
    }
    // The same catalogue and transform as the nearby stars map.
    const stars=NearbyCatalog.stars.map(s=>{
        const pos=NearbyScene.position(s.ra,s.dec,s.ly);
        return {star:s,at:pos.map((p,i)=>p/lyPerKpc+(i?0:sunX)),glyph:glyph(NearbyScene.color(s))};
    });
    const sun=[sunX,0,0];
    return (view,span,w,h,labels,guide=1)=>{
        const dpr=Math.min(2,devicePixelRatio);
        if(layer.width!==Math.round(w*dpr))layer.width=Math.round(w*dpr);
        if(layer.height!==Math.round(h*dpr))layer.height=Math.round(h*dpr);
        ctx.setTransform(dpr,0,0,dpr,0,0);
        ctx.clearRect(0,0,w,h);
        if(!guide)return;
        const point=at=>{
            const a=project(at,view);
            if(!a||Math.max(Math.abs(a[0]),Math.abs(a[1]))>1.1)return;
            return [w*(.5+.5*a[0]),h*(.5-.5*a[1]),a[2]*lyPerKpc];
        };
        const spots=[],occupied=[];
        function light(p,img,diameter,opacity){
            ctx.globalAlpha=clamp(opacity,0,1);
            ctx.drawImage(img,p[0]-diameter/2,p[1]-diameter/2,diameter,diameter);
        }
        function caption(p,text,bold,alpha=1){
            if(!labels||alpha<.04||!p)return;
            const x=p[0]+(bold?15:10),y=p[1]+(bold?4:-7);
            ctx.font=(bold?'600 14':'500 12')+'px system-ui, sans-serif';
            const width=ctx.measureText(text).width;
            if(y<76||y>h-91||x<14||x+width>w-20||
                occupied.some(b=>Math.abs(b.y-y)<27&&x<b.x+b.width+28&&b.x<x+width+28))return;
            ctx.globalAlpha=alpha;ctx.lineWidth=3.2;ctx.lineJoin='round';
            ctx.strokeStyle='#040916c9';ctx.strokeText(text,x,y);
            ctx.fillStyle=bold?'#ffe0a4':'#d6e2f2';ctx.fillText(text,x,y);
            occupied.push({x,y,width});
        }
        const cat=1-ramp(65,275,span);
        ctx.globalCompositeOperation='lighter';
        if(cat>0)for(const {at,glyph,star} of stars){
            const p=point(at);if(!p)continue;
            const size=clamp((13.6-.47*star.mag)*Math.sqrt(80/(.52+p[2])),5.5,106);
            const alpha=cat*ramp(.03,1.1,p[2]);
            light(p,glyph,size,alpha*.96);
            if(star.id!=='AlphaCentauriB')spots.push([p,star[lang]||star.en,alpha]);
        }
        const home=point(sun);
        if(home)light(home,glyph('#ffcb72'),18+93/(1+Math.sqrt(span/7)),guide);
        ctx.globalCompositeOperation='source-over';
        if(home&&labels){
            ctx.beginPath();ctx.arc(home[0],home[1],9,0,2*Math.PI);
            ctx.strokeStyle='#ffcf81ab';ctx.lineWidth=1;ctx.globalAlpha=.96*guide;ctx.stroke();
            caption(home,words.sun,true,guide);
        }
        if(span>3500)caption(point([0,0,0]),words.centre,false,guide*ramp(3500,10000,span));
        for(const [p,text,alpha] of spots){
            if(occupied.length>=(w<750?3:6))break;
            caption(p,text,false,alpha*ramp(2,6,span)*(1-ramp(53,107,span)));
        }
        ctx.globalAlpha=1;
    };
}