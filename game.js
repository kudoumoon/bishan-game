'use strict';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const hint = document.querySelector('#hint');
const complete = document.querySelector('#complete');
const nextButton = document.querySelector('#next');
const levels = [
  {
    title: '第一景 · 花窗借影',
    image: 'window',
    hint: '踏亮窗花，让月光铺出一条路',
    ending: '窗上花开',
    fact: '小鱼穿过的花窗，取意于璧山大圆祥博物馆收藏的明清木雕门窗。',
    ledges: [[0, 544, 246], [321, 462, 156], [562, 374, 152], [795, 446, 152], [1032, 360, 248]],
  },
  {
    title: '第二景 · 木榫归位',
    image: 'wood',
    hint: '跳上滑动的木榫，让它们一一咬合',
    ending: '木有归处',
    fact: '凸出的榫，嵌进凹下的卯。璧山大圆祥博物馆也开过让游客亲手拼接榫卯的体验课。',
    ledges: [[0, 530, 230], [305, 364, 150], [689, 288, 142], [889, 355, 132], [1100, 297, 180]],
    rails: [
      { dx: 0, dy: 186, speed: 1.5 },
      { dx: -142, dy: 0, speed: 1.6 },
      { dx: 0, dy: 164, speed: 1.8 },
    ],
  },
  {
    title: '第三景 · 旧窑回梦',
    image: 'kiln',
    hint: '在金色热流中按住跳跃，借风升高',
    ending: '鱼归碗中',
    fact: '大圆祥博物馆建在璧山天福碗厂旧址上。小鱼梦见窑火又亮了。',
    ledges: [[0, 525, 214], [356, 312, 142], [602, 472, 138], [884, 246, 143], [1096, 352, 184]],
    vents: [{ x: 205, width: 132, top: 181 }, { x: 728, width: 135, top: 133 }],
  },
];

for (const level of levels) {
  level.background = new Image();
  level.background.src = 'assets/' + level.image + '.webp';
}

const controls = new Map();
const bindings = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
};
const state = { level: 0, time: 0, particles: [] };
let player;
let jumpBuffer = 0;
let coyote = 0;
let muted = false;
let audioContext;

function startLevel(index) {
  resetControls();
  complete.hidden = true;
  state.level = index;
  state.scene = levels[index];
  state.time = 0;
  state.finishTime = null;
  state.progress = 0;
  state.particles.length = 0;
  state.platforms = state.scene.ledges.map(([x, y, width], id) => ({
    x, y, width, id, endX: x, endY: y,
    rail: state.scene.rails?.[id - 1],
    litAt: null,
  }));
  document.querySelector('#chapter').textContent = state.scene.title;
  hint.textContent = state.scene.hint;
  respawn();
}

function respawn() {
  const ledge = state.platforms[state.progress];
  player = {
    x: ledge.x + ledge.width * (ledge.id === 0 ? .63 : .5), y: ledge.y, vx: 0, vy: 0,
    facing: 1, ground: ledge, rising: false,
  };
  state.player = player;
  coyote = 0;
  jumpBuffer = 0;
  burst(player.x, player.y - 20, '#92f5ff');
}

function burst(x, y, color) {
  for (let i = 0; i < 18; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const speed = 30 + Math.random() * 96;
    state.particles.push({
      x, y, color, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 45,
      life: .32 + Math.random() * .5,
    });
  }
}

// Short impact and movement effects are synthesized locally.
function enableSound() {
  if (muted || !window.AudioContext) return;
  audioContext ??= new AudioContext();
  if (audioContext.state === 'suspended') audioContext.resume();
}

function effect(startHz, endHz, length, volume = .045) {
  if (muted || !audioContext) return;
  const t = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.frequency.setValueAtTime(startHz, t);
  oscillator.frequency.exponentialRampToValueAtTime(endHz, t + length);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + .008);
  gain.gain.exponentialRampToValueAtTime(.0001, t + length);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(t);
  oscillator.stop(t + length);
}

function land(ledge) {
  player.ground = ledge;
  player.y = ledge.y;
  player.vy = 0;
  if (ledge.id !== state.progress + 1 || ledge.id === 4) return;
  state.progress = ledge.id;
  ledge.litAt = state.time;
  ledge.lockX = ledge.x;
  ledge.lockY = ledge.y;
  burst(player.x, player.y, '#ffeab0');
  if (ledge.rail) effect(245, 80, .18, .12);
  else effect(1250, 1120, .48);
  if (state.progress === 3) hint.textContent = '跳进青花碗';
}

function moveLedges() {
  for (const ledge of state.platforms) {
    if (!ledge.rail) continue;
    const { dx, dy, speed } = ledge.rail;
    const oldX = ledge.x;
    const oldY = ledge.y;
    if (ledge.litAt === null) {
      const phase = .5 + .5 * Math.sin(state.time * speed + ledge.id);
      ledge.x = ledge.endX + dx * phase;
      ledge.y = ledge.endY + dy * phase;
    } else {
      // Ease the tenon into its mortise and carry the rider with it.
      const remaining = Math.max(0, 1 - (state.time - ledge.litAt) / .9) ** 2;
      ledge.x = ledge.endX + (ledge.lockX - ledge.endX) * remaining;
      ledge.y = ledge.endY + (ledge.lockY - ledge.endY) * remaining;
    }
    if (player.ground === ledge) {
      player.x += ledge.x - oldX;
      player.y = ledge.y;
    }
  }
}

function finish() {
  state.finishTime = state.time;
  resetControls();
  burst(state.platforms[4].x + state.platforms[4].width / 2, player.y - 36, '#fff4af');
  effect(590, 1550, .64);
}

function showResult() {
  complete.querySelector('h2').textContent = state.scene.ending;
  complete.querySelector('p').textContent = state.scene.fact;
  nextButton.textContent = state.level === levels.length - 1 ? '再游一次' : '下一景　›';
  complete.hidden = false;
}

function pressed(action) {
  for (const value of controls.values()) if (value === action) return true;
  return false;
}

function approach(value, target, step) {
  return value + Math.max(-step, Math.min(step, target - value));
}

function update(dt) {
  state.time += dt;
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 145 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter(p => p.life > 0);
  if (state.finishTime !== null) {
    if (complete.hidden && state.time - state.finishTime > .85) showResult();
    return;
  }

  moveLedges();
  const direction = Number(pressed('right')) - Number(pressed('left'));
  if (direction) player.facing = direction;
  player.vx = approach(player.vx, direction * 348, 3000 * dt);
  coyote = player.ground ? .11 : coyote - dt;
  if (jumpBuffer > 0 && coyote > 0) {
    player.vy = -680;
    player.ground = null;
    coyote = jumpBuffer = 0;
    effect(310, 690, .16);
  }
  jumpBuffer -= dt;

  player.x = Math.min(1256, Math.max(25, player.x + player.vx * dt));
  const vent = state.scene.vents?.find(v =>
    player.x >= v.x && player.x <= v.x + v.width && player.y >= v.top && player.y < 590);
  player.rising = !!vent && pressed('jump') && !player.ground;
  if (player.rising) {
    player.vy = approach(player.vy, -425, 3200 * dt);
    jumpBuffer = 0;
  } else {
    player.vy += 1700 * dt;
  }

  const oldY = player.y;
  player.y += player.vy * dt;
  player.ground = null;
  for (const ledge of state.platforms) {
    if (player.x < ledge.x - 9 || player.x > ledge.x + ledge.width + 9) continue;
    if (ledge.id === 4 ? state.progress < 3 : ledge.id > state.progress + 1) continue;
    if (player.vy < 0 || oldY > ledge.y + 4 || player.y < ledge.y) continue;
    land(ledge);
    break;
  }
  if (player.y > 638) {
    burst(player.x, 606, '#79cce7');
    effect(350, 80, .3);
    respawn();
    return;
  }
  const goal = state.platforms[4];
  if (player.ground === goal && Math.abs(player.x - goal.x - goal.width / 2) < 45) finish();
}

function resetControls() {
  controls.clear();
  jumpBuffer = 0;
  document.querySelectorAll('.held').forEach(el => el.classList.remove('held'));
}

function press(id, action) {
  if (state.finishTime !== null) return;
  enableSound();
  if (action === 'jump' && !pressed('jump')) jumpBuffer = .14;
  controls.set(id, action);
}

function next() {
  startLevel((state.level + 1) % levels.length);
}

async function toggleFullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
}

window.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const code = event.code;
  if (event.target instanceof HTMLButtonElement && ['Space', 'Enter'].includes(code)) return;
  if (!(bindings[code] || ['KeyF', 'KeyR', 'Enter'].includes(code))) return;
  event.preventDefault();
  if (event.repeat) return;
  if (code === 'KeyF' && document.fullscreenEnabled) toggleFullscreen();
  else if (code === 'KeyR') startLevel(state.level);
  else if (!complete.hidden && (code === 'Enter' || code === 'Space')) next();
  else if (bindings[code]) press(code, bindings[code]);
});
window.addEventListener('keyup', event => controls.delete(event.code));
window.addEventListener('blur', resetControls);
document.addEventListener('visibilitychange', resetControls);
for (const button of document.querySelectorAll('[data-action]')) {
  button.onpointerdown = event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    press(event.pointerId, button.dataset.action);
    button.classList.add('held');
  };
  button.onlostpointercapture = event => {
    controls.delete(event.pointerId);
    button.classList.remove('held');
  };
}

document.querySelector('#restart').onclick = () => startLevel(state.level);
document.querySelector('#screen').onclick = toggleFullscreen;
if (!document.fullscreenEnabled) document.querySelector('#screen').remove();
document.querySelector('#audio').onclick = event => {
  muted = !muted;
  const button = event.currentTarget;
  button.classList.toggle('off', muted);
  button.title = muted ? '开启音效' : '关闭音效';
  button.setAttribute('aria-label', button.title);
  enableSound();
  effect(630, 770, .18);
};
nextButton.onclick = next;
for (const button of document.querySelectorAll('button')) {
  button.addEventListener('click', () => button.blur());
}

// Fixed steps keep jump height and moving platforms consistent on different displays.
let lastTime;
let accumulator = 0;
function frame(now) {
  const dt = Math.min(.08, (now - (lastTime ?? now)) / 1000);
  lastTime = now;
  accumulator += dt;
  while (accumulator >= 1 / 120) {
    update(1 / 120);
    accumulator -= 1 / 120;
  }
  window.paintGame(ctx, state);
  requestAnimationFrame(frame);
}
startLevel(0);
requestAnimationFrame(frame);
