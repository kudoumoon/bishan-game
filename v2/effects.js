// Short, nonverbal character sounds. No samples, speech or backing tracks.
window.createFishEffects = function createFishEffects(audio, out) {
  const noise=audio.createBuffer(1,audio.sampleRate*1.6,audio.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  let voice;
  function silence() {
    if(!voice)return;
    const now=audio.currentTime;
    voice.gain.setTargetAtTime(.00001,now,.018);
    voice=null;
  }
  function curve(param,t,length,values) {
    param.setValueCurveAtTime(new Float32Array(values),t,length);
  }
  // Each effect has its own gain bus so a sleepy breath can be interrupted
  // without cutting off a knock, landing sound or other gameplay feedback.
  function play(name) {
    silence();
    voice=audio.createGain();
    voice.connect(out);
    const now=audio.currentTime;
    function sweep(delay,seconds,frequencies,peak,air=false) {
      const start=now+delay;
      const amp=audio.createGain();
      const src=air ? audio.createBufferSource() : audio.createOscillator();
      if(air){
        src.buffer=noise;
        const band=audio.createBiquadFilter();
        band.type='bandpass';band.Q.value=1.55;
        curve(band.frequency,start,seconds,frequencies);
        src.connect(band).connect(amp);
      } else {
        src.type='sine';
        curve(src.frequency,start,seconds,frequencies);
        src.connect(amp);
      }
      const shape=seconds<.25 ? [0,1,.56,.21,.07,0] : [0,.28,.86,1,.72,.32,.16,.045,0];
      curve(amp.gain,start,seconds,shape.map(v=>v*peak));
      amp.connect(voice);
      src.start(start);
      src.stop(start+seconds);
    }
    if(name==='fall') {
      sweep(0,.42,[822,633,376,142,94],.12);
      sweep(.16,.38,[2600,1280,800,460],.26,true);
      sweep(.24,.13,[206,302,556],.092);
      sweep(.38,.12,[478,806,1124],.055);
    } else if(name==='yawn') {
      // A tiny intake of air, an open vowel filtered through porcelain, then a sigh.
      sweep(0,.47,[740,1460,1900,1670],.112,true);
      sweep(.18,1.21,[402,473,521,532,494,428,354,320,308],.052);
      sweep(.22,1.06,[825,965,1050,1028,941,798,684,645],.012);
      sweep(.51,1.06,[1580,1330,1060,610,435],.105,true);
    } else {
      sweep(0,.116,[706,973,1572],.041);
      sweep(.19,.15,[489,560,932],.033);
    }
  }
  return {play,silence};
};
