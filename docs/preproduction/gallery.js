(() => {
  'use strict';
  const pages = [
    ['hero', '够不着的门环', '小时候，我够不着门环。外婆给我系了根红绳。', '青花小鱼仰望木门上系着红绳的铜环'],
    ['model', '叩叩', '青花小鱼长了一条铜环尾巴。它爱敲两下，然后歪过头等一等。', '小鱼正面、侧面、背面和甩尾叩木的动作草图'],
    ['lattice', '花窗借影', '敲一敲窗棂，让两片牡丹花影接成一座桥。', '横向排列的木撑拱之间悬着一扇牡丹花窗'],
    ['tenon', '榫卯归位', '绕到梁侧，看清榫眼有多深。转正木榫，用尾环轻轻叩入。', '透视延伸的朱漆木梁和方榫指向远处的门神门'],
    ['threshold', '门里有人', '左右拖动画面，看看木门的两面。再叩两下，听听门里。', '左边是水墨，右边是暮光。红绳系在右扇门的铜环下。'],
    ['memory', '外婆的红绳', '我每长高一点，她就把绳子系短一点。今天，该我把它放长了。', '旧院里，外婆将门环上垂下的红绳递给踮脚的孩子'],
  ];
  const $ = id => document.getElementById(id);
  const stage = $('stage'), pair = $('pair'), plate = $('plate'), wash = $('wash');
  const split = $('split'), divide = $('divide'), knock = $('knock');
  const buttons = [...document.querySelectorAll('nav button')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, cut = .5, initialCut = .5, start = null, frame, response = false, audio;
  const windup = .52, echo = 1.14;
  const ease = t => .5-.5*Math.cos(Math.max(0,Math.min(1,t))*Math.PI);
  let render;

  // A single irregular ink front expands from the right knocker. Cache arrival
  // times at low resolution so only alpha needs updating during the transition.
  const fx = $('diffusion'), view = fx.getContext('2d');
  const mask = document.createElement('canvas');
  const w = mask.width = 480, h = mask.height = 270;
  const paint = mask.getContext('2d'), field = paint.createImageData(w,h);
  const arrival = new Float32Array(w*h);
  function grain(x,y) {
    const n = Math.sin(19.37*x+29.71*y)*15931.7;
    return n - Math.floor(n);
  }
  function noise(x,y,scale) {
    x /= scale; y /= scale;
    const u = Math.floor(x), v = Math.floor(y);
    x -= u; y -= v;
    return (1-y)*((1-x)*grain(u,v)+x*grain(u+1,v)) +
      y*((1-x)*grain(u,v+1)+x*grain(u+1,v+1)) - .5;
  }
  function prepare() {
    for (let y=0, i=0; y<h; y++) {
      for (let x=0; x<w; x++,i++) {
        const r = Math.hypot(x-.537*w,y-.548*h);
        const edge = 36*noise(x,y,25)+17*noise(x,y,9)+8*noise(x,y,3)+3*noise(x,y,1);
        arrival[i] = r + Math.min(1,r/45)*edge;
      }
    }
  }
  function bleed(progress) {
    for (let i=0; i<arrival.length; i++) {
      field.data[i*4+3] = (progress*338-arrival[i])*28;
    }
    paint.putImageData(field,0,0);
    view.globalCompositeOperation = 'copy';
    view.drawImage(mask,0,0,fx.width,fx.height);
    view.globalCompositeOperation = 'source-in';
    view.drawImage(wash,0,0,fx.width,fx.height);
  }

  // Short damped impacts, with a lower, softer answer from the other side.
  function sound() {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    for (const [delay,hz,volume] of [[0,402,.24],[.28,370,.2],[echo,235,.19]]) {
      const when = audio.currentTime + windup + delay;
      for (const partial of [1, 2.57, 4.2]) {
        const node = audio.createOscillator(), gain = audio.createGain();
        node.frequency.value = hz*partial;
        gain.gain.setValueAtTime(volume/(partial*partial),when);
        gain.gain.exponentialRampToValueAtTime(.00001,when+.22/Math.sqrt(partial));
        node.connect(gain).connect(audio.destination);
        node.start(when); node.stop(when+.25);
      }
    }
  }
  function move(value) {
    cut = Math.min(1,Math.max(0,value));
    split.value = Math.round(cut*1000);
    split.setAttribute('aria-valuetext','水墨 ' + Math.round(cut*100) + '%');
    pair.style.setProperty('--cut', cut*100+'%');
    divide.hidden = start!==null || !cut || cut===1;
    if (reduce.matches) render?.(0,0,cut > .29 ? 1 : 0);
  }
  function tick(now) {
    const time = start === null ? -1 : (now-start)/1000-windup;
    if (start!==null && initialCut>.52 && cut>.12) {
      move(.12+(initialCut-.12)*(reduce.matches ? 0 : ease(-time/windup)));
    }
    let ink = Math.min(1,Math.max(0,(cut-.21)/.16));
    const impact = t => t>=0 && t<.22 ? Math.sin(t*Math.PI/.22) : 0;
    const pulse = impact(time)+impact(time-.28);
    if (start !== null) {
      $('reply').style.opacity = time>=echo ? Math.max(0,1-(time-echo)*2) : .55*pulse;
      if (time>=echo) {
        const progress = reduce.matches ? 1 : Math.min(1,(time-echo)/1.8);
        ink = Math.max(ink, Math.min(1,Math.max(0,(progress-.24)*9)));
        if (progress<1) {
          fx.hidden = false;
          bleed(progress);
        } else {
          start = null; response = true;
          fx.hidden = true;
          split.disabled = knock.disabled = false;
          move(1);
          knock.textContent = '看门后';
          $('line').textContent = '笃，笃。门里轻轻回了一声。';
        }
      }
    }
    if (render && !reduce.matches) {
      // The outer rim of the tail meets the left ring twice. The right ring answers.
      const turn = ease((time+windup)/.43) * ease((1.26-time)/.8);
      const hit = ease(1-Math.abs(time)/.12) + ease(1-Math.abs(time-.28)/.12);
      const fish = $('fish');
      fish.style.transform = 'translate('+(55*turn+12*hit)+'%,'+(-17*turn)+'%)';
      const idle = .08+.16*Math.sin(now*.0016);
      render(idle*(1-turn)+Math.PI*turn, .43*Math.sin(now*.005)-.55*pulse, ink);
    }
    if (start!==null || (render && !reduce.matches)) frame = requestAnimationFrame(tick);
  }
  function show(i) {
    cancelAnimationFrame(frame);
    if (start!==null && audio) { audio.close(); audio = null }
    start = null; response = false;
    index = (i+pages.length)%pages.length;
    const [key, title, line, alt] = pages[index];
    const interactive = key==='threshold';
    plate.src = key+'.webp';
    plate.alt = alt;
    $('heading').textContent = title;
    $('line').textContent = line;
    $('count').textContent = String(index+1).padStart(2,'0')+' / 0'+pages.length;
    $('enter').textContent = interactive ? '重置双景 ↺' : '双景试映 ↗';
    buttons.forEach((btn,n) => n===index ? btn.setAttribute('aria-current','true') : btn.removeAttribute('aria-current'));
    pair.hidden = knock.hidden = !interactive;
    if (!interactive) return;
    if (render === undefined) {
      prepare();
      render = window.createKoukou($('fish'));
      if (!render) $('fish').hidden = true;
    }
    fx.hidden = true;
    $('fish').style.transform = '';
    $('reply').style.opacity = 0;
    split.disabled = knock.disabled = false;
    knock.textContent = '叩两下';
    move(.5);
    frame = requestAnimationFrame(tick);
  }
  function full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else stage.requestFullscreen?.().catch(()=>{});
  }
  split.oninput = () => {
    move(Number(split.value)/1000);
    if (response) { response = false; knock.textContent = '叩两下'; $('line').textContent = pages[4][2] }
  };
  knock.onclick = () => {
    if (response) { show(5); return }
    if (!wash.naturalWidth || !plate.naturalWidth) return;
    initialCut = cut;
    divide.hidden = split.disabled = knock.disabled = true;
    $('line').textContent = '笃，笃……';
    start = performance.now();
    sound();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  };
  $('enter').onclick = () => show(4);
  $('expand').onclick = full;
  $('prev').onclick = () => show(index-1);
  $('next').onclick = () => show(index+1);
  buttons.forEach((button,i) => button.onclick = () => show(i));
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key.toLowerCase()==='f') full();
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const dir = event.key==='ArrowLeft' ? -1 : 1;
    if (event.target===split && !split.disabled) {
      split.value = Number(split.value)+dir*20;
      split.oninput();
    } else show(index+dir);
  });
  reduce.addEventListener('change', () => { if (!pair.hidden) show(4) });
  show(location.hash==='#door' ? 4 : 0);
})();
