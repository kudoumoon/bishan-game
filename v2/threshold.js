// 门里有人 · two views of the same door, one set of feet.
window.makeThreshold = function makeThreshold(api) {
  const { sin, cos, PI, abs, min, max } = Math;
  const clamp = (n, a, b) => max(a, min(b, n));
  const ledges = [
    // start x, end x, height, ink, unlocked at
    [-25, 258, 700, true, 0], [350, 593, 766, true, 0],
    [633, 854, 611, true, 1], [940, 1163, 474, true, 1],
    [1175, 1630, 408, false, 1], [1025, 1260, 580, false, 2],
    [746, 1030, 777, false, 2]
  ];
  // Four ink marks on the door in 1600 × 900 canvas coordinates.
  const jamb = 476, marks = [650, 677, 703, 731];
  const targetSplit = 1090, alignTolerance = 48, flowerY = 245;
  let t = 0, phase = 0, split = 278, x = 121, foot = 700, speed = 0, vy = 0, face = 1;
  let aim = split, bloom = 0;
  let on = 0, safe = 0, coyote = 0, jump = 0, kick = 0, pulse = 0, error = 0;
  let rank = 0, loopY = marks[0], repeat = 0, ending = 0, bump = 0, lastHint = '';
  let won = false, pointerWasDown = false;
  let crossing = 0, crossingY = 0;

  function bounds(id) {
    const [a, b, , ink] = ledges[id];
    return ink ? [a, min(split, b)] : [max(a, split), b];
  }
  function supports(id) {
    const [a, b] = bounds(id);
    return b-a > 6 && x >= a-9 && x <= b+9;
  }
  function aligned() { return phase===1 && split===targetSplit }
  function reveal(n) {
    // A standing character pins the edge. Airborne movement frees it again.
    const lo = on >= 0 && ledges[on][3] ? max(266, min(ledges[on][1], x+10)) : 266;
    const hi = on >= 0 && !ledges[on][3] ? min(1300, max(ledges[on][0], x-10)) : 1300;
    // Keep the raw drag / key position independent of the magnet. Holding a
    // key still sweeps through the flower instead of sticking there forever.
    aim = clamp(n,lo,hi);
    const near = phase===1 && abs(aim-targetSplit)<=alignTolerance;
    split = near && lo<=targetSplit && targetSplit<=hi ? targetSplit : aim;
  }
  function recover() {
    on = safe;
    const [a,b,y,ink] = ledges[on];
    foot = y;
    x = (a+b)/2;
    reveal(ink ? max(split,b) : min(split,a));
    speed = vy = jump = 0;
    face = phase < 2 ? 1 : -1;
    bump = .35;
    api.fx('fall');
  }
  function canAct() {
    if (phase === 0) return on===1 && split>510;
    if (phase === 1) return on===4 && aligned();
    if (phase === 2) return on===6 && split<839;
    return true;
  }
  function guide() {
    if (phase===5) return ending<1 ? '门里，会有人吗？' : '笃。门里轻轻回了一声。';
    if (phase===4) return '再叩一声，就像外婆教的那样';
    if (phase===3) return error>0 ? '还差一点，再把绳圈放低些'
      : rank===3 ? '刚好够得着了，叩响门环' : '下移绳圈，对齐门框上最低的刻痕';
    if (!phase) {
      if (split<=510) return '向右展开水墨，找到门框上的身高刻痕';
      return on===1 ? '叩一下，记住最矮的那道刻痕' : '跳上门框下的墨影，找找谁来过';
    }
    if (phase===1) {
      if (on===4) {
        if (aligned()) return '四瓣合拢了，叩一下解开绳结';
        if (error>0) return split>targetSplit ? '差半朵花，把墨线往左收些' : '差半朵花，把墨线往右推些';
        return '移动墨线，把两半窗花拼成一朵';
      }
      if (split<targetSplit && x<split+30) return '向右铺开墨影，搭出通往绳结的路';
      if (aligned()) return '四瓣合拢了，跳上右边的木梁取绳';
      return '沿墨影跳到右上方，看看绳上的花';
    }
    if (split>=839) return '往左收起水墨，露出门环下的木梁';
    if (on===6) return '轻叩门环，放下绳圈';
    return '向左走下木梁，落到门环旁';
  }
  function hint() {
    const s = guide();
    if (lastHint !== s) {
      lastHint = s;
      api.hint(s, min(3, phase === 3 ? 2 : phase), 3);
    }
  }
  function act() {
    kick = .32;
    if (!canAct() || (phase===3 && rank!==3)) {
      api.fx('wrong');
      error = .8;
      return;
    }
    phase++;
    pulse = .82;
    api.fx(phase<3 ? 'right' : 'knock');
    if (phase===1) {
      safe = 1;
      reveal(max(split,740));
    }
    if (phase===2) {
      safe = 4;
      face = -1;
    }
    if (phase===3) {
      speed = vy = 0;
      face = -1;
      error = 0;
    }
  }
  function step(dt) {
    if (won) return;
    t += dt;
    kick = max(0,kick-dt);
    pulse = max(0,pulse-dt);
    bump = max(0,bump-dt);
    error = max(0,error-dt);
    crossing = max(0,crossing-dt);
    const vertical = Number(!!api.held('down')) - Number(!!api.held('up'));
    const ptr = api.pointer;
    if (phase>=3) {
      split += (800-split)*(1-Math.exp(-8*dt));
      x += (878-x)*(1-Math.exp(-7*dt));
      if (phase===3) {
        repeat -= dt;
        if (!vertical) repeat = 0;
        if (vertical && (repeat<=0 || api.hit('down') || api.hit('up'))) {
          const next = clamp(rank+vertical,0,3);
          if (rank!==next) { rank=next; api.fx('land'); error=0 }
          repeat=.28;
        }
        if (ptr && (!pointerWasDown || abs(ptr.x-973)<155)) {
          rank = clamp(Math.round(3*(ptr.y-marks[0])/(marks[3]-marks[0])),0,3);
          error = 0;
        }
      }
      loopY += (marks[rank]-loopY)*(1-Math.exp(-16*dt));
      if (phase===5) {
        const before = ending;
        ending += dt;
        if (before<1 && ending>=1) { api.fx('knock'); api.fx('open'); pulse=.82 }
        if (ending>2.3) { won=true; api.win() }
      } else if (api.hit('act') && kick<=0) act();
    } else {
      const wasInk = x<split;
      const wasAligned = aligned();
      reveal(ptr ? ptr.x : aim - vertical*(wasAligned ? 260 : 764)*dt);
      if (!wasAligned && aligned() && bloom<=0) {
        bloom = .74;
        api.fx('land');
      }
      bloom = max(0,bloom-dt);
      const dir = Number(!!api.held('right')) - Number(!!api.held('left'));
      if (dir) face = dir;
      const accel = (on>=0 ? 3200 : 2240)*dt;
      speed += clamp(dir*375-speed,-accel,accel);
      if (api.hit('jump')) jump = .16;
      else jump = max(0,jump-dt);
      coyote = on>=0 ? .12 : max(0,coyote-dt);
      if (coyote>0 && jump>0) {
        on = -1;
        coyote = jump = 0;
        vy = -818;
        api.fx('jump');
      }
      x = clamp(x+speed*dt, 54,1546);
      if (on>=0 && !supports(on)) on=-1;
      if (on<0) {
        const prev=foot;
        foot += vy*dt+860*dt*dt;
        vy += 1720*dt;
        if (vy>=0) {
          for (let i=0;i<ledges.length;i++) {
            const y = ledges[i][2];
            if (phase<ledges[i][4] || y<prev || y>foot || !supports(i)) continue;
            on=i;
            foot=y;
            vy=0;
            if (phase===0 || (phase===1 && i>safe) || (phase===2 && i>=4)) safe=i;
            api.fx('land');
            break;
          }
        }
        if (foot>897) recover();
      }
      if (wasInk!==(x<split) && on<0 && crossing<=0) {
        crossing=.58;
        crossingY=foot-43;
      }
      if (api.hit('act') && kick<=0) act();
    }
    pointerWasDown=!!ptr;
    hint();
  }

  // A tapering, split dry brush edge for each memory platform.
  function inkStep(c,a,b,y) {
    const w=b-a;
    c.save();
    c.translate(a,y);
    const g=c.createLinearGradient(0,0,0,75);
    g.addColorStop(0,'#172e32');g.addColorStop(.35,'#486469ea');g.addColorStop(1,'#adc4c400');
    c.fillStyle=g;
    c.beginPath(); c.moveTo(0,3);
    c.bezierCurveTo(37,-8,w-55,5,w,0);
    c.bezierCurveTo(w-18,16,w-46,12,w-64,56);
    c.quadraticCurveTo(w*.5,96,33,26);c.fill();
    for (let j=0; j<18; j++) {
      c.strokeStyle = j%3 ? '#253e42' : '#a0bfbf';
      c.globalAlpha= .8-j*.036;
      c.lineWidth=1+(j%4);
      const sy = .08*j*j;
      c.beginPath(); c.moveTo(sin(j*53)*13+11+sy,sy);
      c.bezierCurveTo(w*.35,sy+sin(j*12)*5,w*.63,sy+2,w+cos(j*9)*15-16-sy,sy-2);
      c.stroke();
    }
    c.globalAlpha=1;
    c.strokeStyle='#f1fcfc'; c.lineWidth=2;
    c.beginPath();c.moveTo(11,2);c.quadraticCurveTo(w*.44,-4,w-23,1);c.stroke();
    // A second, paler impression where the brush has gone dry.
    for (let i=0;i<22;i++) {
      const u = 21+i*9%max(1,w-49);
      c.globalAlpha=.12+.19*abs(sin(i*9));
      c.strokeStyle=i%2 ? '#abc6c5' : '#355054';
      c.lineWidth=1+i%3;
      c.beginPath();c.moveTo(u,12+i%9);
      c.quadraticCurveTo(u-2,26+10*sin(i*2),u-11,29+27*sin(i*3));c.stroke();
    }
    c.restore();
  }
  function woodStep(c,a,b,y) {
    c.save(); c.translate(a,y);
    const w=b-a;
    const g=c.createLinearGradient(0,0,0,108);
    g.addColorStop(0,'#bf5731');g.addColorStop(.37,'#6e2c27');g.addColorStop(.48,'#381c20');g.addColorStop(1,'#864029');
    c.fillStyle=g;c.strokeStyle='#341e23';c.lineWidth=5;
    c.beginPath();c.moveTo(0,1);c.lineTo(w,-2);c.lineTo(w-7,37);c.lineTo(w-26,41);
    c.bezierCurveTo(w-32,98,w*.65,61,w*.55,116);c.lineTo(w*.43,109);
    c.bezierCurveTo(w*.3,65,42,108,30,43);c.lineTo(4,39);c.closePath();
    c.fill();c.stroke();
    for (let j=0;j<35;j++) {
      const left = 9+(w-50)*abs(sin(9.7*j));
      c.strokeStyle=['#e77f43','#ffa956','#562521','#8c3522'][j%4];
      c.lineWidth=1+j%4; c.globalAlpha=.62;
      c.beginPath();c.moveTo(left,j); c.lineTo(min(w-9,left+26+50*cos(j*3)),j+2*sin(j));c.stroke();
    }
    c.globalAlpha=1;
    for (const s of [-1,1]) {
      c.save(); c.translate(w/2,49);c.scale(s,1);
      for (let j=0; j<5; j++) {
        c.strokeStyle=['#281a22','#502028','#be4c26','#e98946','#6b251a'][j];
        c.lineWidth=6-j;
        c.beginPath();c.moveTo(5,55-j*2);
        c.bezierCurveTo(40,24-j*2,w*.35,41-j*2,w*.33,14-j*2);
        c.bezierCurveTo(w*.306,-8-j,w*.22,24-j*2,w*.27,20-j);
        c.stroke();
      }
      c.restore();
    }
    for (let j=0;j<63;j++) {
      const u = 6+(w-60)*abs(sin(j*14.42)), v=3+abs(sin(j*8.3))*34;
      c.globalAlpha=.26+abs(sin(j*59))*.23;
      c.fillStyle=['#62232b','#c1442f','#ffb050','#e16630','#291a28'][j%5];
      c.beginPath();c.moveTo(u,v);c.lineTo(u+8,v-4);c.lineTo(u+15+36*abs(cos(j)),v-3);
      c.lineTo(u+10,v+4);c.fill();
    }
    c.globalAlpha=1;
    c.strokeStyle='#f3ad57';c.lineWidth=4;
    c.beginPath();c.moveTo(0,2);c.lineTo(w,0);c.moveTo(12,31);c.lineTo(w-8,30);c.stroke();
    c.strokeStyle='#ffe5a2';c.lineWidth=3;
    c.beginPath();c.moveTo(7,0);c.lineTo(w*.77,-1);c.stroke();
    c.translate(w*.5,46);
    for(let j=-3;j<=3;j++) {
      c.save();c.rotate(j*.48);
      c.fillStyle=j%2 ? '#b34c24' : '#8e3023';
      c.strokeStyle=j%2 ? '#e67f3c' : '#ce6830';c.lineWidth=3;
      c.beginPath();c.moveTo(0,2);c.bezierCurveTo(-28,25,-7,41,0,47-abs(j)*3);
      c.bezierCurveTo(15,30,23,18,0,1);c.fill();c.stroke();
      c.beginPath();c.moveTo(-3,8);c.lineTo(-11,22);c.lineTo(1,37-abs(j)*3);
      c.fillStyle='#e87f37';c.fill();
      c.beginPath();c.moveTo(-12,21);c.lineTo(-11,28);c.lineTo(-3,35-abs(j)*2);
      c.strokeStyle='#ffc165';c.lineWidth=2;c.stroke();c.restore();
    }
    c.restore();
  }
  function ring(c,px,py,r,color,w=3) {
    c.strokeStyle=color;c.lineWidth=w;
    c.beginPath(); c.arc(px,py,r,0,2*PI);c.stroke();
  }
  function beacon(c,px,py,ink) {
    const line=ink ? '#efffff' : '#ffecad', dark=ink ? '#2b494f' : '#6d291e';
    c.save();c.translate(px,py);
    c.lineCap='round';
    c.globalAlpha=.82-.35*cos(t*4);
    ring(c,0,0,25+4*sin(t*4),dark,5);
    ring(c,0,0,24+4*sin(t*4),line);
    c.globalAlpha=1;
    c.translate(0,-49+sin(t*4)*5);c.rotate(PI/4);
    c.fillStyle=dark;c.fillRect(-11,-11,22,22);
    c.strokeStyle=line;c.lineWidth=3;c.strokeRect(-11,-11,22,22);
    c.fillStyle=line;c.fillRect(-4,-4,8,8);
    c.restore();
  }
  function paintMarks(c) {
    for(let i=0;i<4;i++) {
      const bright=phase>=3 ? i===rank : i===3;
      c.lineCap='round';
      c.strokeStyle='#f2faf9';c.lineWidth=10;
      c.beginPath();c.moveTo(jamb-15,marks[i]);c.lineTo(jamb+15,marks[i]);c.stroke();
      c.strokeStyle=bright ? '#102e30' : '#789091'; c.lineWidth=bright ? 6 : 3;c.stroke();
    }
    if (phase===0) beacon(c,jamb,marks[3],true);
    if (phase>=3) ring(c,jamb,marks[3],24,'#2b494f',3);
  }
  function cord(c) {
    c.save();
    c.translate(phase<2 ? 1400:973,0);
    const y=phase<2 ? 331 : loopY;
    const anchor=phase<2 ? 46 : -113;
    const sway=phase<2 ? 8*sin(t*2) : kick*34*sin(25*kick);
    for(const [dy,stroke,width] of [[0,'#63251e',16],[0,'#c13c1d',10],[-3,'#ffa25f',3]]) {
      c.strokeStyle=stroke;c.lineWidth=width;
      c.beginPath();c.moveTo(anchor,phase<2 ? 205:522);
      c.bezierCurveTo(phase<2 ? 20:-21,phase<2 ? 222:528,sway,y-57,sway,y-20+dy);c.stroke();
      ring(c,sway,y,21+dy,stroke,width);
    }
    for(let j=-1;j<=1;j++) ring(c,sway+j*7,y-23,6,'#f0873c',4);
    c.restore();
  }
  // The porcelain pattern from the first room returns here. Its left half
  // stays on the door, its wooden twin travels with the cord on the seam.
  // When the ink has not reached it yet a tracing remains on the wood.
  function flower(c,ink) {
    const joined = aligned();
    if (!ink) {
      c.save();
      // Lift the cord over the carved guardian when the seam is far left.
      const lift = clamp((1040-split)/185,0,1);
      c.beginPath();c.moveTo(split+47,flowerY);
      c.bezierCurveTo(split+133,flowerY+23-235*lift+sin(t*2)*5,1360-230*lift,151-73*lift,1446,205);
      c.strokeStyle='#62202a';c.lineWidth=9;c.stroke();
      c.strokeStyle=joined?'#ffe6a0':'#e46c31';c.lineWidth=5;c.stroke();
      c.strokeStyle='#ffdb95';c.lineWidth=2;c.setLineDash([4,11]);c.lineDashOffset=-30*t;c.stroke();
      c.restore();
    }
    function half(cx,side,tracing=false) {
      const border = ink?'#20393c':'#6a2820', light = ink?'#f6ffff':'#ffe4a1';
      c.save();c.translate(cx,flowerY);c.scale(side,1);
      if (tracing) {
        c.globalAlpha=.86;
        c.setLineDash([7,5]);
      }
      c.beginPath();c.moveTo(0,-50);
      c.bezierCurveTo(18,-50,24,-35,23,-23);
      c.bezierCurveTo(59,-24,59,24,23,23);
      c.bezierCurveTo(24,35,18,50,0,50);
      if (!tracing) {
        c.fillStyle=light;c.fill();
        c.strokeStyle=light;c.lineWidth=13;c.stroke();
      } else {
        c.fillStyle='#571f257d';c.fill();
      }
      c.strokeStyle=border;c.lineWidth=tracing?8:7;c.stroke();
      c.strokeStyle=tracing?light:ink?'#8fa8aa':'#edaa64';c.lineWidth=tracing?5:3;c.stroke();
      // Three cut petals share one join. The two axial petals complete
      // across the split only when the rosette is locked together.
      c.fillStyle=tracing?light:border;
      c.beginPath();c.moveTo(0,-34);
      c.bezierCurveTo(11,-21,10,-15,0,0);
      c.bezierCurveTo(10,15,11,21,0,34);
      c.lineTo(0,0);c.quadraticCurveTo(18,-16,35,0);
      c.quadraticCurveTo(18,16,0,0);c.fill();
      c.restore();
    }
    if (ink) half(targetSplit,-1);
    else {
      if (split<targetSplit) half(targetSplit,-1,true);
      half(split,1);
    }
    if (!joined) return;
    c.save();
    const tint = ink?'#486b70':'#ffdc8e';
    c.globalAlpha=.6+.18*sin(t*4);
    ring(c,targetSplit,flowerY,64+3*sin(t*4),tint,2);
    if (bloom>0) {
      const p = 1-bloom/.74;
      c.globalAlpha=1-p;
      ring(c,targetSplit,flowerY,54+66*p,tint,4);
      c.translate(targetSplit,flowerY);c.fillStyle=tint;
      for (let i=0;i<12;i++) {
        c.rotate(PI/6);c.beginPath();
        c.ellipse(54+96*p,0,8,2,0,0,2*PI);c.fill();
      }
    }
    c.restore();
  }
  // Both layers share the same breeze. A leaf crossing the seam changes
  // pigment at the cut, just like the player and the two door knockers.
  function breeze(c,ink) {
    c.save();
    for (let i=0;i<18;i++) {
      const p=(t*(.041+.008*(i%4))+i*.618)%1;
      const px=(i*617+245*p+104*sin(9*p+i))%1670;
      const py=p*900+28*cos(i+11*p);
      c.save();c.translate(px,py);c.rotate(-.64+sin(i*3+10*p));
      c.globalAlpha=sin(PI*p)*(.32+.11*(i%3));
      c.fillStyle=ink?'#264247':i%2?'#ffcf8b':'#ff8848';
      c.scale(.64+.18*(i%4),.42+.61*abs(cos(i+13*p)));
      c.beginPath();c.moveTo(-18,2);c.quadraticCurveTo(-6,-6,16,0);
      c.quadraticCurveTo(1,7,-18,2);c.fill();
      c.restore();
    }
    c.restore();
  }
  function draw(c) {
    c.save();
    c.beginPath();c.rect(0,0,split,900);c.clip();
    c.drawImage(api.ink,0,0,1600,900);
    paintMarks(c);
    c.restore();
    for(const ink of [true,false]) {
      c.save();c.beginPath();
      if (ink) c.rect(0,0,split,900);
      else c.rect(split,0,1600-split,900);
      c.clip();
      c.lineCap='round';
      breeze(c,ink);
      for (const [a,b,y,shadow,unlock] of ledges) {
        if (phase<unlock || shadow!==ink) continue;
        if (phase>=3 && y!==777 && y!==766) continue;
        if (ink) inkStep(c,a,b,y);
        else woodStep(c,a,b,y);
      }
      if (!ink) {
        if (phase===1) { cord(c);if (aligned()) beacon(c,1400+8*sin(t*2),331,false) }
        if (phase===2) beacon(c,860,648,false);
        if (phase>=3) cord(c);
      }
      if (phase===1) flower(c,ink);
      if (phase>=3) {
        c.save();
        c.strokeStyle=ink ? '#355357' : '#ffdc8f';c.lineWidth=3;c.setLineDash([9,10]);
        c.beginPath();c.moveTo(jamb+23,loopY);c.lineTo(943,loopY);c.stroke();c.restore();
      }
      // At the instant of crossing, pigment scatters on one side and
      // fragments of reflected light on the other. Both use the same clip.
      if (crossing>0 && phase<3) {
        c.save();
        const q=1-crossing/.58, s=ink ? -1 : 1;
        c.globalAlpha=(1-q)*.9;
        c.fillStyle=ink ? '#405d60' : '#ffdb94';
        for (let i=1;i<=14;i++) {
          const dx=sin(i*2.5)*112*q, dy=cos(i*8.21)*97*q+q*q*53;
          c.beginPath();
          c.ellipse(split+s*abs(dx),crossingY+dy,2+(i%5),1.15,dy*s*.017,0,2*PI);
          c.fill();
        }
        c.restore();
      }
      if (pulse>0) {
        const [px,py] = phase===1 ? [jamb,marks[3]] : phase===2 ? [1400,331] :
          ending>=1 ? [747,497] : [860,497];
        c.save();c.globalAlpha=pulse;
        ring(c,px,py,26+145*(.82-pulse),ink?'#325359':'#fff6cd',4*pulse);
        c.restore();
      }
      if (ending>=1) {
        const response = ending-1;
        const glow = c.createLinearGradient(746,0,855,0);
        glow.addColorStop(0,ink?'#e5f7f500':'#fff7cb00');
        glow.addColorStop(.5,ink?'#f7fffede':'#fffcdbde');
        glow.addColorStop(1,ink?'#e5f7f500':'#fff29d00');
        c.save();c.globalAlpha=min(1,response*4);c.fillStyle=glow;c.fillRect(746,161,109,666);
        // The answer breaks into four pairs of drifting petals at the door.
        for (let j=0;j<4;j++) {
          const p=clamp((response-.11*j)/1.53,0,1);
          const dx=96+64*j;
          c.save();c.translate(800+(ink?-1:1)*(20+dx*p),500-205*sin(2.7*p)+50*p+18*j);
          c.rotate((ink?-1:1)*(j+3.8*p));c.globalAlpha=.93*sin(PI*p);
          c.fillStyle=ink?'#37595e':'#fff0b3';
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-12,-14,0,-25);c.quadraticCurveTo(12,-14,0,0);c.fill();
          c.restore();
        }
        c.restore();
      }
      c.restore();
    }
    if (phase<3) {
      c.save();
      c.strokeStyle='#e5f3f1';c.lineWidth=3;
      c.beginPath();c.moveTo(split,0);c.lineTo(split,900);c.stroke();
      c.translate(split,149);c.rotate(PI/4);c.fillStyle='#203b40';
      c.fillRect(-22,-22,44,44);c.strokeRect(-22,-22,44,44);c.rotate(-PI/4);
      for(const s of [-1,1]) {
        c.beginPath();c.moveTo(s*6,-7);c.lineTo(s*14,0);c.lineTo(s*6,7);c.stroke();
      }
      c.restore();
    }
    const bob = on<0 ? 0 : 3*sin(3.4*t)+bump*18;
    const fishY = foot-43+bob;
    const fishX = x - face*17*sin(PI*kick/.32);
    for (const ink of [true,false]) {
      if (ink ? fishX>split+90 : fishX<split-90) continue;
      c.save();c.beginPath();c.rect(ink ? 0:split,0,ink ? split:1600-split,900);c.clip();
      api.fish(c,fishX,fishY,143,face,ink ? 1:0);
      c.restore();
    }
  }
  hint();
  return { step, draw, debug:()=>({phase,split,x,foot,on,safe,rank,loopY,won,
    aligned:aligned(),targetSplit,alignTolerance,objective:guide()}) };
};
