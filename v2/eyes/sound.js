// The ring and its answer are separate events. Aim the answer at the joint
// so the direction and the length of the resonance both carry information.
window.createJoinerySound = function createJoinerySound() {
  'use strict';
  const Context = window.AudioContext || window.webkitAudioContext;
  let audio, bus, grain, fish, fishPan, muted = false;

  function wake() {
    if (muted || !Context) return;
    if (!audio) {
      try { audio = new Context(); } catch { return; }
      grain = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const samples = grain.getChannelData(0);
      for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
    }
    if (audio.state === 'suspended') audio.resume().catch(()=>{});
  }

  function stop() {
    // A fresh output on the next interaction prevents a delayed impact
    // from sounding after the player has already paused or restarted.
    if (bus) bus.gain.setTargetAtTime(0, audio.currentTime, .005);
    fish?.silence();
    bus = fish = fishPan = null;
  }
  function mute(value) {
    muted = !!value;
    if (muted) stop();
  }
  function spatial() {
    const node = audio.createStereoPanner?.() || audio.createGain();
    node.connect(bus);
    return node;
  }
  function play(name, pan=0) {
    if (muted || !audio || audio.state === 'closed') return;
    if (!bus) {
      bus = audio.createGain();
      bus.connect(audio.destination);
    }
    const now = audio.currentTime;
    const position = Math.max(-1,Math.min(1,pan || 0));
    if (name === 'yawn' || name === 'bubble') {
      if (!fishPan) {
        fishPan = spatial();
        fish = window.createFishEffects?.(audio,fishPan);
      }
      if (fishPan.pan) fishPan.pan.value = position;
      fish?.play(name);
      return;
    }
    fish?.silence();
    const out = spatial();
    if (out.pan) out.pan.value = position;

    // Inharmonic resonances of a struck object. The clapper dies away
    // sooner than the metal rim or the hollow space behind a mortise.
    function impact(delay, modes) {
      const at = now + delay;
      for (const [hz,level,decay,drop=1] of modes) {
        const mode = audio.createOscillator(), shape = audio.createGain();
        mode.frequency.setValueAtTime(hz,at);
        mode.frequency.exponentialRampToValueAtTime(hz*drop,at+decay*.45);
        shape.gain.setValueAtTime(0,at);
        shape.gain.linearRampToValueAtTime(level,at+.003);
        shape.gain.exponentialRampToValueAtTime(.00001,at+decay);
        mode.connect(shape).connect(out);
        mode.start(at);
        mode.stop(at+decay+.003);
      }
    }
    function rub(delay, length, low, high, peak, shape=[0,1,.46,.16,0]) {
      const at = now + delay, src = audio.createBufferSource();
      const filter = audio.createBiquadFilter(), gain = audio.createGain();
      src.buffer = grain;
      filter.type = 'bandpass';
      filter.Q.value = 1.35;
      filter.frequency.setValueAtTime(low,at);
      filter.frequency.exponentialRampToValueAtTime(high,at+length);
      gain.gain.setValueCurveAtTime(new Float32Array(shape.map(x=>x*peak)),at,length);
      src.connect(filter).connect(gain).connect(out);
      src.start(at, Math.random()*(1-length), length);
    }
    function seat(delay) {
      rub(delay,.055,1130,370,.33);
      impact(delay,[[149,.19,.22,.87],[361,.115,.16,.94],[877,.06,.082]]);
    }
    switch (name) {
      case 'ping':
        rub(0,.034,2600,980,.18);
        impact(0,[[385,.08,.095,.78],[1270,.068,.28],[2196,.03,.22],[3391,.015,.14]]);
        break;
      case 'hollow':
        rub(0,.13,960,510,.15);
        impact(0,[[282,.134,.51,.95],[698,.066,.36,.97],[1119,.029,.17]]);
        impact(.082,[[267,.046,.41],[677,.019,.24]]);
        break;
      case 'solid':
        rub(0,.057,740,255,.30);
        impact(0,[[191,.19,.118,.68],[424,.086,.068,.73]]);
        break;
      case 'align':
        // Two nearby porcelain modes with a slow beat on the tail.
        impact(0,[[1521,.039,.61],[1526,.034,.52],[2570,.015,.21]]);
        break;
      case 'turn':
        rub(0,.32,490,1380,.22,[0,.62,.48,.8,.55,1,.47,.7,0]);
        impact(.303,[[305,.09,.12,.88],[725,.046,.078]]);
        break;
      case 'fit':
        rub(0,.34,1240,400,.26,[0,.7,.39,.55,.31,.67,1,.92,0]);
        seat(.32);
        impact(.364,[[780,.038,.12,.99]]);
        break;
      case 'open':
        rub(0,.59,910,260,.25,[0,.43,.78,.48,.96,.82,.58,.74,.35,.4,0]);
        rub(.05,.47,285,460,.21,[0,.71,.39,.94,.61,1,0]);
        seat(.67);
        break;
    }
  }
  return {wake,play,mute,stop};
};
