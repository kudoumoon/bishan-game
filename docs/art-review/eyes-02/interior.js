// Standalone look-development plate. The cuts are projected towards a shared
// vanishing point. Each face has its own grain aligned with the direction of cut.
window.paintMortiseStudy = function paintMortiseStudy(c, hall) {
  'use strict';
  const {PI,sin,cos,hypot,max,min}=Math;
  const focus=[1148,443];
  let seed=74731;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const mix=(p,q,t)=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])];
  const far=(p,k)=>mix(focus,p,k);
  function path(points){
    c.beginPath();
    for (const p of points)c.lineTo(...p);
    c.closePath();
  }
  function flat(p,color,alpha=1){
    path(p);c.fillStyle=color;c.globalAlpha=alpha;c.fill();c.globalAlpha=1;
  }
  function ink(p,color,width,alpha=1){
    c.beginPath();
    for(const pt of p)c.lineTo(...pt);
    c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=alpha;c.stroke();c.globalAlpha=1;
  }
  function gradient(p,q,colors){
    const g=c.createLinearGradient(...p,...q);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  const palettes={
    splint:['#72393c','#b05738','#fa9651','#ffde85'],
    light:['#633344','#af4f36','#f59349','#ffbd61'],
    lit:['#36304b','#80373a','#bd5331','#f88840'],
    warm:['#282941','#462339','#8c3435','#b34d34'],
    violet:['#181d37','#262744','#433144','#7f3936'],
    dark:['#111932','#161c31','#262442','#372b42'],
    deep:['#11142d','#171933','#1a243d','#383045'],
  };
  const length=(p,q)=>hypot(q[0]-p[0],q[1]-p[1]);
  function face(quad,key,end=false,lip=0){
    const [p,q,r,s]=quad;
    const colors=palettes[key],hot=key==='light'||key==='splint';
    const tone=hot?'#ffe3a3':'#ffa45c';
    const h=length(p,s),w=length(p,q);
    const point=(u,v)=>mix(mix(p,s,v),mix(q,r,v),u);
    flat(quad,gradient(point(-.06,.14),point(1,.84),colors));
    c.save();c.clip();
    // Irregular growth rings and splits on a tenon cut across the grain.
    if(end) {
      const xo=random()*.7,yo=random();
      const ratio=length(p,q)/length(p,s);
      for(let i=0;i<55;i++){
        const rad=.05+i*.022+random()*.007,marks=[];
        for(let a=0;a<6.4;a+=.071){
          const d=rad+.014*cos(4*a+rad*7)+.01*sin(a*3+rad*3)+.002*sin(a*19);
          marks.push(point(xo+d*(cos(a)+.11*sin(a)),yo+d*sin(a)*ratio*.83));
        }
        ink(marks,random()>.3?'#1a1729':tone,.8+random()*4.5,.07+random()*.18);
      }
      for(let i=0;i<7;i++){
        const x=random(),y=i%2,endY=y+(y?-.38:.38)*random();
        flat([point(x-.015,y),point(x+.02,endY*.4+y*.6),point(x-.01,endY),point(x+.002,y)],'#1c1627',.65);
      }
    }else{
      // Broken strips of latewood, chisel gouges and coarse dry strokes.
      const knots=Array.from({length:3},()=>[random(),random(),random()*.12+.04]);
      const warp=(u,v)=>{
        let j=.009*sin(u*13+v*8)+.012*cos(7*u-5*v);
        for(const [x,y,f] of knots) j+=(v-y)*.28*Math.exp(-((x-u)**2+1.5*(y-v)**2)/(f*f));
        return point(u,v+j);
      };
      for(let i=0;i<min(190,h*.42+18);i++){
        const v=random()*1.15-.075,d=random()*.11+.06;
        const u=random()*1.2-.23;
        const wide=.006+random()**2*.032;
        const e=Math.min(1.1,u+(random()>.6?.9:d));
        const top=[],bot=[];
        for(let j=0;j<=9;j++){
          const x=u+(e-u)*j/9;
          top.push(warp(x,v+.005*random()));
          bot.unshift(warp(x,v+wide*(1+random()*.5)*sin(j*PI/9)));
        }
        flat([...top,...bot],random()>.43?'#190f2b':tone,.03+.17*random());
      }
    }
    for(let i=0;i<min(980,w*h/500+75);i++){
      const u=random(),v=random(),a=(.014+random()*.086)*(end?.38:1);
      const b=random()**3*.029+.003;
      flat([point(u,v),point(u+a,v-b*.21),point(u+a*.56,v+b),point(u-a*.3,v+b*.27)],
        ['#100f26',tone,'#ff8144','#627597'][i%4],.04+.17*random());
    }
    const edge=gradient(point(.5,0),point(.5,.08),['#100e275b','#1b162900']);
    flat(quad,edge);
    c.restore();
    if(lip){
      const a=lip===1?0:1;
      flat([point(0,a),point(1,a),point(1,a+(a?-.014:.014)),point(.45,a+(a?-.024:.024))],tone,.65);
      for(let i=0;i<24;i++){
        const x=random();
        ink([point(x,a),point(min(1,x+random()*.09),a+(random()-.5)*.01)],tone,random()*3+.4,.8);
      }
    }
  }
  // Front cut, top / lower shoulder and side of a timber extending away.
  function timber(x,y,w,h,k,front,side,cap,across=false){
    const p=[x,y],q=[x+w,y],r=[x+w,y+h],s=[x,y+h];
    const away=a=>far(a,k);
    if(y>focus[1])face([p,away(p),away(q),q],cap,false,1);
    if(y+h<focus[1])face([s,away(s),away(r),r],cap);
    if(x>focus[0])face([s,away(s),away(p),p],side,false,1);
    if(x+w<focus[0])face([q,away(q),away(r),r],side,false,1);
    face([p,q,r,s],front,!across,y>focus[1]?1:0);
  }
  function sun(x,y,rad,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,rad);
    g.addColorStop(0,'#ffda92');g.addColorStop(.24,'#ffb55ea6');g.addColorStop(1,'#ff854200');
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=alpha;
    c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2);c.restore();
  }
  function motes(n,x,y,w,h){
    for(let i=0;i<n;i++){
      const u=x+random()*w,v=y+random()*h,r=random()**3*3+.28;
      flat([[u,v],[u+r*1.3,v-r],[u+r,v+r],[u-r,v+r*.65]],'#ffe8a9',.12+random()*.65);
    }
  }
  function shaving(x,y,s,angle){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
    for(let i=0;i<74;i++){
      const f=t=>[32*cos(t)+16*t,33*sin(t)-3*t];
      const t=i*.108,p=f(t),q=f(t+.12);
      const width=a=>17*sin(a*.38)*sin(a+.8);
      flat([p,q,[q[0]-width(t+.12),q[1]+width(t+.12)*.8],[p[0]-width(t),p[1]+width(t)*.8]],
        sin(t)>.12?'#ffce79':'#c35b32');
      ink([p,q],'#ffe596',2,.8);
    }
    c.restore();
  }
  c.save();
  c.translate(...focus);c.rotate(-.068);c.translate(-focus[0],-focus[1]);
  // The suspended peony window at the far end is from the project's hall.
  c.fillStyle='#30233a';c.fillRect(-200,-200,2360,1530);
  c.drawImage(hall,focus[0]-1387*1.44,focus[1]-270*1.44,1672*1.44,940*1.44);
  flat([[350,34],[1800,34],[1800,880],[350,880]],'#ffe2a3',.16);

  // Far mortise. Its stepped profile leads into the workshop light.
  timber(410,122,488,846,.82,'warm','light','lit');
  timber(1417,22,530,906,.73,'violet','lit','lit');
  timber(375,-168,1500,378,.76,'warm','light','lit',true);
  timber(490,728,1330,320,.72,'warm','lit','splint',true);
  timber(650,611,403,163,.77,'lit','light','splint');
  timber(1298,636,400,122,.76,'lit','light','splint');
  ink([[922,246],[1360,267],[1359,581]],'#ffdb8f',6,.9);
  sun(942,250,330,.98);sun(1361,560,290,.63);

  // Overlapping tenons, open notches and a stair of exposed end cuts.
  timber(-117,-110,872,1220,.37,'violet','warm','warm');
  timber(1590,-104,700,1450,.38,'violet','warm','violet');
  timber(1505,400,559,680,.45,'warm','lit','light');
  timber(1554,-67,588,411,.41,'violet','warm','lit');
  timber(-120,782,2300,684,.5,'violet','lit','light',true);
  timber(610,782,675,346,.41,'warm','lit','splint');
  timber(239,683,646,447,.55,'warm','lit','light');
  timber(-42,277,609,401,.36,'violet','lit','light');
  timber(-180,380,460,990,.3,'deep','violet','lit');
  timber(1705,741,484,497,.41,'dark','lit','light');
  timber(1390,906,400,445,.43,'warm','lit','light');
  timber(-326,-506,2600,479,.49,'deep','warm','violet',true);
  timber(67,-231,643,338,.39,'dark','warm','lit');
  timber(1329,-271,812,311,.45,'violet','lit','warm');

  // Light catches the torn end fibres rather than uniformly outlining edges.
  for(const [x,y,w] of [[610,683,274],[905,782,337],[1400,906,316],[245,277,320],[1510,400,385]]){
    for(let i=0;i<22;i++){
      const u=x+w*random(),j=2+random()**4*30;
      flat([[u,y],[u+random()*14,y+2],[u+j*1.3,y-j]],'#ffd57a',.16+random()*.62);
    }
  }
  c.save();c.globalCompositeOperation='screen';
  for(const [x,y,width,a] of [[970,241,85,.22],[1042,241,18,.17],[1072,241,122,.10],[1306,250,37,.14],[1347,250,15,.18]]){
    flat([[x,y],[x+width,y],[x-580+width*2,1070],[x-611,1070]],gradient([x,y],[x-530,984],['#ffdc8f','#ff994c00']),a);
  }
  c.restore();
  motes(295,394,154,1236,737);
  sun(945,270,529,.38);
  shaving(699,440,.65,-1.07);
  shaving(1241,605,.32,-.35);

  // An unbroken four-lobed inlay in the next ledge.
  c.save();c.translate(1070,887);c.rotate(.04);
  const petal=new Path2D('M-21 -21 A21 21 0 0 1 21 -21 A21 21 0 0 1 21 21 A21 21 0 0 1 -21 21 A21 21 0 0 1 -21 -21Z');
  c.strokeStyle='#582431';c.lineWidth=10;c.stroke(petal);
  c.strokeStyle='#ffd177';c.lineWidth=6;c.stroke(petal);
  for(let i=0;i<4;i++){
    c.rotate(PI/2);c.beginPath();c.moveTo(0,-2);c.quadraticCurveTo(10,-12,0,-25);
    c.quadraticCurveTo(-10,-12,0,-2);c.fillStyle='#ffe4a3';c.fill();
  }
  sun(0,0,129,.28);c.restore();

  // Closest cut shoulders pass out of focus into blue shadow.
  timber(-359,815,595,607,.54,'deep','dark','warm');
  timber(-320,1200,2500,328,.73,'deep','dark','violet',true);
  timber(2047,296,305,1267,.61,'deep','dark','lit');
  motes(72,164,345,1669,614);
  c.restore();
};
