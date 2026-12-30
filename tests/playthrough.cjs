// Run with node tests/playthrough.cjs. Drive the same stage factories as the browser.
'use strict';
const assert = require('node:assert/strict');
global.window = {};
for (const name of ['lattice', 'tenon', 'threshold']) require('../v2/' + name + '.js');

function simulate(make, fps) {
  let keys = [], previous = [], wins = 0;
  const sounds = [];
  const api = {
    held: key => keys.includes(key),
    hit: key => keys.includes(key) && !previous.includes(key),
    hint() {},
    fx: name => sounds.push(name),
    win: () => wins++,
  };
  const stage = make(api);
  function run(seconds, held = [], pointer = null) {
    keys = held;
    api.pointer = pointer;
    for (let i = 0; i < Math.round(seconds * fps); i++) {
      stage.step(1 / fps);
      previous = keys;
    }
  }
  function knock(wait = .35) {
    run(1 / fps, ['act']);
    run(wait - 1 / fps);
  }
  function check(label, condition) {
    const state = stage.debug();
    assert.ok(condition(state), `${make.name} @ ${fps} FPS — ${label}\n${JSON.stringify(state)}`);
  }
  function finish() {
    run(1); // A completed stage cannot emit another win during the transition.
    check('结算应只触发一次，实际 ' + wins + ' 次', () => wins === 1);
  }
  return { run, knock, check, finish, sounds };
}

function lattice(fps) {
  const { run, knock, check, finish, sounds } = simulate(window.makeLattice, fps);
  for (const room of [1, 2]) {
    run(.2, ['right']);
    run(.79, ['right', 'jump']);
    run(.12);
    check('落到第' + room + '室左窗前', s => s.room === room && s.focus === 0);
    if (room === 1) {
      run(.52, ['right']);
      check('花影未接通，走出窗台应落空', s => s.floor === -1);
      run(1.2);
      check('只在落水时播放一次音效并从存档点恢复', s => sounds.filter(x=>x==='fall').length===1 && s.floor === 1 && s.focus === 0);
    } else {
      knock();
      check('双瓣向上未嵌进内侧金槽', s => !s.solved && s.phases.join() === '0,0');
      knock();
      run(.4, ['right']);
      run(.13);
      check('换到右窗，左窗已对齐', s => s.focus === 1 && s.phases.join() === '1,1');
      knock();
      check('转右窗不改变左窗', s => !s.solved && s.phases.join() === '1,2');
    }
    knock();
    check('花影成桥', s => s.solved && s.turn === 0);
    run(1.9, ['right']);
    run(1);
  }
  finish();
}

function tenon(fps) {
  const { run, knock, check, finish, sounds } = simulate(window.makeTenon, fps);
  const drag={id:1,startX:200,startY:300,x:800,y:750};
  run(.1, [], drag);
  run(.5);
  check('拖动半圈，松开后俯仰和朝向保留', s => s.manual && !s.dragging && Math.cos(s.turn-.29)<-.99 && s.pitch>1.2);
  run(.1,['resetView']);
  run(1);
  check('复位回自动镜头', s => !s.manual && Math.abs(s.pitch-.596)<.01);
  knock(.4);
  check('未对准时木榫回弹', s => sounds.includes('wrong') && !s.locked && !s.drive);
  run(1.4, ['up', 'right']);
  knock(.72);
  check('第一道梁接合', s => s.level === 0 && s.locked);
  run(.75, ['up', 'left']);
  sounds.length=0;
  knock(.45);
  check('菱纹不是梁上的四瓣纹', s => s.atDiamond && sounds.includes('wrong') && !s.locked);
  run(1.1,['up','left']);
  knock(.45);
  check('第二道榫头先转正', s => s.level === 1 && s.rotated && !s.locked);
  knock(.72);
  check('第二道梁接合', s => s.locked);
  run(.55, ['up']);
  finish();
}

function threshold(fps) {
  const { run, knock, check, finish, sounds } = simulate(window.makeThreshold, fps);
  for (let x = 278; x < 1300; x += 20) run(1 / fps, [], { x, y: 450 });
  check('拖动展开墨影', s => s.split >= 1280);
  for (const [step, duration] of [1.01, .79, .83, .75].entries()) {
    run(duration, ['right', 'jump']);
    run(.32);
    check('跳到第' + (step + 1) + '个落脚点', s => s.on === step + 1);
    if (step === 0) knock();
  }
  knock();
  check('两半窗花错开，取不到绳', s => !s.aligned && s.phase===1 && sounds.includes('wrong'));
  if(fps===60)run(.28,['down']);
  else run(.3,[],{x:1090,y:300});
  check('滑动墨线合花', s => s.aligned);
  knock();
  check('解开绳结', s => s.phase === 2);
  run(1, ['down']);
  run(1.27, ['left']);
  run(.4);
  check('收墨后落到木梁', s => s.split < 839 && s.on === 6);
  knock();
  knock();
  check('绳圈过高时不能开门', s => s.phase === 3 && sounds.includes('wrong'));
  run(1, ['down']);
  check('下放到最低刻痕', s => s.rank === 3 && Math.abs(s.loopY - 731) < 1);
  sounds.length = 0;
  knock();
  check('一次敲击仍在等第二声', s => s.phase === 4 && !s.won);
  knock();
  run(2.4);
  check('门内只回应一声', s => s.won && sounds.filter(name => name === 'knock').length === 3);
  finish();
}

for (const fps of [30, 60, 120]) {
  lattice(fps);
  tenon(fps);
  threshold(fps);
  console.log(`${fps} FPS · 花窗借影、榫卯归位、门里有人均通过`);
}
