// A small WebGL point renderer. The only points supplied to it are the Gaia
// rows in models/clusters/*.json; background particles are intentionally not
// added so the sparse, measured shape of each cluster remains legible.
(() => {
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const scale=(a,n)=>[a[0]*n,a[1]*n,a[2]*n];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=a=>{const n=Math.hypot(...a)||1;return scale(a,1/n)};
  const matMul=(a,b)=>{
    const o=new Float32Array(16);
    for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
    return o;
  };
  const perspective=(fov,aspect,near,far)=>{
    const f=1/Math.tan(fov/2),nf=1/(near-far),o=new Float32Array(16);
    o[0]=f/aspect;o[5]=f;o[10]=(far+near)*nf;o[11]=-1;o[14]=2*far*near*nf;return o;
  };
  const viewMatrix=(eye,dir,up=[0,1,0])=>{
    const z=norm(scale(dir,-1)),x=norm(cross(up,z)),y=cross(z,x),o=new Float32Array(16);
    o[0]=x[0];o[1]=y[0];o[2]=z[0];o[3]=0;o[4]=x[1];o[5]=y[1];o[6]=z[1];o[7]=0;o[8]=x[2];o[9]=y[2];o[10]=z[2];o[11]=0;o[12]=-dot(x,eye);o[13]=-dot(y,eye);o[14]=-dot(z,eye);o[15]=1;return o;
  };
  const colorFor=(bp,temp)=>{
    let hue;
    if(Number.isFinite(temp)) hue=clamp((9000-temp)/8500,0,1);
    else if(Number.isFinite(bp)) hue=clamp((bp+.1)/3.65,0,1);
    else hue=.42;
    // A restrained stellar temperature palette: blue-white through warm gold.
    const stops=[[.53,.72,1],[.8,.88,1],[1,.96,.88],[1,.83,.66],[1,.65,.44]];
    const q=hue*(stops.length-1),i=Math.min(stops.length-2,Math.floor(q)),f=q-i;
    return [stops[i][0]+(stops[i+1][0]-stops[i][0])*f,stops[i][1]+(stops[i+1][1]-stops[i][1])*f,stops[i][2]+(stops[i+1][2]-stops[i][2])*f];
  };
  const compile=(gl,type,src)=>{const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader)||'shader');return shader};
  const program=(gl,vs,fs)=>{const p=gl.createProgram();gl.attachShader(p,compile(gl,gl.VERTEX_SHADER,vs));gl.attachShader(p,compile(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'program');return p};

  // An intentionally compressed range of apparent sizes. Each point has
  // a bright core and a soft diffraction halo, both tied to its G magnitude.
  const vertex=`
    attribute vec3 a_position, a_color;
    attribute float a_mag, a_id;
    uniform mat4 u_matrix;
    uniform float u_selected, u_scale;
    varying vec3 color;
    varying float energy, size, selected;
    void main(){
        vec4 clip = u_matrix * vec4(a_position,1.);
        gl_Position = clip;
        selected = float(abs(a_id-u_selected)<.5);
        float closer = clamp(1.7/max(.05,clip.w),.4,8.);
        float lum = exp2((10.-a_mag)*.235);
        energy = clamp(lum*pow(closer,.38),.09,3.4);
        size = max(6.+energy*20.,selected*48.);
        gl_PointSize = size*u_scale;
        color = a_color;
    }`;
  const fragment=`
    precision mediump float;
    varying vec3 color;
    varying float energy, size, selected;
    void main(){
        vec2 p = (gl_PointCoord-.5)*size;
        float r = length(p);
        float w = .69 + .54*energy;
        float core = exp(-dot(p,p)/(w*w)) * (1.+energy*1.25);
        float light = energy*(.45*exp(-r/(1.+energy))+.11*exp(-r/(2.+3.*energy)));
        vec2 d = abs(p);
        float glare = smoothstep(1.35,3.,energy) * exp(-min(d.x,d.y)*1.65-r/7.);
        vec3 rgb = color*(light+.56*glare) + mix(color,vec3(1.),.32)*core;
        rgb *= (1.-smoothstep(.35*size,.5*size,r))*smoothstep(.0,.24,energy);
        rgb += selected*vec3(1.,.75,.37)*(1.-smoothstep(.45,1.35,abs(r-14.)));
        gl_FragColor = vec4(rgb,1.);
    }`;

  function create(canvas){
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false});
    const ctx=gl?null:canvas.getContext('2d');
    let width,height,dpr,points=[],matrix,programId,buffer;
    const uniforms={};
    function setData(cluster){
      points=cluster.stars.map((star,index)=>({...star,index,color:colorFor(star.bp)}));
      if(!gl)return;
      if(buffer)gl.deleteBuffer(buffer);
      if(programId)gl.deleteProgram(programId);
      programId=program(gl,vertex,fragment);
      gl.useProgram(programId);
      buffer=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      const packed=points.flatMap(s=>[...s.p,...s.color,s.mag,s.index]);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(packed),gl.STATIC_DRAW);
      for(const [name,count,start] of [['position',3,0],['color',3,3],['mag',1,6],['id',1,7]]){
        const index=gl.getAttribLocation(programId,'a_'+name);
        gl.enableVertexAttribArray(index);
        gl.vertexAttribPointer(index,count,gl.FLOAT,false,32,start*4);
      }
      for(const key of ['matrix','scale','selected'])uniforms[key]=gl.getUniformLocation(programId,'u_'+key);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
    }
    function resize(){
      width=canvas.clientWidth||1;
      height=canvas.clientHeight||1;
      dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3200000/(width*height)));
      const w=Math.round(width*dpr),h=Math.round(height*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    }
    // Picking and the software fallback use the exact last displayed transform.
    function project([x,y,z]){
      if(!matrix)return null;
      const m=matrix;
      const w=m[3]*x+m[7]*y+m[11]*z+m[15];
      if(w<.018)return null;
      const px=m[0]*x+m[4]*y+m[8]*z+m[12];
      const py=m[1]*x+m[5]*y+m[9]*z+m[13];
      return {x:(px/w*.5+.5)*width,y:(.5-py/w*.5)*height,w};
    }
    function draw({camera,selectedIndex}){
      resize();
      const {pitch,yaw,pos}=camera;
      const dir=[Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw)];
      const fov=2*Math.atan(.55*Math.max(1,.93*height/width));
      matrix=matMul(perspective(fov,width/height,.018,100),viewMatrix(pos,dir));
      if(!gl){draw2d(selectedIndex);return}
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clearColor(.006,.015,.035,1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniformMatrix4fv(uniforms.matrix,false,matrix);
      gl.uniform1f(uniforms.scale,dpr*clamp(Math.min(width,height)/570,.86,1.55));
      gl.uniform1f(uniforms.selected,selectedIndex);
      gl.drawArrays(gl.POINTS,0,points.length);
    }
    function draw2d(selected){
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.fillStyle='#02050b';
      ctx.fillRect(0,0,width,height);
      for(const s of points){
        const q=project(s.p);
        if(!q||q.x<0||q.x>width||q.y<0||q.y>height)continue;
        const radius=clamp((18-s.mag)*.17/Math.sqrt(q.w),.65,5);
        ctx.fillStyle='rgb('+s.color.map(n=>Math.round(n*255)).join(',')+')';
        ctx.beginPath();ctx.arc(q.x,q.y,radius,0,Math.PI*2);ctx.fill();
        if(selected===s.index){
          ctx.strokeStyle='#ffda89';
          ctx.beginPath();ctx.arc(q.x,q.y,12,0,Math.PI*2);ctx.stroke();
        }
      }
    }
    return {setData,draw,project,points:()=>points};
  }
  window.ClusterRenderer=Object.freeze({create});
})();
