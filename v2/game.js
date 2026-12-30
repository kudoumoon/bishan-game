(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const world = $('world'), ctx = world.getContext('2d'), W=1600, H=900;
  const root = $('play'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const titles = ['壹　花窗借影','贰　榫卯归位','叁　门里有人'];
  const scenery = ['gallery','hall','portal'];
  const inkScenes = ['spirit','bamboo','river','echo'];
  const controls = ['左右移动　　空格 跳跃　　E 叩窗','左右移梁　　上下游动　　空格 腾起　　E 叩榫','左右移动　　空格 跳跃　　↑ 展墨　↓ 收墨　　E 轻叩'];
  const clues = [
    '先跳到花窗下方。窗心亮起时叩一下，花影会承住你。\n第二室的绳子牵着两扇窗。先接好左边的影子，再去右窗补好另一半。',
    '沿横梁左右游动，直到榫头和榫眼在一条线上。\n往前游到梁端再叩。第二道榫眼是竖的，得多叩一次，把榫头转正。',
    '拖动墨线或用上下键显出落脚点。在刻痕旁叩击，借墨影跳往右上方。\n取绳后收墨，往左落到门环下。挂好绳子，用下键降到最低的刻痕，再叩两下。'
  ];
  const verses = [
    ['一瓣 · 碗　／　天福碗厂旧址','碗里醒来',
      '璧山大圆祥博物馆，闭馆前。\n“妈妈，门上这几道线是谁画的？”\n妈妈比了比最矮的那道。\n碗沿的小鱼叩叩，忽然动了一下。\n窗、梁、门里，还藏着三瓣回忆。','随叩叩入窗'],
    ['二瓣 · 窗　／　木雕花窗','一寸花影',
      '“外婆，今天够得着了吗？”\n窗影里，一双脚悄悄踮起。\n梁那头，木头擦过地面。','循声上梁'],
    ['三瓣 · 梁　／　榫卯','一张小凳',
      '榫头一合，那声音就近了。\n外婆拖来小凳，坐了上去。\n她和小女孩一样高了。\n“来，咱们给门环想个办法。”','去找那扇门'],
    ['四瓣 · 门　／　门神门','两声，一声',
      '外婆把门环上的绳结放进她手心。\n“你叩两下，我就应一声。”\n小女孩长大了。今天，在大圆祥，\n她的女儿刚好长到第一道刻痕。','把回声留在馆里'],
    ['','第二天，开馆了','第一次来大圆祥的小客人，朝门环隔空叩了两下。','替叩叩回一声'],
    ['','有人在呢','叩叩把一家人的回声守在了这扇门里。','回到馆门']
  ];
  const notes = [
    ['碗　·　有饭香的白瓷','大圆祥博物馆所在的旧厂房，曾是天福碗厂。故事里，叩叩从一家人的饭碗中游出。额头的方印，是我们想象中碗底的小小落款。'],
    ['窗　·　照进家的光','鱼身上四瓣相连的青花，取形于花窗里的开口。每认出一段记忆，便拾回一瓣。第一道刻痕下，藏着一个想快快长大的孩子。'],
    ['梁　·　合在一处','榫头伸进榫眼，两块木头从此互相托住。四瓣正中的十字，记下了它们相遇的地方。木梁一合，小凳擦过地面的声音就回来了。'],
    ['门　·　有人在呢','一只门环做了叩叩的尾巴，绳结把它系在身后。门外两声，门里一声。每当有新客人来到大圆祥，它就替这家人守住一句“我在”。']
  ];
  const art = {};
  const fresh = ['start','gallery','hall','keeper','portal','brushdoor',...inkScenes];
  const names = [...fresh,'hero','lattice','tenon','memory'];
  const loaded = Promise.all(names.map(key=>{
    const image = art[key] = new Image();
    image.src = (fresh.includes(key)?'v2/art/':'docs/preproduction/') + key + '.webp';
    return image.decode().catch(()=>{throw new Error('未能读取 '+key+'.webp，请确认文件已解压。')});
  }));
  let stage, index=0, mode='boot', time=0, afterWin=false, story=0, knockTime=-10;
  const held = new Map(), edges = new Set();
  const storageKey = 'bishan.window.guardian.2';
  let saved = {petals:0, checkpoint:0, kept:false, muted:false};
  try { Object.assign(saved,JSON.parse(localStorage.getItem(storageKey))) } catch {}
  function persist() {
    try { localStorage.setItem(storageKey,JSON.stringify(saved)) } catch {}
  }
  function petals() {return [1,2,4,8].filter(bit=>saved.petals&bit).length}

  // All impacts are synthesized locally. Their visible counterparts are drawn by the rooms.
  let audio, output;
  function wakeSound() {
    if (!window.AudioContext || saved.muted) return;
    if (!audio) {
      audio=new AudioContext();
      output=audio.createGain(); output.connect(audio.destination);
    }
    if (audio.state==='suspended') audio.resume().catch(()=>{});
  }
  function hitWood(hz,duration,volume,lag=0,drop=.76) {
    if (!audio || saved.muted) return;
    const start = audio.currentTime+lag;
    for (const ratio of [1,2.48,4.19]) {
      const body=audio.createOscillator(), gain=audio.createGain();
      body.frequency.setValueAtTime(hz*ratio,start);
      body.frequency.exponentialRampToValueAtTime(hz*ratio*drop,start+duration);
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.linearRampToValueAtTime(volume/ratio,start+.004);
      gain.gain.exponentialRampToValueAtTime(.00001,start+duration/Math.sqrt(ratio));
      body.connect(gain).connect(output);
      body.start(start);body.stop(start+duration+.01);
    }
  }
  function fx(sound) {
    if (sound==='jump') hitWood(320,.2,.07,0,2.5);
    else if (sound==='wrong') hitWood(128,.3,.16,0,.46);
    else if (sound==='land') hitWood(220,.12,.07);
    else if (sound==='open') hitWood(290,.73,.16,0,.94);
    else if (sound==='right') {hitWood(460,.35,.15);hitWood(1120,.53,.036,.02,.99)}
    else hitWood(363,.24,.22);
  }
  function volumeIcon() {
    $('volume').classList.toggle('muted',saved.muted);
    $('volume').setAttribute('aria-label',saved.muted?'开启音效':'关闭音效');
    if (output) output.gain.value = saved.muted?0:1;
  }
  $('volume').onclick = () => {saved.muted=!saved.muted; wakeSound(); volumeIcon(); persist(); fx('knock')};
  $('expand').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(()=>{});
  };
  if (!document.fullscreenEnabled) $('expand').hidden=true;
  document.addEventListener('pointerdown',wakeSound);

  const fishCanvas=document.createElement('canvas');
  fishCanvas.width=300;fishCanvas.height=200;
  const renderFish = window.createKoukou(fishCanvas);
  function fallbackFish(c,ink) {
    const accent=ink?'#486063':'#33487a';
    c.lineWidth=7;c.strokeStyle=ink?'#425859':'#e2a346';
    c.beginPath();c.arc(-47,2,20,0,Math.PI*2);c.stroke();
    c.fillStyle='#fff';c.strokeStyle='#4d5b5e';c.lineWidth=2;
    c.beginPath();c.ellipse(18,0,43,34,0,0,Math.PI*2);c.fill();c.stroke();
    c.strokeStyle=accent;c.lineWidth=3;
    c.stroke(new Path2D('M-1 -6a7 7 0 0 1 14 0a7 7 0 0 1 0 14a7 7 0 0 1-14 0a7 7 0 0 1 0-14'));
    c.fillStyle='#14252a';c.beginPath();c.arc(45,-5,4,0,Math.PI*2);c.fill();
    c.fillStyle=ink?'#596f72':'#c33920';c.fillRect(-30,-4,9,12);c.fillRect(32,-26,7,7);
    c.fillStyle=accent;c.beginPath();c.ellipse(15,-34,14,6,0,0,Math.PI*2);c.fill();
  }
  function fish(c,x,y,width,facing=1,ink=0,yaw=null) {
    c.save();c.translate(x,y);c.scale(facing,1);
    c.shadowColor=ink?'#24424950':'#30192766';c.shadowOffsetY=6;c.shadowBlur=10;
    if (renderFish) {
      const flip= (time-knockTime)/.42;
      const strike = flip>=0 && flip<1 ? Math.sin(Math.PI*flip) : 0;
      renderFish(yaw ?? (.045*Math.sin(3*time)+Math.PI*strike),.5*Math.sin(time*8)-strike*.48,ink,saved.petals);
      c.drawImage(fishCanvas,-width/2,-width/3,width,width*2/3);
    } else { c.scale(width/150,width/150);fallbackFish(c,ink) }
    c.restore();
  }
  const api = {
    fish,fx,ink:art.brushdoor,pointer:null,
    held:action=>[...held.values()].includes(action),hit:action=>edges.has(action),
    hint(message,n,total) {
      $('hint').textContent=message;
      $('objective').textContent=n+' / '+total;
      if(index===2 && (message.includes('下移绳圈') || message.includes('放低些')))
        $('keys').textContent='↑ ↓ 微调绳圈　　E 叩门　　Esc 暂停';
    },
    win() {afterWin=true}
  };
  function clearInput(){
    held.clear();edges.clear();api.pointer=null;
    document.querySelectorAll('.pressed').forEach(btn=>btn.classList.remove('pressed'));
  }
  function scene(next) {
    mode=next;clearInput();
    $('restore').hidden=true;$('tools').hidden=false;
    for(const id of ['home','hud','paper']) $(id).hidden=next!==id;
    $('stop').hidden=next!=='hud';
    root.classList.toggle('pure',next==='seal' || (next==='paper' && story<4));
    root.classList.toggle('mixed',next==='hud' && index===2);
    document.activeElement?.blur();
  }
  function home() {
    stage=null;scene('home');
    $('begin').textContent=saved.checkpoint===4 ? '守住回声' : saved.checkpoint ? '继续寻声' : (saved.kept?'重入旧馆':'唤醒叩叩');
    $('progress').textContent=petals()+' / 4';
  }
  function play(n) {
    index=n;afterWin=false;knockTime=-10;
    saved.checkpoint=n+1;saved.petals|=1;persist();
    $('level').textContent=titles[n];$('keys').textContent=controls[n]+'　　Esc 暂停';
    $('vertical').hidden=n===0;
    $('pad').querySelector('[data-action=jump]').textContent=n===1?'腾':'跃';
    stage = [window.makeLattice,window.makeTenon,window.makeThreshold][index](api);
    scene('hud');
  }
  let paperStart=0;
  function page(n) {
    story=n;scene('paper');paperStart=time;
    if (n===0) {saved.petals|=1;persist()}
    if (n===4) {hitWood(374,.2,.2,.1);hitWood(411,.23,.21,.41)}
    if (n===5) {saved.kept=true;saved.checkpoint=0;persist();hitWood(223,.65,.32)}
    $('paper').classList.toggle('ending',n>=4);
    $('paper').dataset.sheet=n;
    $('flower').querySelectorAll('g path').forEach((el,i)=>el.style.opacity=saved.petals&(1<<i)?1:.12);
    $('forward').disabled=n===4 || n===5;
    const [subtitle,title,poem,action]=verses[n];
    $('chapter').textContent=n>0&&n<4?titles[n-1]+'　·　通关':subtitle;
    $('title').textContent=title;
    $('reward').hidden=n===0||n>=4;
    if (!$('reward').hidden)$('reward').textContent='拾得「'+['碗','窗','梁','门'][n]+'」　　花笺  '+petals()+' / 4';
    $('viewArt').hidden=n===0||n>=4;
    $('poem').textContent=poem;$('forward').textContent=action;
    paintPage();
  }
  function paintPage() {
    const key=story>=4?'keeper':inkScenes[story];
    ctx.drawImage(art[key],0,0,W,H);
    if (story>=4) {
      const elapsed=time-paperStart;
      if(elapsed>.85)$('forward').disabled=false;
      const beats=story===4?[.1,.41]:[0];
      for(const beat of beats) {
        const p=(elapsed-beat)/.83;
        if (p<0||p>1||reduced.matches)continue;
        ctx.strokeStyle='rgba(255,241,179,'+(.94*(1-p))+')';ctx.lineWidth=4;
        ctx.beginPath();ctx.arc(story===4?456:1038,story===4?514:299,22+p*130,0,Math.PI*2);ctx.stroke();
      }
    }
  }
  // Return the recovered petals to the left, answering ring on the museum door.
  function leaveMemory() {
    scene('seal');paperStart=time;
    if (reduced.matches)page(4);
  }
  function paintSeal() {
    const t=time-paperStart;
    ctx.drawImage(art.brushdoor,0,0,W,H);
    for (let i=0;i<4;i++) {
      if (!(saved.petals & (1<<i)))continue;
      const u=Math.max(0,Math.min(1,(t-.09*i)/1.06));
      const lift=Math.sin(Math.PI*u);
      const p=u*u*(3-2*u);
      const x=745+([210,476,1093,1421][i]-745)*(1-p);
      const y=510+([364,703,185,468][i]-510)*(1-p)-123*lift;
      ctx.save();
      ctx.translate(x,y);ctx.rotate(i*Math.PI/2+lift);
      const s=1+1.75*(1-p);ctx.scale(s,s);
      ctx.globalAlpha=Math.min(1,u*5);
      ctx.fillStyle='#34565a';ctx.beginPath();ctx.moveTo(0,0);
      ctx.quadraticCurveTo(-10,-10,0,-20);ctx.quadraticCurveTo(10,-10,0,0);ctx.fill();
      ctx.restore();
    }
    if (t>1.3) {
      if (story===3) {story=4;hitWood(248,.5,.21)}
      const u=(t-1.3)/.7;
      ctx.save();ctx.strokeStyle='#526f73';ctx.lineWidth=3;
      ctx.globalAlpha=Math.max(0,1-u);ctx.beginPath();ctx.arc(745,510,29+u*89,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if (t>2.1)page(4);
  }
  $('forward').onclick=()=>{
    if (story<3) play(story);
    else if (story===3)leaveMemory();
    else if (story===5) home();
    else page(story+1);
  };
  function showArtwork(on) {
    $('paper').hidden=on;$('tools').hidden=on;$('restore').hidden=!on;
    document.activeElement?.blur();
  }
  $('viewArt').onclick=()=>showArtwork(true);
  $('restore').onclick=()=>showArtwork(false);
  world.onclick=()=>{if (!$('restore').hidden)showArtwork(false)};
  $('begin').onclick=()=>{
    fx('knock');
    if (saved.checkpoint===4)page(3);
    else if (saved.checkpoint)play(saved.checkpoint-1);
    else page(0);
  };

  // A low-resolution arrival field lets the ink follow wet, feathery edges.
  const layer=document.createElement('canvas'), mask=document.createElement('canvas');
  layer.width=W;layer.height=H;mask.width=400;mask.height=225;
  const wash=layer.getContext('2d'), wet=mask.getContext('2d');
  const alpha=wet.createImageData(400,225), field=new Float32Array(400*225);
  let wetTime=0;
  function finish() {
    stage=null;afterWin=false;scene('ink');wetTime=time;
    saved.petals|=1<<(index+1);saved.checkpoint=index+2;persist();
    const ox=[352,197,215][index],oy=[126,75,124][index];
    for(let y=0,i=0;y<225;y++)for(let x=0;x<400;x++,i++){
      const r=Math.hypot(x-ox,y-oy);
      const irregular=12*Math.sin(x/11+Math.sin(y/21))+6*Math.cos(y/6+x/9)+7*(Math.random()-.5);
      field[i]=r+Math.min(1,r/29)*irregular;
    }
    fx('open');
  }
  function spread() {
    const p=(time-wetTime)/1.42;
    if (p>=1 || reduced.matches) {page(index+1);return}
    for(let i=0;i<field.length;i++)alpha.data[i*4+3]=(p*438-field[i])*20;
    wet.putImageData(alpha,0,0);
    wash.globalCompositeOperation='copy';wash.drawImage(mask,0,0,W,H);
    wash.globalCompositeOperation='source-in';wash.drawImage(art[inkScenes[index+1]],0,0,W,H);
    ctx.drawImage(layer,0,0);
  }

  // The album records what the player has actually seen, even on chapter replay.
  const modal=$('modal'),content=$('content');
  let lastFocus,dialogType,bookPage=0,bookInk=false;
  function openModal(name,kind) {
    if (modal.hidden) lastFocus=document.activeElement;
    clearInput();dialogType=kind;
    modal.hidden=false;$('heading').textContent=name;
    for(const el of root.children) if(el!==modal)el.inert=true;
    content.replaceChildren();$('close').focus({preventScroll:true});
  }
  function closeModal() {
    modal.hidden=true;dialogType='';
    for(const el of root.children) el.inert=false;
    lastFocus?.focus({preventScroll:true});
  }
  $('close').onclick=closeModal;
  modal.onclick=e=>{if(e.target===modal)closeModal()};
  function node(parent,tag,text,cls) {
    const el=document.createElement(tag);
    if (text)el.textContent=text;
    if (cls)el.className=cls;
    parent.append(el);return el;
  }
  function option(parent,text,action) {
    const btn=node(parent,'button',text);btn.onclick=action;return btn;
  }
  function illustration(parent,key,alt) {
    const img=node(parent,'img');img.src=art[key].src;img.alt=alt;
  }
  function exitTo(callback) {return ()=>{closeModal();callback()} }
  function pause() {
    if(mode!=='hud')return;
    openModal(titles[index],'pause');
    node(content,'p',clues[index]);
    const bar=node(content,'div',null,'options');
    option(bar,'继续游玩',closeModal);
    option(bar,'本章重来',exitTo(()=>play(index)));
    option(bar,'回到馆门',exitTo(home));
  }
  function chapters() {
    openModal('分章游历','chapters');
    const row=node(content,'div',null,'choices');
    titles.forEach((title,n)=>{
      const card=option(row,'',exitTo(()=>play(n)));
      illustration(card,['lattice','tenon','portal'][n],title);
      node(card,'span',title);
      node(card,'small',(saved.petals&(2<<n)?'已收录　':'')+['叩窗 · 连起花影','移梁 · 对准榫眼','推墨 · 放下绳圈'][n]);
    });
    const bar=node(content,'div',null,'options');
    option(bar,'从序章开始',exitTo(()=>page(0)));
    if(saved.kept)option(bar,'再听一声',exitTo(()=>page(4)));
  }
  function journal(n,ink) {
    bookPage=(n+4)%4;bookInk=ink;
    const found=!!(saved.petals&(1<<bookPage));
    openModal('四瓣花笺　'+petals()+' / 4','journal');
    const row=node(content,'div',null,'row');
    const plate=['hero','lattice','tenon','memory'][bookPage];
    illustration(row,found&&ink?inkScenes[bookPage]:plate,notes[bookPage][0]);
    const text=node(row,'div');
    node(text,'h3',notes[bookPage][0]);
    const unseen=['在馆门唤醒叩叩','让花窗的两道影子接起来','叩合两道榫梁','在门前，等一声回答'];
    node(text,'p',found?notes[bookPage][1]:unseen[bookPage]+'，收下这一瓣。');
    const bar=node(content,'div',null,'options');
    ['碗','窗','梁','门'].forEach((word,i)=>{
      const btn=option(bar,(saved.petals&(1<<i)?'✧ ':'◇ ')+word,()=>journal(i,bookInk));
      if (bookPage===i)btn.className='active';
    });
    if (found)option(bar,ink?'看彩绘':'看水墨',()=>journal(bookPage,!ink));
    else option(bar,'去寻找',exitTo(()=>bookPage?play(bookPage-1):page(0)));
  }
  $('stop').onclick=pause;
  $('chapters').onclick=chapters;
  $('journal').onclick=()=>journal(0,false);

  const keys={
    ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
    KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',Space:'jump',KeyE:'act',Enter:'act'
  };
  function press(code,action){
    if (!api.held(action))edges.add(action);
    held.set(code,action);
    if (action==='act')knockTime=time;
  }
  window.addEventListener('keydown',event=>{
    const k=event.code;
    if(event.ctrlKey||event.altKey||event.metaKey||mode==='boot')return;
    if(!$('restore').hidden && ['Enter','KeyE','Space','Escape'].includes(k)){
      event.preventDefault();showArtwork(false);return;
    }
    if (!modal.hidden) {
      if(k==='Escape')closeModal();
      if(dialogType==='journal' && (k==='ArrowLeft'||k==='ArrowRight'))journal(bookPage+(k==='ArrowLeft'?-1:1),bookInk);
      return;
    }
    if(k==='KeyF' && !event.repeat){$('expand').click();return}
    if(k==='Escape' && !event.repeat){if(mode==='hud')pause();else if(mode==='paper')home();return}
    if(mode==='hud' && k==='KeyR' && !event.repeat){play(index);return}
    if(!keys[k])return;
    if (event.target.tagName==='BUTTON' && event.target.matches(':focus-visible') &&
        (k==='Enter'||k==='Space') && mode!=='hud')return;
    event.preventDefault();
    if(event.repeat)return;
    wakeSound();
    if(mode==='hud')press(k,keys[k]);
    else if (keys[k]==='act'||keys[k]==='jump') {
      if (mode==='home')$('begin').click();
      else if(mode==='paper')$('forward').click();
    }
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  window.addEventListener('blur',clearInput);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && mode==='hud' && modal.hidden)pause();
  });
  for(const button of $('pad').querySelectorAll('button')) {
    button.onpointerdown=e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId);
      button.classList.add('pressed');press(e.pointerId,button.dataset.action);
    };
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>{
      held.delete(e.pointerId);button.classList.remove('pressed');
    };
  }
  function point(e){
    const box=world.getBoundingClientRect();
    api.pointer={x:(e.clientX-box.left)*W/box.width,y:(e.clientY-box.top)*H/box.height};
  }
  world.onpointerdown=e=>{
    if (mode!=='hud'||index!==2)return;
    world.setPointerCapture(e.pointerId);point(e);
  };
  world.onpointermove=e=>{if(world.hasPointerCapture(e.pointerId))point(e)};
  world.onlostpointercapture=world.onpointerup=world.onpointercancel=()=>{api.pointer=null};

  const sparks=Array.from({length:57},(_,i)=>[i*953%1460,i*139%860,.52+i%6*.21,i%8]);
  function dust() {
    if(reduced.matches)return;
    ctx.save();ctx.fillStyle='#fff6ba';
    for(const [x,y,size,k] of sparks) {
      ctx.globalAlpha=.24+.22*Math.sin(time*1.3+x);
      ctx.beginPath();ctx.arc(x+time%200*.55+11*Math.sin(y+time),((y-time*(5+k))%900+900)%900,size,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  let previous=0;
  function frame(now) {
    const delta=Math.min(.065,Math.max(0,(now-previous)/1000));
    previous=now;
    if (modal.hidden) {
      time+=delta;
      if (mode==='home') {
        ctx.drawImage(art.start,0,0,W,H);dust();
      } else if(mode==='hud'){
        const count=Math.max(1,Math.ceil(delta/.032));
        for(let n=0;n<count&&!afterWin;n++) {stage.step(delta/count);edges.clear()}
        ctx.drawImage(art[scenery[index]],0,0,W,H);
        if(index!==2)dust();
        ctx.save();stage.draw(ctx);ctx.restore();
        if(afterWin)finish();
      } else if(mode==='ink')spread();
      else if(mode==='seal')paintSeal();
      else if(mode==='paper'&&story>=4)paintPage();
    }
    requestAnimationFrame(frame);
  }
  // A read-only snapshot is also handy when playtesting on a touch device.
  window.gameSnapshot=()=>({mode,index,story,petals:petals(),kept:saved.kept,paused:!modal.hidden,
    stage:stage?.debug?.(),time,webgl:Boolean(renderFish)});
  loaded.then(()=>{
    $('home').querySelectorAll('button').forEach(btn=>btn.disabled=false);
    volumeIcon();home();requestAnimationFrame(frame);
  }).catch(error=>{$('alert').hidden=false;$('alert').textContent=error.message});
})();
