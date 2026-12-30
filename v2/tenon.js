// 榫卯归位 · X runs along a rail, Y points up, Z goes into the hall.
// The camera and the painted geometry share one perspective projection.
window.makeTenon = function makeTenon(api) {
  'use strict';
  const clamp = (x,lo=0,hi=1) => Math.max(lo,Math.min(hi,x));
  const ease = t => (1-Math.cos(Math.PI*clamp(t)))/2;
  const {sin,cos,PI,abs} = Math;
  const targets = [3.2,-3.2], spacing = 8, tip = 4.65, stop = 3.23;
  let x = -3.2, z = .35, heading = 0, time = 0, level = 0, drive = 0;
  let locked = false, rotated = true, spin = 0, leap = 0, recoil = 0, clack = 0;
  let cam = 0, turn = .29, ending = 0, wrong = '', warned = 0, justAligned = false;
  let notch = 0, buffered = false, previousHint = '';
  const motes = [];
  const fg = '#fff2b8', gold = '#ffc368', dark = '#411f2b', rim = '#ffdc90';
  const tops = ['#bb542e','#e97338','#ffad54','#963126','#e8542a','#f9b568','#883329'];
  const sides = ['#622635','#98332d','#c84b29','#392132','#b55432','#cf7542','#372541'];
  const bare = ['#dea356','#fdd184','#ffdc96','#b9673d','#f0a54f','#fcdb8e','#a65638'];
  let seed;
  function rand() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  }
  function burst(cx,cz) {
    for (let i=0;i<23;i++) {
      const angle = i*2.4;
      motes.push([cx,cz,cos(angle)*2.3,sin(angle)*2.5,.3+i%6*.13,0]);
    }
  }
  function aligned() { return abs(x-targets[level]) < .61 }
  function hint() {
    const count = Math.min(2,level+(locked ? 1 : 0));
    let s;
    if (level===2) s = '两梁相合，花窗下响起了熟悉的脚步声';
    else if (drive>0 && !locked) s = '木榫入眼，听见了木头的回声';
    else if (locked) s = level ? '向前游，拾起梁尽头的四瓣花影' : '沿着亮起的榫梁，向前游到下一道横梁';
    else if (warned>0) s = wrong;
    else if (!aligned()) s = x<targets[level] ? '向右移梁，让榫头对准发光的榫眼' : '向左移梁，让榫头对准发光的榫眼';
    else if (z-level*spacing<2.68) s = '方向对了，向前游到木榫旁';
    else if (spin>0) s = '木榫正在转身…';
    else s = rotated ? '榫头对上了，叩一下合拢木梁' : '榫眼是竖的，先叩一下把榫头转正';
    if (previousHint!==s) { api.hint(s,count,2); previousHint=s }
  }
  function step(dt) {
    time += dt;
    recoil = Math.max(0,recoil-dt);
    clack = Math.max(0,clack-dt);
    warned -= dt;
    if (leap>0) leap = Math.max(0,leap-dt);
    if (spin>0) spin = spin<=dt+.00001 ? 0 : spin-dt;
    for (let i=motes.length-1;i>=0;i--) if ((motes[i][5]+=dt)>motes[i][4]) motes.splice(i,1);
    const dx = Number(!!api.held('right'))-Number(!!api.held('left'));
    const dz = Number(!!api.held('up'))-Number(!!api.held('down'));
    const k = 1-Math.exp(-6*dt);
    if (level===2) {
      ending += dt;
      const toward = Math.atan2(cos(heading),sin(heading));
      heading += toward*k;
      turn += (-.2-turn)*k;
      if (ending>=.85 && ending-dt<.85) api.win();
      hint();
      return;
    }
    const base = level*spacing, target = targets[level];
    if (api.hit('jump') && !leap) { leap=.84; api.fx('jump') }
    if (drive>0 && !locked) {
      drive = Math.min(1,drive+dt*1.52);
      z = base+stop+ease(drive)*(5.86-stop);
      if (drive===1) {
        locked = true;
        api.fx('right');
        burst(x,base+6.9);
      }
    } else if (locked) {
      z = Math.max(base+5.86,z+dz*5.4*dt);
      if (z>=base+spacing-.12) {
        z = base+spacing;
        ++level;
        drive=0; locked=false; rotated=false; justAligned=false; notch=0;
        if (level===2) { burst(x,z); api.fx('open') }
        else api.fx('land');
      }
    } else {
      const was = aligned();
      // A shallow detent at each slot keeps a held touch arrow from overshooting.
      if (notch!==dx) notch=0;
      if (dx && !notch) {
        const next = clamp(x+dx*5.4*dt,-4.4,4.4);
        if ((target-x)*dx>0 && (target-next)*dx<=0) { x=target; notch=dx }
        else x=next;
      }
      z = clamp(z+dz*5.4*dt,base,base+stop);
      if (aligned() && dx===0) x += (target-x)*(1-Math.exp(-18*dt));
      if (aligned() && !was) { warned=0; api.fx('land') }
      const ready = aligned() && z>=base+2.68;
      if (ready && !justAligned) { burst(target,base+6.83); warned=0 }
      justAligned = ready;
      const strike = api.hit('act');
      if (strike && spin>0) buffered=true;
      if ((strike || buffered) && !spin && !recoil) {
        buffered=false;
        clack=.35;
        if (!ready) {
          api.fx('wrong'); recoil=.36; warned=1.25;
          wrong = aligned() ? '再往前游一点，靠近梁头' : (x<target ? '木榫偏左了，向右移一点' : '木榫偏右了，向左移一点');
        } else if (!rotated) {
          spin=.4; rotated=true; x=target; api.fx('knock'); burst(x,base+5.2);
        } else {
          x=target; drive=.001; api.fx('knock');
        }
      }
    }
    const aim = dz ? (dz>0 ? -PI/2 : PI/2) : dx<0 ? -PI : dx>0 ? 0 : (x>0 ? -2.78 : -.36);
    heading += Math.atan2(sin(aim-heading),cos(aim-heading))*(1-Math.exp(-10*dt));
    cam += (Math.min(12.4,z*.63+3*ease((z-5)/4))-cam)*k;
    const side = 1-2*ease((z-6.25)/3.8);
    turn += ((side*(.23+.24*ease((z-base)/3)))-turn)*k;
    hint();
  }

  function draw(ctx) {
    const hop = sin(leap/.84*PI);
    const pitch=.596+hop*.14+.014*sin(time*.38), c=cos(pitch), s=sin(pitch);
    const ca=cos(turn), sa=sin(turn), focus=cam+3.35;
    const lens=1250, distance=13.95+hop*.95;
    function project(X,Y,Z) {
      const ahead = sa*X+ca*(Z-focus);
      const scale=lens/Math.max(.1,distance+ahead*c-Y*s);
      return [800+(ca*X-sa*(Z-focus))*scale,484-(s*ahead+c*Y)*scale,scale];
    }
    function polygon(col,points,stroke,width=1) {
      ctx.beginPath();
      ctx.moveTo(points[0][0],points[0][1]);
      for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
      if(col) { ctx.closePath(); ctx.fillStyle=col; ctx.fill() }
      if(stroke) {ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
    }
    // Unit-square mapping on a plane. The rough chisel marks stay on the
    // surface as the camera sweeps around it, including at the foreshortened end.
    function face(o,u,v) {
      return (a,b)=>project(o[0]+u[0]*a+v[0]*b,o[1]+u[1]*a+v[1]*b,o[2]+u[2]*a+v[2]*b);
    }
    function rect(p,x0,y0,x1,y1,col,stroke,width) {
      polygon(col,[p(x0,y0),p(x1,y0),p(x1,y1),p(x0,y1)],stroke,width);
    }
    function line(p,x0,y0,x1,y1,color,width=1) {
      polygon(null,[p(x0,y0),p(x1,y1)],color,width);
    }
    function wood(p,pal,id,n=54) {
      seed=id;
      rect(p,0,0,1,1,pal[0],dark,1.7);
      const a=p(0,0), b=p(0,1);
      const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(span<8 || Math.min(a[1],b[1],p(1,0)[1],p(1,1)[1])>1100) return;
      for(let i=0;i<n;i++) {
        const x=.8*rand(), y=.9*rand()+.035;
        const w=Math.min(1-x,.045+.36*rand()),h=.004+rand()*(i%3===0?.085:.032);
        const slope=(rand()-.5)*.049;
        const col=pal[1+(i%6)];
        polygon(col+'a6',[p(x,y),p(x+.035*w,y-h*.63),p(x+w*.84,y+slope-h),
          p(x+w,y+slope),p(x+w*.8,y+slope+.003),p(x+.28*w,y+h*.26)]);
      }
      for(let i=0;i<6;i++){
        const a=rand()*.82,b=rand()*.91;
        line(p,a,b,a+rand()*.15,b+.02,i%2 ? '#fff2b582' : '#42172894',1.2);
      }
      // Warm shafts of window light, with a broken edge on the old lacquer.
      const along=pal===tops && n>90;
      const high=pal===tops || pal===bare;
      for (let i=0;i<3;i++) {
        const m=.17+.24*i+.05*sin(id*i);
        const spread=.066+.018*sin(id);
        const skew=along?.076:.122;
        polygon(high?'#ffda6e36':'#f7863722',[
          p(m,0),p(m+spread,0),p(m+spread+skew,1),p(m+skew*.9,1),p(m+.046,.46)]);
        line(p,m,.007,m+spread,.007,high?'#ffedb9':'#faac56',3.4);
        for(let j=0;j<6;j++){
          const a=rand()*.83+.05,b=m+a*skew;
          polygon(high?'#ffdf8970':'#e2894866',[
            p(b+.013,a),p(b+spread*.9,a-.03),p(b+spread,a-.004),p(b,a+.032)]);
        }
      }
      for(let i=0;i<26;i++) {
        const xx=rand()*.943, yy=i%2?.013:.988;
        polygon(i%3===0?'#ffcb7866':'#70263277',[p(xx,yy),p(xx+.012,yy+(i%2?1:-1)*rand()*.05),p(xx+rand()*.054,yy)]);
      }
      line(p,.005,.014,.995,.014,pal[2],2.3);
      line(p,.02,.982,.99,.982,pal[3],2.8);
    }
    function blossom(p,x,y,w,h) {
      const q=(a,b)=>p(x+a*w,y+b*h);
      polyDisk(q,.015,.10,1.01,.99,'#39182bb3');
      for(let j=0;j<2;j++){
        for(let i=0;i<7;i++){
          const a=i*PI*2/7+j*.41;
          const pt=(r,t)=>q((1-j*.36)*r*cos(a+t),(1-j*.36)*r*sin(a+t));
          polygon(j ? '#dc6032' : '#ad402c',[q(0,.09),pt(.58,-.49),pt(.93,-.33),
            pt(1,0),pt(.93,.37),pt(.43,.51)],'#552333',1.4);
          polygon(null,[pt(.62,-.44),pt(.91,-.31),pt(.96,.01),pt(.9,.25)],'#ffb25c',2);
          polygon('#fda95d9a',[q(0,0),pt(.64,-.06),pt(.33,.21)]);
        }
      }
      polyDisk(q,0,0,.22,.22,'#f29f43');
      polyDisk(q,-.05,-.03,.12,.13,fg);
    }
    function polyDisk(p,cx,cy,w,h,col) {
      const arc=[];
      for(let i=0;i<14;i++) arc.push(p(cx+cos(i*PI/7)*w,cy+sin(i*PI/7)*h));
      polygon(col,arc);
    }
    // Echo the quatrefoil on the fish's side, apart from the peony carvings.
    function flowerMark(p,x,y,w,h,light) {
      const q=(a,b)=>p(x+a*w,y+b*h);
      const points=[];
      for(let j=0;j<4;j++){
        const c=cos(j*PI/2),s=sin(j*PI/2);
        for(let i=0;i<10;i++) {
          const t=PI*i/10-PI/2;
          const a=.5+.5*cos(t),b=.5*sin(t);
          points.push(q(c*a-s*b,s*a+c*b));
        }
      }
      polygon(light ? '#fff1c9' : '#7b3233',points,'#512239',5);
      polygon(null,[...points,points[0]],light ? '#ce823a' : '#ffe39c',2);
      for (let i=0;i<4;i++) {
        const c=cos(i*PI/2), s=sin(i*PI/2);
        polygon(light?'#395887':rim,[q(0,0),q(.36*c-.14*s,.36*s+.14*c),q(.75*c,.75*s),q(.36*c+.14*s,.36*s-.14*c)]);
      }
    }
    function vine(q) {
      // Paired leaves beside the two flowers carved into each crosspiece.
      for(const [o,hue] of [[.11,'#401f30'],[0,'#cc6331']]) {
        polygon(hue,[q(0,o),q(.12,-.12+o),q(.4,-.4+o),q(.83,-.53+o),q(.95,-.65+o),
          q(.84,-.27+o),q(.61,-.12+o),q(.32,-.13+o),q(.06,.04+o)]);
        polygon(hue,[q(.11,o),q(.37,.09+o),q(.56,.42+o),q(.76,.49+o),
          q(.49,.55+o),q(.31,.41+o),q(.19,.14+o)]);
      }
      polygon(null,[q(.07,-.04),q(.45,-.39),q(.86,-.52)],'#ffbd66',2);
      polygon(null,[q(.2,.07),q(.47,.33),q(.62,.37)],'#f6984d',1.8);
    }
    function clampBand(p,u,w) {
      rect(p,u-w,0,u+w,1,'#6b3434',dark,1.3);
      rect(p,u-w*.8,0,u+w*.8,.95,'#ba6638');
      rect(p,u-w*.56,0,u+w*.41,.95,'#e09443');
      rect(p,u-w*.54,.02,u+w*.41,.24,'#ffcd74');
      line(p,u-w,0,u-w,1,rim,2);
      line(p,u-w*.1,0,u-w*.11,1,'#622330',1);
    }
    function pool(a,w,col) {
      const glow=ctx.createRadialGradient(a[0],a[1],0,a[0],a[1],w);
      glow.addColorStop(0,col);glow.addColorStop(1,'rgba(255,167,45,0)');
      ctx.fillStyle=glow;ctx.fillRect(a[0]-w,a[1]-w,w*2,w*2);
    }
    function rail(i) {
      const f=spacing*i-1.1, width=12.65;
      const top=face([-width/2,0,f],[width,0,0],[0,0,2.2]);
      const front=face([-width/2,0,f],[width,0,0],[0,-1.69,0]);
      // Suspension ties descend from the exhibition rafters.
      if (i>level) {
        for(const end of [-5.78,5.78]) {
          const rope=face([end,0,f+1.23],[.064,0,0],[0,1,0]);
          line(rope,0,0,0,10,'#3e2430ad',5);
          line(rope,0,0,0,10,'#f6ac6788',1.3);
          for(let j=1;j<6;j++)line(rope,-1.1,j*.056,1.2,j*.056-.018,'#d28742',3.2);
        }
      }
      // Curved corbels with several inset layers and peony rosettes.
      for(const u of [.115,.885]){
        const q=(a,b)=>front(u+.084*a,.94+b*.57);
        for(const [dy,col] of [[.18,dark],[.11,'#b14e28'],[.03,'#693034']]){
          const contour=[[-1,0],[1,0],[.92,.42],[.79,.55],[.63,.54],[.47,.76],[.48,1.01],[.19,1.18],[0,1.5],[-.23,1.17],[-.55,.97],[-.5,.76],[-.72,.53],[-.96,.41]];
          polygon(col,contour.map(([a,b])=>q(a,b+dy)),dark,2);
        }
        blossom(q,0,.56,.5,.52);
      }
      wood(front,sides,200+i*43,92);
      rect(front,0,.03,1,.105,'#be5325');
      rect(front,0,.91,1,.96,'#ce6930');
      rect(front,0,.82,1,.91,'#441f30a0');
      for(const u of [.042,.958]) clampBand(front,u,.015);
      for(const u of [.12,.88]) {
        blossom(front,u,.49,.044,.34);
        vine((a,b)=>front(u+(u>.5?-1:1)*(.035+.054*a),.49+.44*b));
      }
      for(const u of [.355,.645]){
        const q=(a,b)=>front(u+a*.06,.49+.34*b);
        polygon('#542034',[q(-1,0),q(0,-.96),q(1,0),q(0,.96)],'#dc6a3c',2);
        polygon('#bd542e',[q(-.66,0),q(0,-.64),q(.66,0),q(0,.64)],'#e59853',1.5);
      }
      wood(top,tops,42+i*53,115);
      for(const v of [.22,.8]) {
        rect(top,0,v,1,v+.055,'#672c2b');
        line(top,0,v,1,v,'#ffbf66',2);
      }
      for(const u of [.042,.958])clampBand(top,u,.015);
      line(top,0,.995,1,.995,fg,3.3);
      // Cool air perspective gently separates the distant rail from our path.
      if(i>level+1) {
        const tint='#5a6c9d59';
        rect(front,0,0,1,1,tint); rect(top,0,0,1,1,tint);
      }
      if(i===0)return;
      const target=targets[i-1];
      const socket=face([target,-.82,f],[1,0,0],[0,-1,0]);
      const w=i===1?.765:.48,h=i===1?.44:.67;
      const active = (i===level+1 && drive===0);
      rect(socket,-w-.14,-h-.12,w+.14,h+.12,'#df8d43','#603032',3);
      rect(socket,-w,-h,w,h,'#451d27',active&&aligned() ? fg : '#a35135',2.7);
      rect(socket,-w*.84,-h,w*.98,.73*h,'#231926');
      line(socket,-w,h,w,h,active ? fg : gold,2.4);
      if(active) {
        const a=project(target,.56+sin(time*3)*.08,f);
        pool(a,43,'#fff1a9d6');
        const q=(x,y)=>[a[0]+x,a[1]+y];
        polygon(fg,[q(-16,-1),q(0,8),q(16,-1),q(0,18)],'#af5026',2);
        if(aligned()) pool(socket(0,0),92,'#ffbd4160');
      }
    }
    function bridge(i,cx,amount) {
      const base=i*spacing;
      const end=base+tip+2.25*amount+(i===level?.18*sin(recoil*17):0);
      const near=base+1.09, len=end-near;
      const cameraX=-distance*c*sa;
      const side=cameraX<cx ? -1 : 1;
      const outer=face([cx+1.18*side,.03,near],[0,0,len],[0,-1.6,0]);
      const top=face([cx-1.18,.03,near],[0,0,len],[2.36,0,0]);
      if (amount<1) {
        // The second tenon must turn by one quarter around its long axis.
        const angle=i===0 || !rotated ? 0 : PI/2*ease(1-spin/.4);
        const pin=(a,b,t)=>project(cx+cos(angle)*a-sin(angle)*b,-.8+sin(angle)*a+cos(angle)*b,end+t*1.31);
        const points=[[-.64,-.35],[.64,-.35],[.64,.35],[-.64,.35]];
        const reach=Math.min(1,(6.9+base-end)/1.31);
        const corners=points.map(([a,b])=>(u)=>pin(a,b,u*reach));
        const visible=[];
        for(let j=0;j<4;j++){
          const a=points[j], b=points[(j+1)%4];
          const p=(u,v)=>pin(a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v,u*reach);
          visible.push([p,p(.5,.5)[2]]);
        }
        for(const [p] of visible.sort((a,b)=>a[1]-b[1])) wood(p,bare,93,13);
        polygon(null,[...corners.map(p=>p(1)),corners[0](1)],rim,1.6);
      }
      const seeSide=abs(cameraX-cx)>1.18;
      if(seeSide) wood(outer,sides,170+i,46);
      wood(top,tops,192+i,72);
      for (const u of [.065,.92]) {
        if(seeSide) clampBand(outer,u,.026);
        clampBand(top,u,.026);
      }
      for(const v of [.065,.935]) {
        line(top,.1,v,.89,v,dark,4);
        line(top,.1,v,.89,v,amount ? fg : gold,2);
      }
      flowerMark(top,.53,.5,Math.min(.2,.68/len),.29,false);
      line(top,1,0,1,1,fg,3);
      if(i===level) {
        const ready = aligned() && z-base>=2.68;
        if(ready && !amount)pool(top(.97,.5),90,'#ffed928e');
        const direction = aligned() || amount ? 0 : x<targets[i] ? 1 : -1;
        for(let j=0;j<2;j++){
          const u=direction?.46:.73+j*.09, v=direction ? .5+direction*(.22+j*.1) : .5;
          const triangle= direction ? [top(u-.07,v),top(u,v+direction*.07),top(u+.07,v)] :
            [top(u,v-.12),top(u+.055,v),top(u,v+.12)];
          polygon(null,triangle,dark,7);
          polygon(null,triangle,fg,4);
        }
      }
    }
    ctx.save();
    ctx.lineJoin='round';ctx.lineCap='round';
    for (let i=2;i>=0;i--) {
      if (i<2 && i<=level) bridge(i,i<level ? targets[i] : x,i<level ? 1 : ease(drive));
      rail(i);
    }
    if(level>=1 && ending<.6) {
      const a=project(targets[1],1.24+.12*sin(time*2),16);
      const sc=a[2]*.64*(1-ease(ending/.6));
      pool(a,sc*2.4,'#fff6bbdd');
      flowerMark((u,v)=>[a[0]+u*sc,a[1]+v*sc],0,0,1,1,true);
    }
    for (const [x0,z0,vx,vz,life,t] of motes) {
      const a=project(x0+vx*t, .25+3.8*t-3*t*t,z0+vz*t);
      ctx.globalAlpha=1-t/life;
      ctx.fillStyle=fg;ctx.fillRect(a[0],a[1],6,4);
    }
    ctx.globalAlpha=1;
    const shadow=project(x,.1,z);
    ctx.fillStyle='#54202a88';
    ctx.beginPath();ctx.ellipse(shadow[0],shadow[1],.64*shadow[2],.2*shadow[2],-turn*.54,0,PI*2);ctx.fill();
    const a=project(x,.94+.068*sin(time*4)+hop*.96+.4*ease(ending),z);
    if (clack) pool(a,102,'#fff4b6ab');
    api.fish(ctx,a[0],a[1],a[2]*1.85,1,0,heading+PI*sin(clack/.35*PI));
    ctx.restore();
  }
  hint();
  return {step,draw,debug:()=>({x,z,level,locked,rotated,drive,spin,heading,cam,ending})};
};
