// A small perspective renderer for the timber, carving and suspended bronze.
// +z points away from the viewer. Geometry is shared with the Canvas fallback.
window.createTimber = function createTimber() {
  'use strict';
  const {cos,sin,PI,hypot}=Math;
  const surface=document.createElement('canvas');
  surface.width=1600;surface.height=900;
  let gl=surface.getContext('webgl',{antialias:true,alpha:true});
  const vertex=`
    attribute vec3 xyz;
    attribute vec4 tint;
    uniform vec3 eye, right, up, forward;
    uniform float lens;
    varying vec3 wood;
    varying vec4 color;
    varying float distanceZ;
    void main(){
      vec3 d=xyz-eye;
      float z=dot(d,forward);
      gl_Position=vec4(dot(d,right)*lens/800.,dot(d,up)*lens/450.,1.006*z-.24,z);
      color=tint; wood=xyz; distanceZ=z;
    }`;
  const fragment=`
    precision highp float;
    varying vec3 wood;
    varying vec4 color;
    varying float distanceZ;
    float grain(vec2 p){
      vec3 p3=fract(p.xyx*.1031);
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z)-.5;
    }
    void main(){
      vec3 p=wood;
      vec3 rgb=color.rgb;
      vec2 uv=color.a<1.5 ? vec2(p.x+p.z*.48,p.y+p.z*.6) : vec2(p.y+p.z*.4,p.x-p.z*.53);
      uv.y+=sin(uv.x*2.+uv.y*3.1)*.016+.012*sin(4.*uv.x+uv.y);
      float chip=grain(floor(uv*vec2(4.,35.)));
      float fiber=grain(floor(uv*vec2(1.25,81.)));
      float wash=sin(p.x*1.8-p.y*1.3+p.z*.4);
      if(color.a>.5){
        float brush=chip*.13+fiber*.09+sin(uv.y*32.)*.035+wash*.027;
        rgb+=brush*vec3(1.,.72,.45);
        float grid=fract((p.x-1.35*p.y+.45*p.z)*.19);
        rgb+=smoothstep(.52,.535,grid)*(1.-smoothstep(.69,.712,grid))*vec3(.13,.077,.025);
      }else rgb+=chip*.039;
      float mist=smoothstep(12.,31.,distanceZ);
      rgb=mix(rgb,vec3(.45,.57,.66),mist*.85);
      gl_FragColor=vec4(rgb,1.);
    }`;
  let program,uniforms,staticMesh;
  if(gl){
    program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))gl=null;
  }
  if(gl){
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for(const [i,n] of ['xyz','tint'].entries()){
      const a=gl.getAttribLocation(program,n);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a,i?4:3,gl.FLOAT,false,28,i?12:0);
    }
    uniforms=['eye','right','up','forward','lens'].map(n=>gl.getUniformLocation(program,n));
  }
  const colors=new Map();
  let verts=[];
  function face(a,b,c,d,hex,light=1,grain=0){
    if(!colors.has(hex))colors.set(hex,[hex>>16,(hex>>8)&255,hex&255].map(n=>n/255));
    const [r,g,h]=colors.get(hex);
    for(const p of [a,b,c,a,c,d])verts.push(...p,r*light,g*light,h*light,grain);
  }
  const red=0x9f4025, umber=0x692531, lacquer=0xba5025, gold=0xfab857, bronze=0xa65d23,
    dark=0x321c27, shadow=0x411c22, cream=0xffedab, apricot=0xf48537;
  function box(x,y,z,w,h,d,col,angle=0,grain=w>=h?1:2) {
    const a=cos(angle),b=sin(angle);
    function pt(i,j,k){
      return [x+(a*w*i-b*h*j)*.5,y+(b*w*i+a*h*j)*.5,z+k*d*.5];
    }
    const l=pt(-1,-1,-1),r=pt(1,-1,-1),t=pt(1,1,-1),u=pt(-1,1,-1);
    const L=pt(-1,-1,1),R=pt(1,-1,1),T=pt(1,1,1),U=pt(-1,1,1);
    face(l,r,t,u,col,1,grain);
    face(L,R,T,U,col,.79,grain);
    face(l,L,U,u,col,.63,grain);
    face(r,R,T,t,col,.88,grain);
    face(u,t,T,U,col,1.34,grain);
    face(l,r,R,L,col,.44,grain);
  }
  function bar(x1,y1,x2,y2,z,w,d,col){
    box((x1+x2)/2,(y1+y2)/2,z,hypot(x2-x1,y2-y1)+.006,w,d,col,Math.atan2(y2-y1,x2-x1),0);
  }
  // A stepped ring profile with a visible bevel and shaded side faces.
  function arc(x,y,z,r,w,d,start,end,col,lobes=0){
    const count=Math.max(10,Math.round((end-start)*r*9));
    const point=(a,b,depth)=>{
      const rad=r*(1+lobes*cos(4*a))+b;
      return [x+rad*cos(a),y+rad*sin(a),z+depth];
    };
    let l=point(start,-w,0),u=point(start,0,0);
    for(let i=1;i<=count;i++){
      const a=start+(end-start)*i/count,L=point(a,-w,0),U=point(a,0,0);
      const lit=1+.16*sin(a+.4);
      face(l,u,U,L,col,lit);
      if(d) {
        face(u,U,[U[0],U[1],z+d],[u[0],u[1],z+d],col,.5);
        face(l,L,[L[0],L[1],z+d],[l[0],l[1],z+d],col,.48);
      }
      l=L;u=U;
    }
  }
  function rack(){
    // Columns and fretwork frame the distant, painted factory hall.
    for(const side of [-1,1]) {
      for(const z of [-8,1,10,19]){
        const x=side*10;
        box(x,0,z,.67,19,.82,umber);
        for(const y of [-3.7,4.3,5.1])box(x,y,z,1.04,.16,1.11,bronze);
        box(x,5.32,z,2.5,.4,1.41,red);
        bar(x,3.7,x-side*2.36,6.3,z,.32,.58,red);
      }
    }
    for(const z of [-8,10,19]){
      box(0,6.3,z,23,.74,.87,umber);
      box(0,5.9,z,22,.065,.89,gold);
    }
    // Two square rails under the seat become the focus of the puzzle.
    for(const s of [-1,1]){
      const x=s*2.86;
      box(x,-.45,12.52,1.11,5.46,.94,umber);
      box(x,-.46,10.63,1.26,5.47,1.15,red);
      for(const k of [-1,1])box(x+k*.53,-.46,10.036,.065,5.37,.052,bronze);
      for(const y of [-2.95,-2.79,1.67])box(x,y,10.63,1.34,.09,1.25,bronze);
      box(x,-.78,11.65,.59,.54,2.47,umber);
      bar(x, .56,x-s*1.31,1.8,10.67,.42,.68,red);
      bar(x, .64,x-s*1.31,1.9,10.28,.095,.07,apricot);
      box(x,-1.93,11.67,.49,.45,2.12,umber);
      box(x,-1.74,11.67,.54,.033,2.12,apricot);
      for(const k of [-1,1])box(x+k*.48,-.45,12.035,.033,5.35,.043,bronze);
    }
    box(0,-1.93,12.32,5.17,.49,.49,umber);
    box(0,-1.96,10.62,5.11,.52,.51,red);
    for(const y of [-1.75,-2.17])box(0,y,10.35,5.1,.046,.053,bronze);
    box(0,1.93,10.72,7.6,.58,1.49,umber);
    for(const y of [1.71,2.13])box(0,y,9.953,7.67,.054,.05,apricot);
    for(let i=-2;i<=2;i++){
      box(i*.73,1.93,9.942,.235,.235,.08,bronze,PI/4,0);
      box(i*.73,1.93,9.89,.143,.143,.04,umber,PI/4,0);
    }
    box(0,2.31,11.58,8,.18,3.86,red);
    box(0,2.52,11.58,8.44,.3,4.15,lacquer);
    box(0,2.69,11.58,8.56,.08,4.22,apricot);
    box(0,2.36,11.58,8.48,.044,4.18,gold);
    box(0,2.747,11.58,8.5,.055,4.18,red);
    box(0,2.778,11.58,7.97,.018,3.62,bronze);
    for(let i=-1;i<=1;i++)box(0,2.8,11.58+i*1.148,7.76,.03,1.12,i?red:0x913520);
    for(const s of [-1,1]){
      box(0,2.823,11.58+s*1.49,7.34,.017,.047,gold);
      box(s*3.65,2.823,11.58,.05,.017,2.98,gold);
      for(const h of [-1,1]){
        box(s*3.5,2.83,11.58+h*1.35,.46,.015,.46,bronze);
        box(s*3.5,2.84,11.58+h*1.35,.31,.015,.31,red);
      }
    }
    // Shadows, dark outer lip and a narrow sunlit edge beneath the stool.
    box(0,-3.49,11.65,12,.56,6.27,umber);
    box(0,-3.21,11.65,12.2,.09,6.3,lacquer);
    box(0,-3.32,11.6,12.1,.04,6.34,bronze);
    for(const s of [-1,1])box(s*2.88,-3.155,11.65,1.78,.025,3.53,shadow);
  }
  function flower(x,y,z,r,left,bright,warm){
    const a=left?PI/2:-PI/2, b=a+PI;
    const edge=bright?cream:warm?gold:0xbd8060;
    arc(x,y,z,r,r*.162,r*.105,a,b,dark);
    arc(x,y,z-.011,r*.982,r*.107,0,a,b,warm?bronze:0x7b453b);
    arc(x,y,z-.016,r*.979,r*.037,0,a,b,edge);
    arc(x,y,z-.017,r*.89,r*.036,0,a,b,edge);
    arc(x,y,z-.026,r*.689,r*.129,r*.048,a,b,shadow,.153);
    arc(x,y,z-.034,r*.665,r*.079,0,a,b,edge,.153);
    for(let i=1;i<=3;i++){
      const u=a+i*PI/4;
      box(x+r*.923*cos(u),y+r*.923*sin(u),z-.04,r*.115,r*.115,r*.068,edge,u+PI/4,0);
    }
    const sign=left?-1:1;
    box(x+sign*r*.636,y,z-.064,r*.14,r*.14,.04,edge,PI/4,0);
  }
  function puzzle(s){
    const {joints,level,phase,time,fit}=s;
    for(let i=0;i<2;i++){
      const j=joints[i],p=fit[i],x=j.x;
      // Once seated, the enlarged puzzle becomes a small inlay in the leg.
      const shrink=1-.46*p*p;
      box(x,0,10.15,2.03*shrink,2.04*shrink,.25,umber,PI/4);
      box(x,0,10.093,1.89*shrink,1.89*shrink,.18,red,PI/4);
      box(x,0,9.985,(i ? .52 : 1.05)*shrink,(i ? 1.05 : .52)*shrink,.04,bronze,0,0);
      box(x,0,9.951,(i ? .42 : .95)*shrink,(i ? .95 : .42)*shrink,.04,0x201424,0,0);
      const enabled=level===i&&phase!=='reveal'&&phase!=='done';
      const glow=enabled&&(s.aligned||s.ping<.87);
      flower(x,0,j.far-.09,j.radius*shrink,!!i,glow,enabled||!!p);
      if(i>level)continue;
      const show=i?Math.min(1,s.clock*1.45):1;
      const z=j.near+(j.far-.1-j.near)*p;
      const r=j.radius*(j.ratio+(1-j.ratio)*p)*shrink;
      const y=j.y*(1-p)+(phase==='hunt'&&!s.reduced?4*(1-show)**3:0);
      const dx=i?1:-1;
      if(p<1){
        // Tapered cord supporting the loose half. It retracts on a successful knock.
        const top=y+.77*r+p*7;
        box(x+dx*.535*r,(top+9)/2,z,.029,Math.max(.04,9-top),.032,0x542427,0,0);
        if(p<.3) {
          for(const h of [.81,.95,1.05])box(x+dx*.535*r,y+h*r,z,.116,.065,.13,h>.9?0xed5221:gold,0,0);
          const end=x+dx*(.65*r+.07*sin(time*2));
          bar(x+dx*.55*r,y+.95*r,end,y+.55*r,z-.06,.04,.025,0xf44720);
        }
      }
      flower(x,y,z,r,!i,glow,true);
      const angle=i?s.orientation:0;
      const scale=r/j.radius;
      // A fork connects the wooden pin to the moving semicircle.
      for(const s of [-1,1]){
        bar(x+dx*.16*r,y,x+dx*.76*r,y+s*.51*r,z+.022,.084*r,.076,bronze);
        bar(x+dx*.16*r,y,x+dx*.76*r,y+s*.51*r,z-.02,.024*r,.026,gold);
      }
      // The tongue is cut to fit the dark socket. It shares the ring's axis.
      box(x,y,z-.11*scale,.86*scale,.34*scale,.31*scale,p===1?bronze:lacquer,angle);
      box(x,y,z-.273*scale,.85*scale,.31*scale,.024,glow?cream:gold,angle,0);
      box(x,y,z-.299*scale,.75*scale,.23*scale,.03,p===1?red:0xcc672f,angle);
      box(x,y,z-.32*scale,.163*scale,.163*scale,.03,cream,angle+PI/4,0);
    }
  }
  function draw(ctx,s,cam){
    if(!staticMesh){rack();staticMesh=verts;verts=[]}
    verts=staticMesh.slice();puzzle(s);
    if(gl&&!gl.isContextLost()){
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const e=s.eye;
      [[e.x,e.y,e.z],cam.right,cam.up,cam.forward].forEach((v,i)=>gl.uniform3fv(uniforms[i],v));
      gl.uniform1f(uniforms[4],e.lens);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES,0,verts.length/7);
      ctx.drawImage(surface,0,0);
    }else{
      // Flat shaded fallback on devices with GPU rendering disabled.
      const faces=[];
      for(let i=0;i<verts.length;i+=42){
        const pts=[0,7,14,35].map(k=>cam.project(...verts.slice(i+k,i+k+3)));
        if(pts.some(p=>p.z<.1))continue;
        faces.push({pts,z:pts.reduce((a,p)=>a+p.z,0),color:verts.slice(i+3,i+6).map(n=>Math.round(n*255))});
      }
      for(const f of faces.sort((a,b)=>b.z-a.z)){
        ctx.fillStyle='rgb('+f.color.join(',')+')';ctx.beginPath();
        f.pts.forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();ctx.fill();
      }
    }
  }
  return draw;
};
