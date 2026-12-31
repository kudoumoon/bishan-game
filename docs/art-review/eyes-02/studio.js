// Static colour studies only. Run directly from studio.html using keys 1–4.
// No simulation, audio, storage, or access to an active play session.
(() => {
  'use strict';
  const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
  const W=1920,H=1080,{PI,sin,cos}=Math;
  const timber=window.createTimber();
  const hall=new Image();
  let seed=129;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const grad=(g,stops)=>{
    stops.forEach(([at,col])=>g.addColorStop(at,col));
    return g;
  };
  function circle(x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=fill;c.fill();
  }
  function patch(points,fill){
    c.beginPath();for(const p of points)c.lineTo(...p);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function ray(x,y,rx,ry,color){
    c.save();c.translate(x,y);c.scale(rx,ry);
    circle(0,0,1,grad(c.createRadialGradient(0,0,0,0,0,1),[[0,color],[1,'#ffedb400']]));
    c.restore();
  }
  function angle(e){
    const u=cos(e.yaw),v=sin(e.yaw),h=cos(e.pitch),k=sin(e.pitch);
    const right=[u,0,-v],up=[-v*k,h,-u*k],forward=[v*h,k,u*h];
    function project(x,y,z){
      const dot=b=>(x-e.x)*b[0]+(y-e.y)*b[1]+(z-e.z)*b[2];
      const d=dot(forward);
      return {x:800+dot(right)*e.lens/d,y:450-dot(up)*e.lens/d,z:d};
    }
    return {right,up,forward,project};
  }
  const joints=[-2.86,2.86].map((x,i)=>({x,y:i ? .66 : 0,near:5.8,far:10,ratio:i ? .46 : .58,radius:1.33}));
  const primary={x:-1.25,y:.46,z:.25,pitch:-.028,yaw:-.25,lens:1410};
  function binding(at){
    c.save();c.translate(at.x*1.2,at.y*1.2);
    function fill(shape,color){c.fillStyle=color;c.fill(new Path2D(shape))}
    const scarlet=grad(c.createLinearGradient(-158,29,0,12),[[0,'#af2f27'],[.23,'#f85f24'],[.56,'#b42918'],[.92,'#f95721'],[1,'#ff9463']]);
    fill('M-6 1 C-62 -9 -62 51 -110 48 Q-148 43 -175 65 L-160 68 L-177 84 C-129 52 -96 81 -65 54 C-44 36 -34 13 -5 10Z','#701f23');
    fill('M-10 -3 C-52 -8 -64 38 -101 44 C-122 48 -144 39 -187 62 L-162 63 L-176 77 C-132 51 -97 74 -68 46 C-43 18 -29 9 -7 7Z',scarlet);
    fill('M-65 43 Q-95 65 -118 61 Q-149 54 -169 69 Q-151 51 -126 53 C-107 53 -87 58 -65 43','#ff9676');
    fill('M-9 9 Q-56 0 -80 81 Q-96 123 -135 128 L-124 115 L-142 113 Q-120 107 -109 92 C-72 20 -61 -9 -9 3Z','#8b2221');
    fill('M-11 2 C-54 -3 -75 68 -89 95 Q-108 121 -135 128 L-125 116 L-144 112 C-71 87 -109 -17 -11 2Z',scarlet);
    fill('M-94 74 Q-107 102 -137 110 L-122 112 Q-98 105 -94 74','#ff8b4a');
    for(let i=0;i<4;i++){
      c.save();c.translate(0,-16+10*i);c.rotate(i===3?-.23:.1);
      fill('M-23 -6 Q2 -12 22 -6 L25 4 Q3 15 -23 7Z','#9a2217');
      fill('M-23 -5 Q-5 -14 22 -6 L24 1 Q-3 -1 -20 4Z','#eb4318');
      fill('M-10 -7 Q5 -10 19 -6 L22 -2 L8 -4Z','#ffbf65');c.restore();
    }
    c.restore();
  }
  function gallery(e=primary){
    c.drawImage(hall,0,0,W,H);
    const cam=angle(e);
    const state={eye:e,joints,level:0,fit:[0,0],phase:'hunt',time:1.86,clock:3,
      ping:3,reduced:false,orientation:0,aligned:false};
    c.save();c.scale(1.2,1.2);timber(c,state,cam);c.restore();
    const near=cam.project(-2.86,0,5.8),far=cam.project(-2.86,0,10);
    binding(cam.project(-3.272,.724,5.8));
    c.save();c.globalCompositeOperation='screen';
    const shade=grad(c.createLinearGradient(1770,0,410,960),[[0,'#ffcb7773'],[.48,'#ffab5040'],[1,'#ffe6a800']]);
    for(const [x,w,weight] of [[1490,60,.31],[1560,207,.46],[1800,28,.25],[1840,77,.36],[1940,180,.29],[2310,174,.24]]){
      c.globalAlpha=weight;patch([[x,-4],[x+w,-4],[x-1365+w*1.56,H],[x-1400,H]],shade);
    }
    ray(1650,32,730,635,'#ffbf5688');
    ray(1200,70,650,415,'#ffd77daa');
    c.globalAlpha=1;ray(near.x*1.2,near.y*1.2,160,155,'#ffac3042');
    ray(far.x*1.2,far.y*1.2,157,166,'#ffa22f23');
    for(let i=0;i<16;i++){
      const f=i/16;
      const x=1.2*(near.x*(1-f)+far.x*f),y=1.2*(near.y*(1-f)+far.y*f);
      circle(x,y+rand()*3,rand()*1.8+1,'#ffeeb095');
    }
    c.restore();
    return {near,far};
  }
  function air(inside){
    c.save();
    const shade=grad(c.createRadialGradient(950,475,382,950,475,1137),
      [[0,'#14173500'],[.6,'#0e14301b'],[1,inside?'#03082375':'#05173191']]);
    c.fillStyle=shade;c.fillRect(0,0,W,H);
    c.globalCompositeOperation='screen';
    for(let i=0;i<125;i++){
      const x=rand()*W,y=rand()*H,r=.47+2.1*rand()**3;
      c.globalAlpha=.14+rand()*.66;
      if(i%4===1)ray(x,y,r*4,r*4,'#ffb34355');
      circle(x,y,r,'#fff2bd');
    }
    c.restore();
  }
  // A glancing reflection of the hall skylight in a nearly clear bubble.
  function pearl(x,y,r,opacity,ink=false,tilt=0){
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(r,r);c.globalAlpha=opacity;
    const cold=ink?'#456568':'#92e9ff',warm=ink?'#d6e8e5':'#ffce84',white=ink?'#ffffff':'#fffdf1';
    const rim=grad(c.createRadialGradient(0,0,.05,-.015,.026,1.01),
      [[0,cold+'00'],[.54,cold+'07'],[.79,cold+'25'],[.91,cold+'52'],[.949,ink?'#31484b5a':'#23476945'],[1,white+'6a']]);
    circle(0,0,1,rim);
    c.beginPath();c.arc(0,0,1,0,PI*2);c.clip();
    const inner=grad(c.createLinearGradient(.7,-.92,-.78,.89),
      [[0,warm+'8e'],[.21,white+'16'],[.45,warm+'00'],[.78,cold+'00'],[1,cold+'86']]);
    c.fillStyle=inner;c.fillRect(-1,-1,2,2);
    c.lineCap='round';
    function arc(rad,start,end,size,color){
      c.beginPath();c.arc(0,0,rad,start,end);c.lineWidth=size;c.strokeStyle=color;c.stroke();
    }
    const width=Math.min(.1,Math.max(.014,1.14/r));
    arc(.981,.06,2.37,width,cold+'9c');
    arc(.985,2.56,4.1,width,white+'bc');
    arc(.986,4.28,6.03,width,warm+'dd');
    arc(.94,4.77,5.69,width*1.65,white+'d6');
    arc(.895,1.38,2.15,width*1.08,cold+'aa');
    arc(.835,2.01,2.39,width*1.1,white+'86');
    c.fillStyle=white+'d4';
    c.fill(new Path2D('M.05 -.838 Q.32 -.88 .60 -.591 L.49 -.483 Q.38 -.653 .034 -.72Z'));
    circle(.67,-.43,.043,white+'ed');
    circle(-.46,.58,.024,white+'c3');
    if(r>18){
      c.save();c.rotate(.49);
      for(let i=0;i<4;i++)for(let j=0;j<2;j++){
        const a=-.66+.195*i,b=-.69+.127*j+.14*i;
        patch([[a,b],[a+.162,b+.1],[a+.144,b+.194],[a-.015,b+.09]],white+(i===1?'38':'25'));
      }
      c.restore();
    }
    c.restore();
  }
  function edges(jump,ink,inside){
    const items=jump ? [
      [21,855,58,.72],[105,782,19,.75],[68,723,9,.69],[34,538,25,.63],[122,470,7,.62],[159,384,13,.62],
      [1816,899,12,.8],[1896,742,37,.88],[1832,611,18,.76],[1877,548,7,.84],[1785,328,12,.65],[1832,240,33,.77]
    ]:inside ? [
      [33,612,41,.77],[112,534,15,.84],[84,464,7,.74],[1874,799,26,.82],[1795,847,9,.64],[1824,236,12,.63]
    ]:[
      [13,787,52,.8],[104,698,21,.85],[63,645,8,.84],[134,557,6,.74],[1853,378,33,.86],[1796,277,12,.75],[1908,188,16,.56]
    ];
    for(const [x,y,r,v] of items)pearl(x,y,r,v,ink,.12* Math.sin(x));
  }
  function jumpTips(){
    // The two tips are deliberately staggered rather than a persistent pair.
    for(const side of [-1,1]){
      c.save();c.beginPath();c.rect(side<0?0:W/2,0,W/2,H);c.clip();
      c.translate(side<0?-89:W+102,side<0?91:40);
      c.scale(1.2,1.2);if(side>0)c.translate(-1600,0);
      window.drawKoukouFins(c,{time:1.06,motion:.85,turn:.61,knock:.15});
      c.restore();
    }
    c.save();c.lineCap='round';
    for(const [x,y,way] of [[76,907,1],[1856,876,-1]]){
      for(let j=0;j<3;j++){
        const ox=x+way*j*18,oy=y+15*j;
        c.strokeStyle=grad(c.createLinearGradient(0,oy+45,0,oy-110),[[0,'#fff1bf26'],[.36,'#fbe8be9c'],[1,'#c3edff00']]);
        c.beginPath();c.lineWidth=1.65-j*.44;
        c.moveTo(ox,oy+44);
        c.quadraticCurveTo(ox+way*32,oy-22,ox+way*(10+j*6),oy-112);c.stroke();
      }
    }
    c.restore();
  }
  function spiritSight(){
    // The distant gallery dissolves into blank paper. In the cutaway, the
    // narrow vertical key and the slot behind the mortise share a centre line.
    c.save();
    const paper=grad(c.createRadialGradient(963,584,140,957,559,973),
      [[0,'#ffffff29'],[.55,'#ffffffaa'],[.9,'#ffffffef'],[1,'#ffffffff']]);
    c.fillStyle=paper;c.fillRect(0,0,W,H);
    function brush(d,w,color){
      const path=new Path2D(d);c.save();
      c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;
      c.lineWidth=w;c.stroke(path);
      for(let i=0;i<15;i++){
        c.save();c.globalAlpha=.21;c.translate((rand()-.5)*w*2,(rand()-.5)*w*2);
        c.lineWidth=rand()*w*.32;c.stroke(path);c.restore();
      }
      c.restore();
    }
    // Inky branch and bamboo leaves over untouched white paper.
    c.save();c.translate(W+42,-42);
    brush('M20 -26 Q-32 72 -373 184 Q-470 228 -565 221',6,'#304047b0');
    brush('M-153 115 Q-186 152 -234 273',3,'#334040cd');
    brush('M-22 50 Q-140 34 -275 64',4,'#303d4099');
    function leaf(x,y,a,l,w,col){
      c.save();c.translate(x,y);c.rotate(a);c.scale(l/100,w/19);
      c.fillStyle=col;c.fill(new Path2D('M0 0 Q31 -20 104 -4 Q62 -7 35 4 Q14 9 0 0'));
      brush('M0 0 Q34 -17 105 -4',1,col);c.restore();
    }
    for(const [x,y,a,l] of [[-117,100,1.48,196],[-121,105,1.17,132],[-121,100,2.21,190],[-196,185,1.77,159],[-192,184,2.37,117],[-220,234,.98,138],[-229,252,1.95,102],[-258,147,2.28,167],[-264,150,2.85,136],[-366,181,2.02,113],[-364,184,2.67,208],[-414,199,-2.90,165],[-146,43,2.91,180],[-271,63,2.54,125],[-60,75,1.2,179]]){
      leaf(x,y,a,l,13+21*rand(),rand()>.43?'#142328e6':'#30444bac');
    }
    c.restore();
    // Reassert both incomplete quatrefoil marks with dark brush strokes.
    brush('M902 481 C855 492 856 560 797 577 Q776 581 770 622 Q771 657 799 668 C856 687 846 730 899 744',8,'#24474b');
    brush('M1100 433 Q1153 440 1158 478 C1164 521 1219 505 1229 566 Q1227 603 1196 608 C1146 621 1176 676 1100 699',7,'#274447');
    const front=[[1022,536],[1190,536],[1190,609],[1022,609]];
    const back=[[1240,475],[1372,475],[1372,532],[1240,532]];
    function strokeFace(pts,col,line='#203e40',width=2) {
      patch(pts,col);c.strokeStyle=line;c.lineWidth=width;c.stroke();
    }
    // Lower corner of the pocket, with end grain and a transverse key.
    strokeFace([front[0],back[0],back[3],front[3]],'#50798199');
    strokeFace([front[3],back[3],back[2],front[2]],'#376267bd');
    strokeFace(back,'#294549b3');
    strokeFace([front[0],back[0],back[1],front[1]],'#edf8f8b5');
    strokeFace([front[1],back[1],back[2],front[2]],'#95bdbc50');
    strokeFace(front,'#13282c99','#13282c',3.5);
    for(let n=0;n<38;n++){
      const v=rand()*66;
      const start=1024+rand()*146;
      patch([[start,541+v],[start+rand()*18,539+v],[start+rand()*35,541+v]],'#f2fbfa37');
    }
    const x=1225,y=477;
    strokeFace([[x,y-104],[x+49,y-104],[x+49,y+63],[x,y+63]],'#e7f0eebd');
    strokeFace([[x+49,y-104],[x+70,y-115],[x+70,y+51],[x+49,y+63]],'#417779bf');
    strokeFace([[x,y-104],[x+49,y-104],[x+70,y-115],[x+21,y-115]],'#537874d9');
    for(let j=0;j<7;j++){const a=x+4+rand()*39;patch([[a,y-97],[a+1,y-97],[a+rand()*3,y+40]],'#18414770')}
    c.save();c.translate(x+24,y-63);c.strokeStyle='#2c555a';c.lineWidth=3;
    c.stroke(new Path2D('M-8 -8a8 8 0 0 1 16 0a8 8 0 0 1 0 16a8 8 0 0 1-16 0a8 8 0 0 1 0-16'));c.restore();
    brush('M816 601 L963 601 L963 656 L816 656Z',3,'#193333');
    const edge=grad(c.createLinearGradient(798,602,946,656),[[0,'#54878bce'],[1,'#1a474aee']]);
    patch([[819,605],[960,605],[960,653],[819,653]],edge);
    patch([[877,628],[891,614],[906,628],[891,642]],'#edfffa');
    c.save();c.setLineDash([3,10]);c.lineCap='round';c.lineWidth=3.5;c.strokeStyle='#427676';
    c.beginPath();c.moveTo(966,622);c.lineTo(1022,576);c.stroke();c.restore();
    // A receding dry stroke, split into bristles along the outside edge.
    c.fillStyle='#6481842c';
    c.fill(new Path2D('M-20 909 Q90 1008 237 1029 Q451 1061 711 982 Q508 1088 395 1100 L-20 1100Z'));
    for(let i=0;i<154;i++){
      const u=rand(),t=78*u,dy=rand()*18;
      c.globalAlpha=(1-u)*.36+.04;c.strokeStyle=rand()<.42?'#39575c':'#112329';
      c.lineWidth=.55+rand()*4*(1-u);c.beginPath();
      c.moveTo(-12,890+t+dy);
      c.bezierCurveTo(73,996+t,249,1080+t*.48,468+rand()*219,1016+t*.7-rand()*55);
      c.stroke();
    }
    for(let i=0;i<42;i++){
      c.globalAlpha=rand()*.55;circle(12+rand()*390,947+rand()*102,rand()**5*8+.4,'#182b2d');
    }
    c.restore();
  }
  function drawStudy(key){
    seed=2913;
    c.save();c.clearRect(0,0,W,H);
    const inside=key==='inside',jump=key==='jump',ink=key==='ink';
    if(inside)window.paintMortiseStudy(c,hall);
    else gallery();
    air(inside);
    if(ink){
      const print=window.createInkPrint(canvas,hall,{x:900,y:500},()=>{});
      print.paint(c,2.38);
      spiritSight();
    }
    edges(jump,ink,inside);
    if(jump)jumpTips();
    c.restore();
  }
  const views=['still','jump','inside','ink'];
  window.drawStudy=drawStudy;
  hall.src='../../../v2/art/hall.webp';
  hall.decode().then(()=>{
    drawStudy(views.includes(location.hash.slice(1))?location.hash.slice(1):views[0]);
    window.studioReady=true;
    window.addEventListener('keydown',e=>{if(views[Number(e.key)-1])drawStudy(views[Number(e.key)-1])});
  });
})();
