// Optional integration test. Use a local Playwright installation with Chromium,
// or set BROWSER_CHANNEL=msedge to use an installed Microsoft Edge.
'use strict';
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function check(browser) {
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  // Drive the game's animation clock while keeping real keyboard and pointer events.
  await page.addInitScript(()=>{
    let now=0, callbacks=[];
    window.requestAnimationFrame=fn=>callbacks.push(fn);
    window.tick=seconds=>{
      const frames=Math.max(1,Math.round(seconds*20));
      for(let i=0;i<frames;i++){
        now+=seconds*1000/frames;
        const queue=callbacks;
        callbacks=[];
        for(const fn of queue)fn(now);
      }
    };
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../guardian.html')).href);
  await page.waitForFunction(()=>window.gameSnapshot?.().mode==='home',null,{polling:50});
  const state=()=>page.evaluate(()=>gameSnapshot());
  const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
  async function run(dt,...keys) {
    for(const key of keys)await page.keyboard.down(key);
    await page.evaluate(dt=>tick(dt),dt);
    for(const key of keys)await page.keyboard.up(key);
  }
  const press=async key=>{await page.keyboard.press(key);await run(.05)};
  const knock=async (dt=.35)=>{await press('e');await run(dt-.05)};
  async function intro(index) {
    await press('Enter');
    assert.equal((await state()).mode,'dialogue');
    assert.equal((await state()).index,index);
    if(index===0){
      for(let i=0;i<3;i++){
        await run(2);
        assert.equal((await state()).line,i);
        assert.equal((await state()).idle,0);
        await press('Enter');
      }
    }else await click('skipTalk');
    assert.equal((await state()).mode,'hud');
  }
  async function result(n) {
    assert.equal((await state()).mode,'ink');
    await run(2);
    assert.equal((await state()).mode,'ink');
    await run(3);
    assert.equal((await state()).story,n);
    await click('replayInk');
    assert.equal((await state()).inkTime,0);
    await press('Escape');
    assert.equal((await state()).mode,'paper');
    assert.equal((await state()).petals,n+1);
  }

  await run(.05);
  await press('Enter');
  await intro(0);
  await run(2.85);
  assert.notEqual((await state()).lastEffect,'yawn');
  await run(.15);
  assert.equal((await state()).lastEffect,'yawn');
  await press('Escape');
  await run(5);
  assert.equal((await state()).idle,0);
  await press('Escape');
  await click('volume');
  assert.equal((await state()).muted,true);
  await run(16);
  assert.equal((await state()).lastEffect,'bubble');
  await click('volume');
  await press('r');
  assert.equal((await state()).mode,'hud');
  for(const room of [1,2]){
    await run(.2,'d');
    await run(.79,'d','Space');
    await run(.12);
    if(room===2){
      await knock();await knock();
      await run(.4,'d');await run(.13);
      await knock();
    }
    await knock();
    assert.ok((await state()).stage.solved);
    await run(1.9,'d');await run(1);
  }
  await result(1);
  await intro(1);
  await page.mouse.move(160,280);
  await page.mouse.down();
  await page.mouse.move(640,470,{steps:6});
  await run(.15);
  await page.mouse.up();
  await run(.1);
  const pose=(await state()).stage;
  assert.ok(pose.manual && !pose.dragging && pose.pitch>1);
  await run(.36);
  assert.equal((await state()).stage.turn,pose.turn);
  await press('c');
  assert.ok(!(await state()).stage.manual);
  await run(1.4,'d','w');await knock(.72);
  await run(1.8,'w','a');
  await knock(.45);await knock(.72);
  await run(.55,'w');await run(1.25);
  await result(2);
  await intro(2);
  await run(1.7,'w');
  for(const [i,d] of [1.01,.79,.83,.75].entries()){
    await run(d,'d','Space');await run(.32);
    assert.equal((await state()).stage.on,i+1);
    if(!i)await knock(.63);
  }
  await run(.28,'s');
  assert.ok((await state()).stage.aligned);
  await knock();await run(1,'s');await run(1.27,'a');await run(.4);await knock();
  await run(1,'s');await knock();await knock();await run(2.55);
  await result(3);
  await press('Enter');await run(3.1);await press('Enter');await run(1);
  assert.ok((await state()).kept);
  assert.deepEqual(errors,[]);
  console.log('对白、待机、暂停、三关、环视、晕染回放和守护结局均通过');
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  try{await check(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
