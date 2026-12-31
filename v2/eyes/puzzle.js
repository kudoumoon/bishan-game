// World units are relative to Koukou. +z goes into the room, +y points up.
// A near half-frame and a far carving form one image from just one viewpoint.
window.makeEyePuzzle = function makeEyePuzzle(sound, reduced) {
  'use strict';
  const {abs,cos,sin,atan2,hypot,PI}=Math;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  const wrap=a=>atan2(sin(a),cos(a));
  const joints=[-2.86,2.86].map((x,i)=>{
    const near=5.8, far=10, stand=i?2.2:0;
    const ratio=(near-stand)/(far-stand);
    return {x,near,far,ratio,y:(1-ratio)*(i?1.23:0),radius:1.33};
  });
  const eye={x:0,y:0,z:0,yaw:0,pitch:0,lens:950};
  let level=0,time=0,phase='intro',clock=0,rotated=false,spin=0;
  let idle=0,bubble=12,motion=0,turn=0,follow=false,aligned=false;
  let ping=-8,reply=null,comment='',until=0,finishFrom=null,orientation=0;
  const fit=[0,0];
  const active=()=>joints[level];
  function direction(){
    const j=active();
    const dx=j.x-eye.x, dz=j.far-eye.z;
    const yaw=atan2(dx,dz),pitch=atan2(-eye.y,hypot(dx,dz));
    return {yaw,pitch,side:wrap(yaw-eye.yaw),up:pitch-eye.pitch};
  }
  // Project the two centres and radii onto the far plane, independently
  // of camera rotation. Turning in place cannot cheat the parallax puzzle.
  function read(){
    const j=active(), ratio=(j.near-eye.z)/(j.far-eye.z);
    const x=(j.x-eye.x)*(1-ratio)/ratio;
    const y=(j.y-eye.y*(1-ratio))/ratio;
    const scale=j.ratio/ratio-1;
    const dir=direction();
    const facing=abs(dir.side)<.57 && abs(dir.up)<.30;
    return {x,y,scale,...dir,facing,
      ok:facing && hypot(x,y)<.21 && abs(scale)<.078};
  }
  function awake(){ idle=0; bubble=11+Math.random()*4 }
  function start(){
    if(phase==='intro'){phase='hunt';clock=0}
  }
  function look(dx,dy){
    if(phase!=='hunt')return;
    eye.yaw=wrap(eye.yaw+dx);
    eye.pitch=clamp(eye.pitch+dy,-.87,.87);
    follow=false;turn=clamp(dx*13,-1,1);awake();
  }
  function focus(){
    if(phase!=='hunt')return;
    follow=true;awake();
    if(reduced){eye.yaw=0;eye.pitch=0;follow=false}
  }
  function say(msg,seconds=2.25){comment=msg;until=time+seconds}
  function clue(r=read()){
    if(!r.facing && (abs(eye.yaw)>.12||abs(eye.pitch)>.12))return '花纹在视野外，点右上角回正，或拖动画面找它';
    if(abs(r.x)>1.65)return r.x<0?'往左横游，找左边的半朵花':'往右横游，找右边的半朵花';
    if(!r.facing)return '花纹在视野下方，退后看看';
    if(abs(r.scale)>=.078) return r.scale<0?'近处的半朵花偏小，向梁头游近些':'近处的半朵花偏大，往后退一点';
    if(abs(r.y)>.16 && abs(r.y)>abs(r.x))return r.y>0?'两半花一高一低，向上游一点':'两半花一高一低，向下游一点';
    return r.x<0?'近处的半朵花偏左，往左横游':'近处的半朵花偏右，往右横游';
  }
  function hint(){
    if(phase==='fit')return level?'木榫入眼，小凳稳了。':'一边稳了。再看看另一边。';
    if(phase!=='hunt')return '';
    const r=read();
    if(spin>0)return '榫头正在转动…';
    if(r.ok)return level&&!rotated?'花合上了，横榫配竖眼。按 Q 转榫':'四瓣合花，按 E 叩合榫卯';
    if(!r.facing || level&&abs(r.x)>1.65)return clue(r);
    if(time<until)return comment;
    if(idle>5 || clock>16)return clue(r);
    return level?'看大小、辨高低。前后游动，升降合花':'横游，让近处与远处的半朵花合成一朵';
  }
  function rotate(){
    if(phase!=='hunt'||spin>0)return;
    awake();
    if(!level){ say('第一道榫的方向已经对了');return }
    rotated=!rotated;spin=.42;sound('turn');
  }
  function knock(){
    if(phase!=='hunt'||spin>0||time-ping<.52)return;
    awake();ping=time;
    const r=read();
    sound('ping');
    if(r.ok && (!level||rotated)){
      phase='fit';clock=0;reply=null;follow=false;
      sound('fit');return;
    }
    const open=r.facing && Math.abs(r.x)<.7;
    reply={at:time+.18,kind:open?'hollow':'solid',pan:clamp(sin(r.side),-.9,.9)};
    say(clue(r),3);
  }
  function step(dt,key=()=>false,dragging=false){
    time+=dt;clock+=dt;
    turn*=Math.exp(-dt*6);
    if(reply && time>=reply.at){sound(reply.kind,reply.pan);reply=null}
    if(phase==='fit'){
      motion=0;fit[level]=smooth(clock/1.14);
      if(clock>=1.46){
        clock=0;aligned=false;until=0;
        if(!level){
          level=1;phase='hunt';awake();
          if(!reduced)follow=true;
        }else{
          phase='reveal';finishFrom={...eye};sound('open');
        }
      }
    } else if(phase==='reveal'){
      const u=reduced?1:smooth(clock/2.5);
      for(const [k,v] of Object.entries({x:6.6,y:5.45,z:-1.5,yaw:-.47,pitch:-.389,lens:990})){
        eye[k]=finishFrom[k]+(v-finishFrom[k])*u;
      }
      if(clock>3.2)phase='done';
    } else if(phase==='hunt'){
      spin=Math.max(0,spin-dt);
      if(level)orientation=(rotated?1-smooth(spin/.42):smooth(spin/.42))*PI/2;
      const axis=(pos,neg)=>Number(!!key(pos))-Number(!!key(neg));
      const dx=axis('right','left'),dz=axis('forward','back'),dy=axis('rise','sink');
      const mx=axis('lookR','lookL'),my=axis('lookU','lookD');
      if(mx||my)look(mx*dt*1.5,my*dt*1.1);
      const moving=dx||dy||dz;
      if(moving||dragging)awake();
      else {
        const prev=idle; idle+=dt;
        if(prev<3&&idle>=3)sound('yawn');
        if(idle>bubble){sound('bubble');bubble+=9+Math.random()*5}
      }
      motion+=(Number(!!moving)-motion)*(1-Math.exp(-dt*8));
      if(follow){
        const f=1-Math.exp(-dt*5);
        eye.yaw*=1-f;eye.pitch*=1-f;
        if(abs(eye.yaw)+abs(eye.pitch)<.005){eye.yaw=eye.pitch=0;follow=false}
      }
      // When close to a match, ease movement down so a held key stays precise.
      const r=read();
      const speed=3.25*dt/Math.max(1,hypot(dx,dz));
      const x=(dx*cos(eye.yaw)+dz*sin(eye.yaw))*speed;
      const z=(dz*cos(eye.yaw)-dx*sin(eye.yaw))*speed;
      const advance=(value,delta,near)=>value+delta*(near ? .46 : 1);
      eye.x=clamp(advance(eye.x,x,abs(r.x)<.54),-5.3,5.3);
      eye.z=clamp(advance(eye.z,z,abs(r.scale)<.105),-2.4,3.55);
      eye.y=clamp(eye.y+dy*dt*(abs(r.y)<.5 ? .78 : 1.95),-1.45,2.45);
      const ok=read().ok;
      if(!aligned && ok){sound('align');until=0}
      aligned=ok;
    }
  }
  function state(){
    return {eye:{...eye},joints,fit:fit.slice(),level,time,clock,phase,motion,turn,idle,
      ping:time-ping,orientation,rotated,aligned,read:read(),hint:hint(),reduced};
  }
  return {step,state,look,focus,knock,rotate,start};
};
