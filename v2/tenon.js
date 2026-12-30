// 榫卯归位 · X runs along a rail, Y points up, Z goes into the hall.
// The camera and the painted geometry share one perspective projection.
window.makeTenon = function makeTenon(api) {
  'use strict';
  const clamp = (x,lo=0,hi=1) => Math.max(lo,Math.min(hi,x));
  const ease = t => (1-Math.cos(Math.PI*clamp(t)))/2;
  const {sin,cos,PI,abs} = Math;
  const targets = [3.2,-3.2], decoy = 1.35, spacing = 8, tip = 4.65, stop = 3.23;
  let x = -3.2, z = .35, heading = 0, time = 0, level = 0, drive = 0;
  let locked = false, rotated = true, spin = 0, leap = 0, recoil = 0, clack = 0;
  let cam = 0, turn = .29, pitch = .596, manual = false, drag = null;
  let ending = 0, wrong = '', warned = 0, justAligned = false;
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
  function atDiamond() { return level===1 && abs(x-decoy)<.61 }
  // Orbit the geometry, never the controls. Capture the starting view so
  // fractional movement and skipped pointer samples give the same result.
  function orbit(dt) {
    const p = api.pointer;
    const reset=api.hit('resetView');
    if (reset) { manual=false;drag=null }
    if (!p) drag=null;
    else {
      if (!drag || p.id!==drag.id || p.startX!==drag.startX || p.startY!==drag.startY) {
        drag={id:p.id,startX:p.startX,startY:p.startY,x:p.startX??p.x,y:p.startY??p.y,turn,pitch,reset};
      }
      const dx=p.x-drag.x, dy=p.y-drag.y;
      if (!drag.reset && (drag.moved || abs(dx)+abs(dy)>2)) {
        manual=drag.moved=true;
        turn=drag.turn+dx*PI/600;
        pitch=clamp(drag.pitch+dy*.0027,.315,1.22);
      }
    }
    if (manual) return;
    const side=1-2*ease((z-6.25)/3.8);
    const aim=level===2 ? -.2 : side*(.23+.24*ease((z-level*spacing)/3));
    const k=1-Math.exp(-7*dt);
    turn+=Math.atan2(sin(aim-turn),cos(aim-turn))*k;
    turn=Math.atan2(sin(turn),cos(turn));
    pitch+=(.596-pitch)*k;
  }
  function hint() {
    const count = Math.min(2,level+(locked ? 1 : 0));
    let s;
    if (level===2) s = '两梁相合，花窗下响起了熟悉的脚步声';
    else if (drive>0 && !locked) s = '木榫入眼，听见了木头的回声';
    else if (locked) s = level ? '向前游，拾起梁尽头的四瓣花影' : '沿着亮起的榫梁，向前游到下一道横梁';
    else if (warned>0) s = wrong;
    else if (level===1 && !aligned()) s = '两处榫眼，哪一处和梁上的花纹相同？';
    else if (!aligned()) s = x<targets[level] ? '按 → 移梁，对准发光的榫眼' : '按 ← 移梁，对准发光的榫眼';
    else if (z-level*spacing<2.68) s = '对准了，按 ↑ 游到木榫旁';
    else if (spin>0) s = '木榫正在转身…';
    else s = rotated ? '榫头对上了，叩一下合拢木梁' : '榫眼是竖的，先叩一下把榫头转正';
    if (previousHint!==s) { api.hint(s,count,2); previousHint=s }
  }
  function step(dt) {
    time += dt;
    orbit(dt);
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
      const toward = Math.atan2(cos(heading-turn),sin(heading-turn));
      heading += toward*k;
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
      if (!dx && (aligned() || atDiamond())) x += ((atDiamond()?decoy:target)-x)*(1-Math.exp(-18*dt));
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
          if (atDiamond()) {
            wrong='菱纹和梁头的四瓣花不同，再找找。';warned=2;
          } else if (aligned()) wrong='再按 ↑ 游近些，靠近梁头';
          else if (level===1) wrong='认准四瓣花纹，沿着横梁移过去。';
          else wrong=x<target ? '木榫偏左了，按 → 移一点' : '木榫偏右了，按 ← 移一点';
        } else if (!rotated) {
          spin=.4; rotated=true; x=target; api.fx('knock'); burst(x,base+5.2);
        } else {
          x=target; drive=.001; api.fx('knock');
        }
      }
    }
    const aim = dz ? (dz>0 ? -PI/2 : PI/2) : dx<0 ? -PI : dx>0 ? 0 : (x>0 ? -3.25 : .11);
    heading += Math.atan2(sin(aim-heading),cos(aim-heading))*(1-Math.exp(-10*dt));
    cam += (Math.min(12.4,z*.63+3*ease((z-5)/4))-cam)*k;
    hint();
  }

  function draw(ctx) {
    const hop = sin(leap/.84*PI);
    const angle=manual ? pitch : pitch+hop*.11+.01*sin(time*.38);
    const c=cos(angle), s=sin(angle);
    const ca=cos(turn), sa=sin(turn), focus=cam+3.35;
    const lens=1250;
    // Solve the perspective bounds at the character, pin and marker, leaving
    // room for the HUD even when looking back from behind the far crosspiece.
    let distance=13.95+hop*.95;
    function fit(X,Y,Z) {
      const ahead=sa*X+ca*(Z-focus);
      const h=abs(ca*X-sa*(Z-focus))/670, v=abs(s*ahead+c*Y)/275;
      distance=Math.max(distance,lens*Math.max(h,v)-ahead*c+Y*s);
    }
    const overRail=1.91*ease((.17-ca)/.8);
    function frameSockets(i) {
      const f=(i+1)*spacing-1.1;
      fit(targets[i],1.35,f+overRail);fit(targets[i],-.8,f);
      if (i===1) { fit(decoy,1.35,f+overRail);fit(decoy,-.8,f) }
    }
    fit(x,1+hop,z);
    if (level<2) {
      const base=distance;
      frameSockets(level);
      distance+= (base-distance)*ease(drive);
      if(level===0 && locked) {
        frameSockets(1);
        distance=base+(distance-base)*ease((z-5.86)/1.94);
      }
    }
    const cameraX=-distance*c*sa, cameraZ=focus-distance*c*ca;
    function project(X,Y,Z) {
      const ahead = sa*X+ca*(Z-focus);
      const scale=lens/Math.max(.1,distance+ahead*c-Y*s);
      return [800+(ca*X-sa*(Z-focus))*scale,456-(s*ahead+c*Y)*scale,scale];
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
    function pendant(X,Z) {
      const swing=.15*sin(time*1.75+X+Z)+.055*sin(time*2.9-X);
      const p=(u,v)=>project(X+u+v*swing,-2.77-v,Z+.11*sin(time*1.8)*v);
      line(p,0,0,0,.56,dark,5);line(p,0,0,0,.56,gold,2);
      polygon('#ae3221',[p(0,.39),p(.22,.6),p(0,.81),p(-.22,.6)],dark,2.4);
      polygon('#fcc168',[p(0,.49),p(.11,.6),p(0,.71),p(-.11,.6)]);
      for(let j=-2;j<=2;j++){
        const wave=.16*sin(time*2.6+X+j*.18);
        polygon(null,[p(j*.018,.76),p(j*.043+wave*.66,1.16),p(j*.074+wave,1.48-.036*abs(j))],
          j===-1?'#ff9349':'#bf3826',4);
      }
      line(p,-.073,.82,.073,.82,gold,4);
    }
    function rail(i) {
      const f=spacing*i-1.1, width=12.65;
      const frontZ=cameraZ<f+1.1?f:f+2.2;
      const top=face([-width/2,0,f],[width,0,0],[0,0,2.2]);
      const front=face([-width/2,0,frontZ],[width,0,0],[0,-1.69,0]);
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
        pendant((u-.5)*width,frontZ);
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
      if(abs(cameraX)>width/2) {
        const cap=face([Math.sign(cameraX)*width/2,0,f],[0,0,2.2],[0,-1.69,0]);
        wood(cap,sides,372+i,26);
        rect(cap,.085,.09,.915,.91,null,'#f79947',2);
        rect(cap,.13,.15,.87,.85,'#732a2f','#4d1f29',3);
        blossom(cap,.5,.5,.22,.29);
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
      if(i===0 || cameraZ>=f)return;
      for(const target of i===1?[targets[0]]:[targets[1],decoy]) {
        const socket=face([target,-.82,f],[1,0,0],[0,-1,0]);
        const upright=i===2 && target!==decoy;
        const w=upright?.48:.765,h=upright?.67:.44;
        const active=i===level+1 && drive===0;
        const near=active && abs(target-x)<.61;
        rect(socket,-w-.14,-h-.12,w+.14,h+.12,'#df8d43','#603032',3);
        rect(socket,-w,-h,w,h,'#451d27',near ? fg : '#a35135',2.7);
        rect(socket,-w*.84,-h,w*.98,.73*h,'#231926');
        line(socket,-w,h,w,h,active ? fg : gold,2.4);
        if(near) pool(socket(0,0),92,'#ffbd4160');
      }
    }
    // The matching pattern stays legible even if a beam hides the mortise.
    function marker(target) {
      const near=abs(x-target)<.61;
      const a=project(target,1.24+.1*sin(time*2.6),spacing*(level+1)-1.1+overRail);
      const r=clamp(a[2]*.51,32,49);
      const q=(u,v)=>[a[0]+u*r,a[1]+v*r];
      pool(a,r*(near ? 2.7 : 2.1),near?'#ffec9edb':'#ffd29996');
      if(target===decoy) {
        polygon('#fff1c9',[q(0,-1),q(1,0),q(0,1),q(-1,0)],'#512239',5);
        polygon(null,[q(0,-1),q(1,0),q(0,1),q(-1,0),q(0,-1)],'#ce823a',2);
        polygon('#395887',[q(0,-.7),q(.7,0),q(0,.7),q(-.7,0)]);
        polygon('#fff1c9',[q(0,-.39),q(.39,0),q(0,.39),q(-.39,0)]);
      } else flowerMark(q,0,0,1,1,true);
      polygon(fg,[q(-.34,1.22),q(0,1.39),q(.34,1.22),q(0,1.65)],'#af5026',2);
      for(let j=0;j<(near?7:3);j++) {
        const t=time*1.42+2*PI*j/7;
        const u=cos(t)*1.3,v=sin(t)*1.12;
        const s=.045+.029*sin(t*5);
        polygon(fg,[q(u-s,v),q(u,v-s*2),q(u+s,v),q(u,v+s*2)]);
      }
    }
    function bridge(i,cx,amount) {
      const base=i*spacing;
      const end=base+tip+2.25*amount+(i===level?.18*sin(recoil*17):0);
      const near=base+1.09, len=end-near;
      const side=cameraX<cx ? -1 : 1;
      const outer=face([cx+1.18*side,.03,near],[0,0,len],[0,-1.6,0]);
      const top=face([cx-1.18,.03,near],[0,0,len],[2.36,0,0]);
      function pinHead() {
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
        if(cameraZ>end+reach*1.31) polygon('#df9453',corners.map(p=>p(1)),dark,2);
        polygon(null,[...corners.map(p=>p(1)),corners[0](1)],rim,1.6);
      }
      if (amount<1 && cameraZ<=end) pinHead();
      if (cameraZ>end) {
        const cap=face([cx-1.18,.03,end],[2.36,0,0],[0,-1.6,0]);
        wood(cap,sides,341+i,23);
        rect(cap,.08,.08,.92,.92,null,rim,2);
        if (amount<1) pinHead();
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
        if (amount>0) {
          // A pair of glints runs along the inlay towards the next joint.
          const u=.11+.77*(time*1.06%1);
          for(const v of [.065,.935]) {
            pool(top(u,v),34,'#fff4bcce');
            line(top,u-.08,v,u,v,fg,5);
          }
        }
        const direction = aligned() || amount || i===1 ? 0 : x<targets[i] ? 1 : -1;
        for(let j=0;j<2;j++){
          if(i===1 && !aligned() && !atDiamond() && !amount) break;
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
    // Crosspieces and bridges occupy disjoint Z intervals. Draw the far
    // intervals first, whichever side of the join the viewer is on.
    const parts=[];
    for(let i=0;i<=2;i++) {
      parts.push({z:i*spacing,draw:()=>rail(i)});
      if(i<2 && i<=level) parts.push({z:(i+.5)*spacing,
        draw:()=>bridge(i,i<level ? targets[i] : x,i<level ? 1 : ease(drive))});
    }
    for(const part of parts.sort((a,b)=>abs(cameraZ-b.z)-abs(cameraZ-a.z))) {
      // Fade a crosspiece that would otherwise pass through the camera.
      const opacity=1-ease((abs(part.z-focus)-6)/4);
      if(opacity===0) continue;
      ctx.globalAlpha=opacity;part.draw();
    }
    ctx.globalAlpha=1;
    if (level<2 && !drive) {
      marker(targets[level]);
      if (level===1) marker(decoy);
    }
    if((level===1 && drive>0 || level===2) && ending<.6) {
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
    polyDisk((a,b)=>project(x+a*cos(heading)+b*sin(heading),.06,z-a*sin(heading)+b*cos(heading)),
      .05,0,.72,.34,'#54202a88');
    const a=project(x,.94+.068*sin(time*4)+hop*.96+.4*ease(ending),z);
    if (clack) pool(a,102,'#fff4b6ab');
    api.fish(ctx,a[0],a[1],a[2]*1.85,1,0,heading-turn+PI*sin(clack/.35*PI));
    ctx.restore();
  }
  hint();
  return {step,draw,orbit,debug:()=>({x,z,level,locked,rotated,drive,spin,heading,cam,ending,
    turn,pitch,manual,dragging:!!drag,atDiamond:atDiamond()})};
};
