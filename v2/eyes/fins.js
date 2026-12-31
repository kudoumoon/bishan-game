// Camera-space porcelain fins. The shoulder stays below the field of view.
(() => {
  'use strict';
  const outline = new Path2D('M-16 -25 C75 -28 95 -75 194 -67 C246 -63 282 -38 268 1 C254 38 186 62 128 53 C64 43 42 27 -16 24Z');
  const flower = new Path2D('M-12 -12 C-11 -28 12 -28 12 -12 C28 -12 28 11 12 12 C12 28 -12 28 -12 12 C-28 12 -28 -12 -12 -12Z');
  const petal = new Path2D('M0 0 Q-6 -8 0 -16 Q6 -8 0 0');
  const painted = [];

  function rosette(c, color) {
    c.save();
    c.translate(148,-7);
    c.transform(1,-.06,.07,.85,0,0);
    c.strokeStyle=c.fillStyle=color;
    c.lineWidth=3.5;
    c.stroke(flower);
    for (let i=0;i<4;i++) {
      c.fill(petal);
      c.rotate(Math.PI/2);
    }
    c.restore();
  }

  // Bake the bristles and painted planes once. Both palettes share the same
  // brush positions, so the glaze can turn to ink without a texture jump.
  function glaze(ink) {
    const canvas=document.createElement('canvas');
    canvas.width=600; canvas.height=292;
    const c=canvas.getContext('2d');
    c.setTransform(2,0,0,2,40,148);
    const colors=ink
      ? ['#121e20','#243438','#395154','#536e71','#749093','#9fb7b7','#d8e5e4','#ffffff']
      : ['#101433','#17245b','#223883','#3356af','#527ccc','#90beec','#ffba79','#fff0c6'];
    const paint=(shape,shade,alpha=1)=>{
      c.globalAlpha=alpha;
      c.fillStyle=colors[shade];
      c.fill(new Path2D(shape));
    };
    c.strokeStyle=colors[0];
    c.lineWidth=4;
    c.stroke(outline);
    c.clip(outline);
    const g=c.createLinearGradient(129,-69,142,57);
    [0,.07,.22,.44,.61,.74,.98].forEach((t,i)=>g.addColorStop(t,colors[[6,5,4,3,2,1,0][i]]));
    c.fillStyle=g;
    c.fillRect(-20,-74,300,146);
    paint('M-16 -16 Q110 -47 174 -58 L129 -33 L181 -47 Q90 -5 -16 14Z',2,.64);
    paint('M-16 28 Q70 13 116 38 L104 31 Q219 45 270 -21 L289 28 L197 83Z',1,.92);
    paint('M48 21 C154 57 236 48 270 -18 Q253 37 178 53 L199 47 Q124 53 48 21Z',3,.72);
    paint('M109 -48 Q240 -95 266 -16 L246 -24 L259 -11 Q214 -51 125 -34 L155 -45Z',4,.8);
    paint('M213 -40 Q260 -32 265 0 L227 21 L239 9 L193 20 Q230 -9 213 -40Z',3,.65);
    paint('M-10 -31 Q60 -18 140 -67 L121 -50 Q223 -84 269 -26 L284 -63 L195 -90Z',6);
    paint('M44 -36 Q189 -102 254 -48 Q214 -79 132 -56 L146 -64Z',7);

    // Short scuffs, following the arc from the root towards the edge.
    let seed=7351;
    function rand() { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296 }
    for (let i=0;i<152;i++) {
      const x=rand()*274,y=rand()*122-67;
      const w=5+rand()*31,h=.7+rand()*4;
      const slope=(x-173)*.003*(y>0?-1:1);
      c.globalAlpha=.045+rand()*.15;
      c.fillStyle=colors[rand()>.45 ? (y<-39?7:5) : 0];
      c.beginPath();
      c.moveTo(x,y);
      c.lineTo(x+w*.37,y+slope*w*.37-h);
      c.lineTo(x+w,y+slope*w);
      c.lineTo(x+w*.65,y+slope*w*.65+h*.45);
      c.fill();
    }
    c.globalAlpha=.6;
    rosette(c,colors[5]);
    paint('M167 -49 L198 -59 L196 -56 L219 -60 L206 -53 L213 -54 L187 -48 L195 -52Z',7,.94);
    paint('M226 -54 Q267 -45 267 -15 L262 -24 L263 -16 Q253 -44 226 -54Z',6,.94);
    paint('M254 15 Q241 37 194 46 L213 39 L208 39Z',5,.6);
    paint('M64 -29 L106 -49 L90 -38Z M220 -47 L232 -46 L228 -43 L221 -44Z',7,.78);
    return canvas;
  }

  window.drawKoukouFins = (ctx,{time=0,motion=0,knock=0,echo=0,ink=0,reduced=false,turn=0}={}) => {
    const alpha=ctx.globalAlpha;
    for (const side of [1,-1]) {
      const paddle=reduced ? 0 : Math.sin(time*5.6+side*.29)*motion;
      const float=reduced ? 0 : Math.sin(time*2.15+side*.58)*(1-.6*motion);
      const bank=reduced ? 0 : side*turn;
      const lift=reduced ? 0 : knock;
      ctx.save();
      ctx.translate(side>0?48:1552,940+5*float-10*paddle-15*lift+6*bank);
      ctx.scale(side,1);
      ctx.rotate(-.69+.038*float-.128*paddle-.15*lift+.065*bank);
      ctx.scale(1-.055*paddle-.046*lift,.98+.085*paddle+.045*bank);
      if (ink<1) ctx.drawImage(painted[0] ||= glaze(false),-20,-74,300,146);
      if (ink>0) {
        ctx.globalAlpha=alpha*ink;
        ctx.drawImage(painted[1] ||= glaze(true),-20,-74,300,146);
      }
      const pulse=Math.max(echo,knock);
      if (pulse>0) {
        ctx.globalAlpha=alpha*pulse;
        ctx.shadowColor=ink>0?'#def5f4':'#ffce84';
        ctx.shadowBlur=15;
        rosette(ctx,ink>0?'#ffffff':'#fff0cb');
      }
      ctx.restore();
    }
  };
})();
