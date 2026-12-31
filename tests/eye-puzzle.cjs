// Node test for the standalone first-person tenon study. No saves or game pages touched.
'use strict';
const assert=require('node:assert/strict');
global.window={};
require('../v2/eyes/puzzle.js');

for(const fps of [24,30,60,120,144]){
  const heard=[];
  const level=window.makeEyePuzzle((name,pan)=>heard.push([name,pan]),false);
  const snapshot=level.state;
  function swim(seconds,...keys){
    for(let i=0;i<Math.round(fps*seconds);i++)level.step(1/fps,k=>keys.includes(k));
  }
  function until(key,condition){
    for(let i=0;i<fps*6&&!condition(snapshot());i++)swim(1/fps,key);
    assert.ok(condition(snapshot()),key+' '+JSON.stringify(snapshot().eye));
  }
  swim(4);assert.deepEqual(heard,[]);
  level.start();
  level.look(-.29,0);
  level.knock();swim(.8);
  assert.equal(snapshot().phase,'hunt','turning alone cannot align the two depths');
  assert.ok(heard.some(([event])=>event==='solid'));
  level.look(2,.7);swim(.25);
  assert.ok(!snapshot().read.facing);
  level.focus();swim(1.45);
  assert.equal(snapshot().eye.yaw,0);
  assert.equal(snapshot().eye.pitch,0);
  until('left',s=>s.eye.x<=-2.84);
  assert.ok(snapshot().aligned);
  level.knock();level.knock();swim(2);
  assert.equal(snapshot().level,1);
  until('right',s=>s.eye.x>=2.84);
  assert.equal(snapshot().aligned,false);
  level.knock();swim(.7);
  assert.ok(heard.some(([name])=>name==='hollow'));
  until('forward',s=>s.eye.z>=2.19);
  assert.equal(snapshot().aligned,false,'height still matters');
  until('rise',s=>s.eye.y>=1.22);
  assert.ok(snapshot().aligned);
  level.knock();swim(.6);
  assert.equal(snapshot().phase,'hunt','a horizontal tongue cannot enter a vertical socket');
  level.rotate();level.knock();swim(.52);
  assert.equal(snapshot().phase,'hunt','no insertion during a rotation');
  level.rotate();swim(.52);assert.ok(!snapshot().rotated);
  level.rotate();swim(.52);level.knock();swim(5);
  assert.equal(snapshot().phase,'done');
  assert.deepEqual(snapshot().fit,[1,1]);
  assert.equal(heard.filter(([key])=>key==='fit').length,2);
  assert.equal(heard.filter(([key])=>key==='open').length,1);
  console.log(fps+' FPS · 视差、回正、回声、两道榫和结算通过');
}
