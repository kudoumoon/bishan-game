(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const world = $('world'), ctx = world.getContext('2d'), W=1600, H=900;
  const root = $('play'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const titles = ['壹　花窗借影','贰　榫卯归位','叁　门里有人'];
  const scenery = ['gallery','hall','portal'];
  const inkScenes = ['spirit','bamboo','river','echo'];
  const controls = ['左右移动　　空格 跳跃　　E 叩窗','左键拖动环视　C 复位　← → 移梁　↑ ↓ 游动　空格 腾起　E 叩榫','左右移动　　空格 跳跃　　↑ 展墨　↓ 收墨　　E 轻叩'];
  const goals = ['让亮瓣嵌进金槽，沿花影找到窗印','循着花纹，接好两道榫梁','合花取绳，把门环放到孩子够得着的地方'];
  const lines = [
    [
      ['女儿','妈妈，墙上的花怎么跟着太阳走呀？'],
      ['妈妈','大圆祥这座老厂房从前烧过碗。你瞧，阳光穿过木雕花窗，正好落进了碗里。'],
      ['叩叩','咦，和我身上的青花一样！我去叩叩看，花影那头好像有个踮脚的小姑娘。']
    ], [
      ['小女孩','外婆，门环那么高，我踮起脚也够不着。你拖小木凳来做啥子呀？'],
      ['外婆','先帮我把这凳脚安好嘛。凸出来的是榫，凹进去的是卯，合拢了才稳当。'],
      ['叩叩','梁头也有这样的榫！换个角度看看，哪一个榫眼旁，刻着同一朵花？']
    ], [
      ['小女孩','外婆，原来这张小凳是给你坐的呀。现在，咱俩一样高了！'],
      ['外婆','来，试试这根绳。往后你在门外叩两声，外婆就在里头应一声。'],
      ['叩叩','大圆祥的老木门还记着她的身高。我要把画里的两半花拼好，替她找回那根绳。']
    ]
  ];
  const clues = [
    '跳上撑拱，叩一下让亮瓣落进金槽。\n第二室两枚金槽相向。左窗牵着两片影子，右窗只动自己。先对好左边。',
    '按住鼠标左键或用手指拖动环视，C 复位。左右移梁，向前游到梁端再叩。\n第二道先看梁头的花纹，找到同纹的榫眼。叩一下转正，等木头停稳再叩合。',
    '拖动墨线或用上下键显出落脚点。在刻痕旁叩击，借墨影跳往右上方。\n对齐两半窗花再叩击取绳。收墨，往左落到门环下。挂绳后降到最低刻痕，叩两声。'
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
  let audio, output, effects;
  let idle=0, nextBubble=0, breathAt=-10, bubbleAt=-10, lastEffect='';
  function wakeSound() {
    if (!window.AudioContext || saved.muted) return;
    if (!audio) {
      audio=new AudioContext();
      output=audio.createGain(); output.connect(audio.destination);
      effects=window.createFishEffects(audio,output);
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
    lastEffect=sound;
    if (['fall','bubble','yawn'].includes(sound)) {
      if (!saved.muted) effects?.play(sound);
      return;
    }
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
    if (saved.muted) effects?.silence();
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
  let ring, lastPose;
  function active() {
    if (idle>=3) effects?.silence();
    idle=0;breathAt=bubbleAt=-10;
  }
  function rest(dt) {
    const busy=held.size || api.pointer || afterWin;
    const s=stage.debug();
    const moving=index===0 ? s.floor<0 || s.miss || s.crossing || s.turn || Math.abs(s.vx)>1
      : index===1 ? s.spin || s.ending || (s.drive&&!s.locked)
      : s.on<0 || s.phase===5;
    if(busy||moving) {active();return}
    idle+=dt;
    if(idle>=3 && breathAt<0) {
      breathAt=time; nextBubble=idle+7+Math.random()*5;
      fx('yawn');
    } else if(idle>=nextBubble && breathAt>=0) {
      bubbleAt=time; nextBubble=idle+9+Math.random()*6;
      fx('bubble');
    }
  }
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
    const sleep=Math.sin(Math.PI*Math.min(1,(time-breathAt)/1.56));
    const swimming=api.held('left')||api.held('right')||api.held('up')||api.held('down');
    const wave=time*(swimming?9:4.2);
    const swim=reduced.matches ? 0 : Math.sin(wave)*(swimming?1:.4);
    if(c===ctx){
      ring={x:x-width*.28*facing*Math.cos(yaw||0),y};
      lastPose=[x,y,width,facing,1,yaw];
    }
    c.save();c.translate(x,y);c.scale(facing,1);
    if(!reduced.matches) {
      c.translate(0,width*(swim*.023-sleep*.065));
      c.rotate(.055*swim-.16*sleep);
      const t=time-Math.max(bubbleAt,breathAt+.78);
      if(t>=0&&t<1.35){
        c.save();c.strokeStyle=ink?'#47656a':'#f5fffb';c.lineWidth=width*.011;
        const opacity=c.globalAlpha;
        for(let i=0;i<3;i++){
          const p=(t-i*.14)/1.04;
          if(p<0||p>=1)continue;
          c.globalAlpha=opacity*Math.sin(Math.PI*p)*.88;
          c.beginPath();c.arc(width*(.42+Math.sin(5*p+i)*.068),width*(-.08-p*.61),width*(.025+p*.024),0,Math.PI*2);c.stroke();
        }
        c.restore();
      }
    }
    c.shadowColor=ink?'#24424950':'#30192766';c.shadowOffsetY=6;c.shadowBlur=10;
    if (renderFish) {
      const flip= (time-knockTime)/.42;
      const strike = flip>=0 && flip<1 ? Math.sin(Math.PI*flip) : 0;
      const blink=Math.max(Math.min(1,sleep*2),Math.max(0,1-Math.abs(time%4.35-2.1)*9));
      const angle=(yaw ?? (.065*Math.sin(3*time)+Math.PI*strike))+.42*sleep;
      renderFish(angle,(.53*(1-sleep)+.2)*Math.sin(wave)-strike*.48+.7*sleep,ink,saved.petals,blink,sleep,swim);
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
    active();held.clear();edges.clear();api.pointer=null;
    document.querySelectorAll('.pressed').forEach(btn=>btn.classList.remove('pressed'));
  }
  function scene(next) {
    mode=next;clearInput();
    $('restore').hidden=true;$('tools').hidden=false;
    for(const id of ['home','hud','paper','dialogue']) $(id).hidden=next!==id;
    $('skipInk').hidden=next!=='ink';
    $('centerView').hidden=index!==1;
    world.classList.toggle('orbit',next==='hud'&&index===1);
    $('stop').hidden=next!=='hud';
    root.classList.toggle('pure',next==='ink'||next==='seal' || (next==='paper' && story<4));
    root.classList.toggle('mixed',['hud','dialogue'].includes(next) && index===2);
    document.activeElement?.blur();
  }
  function home() {
    stage=null;print=null;scene('home');
    $('begin').textContent=saved.checkpoint===4 ? '守住回声' : saved.checkpoint ? '继续寻声' : (saved.kept?'重入旧馆':'唤醒叩叩');
    $('progress').textContent=petals()+' / 4';
  }
  let line=0,lineTime=0;
  function say(n) {
    line=n;lineTime=time;
    const [speaker,speech]=lines[index][line];
    $('speaker').textContent=speaker;
    $('speech').textContent='';
    $('spoken').textContent=speaker+'，'+speech;
    $('cue').textContent=(n+1)+' / '+lines[index].length+'　'+(n===lines[index].length-1?'入画':'继续');
    writeLine();
  }
  function writeLine() {
    const speech=lines[index][line][1];
    const count=reduced.matches ? speech.length : Math.floor((time-lineTime)*22)+1;
    if($('speech').textContent.length!==Math.min(count,speech.length)) $('speech').textContent=speech.slice(0,count);
  }
  function startStage() {
    scene('hud');
    stage.step(0);
  }
  function advanceLine() {
    if (mode!=='dialogue')return;
    if ($('speech').textContent!==lines[index][line][1]) {lineTime=time-10;writeLine()}
    else if (line+1<lines[index].length)say(line+1);
    else startStage();
  }
  $('dialogue').onclick=e=>{if(e.target.closest('#skipTalk'))startStage();else advanceLine()};
  function play(n,withTalk=true) {
    index=n;afterWin=false;knockTime=-10;print=null;
    saved.checkpoint=n+1;saved.petals|=1;persist();
    $('level').textContent=titles[n];$('keys').textContent=controls[n]+'　　Esc 暂停';
    $('vertical').hidden=n===0;
    $('pad').querySelector('[data-action=jump]').textContent=n===1?'腾':'跃';
    stage = [window.makeLattice,window.makeTenon,window.makeThreshold][index](api);
    if (!withTalk) {startStage();return}
    scene('dialogue');
    $('sceneName').textContent=titles[index]+'　·　璧山大圆祥博物馆';
    $('goal').textContent=goals[index];
    say(0);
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
    $('replayInk').hidden=!print||n!==index+1;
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

  let wetTime=0, print=null;
  function replay() {
    scene('ink');wetTime=time;
    print.paint(ctx,0);
  }
  function finish() {
    stage=null;afterWin=false;
    saved.petals|=1<<(index+1);saved.checkpoint=index+2;persist();
    print=window.createInkPrint(world,art[inkScenes[index+1]],ring,c=>fish(c,...lastPose));
    fx('open');
    if(reduced.matches)page(index+1);
    else replay();
  }
  function spread() {
    const elapsed=time-wetTime;
    if (elapsed>=print.duration)page(index+1);
    else print.paint(ctx,elapsed);
  }
  $('replayInk').onclick=replay;
  $('skipInk').onclick=()=>page(index+1);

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
    option(bar,'本章重来',exitTo(()=>play(index,false)));
    option(bar,'重看对白',exitTo(()=>play(index)));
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
    KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',Space:'jump',KeyE:'act',Enter:'act',KeyC:'resetView'
  };
  function press(code,action){
    active();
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
    if(k==='Escape' && !event.repeat){
      if(mode==='hud')pause();
      else if(mode==='paper')home();
      else if(mode==='ink')page(index+1);
      else if(mode==='dialogue')startStage();
      return;
    }
    if(mode==='hud' && k==='KeyR' && !event.repeat){play(index,false);return}
    if(!keys[k])return;
    if (event.target.tagName==='BUTTON' && event.target.matches(':focus-visible') &&
        (k==='Enter'||k==='Space') && mode!=='hud')return;
    event.preventDefault();
    if(event.repeat)return;
    wakeSound();
    if(mode==='hud')press(k,keys[k]);
    else if (keys[k]==='act'||keys[k]==='jump') {
      if (mode==='home')$('begin').click();
      else if(mode==='dialogue')advanceLine();
      else if(mode==='ink'&&time-wetTime>.35)page(index+1);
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
  let dragId=0;
  function point(e,start=false){
    const box=world.getBoundingClientRect();
    const x=(e.clientX-box.left)*W/box.width, y=(e.clientY-box.top)*H/box.height;
    const first=start?{id:++dragId,startX:x,startY:y,device:e.pointerId}:api.pointer;
    api.pointer={...first,x,y};
  }
  world.onpointerdown=e=>{
    if (mode!=='hud'||!modal.hidden||index===0||e.button!==0||api.pointer)return;
    active();world.setPointerCapture(e.pointerId);point(e,true);
  };
  world.onpointermove=e=>{if(api.pointer?.device===e.pointerId)point(e)};
  world.onlostpointercapture=world.onpointerup=world.onpointercancel=e=>{
    if(api.pointer?.device===e.pointerId){
      if(e.type==='pointerup' && index===1){
        point(e);
        stage.orbit(0);
      }
      api.pointer=null;
    }
  };
  $('centerView').onclick=()=>{active();edges.add('resetView');$('centerView').blur()};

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
      } else if(mode==='hud'||mode==='dialogue'){
        if (mode==='hud'){
          const count=Math.max(1,Math.ceil(delta/.032));
          for(let n=0;n<count&&!afterWin;n++) {stage.step(delta/count);edges.clear()}
          rest(delta);
        } else writeLine();
        if(index===1) {
          const {turn,pitch}=stage.debug();
          ctx.drawImage(art.hall,-48-40*Math.sin(turn),-30+34*(pitch-.596),W+96,H+60);
        } else ctx.drawImage(art[scenery[index]],0,0,W,H);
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
    stage:stage?.debug?.(),time,webgl:Boolean(renderFish),idle,lastEffect,muted:saved.muted,
    line:mode==='dialogue'?line:null,inkTime:mode==='ink'?time-wetTime:null});
  loaded.then(()=>{
    $('home').querySelectorAll('button').forEach(btn=>btn.disabled=false);
    volumeIcon();home();requestAnimationFrame(frame);
  }).catch(error=>{$('alert').hidden=false;$('alert').textContent=error.message});
})();
