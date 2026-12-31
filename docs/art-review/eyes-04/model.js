// Standalone, offline WebGL2 material study. No network or persistence.
// Screen-centred camera, +Z forward, +Y down. Dimensions in camera units.
'use strict';
const canvas=document.querySelector('canvas'),info=document.querySelector('output');
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});
if(!gl)throw Error('请使用支持 WebGL 2 的浏览器');
const aspect=canvas.width/canvas.height;
function program(v,f){
  const p=gl.createProgram();
  for(const [src,kind] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
    const s=gl.createShader(kind);
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p,s);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  return p;
}
const screen=`
out vec2 uv;
void main(){
  vec2 corner=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  uv=vec2(corner.x,1.-corner.y);
  gl_Position=vec4(corner*2.-1.,.9999,1.);
}`;
const room=program(screen,`
uniform sampler2D environment;
uniform float waking;
in vec2 uv;
out vec4 pixel;
void main(){
 vec2 p=mix(uv,vec2(.585,.563)+(uv-.5)*.61,waking);
 vec3 light=texture(environment,p).rgb;
 pixel=vec4(light*mix(vec3(1.),vec3(.56,.74,.84),waking),1.);
}`);
const textile=program(`
layout(location=0) in vec3 xyz;
layout(location=1) in vec2 st;
layout(location=2) in vec3 normal;
out vec2 tex;
out vec3 N,P;
void main(){
  P=xyz;tex=st;N=normal;
  gl_Position=vec4(xyz.x*1.125,-2.*xyz.y,1.01*xyz.z-.18,xyz.z);
}`,`
in vec2 tex;
in vec3 N,P;
uniform sampler2D localPhoto;
uniform vec4 crop;
uniform vec4 setting;
uniform vec4 pigment;
out vec4 pixel;
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);
 return mix(mix(hash(a),hash(a+vec2(1,0)),t.x),
            mix(hash(a+vec2(0,1)),hash(a+1.),t.x),t.y);
}
float net(vec2 p){
 vec2 tile=floor(p);vec2 f=fract(p);
 float a=5.,b=5.;
 for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
  vec2 v=vec2(i,j),k=v+tile;
  vec2 offset=.85*vec2(hash(k),hash(k+80.2))+.075;
  float d=length(f-v-offset);
  b=min(b,max(a,d));a=min(a,d);
 }
 return b-a;
}
void main(){
 vec3 n=normalize(N),v=normalize(-P);
 vec2 sc=vec2(gl_FragCoord.x/1920.,1.-gl_FragCoord.y/1080.);
 float width=crop.z-crop.x;
 float y=crop.y+(tex.y+setting.y)*width;
 float x=mix(crop.x,crop.z,clamp((tex.x-.5)*1.09+.5,0.,1.))+setting.x*(y-crop.y);
 vec2 t=vec2(x,y)/vec2(1080.,1440.);
 float blur=1.-smoothstep(1.1,1.73,P.z);
 float sampleR=texture(localPhoto,t,blur*1.35).r;
 float value=smoothstep(pigment.x,pigment.y,sampleR);
 float valid=smoothstep(crop.y,crop.y+11.,y)*(1.-smoothstep(crop.w-16.,crop.w,y))*smoothstep(.052,.09,min(tex.x,1.-tex.x));
 float ink=(1.-value)*valid;
 float side=min(tex.x,1.-tex.x);
 vec2 q=tex*vec2(1.,1.);
 float thread=(hash(floor(q*vec2(680.,46.)))-.5)*.057+(noise(q*vec2(172.,7.))-.5)*.057;
 float weave=noise(q*160.)*.034+noise(q*vec2(12,486))*.025;
 float face=abs(dot(n,v));
 vec3 sun=normalize(vec3(.62,-.77,.36));
 float intensity=.51+.33*dot(n,sun)+.145*(1.-face)+.14*sin(q.y*1.3+setting.w);
 float shafts=.5+.5*sin(20.*(sc.x+sc.y*.57)+P.z*.21+.8*sin(3.*q.y));
 float sheen=pow(clamp(1.-face,0.,1.),2.)*.28;
 float shade=noise(q*vec2(3.,1.6))*.076+.16*sin(q.x*3.2+n.x*2.7)*sin(q.y*.73+setting.w);
 intensity=clamp(intensity+.17*shafts+shade+thread+weave+.08*noise(q*vec2(14.,5.))+pigment.z,0.,1.12);
 vec3 silk=mix(vec3(.285,.028,.071),vec3(.9,.133,.068),smoothstep(.05,.82,intensity));
 silk=mix(silk,vec3(1.,.393,.149),smoothstep(.63,1.18,intensity));
 silk*=.73+.42*intensity+thread+weave;
 vec3 dye=mix(vec3(.063,.024,.042),vec3(.18,.055,.04),intensity);
 vec3 color=mix(silk,dye,ink*.97);
 color+=sheen*vec3(.9,.36,.138);
 float hem=1.-smoothstep(.001,.013,side);
 color+=hem*vec3(1.,.513,.149)*(.22+.48*intensity);
 // Surface caustics vary continuously on both the folds and the ink.
 vec2 p=vec2((P.x+P.z*.21)*2.75,(P.y+P.x*.55)*5.9);
 p+=.34*vec2(noise(p*1.65),noise(p+2.1))+.07*vec2(sin(p.y*6.),cos(p.x*9.));
 float ridge=net(p);
 float mixLight=smoothstep(.47,.89,noise(p*.78+.7))*.9+.09;
 float water=exp(-ridge*21.)+.48*exp(-ridge*7.);
 color+=vec3(1.,.68,.226)*water*mixLight*(.17+.73*intensity)*(1.-.83*ink);
 color+=vec3(.88,.26,.065)*pow(max(0.,1.-side*11.),3.)*max(0.,n.x+.65)*intensity;
 color=mix(color,vec3(.295,.049,.046),blur*.14);
 float fog=clamp(1.-exp(-.103*max(0.,P.z-1.7)),.0,.84);
 color=mix(color,vec3(.029,.454,.492)+vec3(.09,.08,.02)*shafts,fog);
 float translucence=(setting.z+.09*smoothstep(3.5,9.,P.z))*(1.-.65*ink);
 pixel=vec4(color,1.-translucence);
}`);
const glaze=program(screen,`
in vec2 uv;
uniform float waking;
out vec4 pixel;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5);}
void main(){
 vec2 u=uv-.5;
 float oval=u.y*u.y*3.4+.67*u.x*u.x;
 float edges=.08*smoothstep(.28,1.,oval);
 float blink=smoothstep(.19,.54,abs(u.y)+.31*u.x*u.x);
 float shadow=max(edges,waking*(.125+.84*blink));
 float warm=exp(-10.*dot(uv-vec2(.69,.07),uv-vec2(.69,.07)))*.109;
 vec2 g=uv*vec2(95.,52.);
 vec2 k=floor(g);
 float glint=step(.979,hash(k))*exp(-length(fract(g)-vec2(hash(k+6.4),hash(k+4.4)))*16.);
 float a=warm+glint*.79;
 pixel=vec4((vec3(.009,.042,.061)*shadow+vec3(1.,.887,.57)*a)/(shadow+a+.0001),min(1.,shadow+a));
}`);
const sources=['hall-water.png','../eyes-03/arrival.png'];
async function texture(url){
 const pic=new Image();pic.src=url;await pic.decode();
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pic);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 for(const c of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,c,gl.CLAMP_TO_EDGE);
 gl.generateMipmap(gl.TEXTURE_2D);
 return [t,pic.naturalWidth,pic.naturalHeight];
}

// Regions in a 1080 × 1440 source. The slant follows the original hanging strip.
// The last two values define pigment separation, independent of the lighting.
const atlas=[
 [583,6,729,1420,-.016,.28,.62],
 [246,15,414,683,-.002,.26,.637],
 [465,3,526,701,-.002,.39,.74],
 [171,8,234,701,.009,.38,.73],
 [735,4,790,1282,-.002,.225,.47],
 [106,14,156,1302,-.001,.31,.64]
];
const {sin,cos,PI,hypot}=Math;
function norm(a){const m=hypot(...a);return a.map(x=>x/m)}
function diff(a,b){return a.map((x,k)=>x-b[k])}
function cross([a,b,c],[d,e,f]){return [b*f-c*e,c*d-a*f,a*e-b*d]}
// Each double-sided ribbon is a curved sheet of zero thickness.
// Parameters: depth, centre, screen width, hem height, drift, fold, phase,
// twist, inscription, offset in widths, exposure, light through fabric.
function mesh([depth,cx,w,hem,drift,sweep,phase,twist]){
 w*=depth<2.5?.71:(depth<7?.77:.84);
 drift*=.91;
 sweep*=.86;
 const W=depth*w*aspect;
 const curve=t=>[
  depth*aspect*(cx-.5+drift*(t-.45)+sweep*(sin(t*5.32+phase)+.13*sin(t*10.8+phase))),
  depth*(t-.5),
  depth*(1.+.054*sin(4.1*t+phase)+.032*sin(t*8.+phase*2.))
 ];
 const point=(u,t)=>{
  const edge=smoothstep1((t-hem+.19)/.19);
  t+=edge*w*((u-.5)*(.32*sin(phase*11.)+.15)+.072*cos(5.1*u+phase));
  const p=curve(t),axis=norm(diff(curve(t+.001),curve(t-.001)));
  const angle=twist+sin(t*4.9+phase)*.77+.12*sin(t*8.4+phase)+edge*.34;
  const base=[cos(angle),0.,sin(angle)];
  const side=norm(cross(axis,cross(base,axis)));
  const across=cross(side,axis);
  const fold=(.071*sin(u*3.2+t*3.2+phase)+.023*cos(u*7.4+phase+t*1.4)+.002*sin(21.*u+t))*W;
  return p.map((v,k)=>v+(u-.5)*W*side[k]+fold*across[k]);
 };
 const nx=20,ny=130,vertices=[],indices=[];
 let length=0,prev;
 for(let j=0;j<=ny;j++){
  const t=-.32+(hem+.32)*j/ny;
  const pos=curve(t);
  if(prev)length+=hypot(...diff(pos,prev));
  for(let i=0;i<=nx;i++){
   const u=i/nx,n=j*(nx+1)+i;
   const a=diff(point(u+.001,t),point(u-.001,t));
   const b=diff(point(u,t+.001),point(u,t-.001));
   vertices.push(...point(u,t),u,length/W,...norm(cross(b,a)));
   if(i&&j)indices.push(n-nx-2,n-1,n,n-nx-2,n,n-nx-1);
  }
  prev=pos;
 }
 return [new Float32Array(vertices),new Uint16Array(indices)];
}
function smoothstep1(x){const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t)}
const back=[
 [13,.03,.035,.71,.01,.011,0.,.11,4,0,.05,.1],
 [11,.15,.033,.63,-.035,.015,1.1,.63,2,-2,.2,.18],
 [10,.29,.035,.77,.042,.016,1.1,.12,0,-3,.1,.14],
 [11,.397,.023,.65,-.036,.014,5.2,.22,3,-9,.06,.15],
 [14,.432,.022,.485,-.032,.006,1.,.56,2,-6,-.12,.13],
 [10,.504,.032,.405,-.023,.014,3.,.17,4,-7,.05,.18],
 [12,.544,.022,.263,-.019,.01,2.1,.13,5,-4,.03,.14],
 [11,.733,.024,.524,.05,.01,1.1,.71,0,-6,.05,.1],
 [14,.774,.026,.61,.04,.016,1.9,.08,3,-7,.1,.17],
 [10,.884,.029,.68,.01,.018,4.7,.26,4,-8,-.11,.17],
 [13,.938,.024,.687,-.04,.014,1.8,.32,2,-8,.1,.06]
];
const pass=[
 ...back,
 [8,.062,.042,.77,-.03,.022,2.4,.52,3,-4,.02,.092],
 [6.7,.205,.039,.826,-.085,.028,1.43,.59,4,-6,.075,.138],
 [7,.35,.048,.68,-.024,.024,.05,.05,2,-4,.035,.19],
 [5,.426,.046,.543,-.057,.027,2.3,.26,0,-6.7,-.06,.09],
 [7.6,.787,.043,.728,-.023,.022,3.35,.32,5,-4,.14,.23],
 [6,.87,.053,.782,.109,.017,1.15,.11,1,-2.96,-.02,.19],
 [4.6,.99,.064,.829,-.13,.035,1.8,.5,3,-2,.08,.13],
 [3.55,.302,.075,.901,-.095,.051,1.46,.31,0,-5.83,.16,.09],
 [3.9,.738,.081,.824,-.143,.047,.57,-.38,2,-2.9,.09,.2],
 [2.3,.117,.089,1.3,-.21,.068,1.3,.28,1,-5.95,.03,.09],
 [1.95,.882,.127,1.38,-.23,.081,.2,.39,0,.23,-.05,.042],
 [1.12,.018,.136,1.39,.21,.119,2.55,-.26,3,-.58,-.21,.07],
 [1.34,1.032,.124,1.35,.13,.091,1.8,.5,4,-.93,-.17,.04]
];
const scenes=[
 [...back,
 [6.7,.11,.056,.852,-.06,.024,2.4,.28,2,-3,-.09,.1],
 [6.2,.23,.052,.79,-.113,.022,.91,.08,4,-2,.1,.23],
 [5.4,.302,.068,.78,-.112,.037,1.65,.26,5,-2,.19,.18],
 [6,.649,.048,.747,-.046,.027,1.2,.22,3,-5,.18,.22],
 [5.3,.72,.056,.863,.034,.017,3.7,-.14,1,-3.,0,.14],
 [4.2,.855,.075,.805,-.145,.047,1.15,.37,4,-1.84,.04,.11],
 [3.5,.508,.082,1.03,-.149,.054,1.76,.05,2,-1.63,.05,.14],
 [3.1,.312,.092,1.08,-.146,.039,1.14,.23,0,-2.9,.13,.11],
 [2.3,.117,.128,1.29,.11,.065,.55,.11,3,.12,-.11,.07],
 [1.84,.654,.141,1.27,-.18,.058,1.24,.51,0,.27,-.002,.088],
 [1.6,.856,.156,1.25,-.06,.06,2.32,-.33,1,-1.17,-.08,.08],
 [1.21,.196,.17,1.29,-.25,.11,2.88,-.16,3,-2.18,-.18,.072],
 [1.03,.015,.164,1.31,.2,.052,2.32,.32,4,-.36,-.2,.086],
 [.96,1.024,.172,1.44,-.24,.08,.25,.38,3,-.72,-.19,.034]],
 pass,
 [[6,.042,.046,.662,-.203,.025,1.41,.14,5,-5,.03,.096],
 [4.8,.949,.045,.54,.159,.035,3.71,-.25,2,-3,.21,.2],
 [3.45,.085,.065,.85,-.24,.078,1.38,.42,3,-1.7,.04,.18],
 [2.19,1.026,.09,.86,.174,.071,5.,.16,0,-2,.13,.08],
 [1.57,.046,.112,1.4,-.16,.134,2.06,.13,0,-1.6,.08,.095],
 [.95,-.071,.174,1.32,.34,.081,1.32,.29,1,-.37,-.17,.08]]
];
const buffers=[gl.createBuffer(),gl.createBuffer()];
let maps;
function draw(i){
 const isFirst=+(i===0);
 gl.disable(gl.DEPTH_TEST);
 gl.disable(gl.BLEND);
 gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(room);
 gl.uniform1f(gl.getUniformLocation(room,'waking'),isFirst);
 gl.bindTexture(gl.TEXTURE_2D,maps[+(i===2)][0]);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.useProgram(textile);gl.bindTexture(gl.TEXTURE_2D,maps[2][0]);
 gl.bindBuffer(gl.ARRAY_BUFFER,buffers[0]);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers[1]);
 for(const [idx,n,offset] of [[0,3,0],[1,2,12],[2,3,20]]){
  gl.enableVertexAttribArray(idx);gl.vertexAttribPointer(idx,n,gl.FLOAT,false,32,offset);
 }
 for(const strip of scenes[i].slice().sort((a,b)=>b[0]-a[0])){
  const [verts,tris]=mesh(strip),src=atlas[strip[8]];
  gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STREAM_DRAW);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,tris,gl.STREAM_DRAW);
  gl.uniform4fv(gl.getUniformLocation(textile,'crop'),src.slice(0,4));
  gl.uniform4f(gl.getUniformLocation(textile,'setting'),src[4],strip[9],strip[11],strip[6]);
  gl.uniform4f(gl.getUniformLocation(textile,'pigment'),src[5],src[6],strip[10],0);
  gl.drawElements(gl.TRIANGLES,tris.length,gl.UNSIGNED_SHORT,0);
 }
 gl.disable(gl.DEPTH_TEST);gl.useProgram(glaze);
 gl.uniform1f(gl.getUniformLocation(glaze,'waking'),isFirst);
 gl.drawArrays(gl.TRIANGLES,0,3);
 if(gl.getError()!==gl.NO_ERROR)throw Error('绘制出错');
 info.textContent=['睁眼','穿过飘带','看见小凳'][i]+'　·　按 1 至 3 选图';
}
document.querySelector('input').onchange=async event=>{
 const url=URL.createObjectURL(event.target.files[0]);
 try{
  maps=await Promise.all([...sources,url].map(texture));
  if(maps[2][1]!==1080||maps[2][2]!==1440)throw Error('请使用匹配的 1080 × 1440 实拍。');
  draw(1);window.study=draw;
 }catch(e){info.textContent=e.message;console.error(e.message)}
 finally{URL.revokeObjectURL(url)}
};
window.onkeydown=e=>{if(window.study&&/^[123]$/.test(e.key))draw(Number(e.key)-1)};
