// 花窗借影 · Read the notch on each frame. In the second bay the
// left spindle drives both flowers, the right spindle drives one.
window.makeLattice = function makeLattice(api) {
  'use strict';
  const { PI, sin, cos, abs, min, max } = Math;
  const clamp = (v, a, b) => max(a, min(v, b));
  const smooth = t => t*t*(3-2*t);
  // Window data: x, starting quarter-turn, direction of the fixed recess.
  const rooms = [
    { sill: 559, start: 665, edge: 359, landing: 505, gap: 786, end: 1345,
      shutters: [[644, 3, 0]], exit: 1465 },
    { sill: 533, start: 651, edge: 316, landing: 467, gap: 895, end: 1375,
      shutters: [[563, 3, 1], [797, 3, 3]], exit: 1484 },
  ];
  const walk = 457;
  const shadowHeight = [0, -103, 88, 176];
  const offset = (s, phase) => shadowHeight[(phase-s.target+4)%4];
  const gentle = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let room, plan, ledges, shutters, fish, focus, checkpoint, solved, complete;
  let elapsed = 0, turn = 0, crossing = 0, welcome = 0, sparkles = [], lastTurn = 0;
  let jumpInput = 0, grace = 0, action = 0, miss = 0, flash = 0, queued = -1, lastHint = '';

  function spawn(n) {
    const floor = ledges[n];
    fish = { x: n ? shutters[0].x : 192, y: floor.y, vx: 0, vy: 0, face: 1, floor: n };
    checkpoint = n;
    jumpInput = 0;
    grace = .113;
  }

  function enter(index) {
    room = index;
    plan = rooms[index];
    const { sill, start, edge, landing, gap, end } = plan;
    ledges = [
      { left: -45, right: edge, y: start },
      { left: landing, right: gap, y: sill },
      { left: end, right: 1655, y: sill },
      { left: gap, right: end, y: sill },
    ];
    shutters = plan.shutters.map(([x, phase, target]) => ({
      x, phase, old: phase, target, y: sill-(index ? 208 : 227),
    }));
    solved = complete = false;
    focus = -1;
    queued = -1;
    turn = crossing = action = miss = flash = 0;
    lastTurn = elapsed;
    welcome = index ? .42 : 0;
    sparkles = [];
    spawn(0);
    hint();
  }

  function hint() {
    let msg;
    if (crossing || complete) msg = room ? '两窗相合，花影落进了青花纹里' : '再往里，还有一对相连的花窗';
    else if (solved) msg = '花影成桥，沿着亮边去接住窗印';
    else if (!checkpoint) msg = '向右跃上撑拱，靠近花窗';
    else if (!room) msg = '叩一下，让亮瓣对准上方的金槽';
    else if (shutters[0].phase === shutters[0].target) msg = '左影已齐，右窗能单独转动';
    else if (elapsed - lastTurn > 7) msg = '金槽在窗框内侧，试试让亮瓣相对';
    else if (focus === 1) msg = '右窗只转一扇，左窗会牵动两扇';
    else msg = '左窗牵动两扇，找找金槽在哪一边';
    if (msg !== lastHint) {
      api.hint(msg, room + Number(!!crossing || complete), 2);
      lastHint = msg;
    }
  }

  function burst(x, y, count) {
    for (let i = 0; i < count; i++) {
      const life = .36 + Math.random()*.58;
      sparkles.push({ x, y, life, max: life,
        vx: (Math.random()-.5)*345, vy: -63-Math.random()*244 });
    }
  }

  function knock() {
    if (solved || turn > 0 || focus < 0) return;
    turn = action = .31;
    lastTurn = elapsed;
    const active = shutters[focus];
    fish.face = fish.x < active.x ? -1 : 1;
    for (let i = 0; i < shutters.length; i++) {
      const s = shutters[i];
      s.old = s.phase;
      if (i >= focus) s.phase = (s.phase+1)%4;
    }
    solved = shutters.every(s => s.phase === s.target);
    burst(active.x, active.y+83, 16);
    api.fx('knock');
  }

  function step(dt) {
    if (complete) return;
    elapsed += dt;
    for (const p of sparkles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 335 * dt;
      p.life -= dt;
    }
    sparkles = sparkles.filter(p => p.life > 0);
    welcome = max(0, welcome-dt);
    action = max(0, action-dt);
    flash = max(0, flash-dt);
    if (crossing) {
      crossing -= dt;
      if (crossing <= 0) {
        if (room === 0) enter(1);
        else { complete = true; crossing = 0; api.win() }
      }
      return;
    }
    if (turn > 0) {
      turn = max(0, turn-dt);
      if (!turn && solved) {
        api.fx('right');
        for (let x = plan.gap; x < plan.end; x += 50) burst(x, plan.sill, 3);
        flash = .6;
      }
    }
    if (miss) {
      miss = max(0, miss-dt);
      if (!miss) { spawn(checkpoint); burst(fish.x, fish.y, 12) }
      return;
    }
    const f = fish;
    const dir = Number(!!api.held('right'))-Number(!!api.held('left'));
    f.vx += clamp(walk*dir-f.vx, -dt*4150, dt*4150);
    if (dir && action < .13) f.face = dir;
    // Input buffering, a small lip at each corbel and brief coyote time
    // keep the long-looking first jump comfortable on small touchscreens.
    jumpInput = api.hit('jump') || api.hit('up') ? .16 : max(0, jumpInput-dt);
    grace = f.floor >= 0 ? .113 : max(0, grace-dt);
    if (grace && jumpInput) {
      f.vy = -840;
      jumpInput = grace = 0;
      f.floor = -1;
      burst(f.x, f.y, 8);
      api.fx('jump');
    }
    f.x = clamp(f.x+f.vx*dt, 60, 1540);
    const before = f.y;
    const previousFloor = f.floor;
    f.y += f.vy*dt + 955*dt*dt;
    f.vy += 1910*dt;
    f.floor = -1;
    for (let i = 0; i < ledges.length; i++) {
      if (i === 3 && !solved) continue;
      const ledge = ledges[i];
      if (f.x < ledge.left-13 || f.x > ledge.right+13 ||
          before > ledge.y+.1 || f.y < ledge.y || f.vy < 0) continue;
      if (previousFloor === -1 && f.vy > 70) {
        api.fx('land');
        burst(f.x, ledge.y, 5);
      }
      f.vy = 0;
      f.y = ledge.y;
      f.floor = i;
      if (i === 1) checkpoint = 1;
      break;
    }
    if (f.y > 935) {
      miss = .17;
      api.fx('fall');
      return;
    }
    focus = -1;
    if (!solved && f.floor === 1) {
      focus = shutters.length === 2 && f.x > (shutters[0].x+shutters[1].x)/2 ? 1 : 0;
    }
    if (focus !== queued) queued = -1;
    if (api.hit('act')) queued = focus;
    if (queued >= 0 && !turn) { queued = -1; knock() }
    if (solved && f.floor === 2 && f.x > plan.exit-49) {
      crossing = .69;
      burst(plan.exit, plan.sill-69, 42);
      api.fx('open');
    }
    hint();
  }

  // Static carved surfaces are painted just once per size. The coarse
  // highlights and grain follow each piece of timber, even on rotation.
  const textures = new Map();
  function texture(key, width, height, paint) {
    if (!textures.has(key)) {
      const pic = document.createElement('canvas');
      pic.width = width;
      pic.height = height;
      paint(pic.getContext('2d'));
      textures.set(key, pic);
    }
    return textures.get(key);
  }
  function random(seed) {
    return () => ((seed = (1664525*seed + 1013904223) >>> 0) / 4294967296);
  }
  function path(c, d, color, stroke, size) {
    const p = new Path2D(d);
    if (color) { c.fillStyle = color; c.fill(p) }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = size; c.stroke(p) }
  }
  function line(c, x1, y1, x2, y2, width, color) {
    c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2);
    c.lineWidth = width; c.strokeStyle = color; c.stroke();
  }
  function poly(c, color, ...points) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i],points[i+1]);
    c.closePath(); c.fillStyle = color; c.fill();
  }
  function disc(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath(); c.arc(x,y,r,0,PI*2); c.fill();
  }
  function glow(c, x, y, radius, alpha) {
    const fill = c.createRadialGradient(x,y,0,x,y,radius);
    fill.addColorStop(0, 'rgba(255,235,158,'+alpha+')');
    fill.addColorStop(.39, 'rgba(255,163,52,'+(.5*alpha)+')');
    fill.addColorStop(1, 'rgba(252,105,42,0)');
    disc(c,x,y,radius,fill);
  }
  // Parallel, imperfect strokes cut into each painted surface. Source-atop
  // keeps the brushwork inside the silhouette on the cached layers.
  function scumble(c, w, h, seed) {
    const rng = random(seed);
    c.save();
    c.setTransform(1,0,0,1,0,0);
    c.globalCompositeOperation = 'source-atop';
    const side = c.createLinearGradient(0,h*.7,w,0);
    side.addColorStop(0,'#21305691');
    side.addColorStop(.47,'#a12f1510');
    side.addColorStop(.74,'#ff713128');
    side.addColorStop(1,'#ffbb5566');
    c.fillStyle=side; c.fillRect(0,0,w,h);
    for (let i=0; i<w*h/68; i++) {
      const x = rng()*w, y = rng()*h;
      const d=(rng()**3)*29+4, offset = rng()*5;
      const slope = .22+sin(y*.046)*.27+cos(x*.054)*.19;
      poly(c,rng()<.55 ? '#ffb35522' : '#21132e29', x, y,
        x+d*.31, y-d*slope*.3-offset, x+d, y-d*slope, x+4, y+offset*.2);
    }
    c.restore();
  }
  const flower = 'M0 -40 C19 -40 32 -31 32 -18 C52 -14 53 13 31 19 C28 42 -27 42 -30 18 C-53 11 -53 -11 -31 -18 Q-30 -40 0 -40 Z';
  const trefoil = 'M-33 -33 C-30 -78 30 -78 33 -33 C78 -30 78 30 33 33 C30 78 -30 78 -33 33 C-78 30 -78 -30 -33 -33Z';
  function peony(c, x, y, scale, lit) {
    c.save(); c.translate(x,y); c.scale(scale,scale);
    const reds = lit ? ['#932f29','#be402d','#ed6440','#ff9251','#ffbc64','#ffdd8c'] :
      ['#421f25','#6e2a27','#a03b29','#c15b31','#f28843','#ffc16c'];
    for (let row = 0; row < 3; row++) {
      const n = [9,7,5][row];
      c.rotate(.32);
      for (let i = 0; i < n; ++i) {
        c.rotate(PI*2/n);
        c.save();
        c.translate(0, -[42,27,9][row]);
        c.scale([.77,.59,.394][row]*(1+.13*sin(i)), [.93,.7,.44][row]);
        path(c,'M0 28 Q-48 -8 -27 -30 Q-21 -36 -12 -31 Q-5 -45 6 -38 L13 -33 Q26 -41 33 -26 Q40 -2 0 28',
          reds[row+1], reds[0], 4);
        path(c,'M-29 -24Q-23 -39 -12 -30 Q-4 -44 6 -37 L13 -32 Q29 -41 32 -19 L20 -29 14 -25 3 -28 -8 -23 -19 -26Z',reds[row+3]);
        poly(c, reds[row+2], -16,-21, -5,-15, 0,18);
        poly(c, reds[row+3], 28,-20, 23,-2, 4,17);
        c.restore();
      }
    }
    disc(c,0,0,10,reds[5]);
    c.restore();
  }
  function beam(c, length, size, seed) {
    const rnd = random(seed);
    const gradient = c.createLinearGradient(0,0,0,size);
    gradient.addColorStop(0,'#f69d50');
    gradient.addColorStop(.19,'#aa392b');
    gradient.addColorStop(.61,'#672526');
    gradient.addColorStop(1,'#351c26');
    poly(c,gradient,0,0,length,0,length-3,size-3,length-13,size,1,size-1);
    const paint = ['#d36938','#ce4630','#732126','#371622','#813831','#ffb461','#452231'];
    c.save();
    for (let i = 0; i < length*size*.011; i++) {
      const x = rnd()*length, y = rnd()*size, d = min(length-x,6+rnd()*75);
      c.globalAlpha = rnd()*.56+.26;
      poly(c,paint[Math.floor(paint.length*rnd())],x,y, x+d*.33,y-rnd()*4, x+d,y-1, x+4,y+size*rnd()*.15);
    }
    c.restore();
    poly(c,'#ffc06c', 0,1, length,0, length*.88,3, length*.2,2, 2,5);
    poly(c,'#fde79d',length*.52,1,length*.96,-1,length*.8,3);
    line(c,5,size-3,length-11,size-4,1.6,'#b45535');
  }
  function corbel(c, ledge) {
    const w = ledge.right-ledge.left;
    const art = texture('wood'+w, w+60,420,g=>{
      g.translate(30,20);
      g.save(); g.translate(w*.5,38); g.scale((w-21)/316,1);
      poly(g,'#422333', -43,345,-61,148,-135,94,-148,0,151,0,145,78,69,142,51,371);
      g.save(); g.translate(45,111); g.rotate(PI/2); beam(g,265,90,128); g.restore();
      poly(g,'#231928', -44,126,40,123,39,222,-15,203,-46,179);
      poly(g,'#ad5330',47,123,65,121,55,357,44,372);
      poly(g,'#f29343',61,133,64,147,50,336);
      poly(g,'#4b2431',-153,14,-154,47,-146,83,-79,149,-3,211,22,197,-80,43);
      path(g,'M-153 0 L146 1 L142 38 Q124 42 130 68 Q131 96 93 95 Q73 96 83 119 C86 152 39 137 36 162 Q26 178 0 203 Q-21 187 -42 154 C-89 141 -86 130 -81 112 Q-90 91 -120 92 Q-151 81 -139 45Z',
        '#5b2429','#321e2d',8);
      for (const sign of [-1,1]) {
        g.save(); g.scale(sign,1);
        path(g,'M3 196 Q10 146 40 139 C73 132 56 86 99 84 C136 83 107 42 141 31 Q124 50 130 64 Q134 92 101 94 Q75 92 76 121 Q78 143 50 145 L32 153Z',
          '#aa402a',sign>0 ? '#f89448' : '#9a4a31',3);
        path(g,'M3 106Q81 6 110 45 Q129 79 92 72 L104 62 Q84 59 76 75 L44 94 Q31 128 11 145Z',
          '#8c3027','#c4552e',4);
        poly(g,'#df7437',22,103,79,48,92,47,62,64);
        poly(g,'#f08942',16,143,39,114,37,126);
        g.restore();
      }
      g.save(); g.scale(.96,.84); g.rotate(-.18);
      peony(g,-12,82,.94,false); g.restore();
      poly(g,'#31142281',-143,2,142,9,125,44,-124,61);
      g.restore();
      g.save(); g.translate(13,32); beam(g,w-30,30,293); g.restore();
      poly(g,'#251b2d',1,13,w-2,12,w-20,43,18,50);
      poly(g,'#d86236',-6,9,20,-8,w+2,-8,w-1,11);
      poly(g,'#ffad52',-6,9,19,-7,w,-7,w-12,0);
      g.save(); g.translate(-6,5); beam(g,w+11,35,w); g.restore();
      poly(g,'#fff09f',1,4,31,0,w-3,-3,w-26,1,91,4);
      scumble(g,w+60,420,w);
    });
    c.drawImage(art,ledge.left-30,ledge.y-20);
  }
  function windowWood(c) {
    const art = texture('frame',244,244,g=>{
      g.translate(122,122);
      g.fillStyle = '#2b223955'; g.fillRect(-99,-99,198,198);
      for (let i = 0; i < 4; i++) {
        g.rotate(PI/2);
        path(g,'M-96 -52H-74V-74H-44V-40M-70 -96V-74M-22 -97V-57',null,'#3e1b24',13);
        path(g,'M-96 -52H-74V-74H-44V-40M-70 -96V-74M-22 -97V-57',null,'#c66032',6);
        path(g,'M-96 -54H-75V-77H-45',null,'#ffbd64',2);
        g.save(); g.translate(-115,-115); beam(g,230,20,183+i); g.restore();
        poly(g,'#d5803f',-111,-111,-92,-111,-106,-104,-111,-91);
      }
      disc(g,0,0,92,'#421b23');
      disc(g,0,0,88,'#db7a3f');
      disc(g,0,0,84,'#49232c');
      disc(g,0,0,80,'#353143');
      g.save(); g.scale(1.28,1.28); path(g,trefoil,'#833629','#f7a554',3); g.restore();
      scumble(g,244,244,42);
    });
    c.drawImage(art,-122,-122);
  }
  function stamp(c, x, y, scale) {
    c.save(); c.translate(x,y); c.scale(scale,scale);
    path(c,trefoil,'#fff1bb','#7d3321',9);
    path(c,trefoil,null,'#ffca67',4);
    for (let i = 0; i < 4; i++) {
      c.rotate(PI/2);
      path(c,'M0 0 Q-17 -25 0 -46 Q17 -25 0 0','#805027');
    }
    disc(c,0,0,7,'#ffc96e'); c.restore();
  }
  // A strip of cloth tied to the suspension cord shows the linkage in bay two.
  function ribbon(c) {
    const a = shutters[0], k = room ? .88 : 1.04;
    const knot = a.x-90*k, y = a.y-k*115-31;
    if (room) {
      const x = shutters[1].x+90*k;
      c.beginPath();
      c.moveTo(knot,y);
      c.bezierCurveTo(knot+132,y-41,x-174,y+12,x,y);
      c.strokeStyle='#ae3723'; c.lineWidth=6; c.stroke();
      c.strokeStyle='#ff9955'; c.lineWidth=1.3; c.stroke();
      disc(c,x,y,8,'#f97632');
      disc(c,x,y,5,'#b42821');
      if (turn && shutters[0].old !== shutters[0].phase) {
        // Follow the cord when a strike travels from left to right.
        const p = 1-turn/.31, q = 1-p;
        const u = q*q*q*knot + 3*q*q*p*(knot+132) + 3*q*p*p*(x-174) + p*p*p*x;
        const v = y + 3*q*p*(12*p-41*q);
        glow(c,u,v,52,.95);
        disc(c,u,v,6,'#fffbce');
      }
    }
    const t = elapsed*2.8;
    let u = knot, v = y, w = 7;
    for (let i=1; i<=38; i++) {
      const p = i/38, angle = p*10-t;
      const x = knot-p*(room ? 213 : 302);
      const next = y+sin(angle)*24*p+sin(p*6)*29+12*p;
      const r = 9*cos(angle*.69)*(.9-.28*p);
      poly(c,r>0 ? '#c33523' : '#852326',u+1,v-w,u+1,v+w,x,next+r,x,next-r);
      line(c,u,v-w,x,next-r,1.5,r>0 ? '#ff8151' : '#eb583a');
      u=x; v=next; w=r;
    }
    disc(c,knot,y,9,'#f27a37'); disc(c,knot,y,6,'#bc3324');
  }
  function lattice(c, s, i, eased) {
    const active = focus === i;
    const rotation = s.old + (s.old===s.phase ? 0 : eased);
    const k = room ? .88 : 1.04;
    const radius = k*115;
    for (const sign of [-1,1]) {
      const x = s.x+sign*radius*.78;
      line(c,x,-10,x,s.y-radius,9,'#4c2523');
      line(c,x+3,-10,x+3,s.y-radius,2.5,'#f4a34d');
      for (let j = 0; j < 4; j++) line(c,x-7,s.y-radius-j*5,x+7,s.y-radius-j*5-4,4,'#b5602c');
    }
    c.save();
    c.translate(s.x,s.y); c.scale(k,k);
    if (active || solved) glow(c,0,0,208,.72);
    windowWood(c);
    c.save();
    c.rotate(rotation*PI/2);
    const carving = texture('bloom',200,200,g=>{
      peony(g,100,100,.87,true);
      scumble(g,200,200,311);
    });
    c.drawImage(carving,-100,-100);
    glow(c,0,-77,40,.9);
    path(c,'M0 -92 Q23 -77 0 -55 Q-23 -77 0 -92','#fffad3','#eb8932',2);
    c.restore();
    c.save();
    c.rotate(s.target*PI/2);
    if (s.phase === s.target && (!turn || s.old === s.phase)) {
      glow(c,0,-105,56,.9);
      stamp(c,0,-106,.28);
    } else {
      // The dark hollow matches the tip of the bright rotating petal.
      const pulse = gentle ? .5 : .5+.5*sin(elapsed*4);
      glow(c,0,-106,43+12*pulse,.54);
      path(c,'M0 -87 Q-30 -112 0 -126 Q30 -112 0 -87Z','#592528','#ffdc76',5);
      path(c,'M0 -87 Q-30 -112 0 -126',null,'#fff9bc',3);
      disc(c,0,-107,3+2*pulse,'#ffdc76');
    }
    c.restore();
    if (active) {
      c.translate(0,110+sin(elapsed*4)*3);
      disc(c,0,0,25,'#ffda89'); disc(c,0,0,22,'#64251d');
      c.fillStyle='#fff2c5'; c.font='bold 26px KaiTi, serif'; c.textAlign='center'; c.textBaseline='middle';
      c.fillText('叩',0,1);
    }
    c.restore();
  }
  function bridge(c, eased) {
    const { gap, end, sill } = plan;
    const width = (end-gap)/shutters.length;
    if (!solved) {
      c.save(); c.setLineDash([5,16]);
      line(c,gap,sill,end,sill,3,'#fff7bacc'); c.restore();
    }
    shutters.forEach((s,i)=>{
      const x = gap+width*i;
      const y = sill+offset(s,s.old)*(1-eased)+offset(s,s.phase)*eased;
      const lit = s.phase === s.target && (!turn || s.old === s.phase);
      const beam = c.createLinearGradient(s.x,s.y,x+width/2,y);
      beam.addColorStop(0,'#ffe79503');
      beam.addColorStop(.82,lit ? '#ffdb7152' : '#ffd08a32');
      beam.addColorStop(1,'#fff4a88a');
      poly(c,beam,s.x-64,s.y-30,s.x+49,s.y-75,x+width,y,x,y);
      c.save();
      c.translate(x,y);
      c.globalAlpha = lit ? (solved ? 1 : .8) : .48;
      const fade = c.createLinearGradient(0,0,0,102);
      fade.addColorStop(0,lit ? '#fff29c' : '#ffc071');
      fade.addColorStop(.24,'#ffbb5288'); fade.addColorStop(1,'#f4923100');
      c.fillStyle=fade; c.fillRect(0,0,width,102);
      const n = Math.round(width/62);
      const unit = width/n;
      for (let j = 0; j < n; j++) {
        const cx = (j+.5)*unit;
        poly(c,'#fff1aa',cx-unit/2,0,cx,34,cx+unit/2,0,cx,25);
        c.save(); c.translate(cx,30); c.scale(.34,.34);
        path(c,flower,'#f29a4b70','#ffec9e',5); c.restore();
      }
      if (!solved) c.setLineDash(lit ? [17,6] : [5,12]);
      line(c,0,3,width,3,7,'#ffe180');
      line(c,0,0,width,0,3+flash*5,'#fffbd8');
      c.restore();
    });
  }
  // Loose petals follow the light from the carved peony to the window seal.
  function driftingPetals(c) {
    if (gentle) return;
    c.save();
    const a = shutters[0];
    for (let i = 0; i < 15; i++) {
      const p = (elapsed*(.081+.011*(i%4)) + i*.387)%1;
      const angle = p*PI*4 + i*2.6;
      const flight = i%3 === 0;
      const x = flight ? a.x + p*(plan.exit-a.x) : 1540 - p*1620;
      const y = flight ? a.y - 145*sin(p*PI)+117*p : 145+(i*127)%500+p*188;
      const scale = flight ? .66 : .3 + (i%5)*.14;
      c.save();
      c.globalAlpha = min(1, 8*p, 8*(1-p))*(flight ? .97 : .66);
      c.translate(x+16*sin(angle), y+22*cos(angle));
      c.rotate(angle*.84);
      c.scale(scale,scale*cos(angle*1.25));
      path(c,'M-14 3 Q-12 -12 1 -7 L2 -4 Q9 -10 17 -1 Q6 10 -14 3', flight ? '#ffd680' : '#e96a39');
      path(c,'M-14 3 Q-2 3 12 -3 Q4 6 -14 3','#fff1ab');
      c.restore();
    }
    c.restore();
  }
  // A short red silk pendant catches the same breeze as the linking ribbon.
  function pendant(c,x,phase) {
    const wind = gentle ? 0 : sin(elapsed*2+phase);
    c.save(); c.translate(x,0);
    c.rotate(.04*wind);
    line(c,0,-5,0,116,5,'#742127');
    line(c,1,-5,1,116,1.6,'#f38338');
    c.translate(0,120);
    for (let i=0; i<4; i++) {
      c.rotate(PI/2);
      path(c,'M-7 -7 L-4 -22 L0 -27 L5 -22 L7 -7Z','#ae3522','#5e1b22',2);
      path(c,'M-5 -7 L0 -23 L4 -7Z','#f57a37');
    }
    disc(c,0,0,11,'#702528');
    disc(c,1,-1,8,'#ffac4b');
    disc(c,2,-3,4,'#ffe59b');
    c.translate(0,29); c.rotate(.09*wind);
    path(c,'M-4 0 Q-10 40 -12 77 L-5 69 L-2 78 L2 52 L7 75 L13 74 Q5 52 5 0Z','#9b3024');
    path(c,'M-4 2 L-9 69 L-2 37 L1 67 L2 14 L7 71 L5 2Z','#de4824');
    line(c,-7,0,7,0,7,'#ffbb54');
    line(c,3,5,5,39,2,'#ff9f44');
    c.restore();
  }
  function draw(c) {
    const eased = smooth(1-turn/.31);
    c.save();
    c.globalAlpha = .72;
    for (let i = 0; i < 27; i++) {
      const p = elapsed*.68+i;
      const y = 800-((elapsed*21+i*109)%690);
      const x = (i*373+50*sin(p)+1600)%1600;
      disc(c,x,y,1.6+1.42*sin(2*p),'#ffe59f');
    }
    c.globalAlpha=1;
    bridge(c,eased);
    shutters.forEach((s,i)=>lattice(c,s,i,eased));
    ribbon(c);
    pendant(c,110,0);
    pendant(c,1495,2.2);
    ledges.slice(0,3).forEach(ledge=>corbel(c,ledge));
    driftingPetals(c);
    const tx = plan.exit, ty = plan.sill-89+sin(elapsed*2)*6;
    const pickup = complete ? 1 : crossing ? smooth(1-crossing/.69) : 0;
    const fishX = fish.x+(tx-fish.x)*pickup;
    c.save();
    c.globalAlpha = solved ? 1 : .48;
    glow(c,tx,ty,123+pickup*70,.98-.36*pickup);
    if (pickup < 1) {
      c.globalAlpha *= 1-pickup;
      stamp(c,tx,ty,(.76+sin(elapsed*3)*.04)*(1-.6*pickup));
    }
    c.restore();
    if (fish.floor >= 0) {
      c.fillStyle='#4420277d'; c.beginPath();
      c.ellipse(fishX,fish.y+1,45-12*pickup,5,0,0,PI*2); c.fill();
    }
    for (const p of sparkles) {
      const a = p.life/p.max;
      c.globalAlpha = min(1,a*2);
      line(c,p.x,p.y,p.x-p.vx*.035,p.y-p.vy*.035,4*a+1,'#ffefa4');
    }
    c.globalAlpha=1;
    const spin = sin(action/.31*PI);
    if (!miss) api.fish(c,fishX-12*fish.face*spin,
      fish.y-47-3*sin(elapsed*4)-spin*41-42*pickup,150,fish.face);
    // Only the change of room fades to light. Keep the full final frame for the ink wash.
    if ((crossing && !room) || welcome) {
      c.globalAlpha = welcome ? welcome/.42 : smooth(1-crossing/.69);
      c.fillStyle='#fff5d8'; c.fillRect(0,0,1600,900);
    }
    c.restore();
  }
  enter(0);
  return { step, draw, debug: () => ({
    room: room+1, ...fish, focus, phases: shutters.map(s=>s.phase),
    targetPhases: shutters.map(s=>s.target),
    solved, turn, checkpoint, crossing, complete, miss,
  }) };
};
