// The first wash is printed from the actual last frame, including the player's
// chosen viewing angle. Only the water mask is read/write pixel data so local
// file:// artwork can be used without reading pixels from a tainted canvas.
window.createInkPrint = function createInkPrint(world, paper, origin, drawSpirit) {
  'use strict';
  const {width: W, height: H} = world;
  const clamp = t => Math.max(0,Math.min(1,t));
  const smooth = t => (t=clamp(t),t*t*(3-2*t));
  function surface(w=W,h=H) {
    const canvas=document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    return canvas.getContext('2d');
  }
  const source=surface(), ink=surface(), layer=surface();
  source.drawImage(world,0,0);

  // Remove chroma, lift the paper white, and add dry directional strokes
  // wherever a nearby sample differs. Blend modes also work without filters.
  function print() {
    const gray=surface();
    gray.drawImage(source.canvas,0,0);
    gray.globalCompositeOperation='color';
    gray.fillStyle='#888';
    gray.fillRect(0,0,W,H);
    ink.filter='blur(1.2px) contrast(140%) brightness(115%)';
    ink.drawImage(gray.canvas,0,0);
    ink.filter='none';
    ink.globalCompositeOperation='screen';
    ink.drawImage(ink.canvas,0,0);
    ink.globalCompositeOperation='source-over';
    ink.fillStyle='rgba(255,255,255,.38)';
    ink.fillRect(0,0,W,H);
    // Difference at two scales keeps the edges of the ring and carved wood.
    for(const [dx,dy,weight] of [[3,1,1],[1,-5,.78],[-10,4,.34]]) {
      layer.globalCompositeOperation='copy';
      layer.drawImage(gray.canvas,0,0);
      layer.globalCompositeOperation='difference';
      layer.drawImage(gray.canvas,dx,dy);
      layer.fillStyle='#fff';
      layer.fillRect(0,0,W,H);
      ink.globalCompositeOperation='multiply';
      ink.globalAlpha=weight;
      ink.filter='contrast(142%) brightness(104%)';
      ink.drawImage(layer.canvas,0,0);
    }
    ink.filter='none';
    ink.globalAlpha=1;
    ink.globalCompositeOperation='soft-light';
    ink.fillStyle='#618386';
    ink.fillRect(0,0,W,H);
    ink.globalCompositeOperation='source-over';
    drawSpirit(ink);
  }
  print();

  const w=480,h=270, mask=surface(w,h);
  const depth=mask.createImageData(w,h), pixels=depth.data;
  const arrival=new Float32Array(w*h);
  const ox=origin.x*w/W,oy=origin.y*h/H;
  let maximum=1;
  // Ripple out from the tail ring. Cloudy lobes join along the wood grain.
  for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++) {
    const wave=Math.sin(y*.087+Math.sin(x*.065))*10 + 6*Math.sin(x*.155+y*.19)
      + Math.cos(y*.49+x*.11)*3 + 4*(Math.random()-.5);
    const distance=Math.hypot(x-ox,(y-oy)*1.13);
    const drift=19*Math.sin(y*.03+x*.04)+13*Math.cos(x*.026-y*.05);
    arrival[i]=distance+Math.min(1,distance/68)*(wave+drift);
    maximum=Math.max(maximum,arrival[i]);
  }
  for(let i=0;i<arrival.length;i++) arrival[i]/=maximum;
  const duration=4.8;
  function bloom(ctx,to,p,reverse) {
    const front=p*1.24-.115;
    for(let i=0,j=3;i<arrival.length;i++,j+=4) {
      const r=reverse ? 1-arrival[i] : arrival[i];
      const u=clamp((front-r)*4.5+.5);
      pixels[j]=255*u*u*(3-2*u);
    }
    mask.putImageData(depth,0,0);
    layer.globalCompositeOperation='copy';
    layer.drawImage(mask.canvas,0,0,W,H);
    layer.globalCompositeOperation='source-in';
    layer.drawImage(to,0,0,W,H);
    ctx.drawImage(layer.canvas,0,0);
    // A narrow tide of diluted ink gathers at the edge before sinking in.
    for(let i=0,j=3;i<arrival.length;i++,j+=4) {
      const r=reverse ? 1-arrival[i] : arrival[i];
      const u=Math.max(0,1-Math.abs(front-r)*22);
      pixels[j]=u*u*(reverse ? 36:58);
    }
    mask.putImageData(depth,0,0);
    ctx.drawImage(mask.canvas,0,0,W,H);
  }
  function paint(ctx,t) {
    const bleaching=smooth(t/2.28);
    if(bleaching<1){
      ctx.drawImage(source.canvas,0,0);
      ctx.save();
      ctx.globalAlpha=bleaching*.48;
      ctx.drawImage(ink.canvas,0,0);
      ctx.restore();
      bloom(ctx,ink.canvas,bleaching,false);
    } else {
      ctx.drawImage(ink.canvas,0,0);
      const resolve=smooth((t-2.48)/(duration-2.48));
      if(resolve>0) {
        ctx.save();
        ctx.globalAlpha=resolve*.46;
        ctx.drawImage(paper,0,0,W,H);
        ctx.restore();
        bloom(ctx,paper,resolve,true);
      }
    }
    if(t<1.6){
      ctx.save();
      for(let i=0;i<3;i++){
        const p=clamp((t-.18*i)/1.22);
        ctx.globalAlpha=Math.sin(p*Math.PI)*.40;
        ctx.strokeStyle=i%2 ? '#28494a':'#fff';
        ctx.lineWidth=1+(1-p)*4;
        ctx.beginPath();
        ctx.arc(origin.x,origin.y,24+216*(1-(1-p)**2),0,Math.PI*2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  return {duration, paint};
};
