(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const world=$('world'),c=world.getContext('2d'),W=1600,H=900;
  const {sin,cos,PI,max,min}=Math, clamp=n=>min(1,max(0,n));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sound=window.createJoinerySound();
  const timber=window.createTimber();
  const keys=new Map();
  const art={};
  let puzzle,mode='loading',paused=false,muted=false,drag=null,ink=null,elapsed=0;
  const dust=Array.from({length:84},(_,i)=>[i*13.87%21-10,(i*7.18)%12-6,5+i*37%17]);
  function resetInput(){
    keys.clear();drag=null;
    document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'));
  }
  function display(next){
    mode=next;
    resetInput();
    $('loading').hidden=next!=='loading';
    $('top').hidden=!['intro','play'].includes(next);
    $('intro').hidden=next!=='intro';
    $('guide').hidden=next!=='play';
    $('skip').hidden=next!=='ink';
    $('end').hidden=next!=='end';
    $('center').hidden=next!=='play';
    document.activeElement?.blur();
  }
  function start(){
    if(mode!=='intro')return;
    puzzle.start();display('play');
  }
  function reset(){
    sound.stop();ink=null;
    puzzle=window.makeEyePuzzle((...args)=>sound.play(...args),reduced);
    display('intro');
  }
  function pause(on){
    if(!['intro','play'].includes(mode))return;
    paused=on;resetInput();$('menu').hidden=!on;
    for(const el of $('play').children)if(el!==$('menu'))el.inert=on;
    if(on){sound.stop();$('resume').focus()}
    else document.activeElement?.blur();
  }
  function replay(){
    elapsed=0;display('ink');ink.paint(c,0);
  }
  function end(){
    display('end');c.drawImage(art.river,0,0,W,H);
  }
  function act(key){
    sound.wake();
    if(key==='Escape'){
      if(mode==='ink')end();else pause(!paused);
      return;
    }
    if(paused)return;
    if(mode==='ink'){if(key==='knock'||key==='rise')end();return}
    if(mode==='end'){if(key==='knock'||key==='again')reset();return}
    if(mode==='intro'){start();return}
    if(mode!=='play')return;
    if(key==='rotate')puzzle.rotate();
    if(key==='knock')puzzle.knock();
    if(key==='reset')puzzle.focus();
    if(key==='again')reset();
  }
  $('audio').onclick=()=>{
    muted=!muted;sound.mute(muted);if(!muted)sound.wake();
    $('audio').classList.toggle('quiet',muted);
    $('audio').setAttribute('aria-label',muted?'开启音效':'关闭音效');
    $('audio').blur();
  };
  $('pause').onclick=()=>pause(true);
  $('resume').onclick=()=>pause(false);
  $('restart').onclick=()=>{pause(false);reset()};
  $('begin').onclick=start;$('again').onclick=reset;$('center').onclick=()=>act('reset');
  // A browser can suppress the synthetic click immediately after a touch drag.
  // Refocusing is idempotent, so handle the touch directly as well.
  $('center').onpointerdown=e=>{
    if(e.pointerType==='touch'){e.preventDefault();act('reset')}
  };
  $('skip').onclick=end;$('review').onclick=replay;
  document.addEventListener('pointerdown',()=>sound.wake(),true);
  const map={KeyA:'left',KeyD:'right',KeyW:'forward',KeyS:'back',ShiftLeft:'sink',ShiftRight:'sink',
    ArrowRight:'lookR',ArrowLeft:'lookL',ArrowUp:'lookU',ArrowDown:'lookD',Space:'rise',KeyE:'knock',
    KeyQ:'rotate',KeyC:'reset',Enter:'knock',Escape:'Escape',KeyR:'again'};
  window.addEventListener('keydown',e=>{
    const key=map[e.code];
    if(!key||e.ctrlKey||e.metaKey||e.altKey||mode==='loading')return;
    if(paused&&key!=='Escape')return;
    if(e.target.tagName==='BUTTON' && e.target.matches(':focus-visible') && ['Space','Enter'].includes(e.code))return;
    e.preventDefault();if(e.repeat)return;
    const before=mode;
    act(key);
    if(!paused&&mode==='play'&&key!=='Escape'&&!(before==='intro'&&key==='rise'))keys.set(e.code,key);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{resetInput();if(mode==='play')pause(true)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause(true)});
  for(const b of $('touch').querySelectorAll('button')){
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);
      const key=b.dataset.key;act(key);keys.set(e.pointerId,key);b.classList.add('pressed');
    };
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
      keys.delete(e.pointerId);b.classList.remove('pressed');
    };
  }
  world.onpointerdown=e=>{
    if(paused||mode!=='play'||e.button!==0||drag)return;
    world.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  world.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    const k=5.1/world.clientWidth;
    puzzle.look((e.clientX-drag.x)*k,(drag.y-e.clientY)*k*.71);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  world.onpointerup=world.onlostpointercapture=world.onpointercancel=e=>{
    if(drag?.id===e.pointerId)drag=null;
  };

  function camera(e){
    const right=[cos(e.yaw),0,-sin(e.yaw)];
    const forward=[sin(e.yaw)*cos(e.pitch),sin(e.pitch),cos(e.yaw)*cos(e.pitch)];
    const up=[-sin(e.yaw)*sin(e.pitch),cos(e.pitch),-cos(e.yaw)*sin(e.pitch)];
    function project(x,y,z){
      const dot=v=>v[0]*(x-e.x)+v[1]*(y-e.y)+v[2]*(z-e.z);
      const depth=dot(forward),scale=e.lens/max(.01,depth);
      return {x:800+dot(right)*scale,y:450-dot(up)*scale,z:depth,scale};
    }
    return {right,forward,up,project};
  }
  function backdrop(e){
    // The existing illustrated hall forms a distant cylindrical backdrop.
    const w=2130,offset=800-w*.5-e.yaw*w*2/PI-e.x*8;
    const y=-144+sin(e.pitch)*533+e.y*7;
    c.fillStyle='#3a5c72';c.fillRect(0,0,W,H);
    for(let i=-3;i<=3;i++){
      const x=Math.floor(offset+i*w);
      if(x>W||x+w<0)continue;
      c.save();c.translate(x+(i%2?w:0),y);
      if(i%2)c.scale(-1,1);
      c.drawImage(art.hall,0,0,w+1,1198);
      // Extend the high rafters / fog beyond the painted view.
      if(y>0){c.save();c.scale(1,-1);c.drawImage(art.hall,0,0,w+1,1198);c.restore()}
      if(y+1198<H){c.translate(0,2396);c.scale(1,-1);c.drawImage(art.hall,0,0,w+1,1198)}
      c.restore();
    }
  }
  function glow(p,r,opacity){
    if(p.z<=0||opacity<=0)return;
    const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
    g.addColorStop(0,'#fff3ac');g.addColorStop(.48,'#ffbf4c77');g.addColorStop(1,'#ff952300');
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=opacity;c.fillStyle=g;
    c.fillRect(p.x-r,p.y-r,r*2,r*2);c.restore();
  }
  function wave(p,r,alpha,ink='#fff3b9'){
    if(p.z<=0||alpha<=0)return;
    c.save();c.globalAlpha=alpha;c.beginPath();c.strokeStyle=ink;c.lineWidth=2.5;
    c.arc(p.x,p.y,r,0,2*PI);c.stroke();c.restore();
  }
  function decorate(s,cam){
    const j=s.joints[s.level],r=s.read;
    const a=cam.project(j.x,j.y,j.near),b=cam.project(j.x,0,j.far);
    const active=s.phase==='hunt'||s.phase==='intro';
    const t=s.reduced?0:s.time;
    if(active){
      const echo=clamp((s.ping-.2)/1.24);
      const weight=.13+.04*cos(3*t);
      glow(a,a.scale*j.ratio*1.55,weight);
      glow(b,b.scale*1.7,r.ok?.56:weight);
      if(s.ping<1.45&&!s.reduced){
        wave(a,(.4+echo*1.35)*j.ratio*a.scale,1-echo);
        wave(b,(.5+echo*1.36)*b.scale,1-echo);
        glow(b,b.scale*2.1,.5*sin(PI*echo));
      }
      if(a.z>.2&&b.z>.2){
        // Tracer dust joins the two centres. A sustained halo also works muted.
        if(!r.ok){
          for(let i=0;i<13;i++){
            const p=((i+t*3)%13)/13;
            c.fillStyle='#ffeca4';c.globalAlpha=(s.ping<1.5?.9:.54)*sin(PI*p);
            c.beginPath();c.arc(a.x+(b.x-a.x)*p,a.y+(b.y-a.y)*p,1.5+1.4*p,0,2*PI);c.fill();
          }
          c.globalAlpha=1;
        }else{
          wave(b,b.scale*(1.45+.042*sin(t*3)),.84);
          wave(b,b.scale*1.51,.38);
        }
      }
      if(!r.facing){
        const angle=Math.atan2(-r.up,r.side);
        c.save();c.translate(800+590*cos(angle),450+235*sin(angle));c.rotate(angle);
        c.fillStyle='#ffedb2';c.strokeStyle='#8a411e';c.lineWidth=2;
        c.beginPath();c.moveTo(18,0);c.lineTo(-13,-12);c.lineTo(-6,0);c.lineTo(-13,12);c.closePath();c.fill();c.stroke();c.restore();
      }
    }
    if(s.phase==='fit'&&s.clock<1.46){
      const t=s.clock/1.46;
      glow(b,b.scale*(2.4+t),.75*sin(t*PI));
      if(!s.reduced){
        wave(b,b.scale*(1+t*1.3),1-t);
        for(let i=0;i<42;i++){
          const angle=i*2.4,radius=b.scale*(.6+t*(1.5+(i%5)*.35));
          c.fillStyle='#fff2ab';c.globalAlpha=sin(PI*t);
          c.beginPath();c.arc(b.x+radius*cos(angle),b.y+radius*sin(angle)+t*t*43,1+i%4,0,PI*2);c.fill();
        }
      }
    }
    c.globalAlpha=1;
    for(const [x,y,z] of dust){
      const p=cam.project(x+.08*sin(t+y),((y+6+t*.13)%12)-6,z);
      if(p.z<.5||p.x<0||p.x>W||p.y<0||p.y>H)continue;
      c.globalAlpha=.42+.25*cos(x+t);c.fillStyle='#fff5bf';
      c.beginPath();c.arc(p.x,p.y,min(3,p.scale*.013),0,PI*2);c.fill();
    }
    c.globalAlpha=1;
    const edge=c.createRadialGradient(800,429,265,800,429,965);
    edge.addColorStop(0,'#0b172900');edge.addColorStop(1,'#0d193458');c.fillStyle=edge;c.fillRect(0,0,W,H);
    window.drawKoukouFins(c,{time:s.time,motion:s.motion,turn:s.turn,reduced:s.reduced,
      knock:sin(PI*clamp(s.ping/.48)),echo:sin(PI*clamp(s.ping/1.33)),ink:0});
  }
  function draw(s){
    const cam=camera(s.eye);
    backdrop(s.eye);timber(c,s,cam);decorate(s,cam);
    const count=s.fit.filter(n=>n===1).length+' / 2';
    if($('count').textContent!==count)$('count').textContent=count;
    const hint=matchMedia('(pointer:coarse),(max-width:800px)').matches
      ? s.hint.replace('按 E ','点「叩」').replace('按 Q 转榫','点「转」转榫').replace('点「叩」叩合榫卯','点「叩」合榫')
      : s.hint;
    if($('hint').textContent!==hint)$('hint').textContent=hint;
    $('rotate').disabled=!s.level;
    $('guide').hidden=mode!=='play'||s.phase==='reveal'||s.phase==='done';
    if(s.phase==='done'){
      const p=cam.project(s.joints[1].x,0,10);
      ink=window.createInkPrint(world,art.river,p,ctx=>window.drawKoukouFins(ctx,{time:s.time,ink:1,reduced:s.reduced}));
      if(reduced)end();else replay();
    }
  }
  let last=null;
  function frame(now){
    const dt=last==null?0:clamp((now-last)/90)*.09;
    last=now;
    if(!paused){
      if(mode==='ink'){
        elapsed+=dt;
        if(elapsed>=ink.duration)end();else ink.paint(c,elapsed);
      }else if(mode==='intro'||mode==='play'){
        const pressed=new Set(keys.values());
        const n=max(1,Math.ceil(dt/.025));
        for(let i=0;i<n;i++)puzzle.step(dt/n,k=>pressed.has(k),!!drag);
        draw(puzzle.state());
      }
    }
    requestAnimationFrame(frame);
  }
  window.eyeSnapshot=()=>({mode,muted,paused,...puzzle?.state()});
  Promise.all(['hall','river'].map(key=>{
    const img=art[key]=new Image();
    img.src='v2/art/'+key+'.webp';
    return img.decode();
  })).then(()=>{reset();requestAnimationFrame(frame)}).catch(()=>{
    $('loading').textContent='展厅图片未能打开，请先完整解压试玩包。';
  });
})();
