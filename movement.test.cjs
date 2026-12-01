const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

function play(start, reducedMotion = false, sessionStorage, url = 'http://localhost:8000/index.html') {
  class Element {
    children = [];
    dataset = {};
    style = {setProperty(key, value) { this[key] = value; }};
    events = {};
    append(...items) { this.children.push(...items); }
    replaceChildren(...items) { this.children = items; }
    get firstElementChild() { return this.children[0]; }
    addEventListener(event, handler) { this.events[event] = handler; }
    focus() {}
    setAttribute() {}
  }

  const elements = new Map();
  function get(selector) {
    if (!elements.has(selector)) elements.set(selector, new Element());
    return elements.get(selector);
  }
  const canvas = get('#room'), world = get('#world');
  canvas.width = 640;
  canvas.height = 290;
  canvas.getContext = () => new Proxy({canvas}, {get: (target,key) => target[key] ?? (() => {})});
  get('.scene-art').getBoundingClientRect = () => ({left: 30, top: 20, width: 960, height: 435});
  const document = Object.assign(new Element(), {
    documentElement: {}, querySelector: get, createElement: () => new Element(), createTextNode: value => value
  });
  let frame, time = 0;
  const env = vm.createContext({
    document, window: new Element(), location: new URL(url), URLSearchParams, sessionStorage,
    matchMedia: () => ({matches: reducedMotion}), requestAnimationFrame: callback => { frame = callback; return 1; },
    cancelAnimationFrame: () => { frame = undefined; }
  });
  for (const file of ['locales/en.js','locales/da.js','story.js','room.js','ambience.js','game.js']) {
    vm.runInContext(readFileSync(require.resolve('./' + file), 'utf8'), env);
  }
  // Observe the coordinates fed to the renderer while driving the normal game controls.
  const render = env.drawLodgingScene;
  env.drawLodgingScene = (ctx, scene, flags, player, time) => {
    render(ctx, scene, flags, player, time);
    env.animationTime = time;
    env.pose = {scene, flags:[...flags], x:player.x, y:player.y};
  };
  if (start) {
    assert.equal(frame, undefined);
    get('#debug-mode').checked = true;
    get('#begin').onclick();
    get('#test-scene').value = start;
    get('#test-scene').onchange();
  }
  function tick() { frame?.(time += 40); }
  function camera() {
    const [x,y] = world.style.transform.match(/[-\d.]+(?=%)/g).map(Number);
    return {x: -x*canvas.width/100, y: -y*canvas.height/100, zoom: parseFloat(world.style.height)/100};
  }
  function pointAt(x,y) {
    const view = camera();
    return {clientX:30 + (x-view.x)*view.zoom*1.5, clientY:20 + (y-view.y)*view.zoom*1.5};
  }
  tick();
  return {env, get, canvas, tick, camera, pointAt, document};
}

test('the title screen remembers the selected test mode when starting again', () => {
  const data = new Map();
  const storage = {setItem:(k,v)=>data.set(k,v), getItem:k=>data.get(k) ?? null, removeItem:k=>data.delete(k)};
  let game = play(undefined, false, storage);
  assert.equal(game.get('.mode-option').hidden,false);
  function jumpToDream() {
    const menu = game.get('#test-scene');
    menu.value = 'dream';
    menu.onchange();
    game.tick();
  }
  game.get('#begin').onclick();
  assert.equal(game.get('#test-scene').hidden,true);
  jumpToDream();
  assert.equal(game.env.pose.scene,'walk');
  game.get('#restart').onclick();
  game.get('#debug-mode').checked = true;
  game.get('#languages').onchange({target:{value:'da'}});
  assert.equal(game.get('#debug-label').textContent,game.env.lodgingLocales.da.debugMode);
  game.get('#begin').onclick();
  assert.equal(game.get('#test-scene').hidden,false);
  jumpToDream();
  game.env.window.events.pagehide();
  game = play(undefined, false, storage);
  assert.equal(game.env.pose.scene,'dream');
  assert.equal(game.get('#test-scene').hidden,false);
  game.get('#restart').onclick();
  assert.equal(game.get('#debug-mode').checked,true);
  game.get('#begin').onclick();
  assert.equal(game.get('#test-scene').hidden,false);
  game.get('#restart').onclick();
  game.get('#debug-mode').checked = false;
  game.get('#begin').onclick();
  assert.equal(game.get('#test-scene').hidden,true);
  game.get('#restart').onclick();
  assert.equal(game.get('#debug-mode').checked,false);
});

test('scene selection is unavailable outside the localhost web server', () => {
  const saved = {scene:'morning', at:[507,231], flags:[], debugMode:true};
  for (const url of ['file:///demo/index.html', 'https://localhost.example.org', 'http://127.0.0.1:8000']) {
    const game = play(undefined,false,{getItem:() => JSON.stringify(saved)},url);
    const menu = game.get('#test-scene');
    assert.equal(game.get('.mode-option').hidden,true);
    assert.equal(menu.hidden,true);
    assert.equal(game.env.pose.scene,'morning');
    game.get('#restart').onclick();
    game.get('#debug-mode').checked = true;
    game.get('#begin').onclick();
    assert.equal(menu.hidden,true);
    menu.hidden = false;
    menu.value = 'dream';
    menu.onchange();
    game.tick();
    assert.equal(game.env.pose.scene,'walk');
  }
});

test('scene animation runs at startup and when resuming an older paused game', () => {
  const oldSave = {scene:'evening', at:[67,228], flags:[], animationPreference:false};
  for (const game of [
    play('arrival', true),
    play(undefined, true, {getItem:() => JSON.stringify(oldSave)})
  ]) {
    const before = game.env.animationTime;
    game.tick();
    assert.ok(game.env.animationTime > before);
  }
});

test('reloading the tab restores the failed attempt to lift the dream whistle', () => {
  const data = new Map();
  const storage = {setItem: (key, value) => data.set(key, value), getItem: key => data.get(key) ?? null};
  const game = play('dream', false, storage);
  game.get('#objects').children.find(b => b.dataset.object === 'hearth').onclick();
  for (let i=0; i<140; i++) game.tick();
  game.get('#choices').firstElementChild.events.click();
  game.tick();
  game.env.window.events.pagehide();

  const resumed = play(undefined, false, storage);
  assert.deepEqual({...resumed.env.pose, flags:[...resumed.env.pose.flags]}, {...game.env.pose, flags:[...game.env.pose.flags]});
  assert.ok(resumed.env.pose.flags.includes('triedBell'));
  assert.ok(!resumed.env.pose.flags.includes('bell'));
  assert.equal(resumed.get('#opening').hidden, true);
  assert.equal(resumed.get('#transcript').children.at(-1).dataset.line, 'bellStuck');
  const copy = resumed.env.lodgingLocales.en;
  assert.deepEqual(resumed.get('#choices').children.map(b => b.children[1]), [copy.actions.wake,copy.back]);
  resumed.get('#choices').firstElementChild.events.click();
  for (let i=0; i<110; i++) resumed.tick();
  assert.equal(resumed.get('#transcript').children.at(-1).dataset.line, 'daybreak');
});

test('a traveller reading the old dream at the table can wake and find the whistle', () => {
  const saved = {scene:'dream', at:[462,223], flags:['bedReady','letter','readLetter'],
    panel:['table','insideLetter'], histories:[['dream/table',[{line:'insideLetter'}]]]};
  const game = play(undefined, false, {getItem:() => JSON.stringify(saved)});
  assert.equal(game.get('#transcript').children.at(-1).dataset.line,'bellStuck');
  assert.ok(!game.env.pose.flags.includes('bell'));
  game.get('#choices').firstElementChild.events.click();
  for (let i=0; i<60; i++) game.tick();
  assert.equal(game.env.pose.scene,'morning');
  assert.ok(!game.env.pose.flags.includes('bell'));
});

test('an old broken-seal save keeps the morning and meal, with bread still available', () => {
  const saved = {scene:'morning', at:[273,223], lang:'da',
    flags:['ate','bargain','letter','brokenSeal','deniedReading'],
    panel:['keeper','quietTable'], histories:[['morning/keeper',[{line:'knifePutAway'}]]]};
  const {get,tick,env} = play(undefined, false, {getItem:() => JSON.stringify(saved)});
  get('#objects').children.find(b => b.dataset.object === 'keeper').onclick();
  for (let i=0; i<90; i++) tick();
  assert.equal(env.pose.scene,'morning');
  assert.ok(env.pose.flags.includes('ate'));
  assert.ok(!env.pose.flags.includes('readLetter'));
  assert.ok(!env.pose.flags.includes('letter'));
  assert.equal(get('#transcript').children.at(-1).dataset.line,'morningCoffee');
  get('#choices').firstElementChild.events.click();
  assert.equal(get('#transcript').children.at(-1).dataset.line,'breadPlate');
});

test('an old strength reply resumes as a single pinned thought', () => {
  const saved = {
    scene:'dusk', at:[338,247], flags:[], lang:'da',
    panel:['traveller','emptySinceTheRoad',['traceRoad']],
    histories:[['dusk/traveller', [
      {line:'soreFeet'}, {action:'thinkOfSupper'}, {line:'spoonOnHook'},
      {action:'feelStrength'}, {line:'emptySinceTheRoad'}
    ]]]
  };
  const {get,env} = play(undefined, false, {getItem:() => JSON.stringify(saved)});
  assert.equal(get('#body-thought').textContent,env.lodgingLocales.da.condition.emptySinceTheRoad);
  assert.equal(get('#transcript').children.length,3);
  assert.equal(get('#transcript').children.at(-1).dataset.line,'spoonOnHook');
  assert.equal(get('#choices').children.length,2);
  assert.equal(get('#choices').firstElementChild.children[1],env.lodgingLocales.da.actions.traceRoad);
});

test('a landmark can be observed in place; a physical object is approached smoothly', () => {
  for (const reduced of [false,true]) {
    const {get,canvas,tick,env,pointAt,camera} = play('arrival',reduced);
    const before = env.pose, initial = camera();
    canvas.events.click(pointAt(175,48));
    tick();
    assert.equal(get('#subject').textContent,'The old willow');
    assert.deepEqual(env.pose,before);
    assert.deepEqual(camera(),initial);
    get('#close-scene').onclick();
    canvas.events.click(pointAt(166,58));
    tick();
    assert.equal(get('#subject').textContent,'The raven');
    assert.deepEqual(env.pose,before);
    get('#close-scene').onclick();
    canvas.events.click(pointAt(420,143));
    for (let i=0;i<100;i++) tick();
    assert.equal(get('#subject').textContent,'The inn sign');
    assert.ok(Math.abs(env.pose.x-420)<.1);
    get('#close-scene').onclick();
    canvas.events.click(pointAt(490,157));
    let x = env.pose.x;
    for (let i=0;i<120;i++) {
      tick();
      assert.ok(env.pose.x >= x && env.pose.x-x <= 4);
      x = env.pose.x;
    }
    assert.equal(get('#subject').textContent,'The inn door');
    assert.ok(Math.abs(x-491)<.1);
  }
});

test('the yard and marsh pan with the traveller and hold their framing during dialogue', () => {
  for (const start of ['arrival','yard','roadHungry']) {
    const {canvas,tick,camera,env,pointAt,get} = play(start);
    const initial = camera();
    canvas.events.keydown({key:'ArrowLeft',preventDefault(){}});
    for (let i=0; i<50; i++) tick();
    canvas.events.blur();
    for (let i=0; i<12; i++) tick();
    const left = camera();
    assert.ok(left.x < initial.x);
    canvas.events.click(pointAt(450,269));
    for (let i=0; i<140; i++) tick();
    assert.ok(camera().x > left.x);
    assert.ok(Math.abs(env.pose.x-450)<.1);
    const reading = camera();
    canvas.events.click(pointAt(env.pose.x,env.pose.y-40));
    for (let i=0; i<20; i++) tick();
    assert.equal(get('.dialogue').hidden,false);
    assert.deepEqual(camera(),reading);
  }
});

test('the traveller can walk past the inn to the neighbouring house and back', () => {
  for (const start of ['arrival','yard']) {
    const {canvas,tick,env,pointAt,camera} = play(start);
    const initial = camera();
    canvas.events.keydown({key:'ArrowRight',preventDefault(){}});
    for (let i=0; i<200; i++) tick();
    canvas.events.blur();
    assert.ok(env.pose.x > 875);
    canvas.events.click(pointAt(825,230));
    for (let i=0; i<110; i++) tick();
    assert.equal(env.pose.x,825);
    assert.ok(camera().x > initial.x);
    canvas.events.click(pointAt(491,230));
    for (let i=0; i<130; i++) tick();
    assert.equal(env.pose.x,491);
  }
});

test('the traveller can pause for a thought at his current position in every scene', () => {
  for (const [start,line] of Object.entries({
    arrival:'soreFeet', parlour:'thawingHands', dream:'dreamBreath',
    breakfast:'warmCup', yard:'morningAir'
  })) {
    const {get,tick,env,canvas,pointAt,camera} = play(start);
    const self = get('#objects').children.find(button => button.dataset.object === 'traveller');
    const previousLeft = self.style.left;
    canvas.events.click(pointAt(300,270));
    for (let i=0;i<20;i++) tick();
    assert.notEqual(self.style.left,previousLeft);
    const before = env.pose, view = camera();
    canvas.events.click(pointAt(before.x,before.y-45));
    tick();
    assert.deepEqual(env.pose,before);
    assert.deepEqual(camera(),view);
    assert.equal(get('#transcript').children.at(-1).dataset.line,line);
    const condition = get('#body-thought').textContent;
    assert.ok(condition && !get('#body-thought').hidden);
    for (const count of [3,2]) {
      const buttons = get('#choices').children;
      assert.equal(buttons.length,count);
      buttons[0].events.click();
      tick();
      assert.notEqual(get('#transcript').children.at(-1).dataset.line,line);
      assert.equal(get('#body-thought').textContent,condition);
      assert.deepEqual(env.pose,before);
      assert.deepEqual(camera(),view);
      const transcript = get('#transcript').children.map(entry => entry.children[1].textContent);
      const choices = get('#choices').children.map(button => button.children[1]);
      get('#close-scene').onclick();
      self.onclick();
      assert.deepEqual(get('#transcript').children.map(entry => entry.children[1].textContent),transcript);
      assert.deepEqual(get('#choices').children.map(button => button.children[1]),choices);
    }
    assert.equal(get('#choices').children.length,1);
    get('#choices').firstElementChild.events.click();
  }
});

test('scene crossings use two seconds of cover and the arrow keys still move diagonally', () => {
  const {get,canvas,tick,env}=play('parlour');
  canvas.events.keydown({key:'ArrowRight',preventDefault(){}});
  canvas.events.keydown({key:'ArrowDown',preventDefault(){}});
  const start=env.pose;
  for(let i=0;i<6;i++) tick();
  assert.ok(env.pose.x>start.x && env.pose.y>start.y);
  get('#objects').children.find(b=>b.dataset.object==='exit').onclick();
  for(let i=0;i<30;i++) tick();
  get('#choices').firstElementChild.events.click();
  for(let i=0;i<10;i++) tick();
  assert.equal(env.pose.scene,'evening');
  assert.ok(Number(get('#scene-fade').style.opacity)>0);
  for(let i=0;i<8;i++) tick();
  assert.equal(env.pose.scene,'dusk');
  assert.equal(Number(get('#scene-fade').style.opacity),1);
  for(let i=0;i<32;i++) tick();
  assert.equal(get('#scene-fade').hidden,true);
});

for (const [supper, foodFirst] of [['broth',false],['broth',true],['breakfastOnly',false],['none',false]]) {
  test('the inn remembers the meal and the dream: ' + supper + (foodFirst ? ' after asking for food' : ' after asking for a bed'), () => {
    const {get,tick,env} = play('arrival');
    const copy = env.lodgingLocales.en;
    const lastLine = () => get('#transcript').children.at(-1).dataset.line;
    function inspect(id) {
      const button = get('#objects').children.find(b => b.dataset.object === id);
      assert.ok(button, id);
      button.onclick();
      for (let i=0; i<200; i++) tick();
    }
    function choose(id) {
      const button = get('#choices').children.find(b => b.children[1] === copy.actions[id]);
      assert.ok(button, id);
      button.events.click();
      for (let i=0; i<54; i++) tick();
    }
    inspect('traveller'); assert.equal(get('#body-thought').textContent, copy.condition.emptySinceTheRoad);
    if (supper === 'broth') {
      inspect('styEntrance'); choose('enterSty'); assert.equal(env.pose.scene, 'pigsty');
      inspect('traveller'); assert.equal(lastLine(), 'firstStyThought');
      inspect('mashPail'); assert.equal(lastLine(), 'untouchedPail');
      assert.deepEqual(get('#choices').children.map(button => button.children[1]), [copy.back]);
      inspect('styDoor'); choose('stepOut'); assert.equal(env.pose.scene, 'dusk');
    }
    inspect('innDoor'); choose('enter');
    assert.equal(get('#body-thought').hidden,true);
    const keeper = get('#objects').children.find(b => b.dataset.object === 'keeper');
    keeper.onclick();
    tick();
    assert.equal(get('.dialogue').hidden,true);
    for (let i=0; i<160; i++) tick();
    assert.equal(lastLine(),'offer');
    assert.deepEqual(get('#choices').children.map(button => button.children[1]), [copy.actions.askFood,copy.actions.askBed,copy.back]);
    assert.equal(get('.dialogue').dataset.subject,'keeper');
    assert.equal(env.pose.x,388);
    choose(foodFirst ? 'askFood' : 'askBed');
    assert.equal(lastLine(),'paymentQuestion');
    assert.deepEqual(get('#choices').children.map(button => button.children[1]), [copy.actions.noMoney,copy.back]);
    inspect('bed'); assert.equal(lastLine(),'noBed');
    inspect('keeper'); assert.equal(lastLine(),'paymentQuestion');
    choose('noMoney'); assert.equal(lastLine(),foodFirst ? 'broth' : 'workForBoard');
    inspect('bed'); assert.equal(lastLine(),foodFirst ? 'noBed' : 'benchBeforeWork');
    inspect('keeper'); assert.equal(lastLine(),foodFirst ? 'broth' : 'workForBoard');
    choose('agreeToFeedPigs'); assert.equal(lastLine(),'styDirections');
    assert.deepEqual(get('#choices').children.map(button => button.children[1]), foodFirst ? [copy.actions.goToYardDoor,copy.actions.askToStay,copy.back] : [copy.actions.goToYardDoor,copy.back]);
    if (supper === 'breakfastOnly') {
      inspect('ladder'); assert.equal(lastLine(), 'privateLoft');
      inspect('candle'); choose('takeCandle');
      inspect('exit'); assert.equal(lastLine(), 'draught');
      inspect('ladder'); assert.equal(lastLine(), 'privateLoft');
      assert.deepEqual(get('#choices').children.map(b => b.children[1]), [copy.back]);
      inspect('candle'); choose('replaceCandle');
    }
    inspect('exit'); choose('stepOut'); assert.equal(env.pose.scene, 'dusk');
    inspect('styEntrance'); choose('enterSty');
    inspect('trough'); assert.equal(lastLine(),'emptyTrough');
    inspect('mashPail'); choose('liftPail');
    inspect('styDoor'); choose('stepOut'); assert.equal(env.pose.scene, 'dusk');
    inspect('innDoor'); choose('enter');
    inspect('keeper'); assert.equal(lastLine(),'styDirections');
    assert.ok(!env.pose.flags.includes('served'));
    inspect('exit'); choose('stepOut'); assert.equal(env.pose.scene, 'dusk');
    inspect('styEntrance'); choose('enterSty');
    inspect('mashPail'); choose('liftPail');
    inspect('trough'); choose('pourMash');
    inspect('trough'); assert.equal(lastLine(),'feedingPigs');
    inspect('styDoor'); choose('stepOut'); assert.equal(env.pose.scene, 'dusk');
    inspect('innDoor'); choose('enter');
    if (foodFirst) {
      inspect('bed'); assert.equal(lastLine(),'noBed');
    }
    inspect('keeper'); assert.equal(lastLine(),'workDone');
    if (supper === 'broth') {
      choose('takeSupper'); inspect('keeper'); choose('eat');
      if (foodFirst) {
        inspect('bed'); assert.equal(lastLine(),'noBed');
        inspect('keeper'); assert.equal(lastLine(),'emptyBowl');
        choose('askToStay'); assert.equal(lastLine(),'benchGranted');
      }
      inspect('keeper'); assert.equal(lastLine(),'supperFinished');
    } else {
      choose('goToBed'); assert.equal(lastLine(),'firstSleep');
    }
    inspect('traveller');
    assert.equal(get('#body-thought').textContent, {none:copy.condition.emptySinceTheRoad,breakfastOnly:copy.condition.emptySinceTheRoad,broth:copy.condition.warmWithBroth}[supper]);
    inspect('bed'); assert.equal(lastLine(), 'firstSleep');
    inspect('exit'); choose('stepOut'); assert.equal(env.pose.scene, 'dusk');
    inspect('innDoor'); choose('enter');
    assert.ok(!get('#objects').children.some(button => button.dataset.object === 'redCap'));
    inspect('bed'); choose('sleep'); assert.equal(lastLine(), 'hearthChime');
    inspect('table'); assert.equal(lastLine(), 'emptyPlace');
    inspect('exit'); choose('turnLatch'); assert.equal(env.pose.scene, 'dream');
    inspect('bed'); assert.equal(lastLine(), 'hearthChime');
    assert.deepEqual(get('#choices').children.map(b => b.children[1]), [copy.actions.followChime,copy.back]);
    choose('followChime');
    for (let i=0; i<140; i++) tick();
    assert.equal(lastLine(), 'bellInFire');
    assert.deepEqual(get('#choices').children.map(b => b.children[1]), [copy.actions.tryBell,copy.back]);
    choose('tryBell'); assert.equal(lastLine(), 'bellStuck');
    if (supper !== 'none') {
      inspect('bed'); assert.equal(lastLine(), 'bedAfterChime');
      inspect('table'); assert.equal(lastLine(), 'emptyPlace');
      inspect('exit'); choose('turnLatch');
      inspect('hearth'); assert.equal(lastLine(), 'bellStuck');
    }
    choose('wake');
    assert.equal(env.pose.scene, 'morning');
    assert.equal(lastLine(), 'daybreak');
    assert.ok(!env.pose.flags.includes('bell'));
    inspect('exit');
    assert.equal(lastLine(), {none:'heavyBoots',breakfastOnly:'heavyBoots',broth:'steadyBoots'}[supper]);
    inspect('keeper'); assert.equal(lastLine(), 'morningCoffee');
    if (supper !== 'none') {
      choose('cutBread');
      assert.equal(lastLine(), 'breadPlate');
      inspect('keeper'); choose('eatBreakfast');
    }
    inspect('traveller');
    assert.equal(get('#body-thought').textContent, {none:copy.condition.nightWithoutFood,breakfastOnly:copy.condition.morningBread,broth:copy.condition.twoMeals}[supper]);
    inspect('exit'); choose('stepOut');
    inspect('styEntrance'); choose('enterSty'); assert.equal(env.pose.scene, 'pigstyDay');
    inspect('trough'); assert.equal(lastLine(), 'morningTrough');
    inspect('styDoor'); choose('stepOut'); assert.equal(env.pose.scene, 'yard');
    inspect('raven'); assert.equal(lastLine(), 'morningRaven');
    inspect('sign'); assert.equal(lastLine(), 'paintedSign');
    inspect('innDoor'); choose('enter'); inspect('keeper');
    assert.equal(env.pose.scene, 'morning');
    assert.equal(lastLine(), supper === 'none' ? 'morningCoffee' : 'breakfastCleared');
    inspect('exit'); choose('stepOut');
    inspect('roadSign'); inspect('windbreak');
    assert.equal(lastLine(), supper === 'none' ? 'roadFaint' : 'roadSteady');
    choose('takeCover'); choose('returnBySledge');
    assert.equal(env.pose.scene, 'yard');
    inspect('roadSign'); inspect('innSignpost');
    assert.equal(env.pose.scene, 'yard');
    assert.equal(get('.dialogue').hidden, true);
    inspect('roadSign'); inspect('windbreak');
    const available = ['takeCover'];
    if (supper === 'none') available.push('turnBackForFood');
    available.push('lookForFerry');
    assert.deepEqual(get('#choices').children.map(b => b.children[1]), [...available.map(id => copy.actions[id]),copy.back]);
    choose('lookForFerry');
    assert.equal(lastLine(),'riverFork');
    choose('visitFerry');
    assert.equal(env.pose.scene,'landing');
  });
}

test('lodging permission survives a reload and still requires the agreed work', () => {
  const records = new Map();
  const storage = {getItem:key => records.get(key),setItem:(key,value) => records.set(key,value)};
  let game = play('parlour',false,storage);
  const choose = id => game.get('#choices').children.find(b => b.children[1] === game.env.lodgingLocales.en.actions[id]).events.click();
  const visit = id => {
    game.get('#objects').children.find(b => b.dataset.object === id).onclick();
    for (let i=0; i<150; i++) game.tick();
  };
  const line = () => game.get('#transcript').children.at(-1).dataset.line;
  visit('keeper'); choose('askFood'); choose('noMoney'); choose('askToStay');
  assert.equal(line(),'benchPromised');
  game.env.window.events.pagehide();
  game = play(undefined,false,storage);
  assert.equal(line(),'benchPromised');
  choose('agreeToFeedPigs'); assert.equal(line(),'styDirections');
  visit('bed'); assert.equal(line(),'benchBeforeWork');
});

test('older saves at the bench remember whether the traveller asked to stay', () => {
  for (const request of ['askFood','askBed']) {
    const saved = {scene:'evening',at:[523,234],flags:['offeredBoard','agreedToFeedPigs','pigsFed'],
      panel:['bed','firstSleep'],histories:[['evening/keeper',[{action:request}]]]};
    const game = play(undefined,false,{getItem:() => JSON.stringify(saved)});
    assert.equal(game.get('#transcript').children.at(-1).dataset.line,request === 'askBed' ? 'firstSleep' : 'noBed');
  }
});

test('the keeper welcomes travellers resuming the retired guest encounter', () => {
  for (const [scene,panel] of [['innDeath'],['evening',['redCap','guestWarning']],['evening',['keeper','keeperSilence']]]) {
    const saved = {scene,at:[232,225],flags:['accusedGuest','quarrelUnsettled'],panel};
    const {get,env,tick} = play(undefined,false,{getItem:() => JSON.stringify(saved)});
    assert.equal(env.pose.scene,'evening');
    assert.equal(get('.dialogue').hidden,true);
    get('#objects').children.find(button => button.dataset.object === 'keeper').onclick();
    for (let i=0; i<110; i++) tick();
    assert.equal(get('#transcript').children.at(-1).dataset.line,'offer');
    assert.equal(env.pose.x,388);
  }
});

test('walking out along the tracks crosses the edge before the fade in either direction', () => {
  const {get, tick, env, canvas, pointAt} = play('arrival');
  canvas.events.click(pointAt(80,274));
  for (let i=0; i<100; i++) tick();
  canvas.events.keydown({key:'ArrowLeft',preventDefault(){}});
  for (let i=0; i<120; i++) tick();
  assert.equal(env.pose.scene,'dusk');
  assert.equal(env.pose.x,16);
  canvas.events.blur();
  canvas.events.keydown({key:'ArrowUp',preventDefault(){}});
  for (let i=0; i<12; i++) tick();
  canvas.events.blur();
  for (const [key,outside,destination] of [
    ['ArrowLeft',-30,'walk'], ['ArrowRight',669,'dusk']
  ]) {
    canvas.events.keydown({key,preventDefault(){}});
    for (let i=0; i<200 && get('#scene-fade').hidden; i++) {
      tick();
      assert.equal(get('.dialogue').hidden,true);
    }
    assert.equal(get('#scene-fade').hidden,false);
    assert.ok(Math.abs(env.pose.x-outside)<.1);
    for (let i=0; i<55; i++) tick();
    assert.equal(env.pose.scene,destination);
  }
});

test('at dusk the traveller can follow his tracks from the shelter back to supper', () => {
  const {get, tick, env} = play('arrival');
  function visit(object) {
    get('#objects').children.find(b => b.dataset.object === object).onclick();
    for (let i=0; i<210; i++) tick();
  }
  function interact(object, line, action) {
    visit(object);
    assert.equal(get('#transcript').children.at(-1).dataset.line, line);
    get('#choices').children.find(b => b.children[1] === env.lodgingLocales.en.actions[action]).events.click();
    for (let i=0; i<54; i++) tick();
  }
  visit('roadSign');
  visit('roadSign');
  visit('ferryPath');
  assert.equal(get('#transcript').children.at(-1).dataset.line,'riverAtDusk');
  assert.deepEqual(get('#choices').children.map(b => b.children[1]),[env.lodgingLocales.en.back]);
  visit('windbreak');
  assert.deepEqual(get('#choices').children.map(b => b.children[1]), [
    env.lodgingLocales.en.actions.turnBackForFood, env.lodgingLocales.en.back
  ]);
  interact('windbreak','failingLight','turnBackForFood');
  for (let i=0; i<210; i++) tick();
  visit('yardTrail');
  assert.equal(env.pose.scene,'dusk');
  interact('innDoor','enterInn','enter');
  assert.equal(env.pose.scene,'evening');
  interact('exit','eveningExit','stepOut');
  visit('roadSign');
  visit('roadSign');
  visit('innSignpost');
  visit('yardTrail');
  assert.equal(env.pose.scene,'dusk');
});

test('old marsh endings and the former crossing choice resume at the shelter', () => {
  for (const [oldScene, flags, scene, line, actions] of [
    ['across',['ate'],'marshDusk','eveningStakes',['followTracksBack']],
    ['lost',[],'marshDusk','failingLight',['turnBackForFood']],
    ['cold',['bootsOn','bell'],'marsh','roadFaint',['takeCover','turnBackForFood','lookForFerry']],
    ['across',['bootsOn','crust'],'marsh','roadCrust',['takeCover','lookForFerry']],
    ['marshDusk',[],'marshDusk','failingLight',['turnBackForFood']]
  ]) {
    const saved = {scene:oldScene, at:[252,226], flags, panel:['windbreak','lastShelter']};
    const {env,get} = play(undefined,false,{getItem:() => JSON.stringify(saved)});
    const copy = env.lodgingLocales.en;
    assert.equal(env.pose.scene,scene);
    assert.deepEqual([...env.pose.flags],flags);
    assert.equal(get('#ending').hidden,true);
    assert.equal(get('#transcript').children.at(-1).dataset.line,line);
    assert.deepEqual(get('#choices').children.map(b => b.children[1]),[...actions.map(id => copy.actions[id]),copy.back]);
  }

});

test('the whistle gives the raven a voice, the ring earns one fare, and the bag survives a reload', () => {
  const data = new Map();
  const storage = {setItem:(k,v)=>data.set(k,v), getItem:k=>data.get(k) ?? null, removeItem:k=>data.delete(k)};
  let game = play('dream', false, storage);
  const copy = game.env.lodgingLocales.en;
  const tick = () => { for (let i=0; i<240; i++) game.tick(); };
  function inspect(id) {
    const button = game.get('#objects').children.find(b => b.dataset.object === id);
    assert.ok(button,id);
    button.onclick();
    tick();
  }
  function choose(id) {
    const button = game.get('#choices').children.find(b => b.children[1] === copy.actions[id]);
    assert.ok(button,id);
    button.events.click();
    tick();
  }
  const line = () => game.get('#transcript').children.at(-1).dataset.line;
  const items = () => game.get('#things').onclick();
  function reload() {
    game.env.window.events.pagehide();
    game = play(undefined, false, storage);
  }

  items();
  assert.equal(line(), 'emptyPocket');
  inspect('hearth'); choose('tryBell'); choose('wake');
  inspect('ladder'); assert.equal(line(),'privateLoft');
  inspect('hearth'); choose('searchAsh'); inspect('hearth');
  assert.equal(line(),'sweptAsh');
  items(); choose('ringBell'); assert.equal(line(),'ringAlone');
  inspect('exit'); choose('stepOut');
  assert.ok(!game.get('#objects').children.some(button => button.dataset.object === 'distantFerry'));
  inspect('roadSign'); inspect('windbreak'); choose('lookForFerry');
  assert.equal(line(),'riverFork'); choose('visitFerry'); inspect('ferryman');
  assert.equal(line(),'ferryPrice');
  inspect('wayBack'); choose('returnFromFerry');
  assert.equal(game.env.pose.scene,'marsh');
  inspect('innSignpost'); assert.equal(game.env.pose.scene,'yard');
  inspect('styEntrance'); choose('enterSty'); items(); choose('ringBell'); choose('listenPig'); choose('askPig');
  assert.equal(line(),'pigAnswers');
  assert.ok(!game.env.pose.flags.includes('heardClue'));
  inspect('styDoor'); choose('stepOut'); items(); choose('ringBell'); choose('listenBird'); choose('askWhat');
  assert.ok(!game.env.pose.flags.includes('heardClue')); choose('askBird');
  assert.equal(line(),'birdClue');
  reload(); assert.equal(line(),'birdClue');
  inspect('innDoor'); choose('enter');
  inspect('ladder'); assert.equal(line(),'askBeforeClimbing');
  inspect('keeper'); choose('askKeeperPin'); assert.equal(line(),'pinLost');
  inspect('candle'); choose('takeCandle');
  inspect('ladder'); assert.equal(line(),'askBeforeClimbing');
  assert.deepEqual(game.get('#choices').children.map(b => b.children[1]), [copy.back]);
  inspect('candle'); choose('replaceCandle');
  inspect('keeper'); choose('askKeeperPin'); choose('askToLook');
  assert.equal(line(),'loftWelcome');
  reload();
  inspect('ladder'); assert.equal(line(),'darkRungs');
  inspect('candle'); choose('takeCandle'); inspect('ladder'); choose('climb');
  assert.equal(game.env.pose.scene,'loftDay');
  inspect('boardGap'); choose('lookInGap'); choose('takeBrooch');
  inspect('hatch'); choose('descend'); assert.equal(line(),'ringDown');
  assert.ok(!game.env.pose.flags.includes('candle'));
  assert.ok(game.get('#choices').children.some(b => b.children[1] === copy.actions.keepRing));
  reload(); assert.equal(line(),'ringDown');
  inspect('keeper'); assert.equal(line(),'byTheFire');
  assert.ok(game.get('#choices').children.some(b => b.children[1] === copy.actions.giveBrooch));
  inspect('bed');
  items(); assert.deepEqual(game.get('#item-list').children.map(b=>b.textContent),[copy.items.bell,copy.items.brooch]);
  game.get('#choices').children.find(b => b.children[1] === copy.actions.giveBrooch).events.click();
  game.tick();
  assert.ok(game.env.pose.flags.includes('brooch'));
  tick(); assert.equal(line(),'ringReturned');
  reload();
  assert.ok(!game.env.pose.flags.includes('coin'));
  choose('goToYardDoor'); assert.equal(line(),'pinReward'); choose('takeCoin');
  inspect('keeper'); assert.equal(line(),'morningCoffee');
  inspect('exit'); choose('stepOut');
  items(); choose('ringBell'); choose('listenBird'); assert.equal(line(),'birdThanks');
  inspect('roadSign'); inspect('ferryPath'); choose('visitFerry'); items(); choose('offerFare'); choose('payFare');
  reload(); assert.equal(line(),'farePaid');
  choose('tellFinder'); choose('tellCandle'); choose('boardBoat');
  assert.equal(game.env.pose.scene,'ferried');
  assert.ok(game.env.pose.flags.includes('bell'));
  assert.ok(!game.env.pose.flags.includes('coin'));
  reload(); assert.equal(game.env.pose.scene,'ferried');
  game.get('#restart').onclick(); game.tick();
  assert.equal(game.get('#opening').hidden,false);
  assert.equal(game.get('#game').hidden,true);
  game.env.window.events.pagehide();
  assert.equal(data.size,0);
  game.get('#languages').onchange({target:{value:'da'}});
  game.get('#begin').onclick(); game.tick();
  assert.equal(game.get('#opening').hidden,true);
  assert.equal(game.get('#place').textContent,game.env.lodgingLocales.da.places.walk[0]);
  assert.equal(game.env.pose.flags.length,0);
  assert.equal(game.env.pose.scene,'walk');
  assert.equal(game.get('#ending').hidden,true);
});


test('resuming an old open ladder passage cannot bypass the new conversation', () => {
  for (const [scene,line] of [['morning','dayRungs'],['evening','litRungs']]) {
    const saved = {scene, at:[559,230], flags:['metGuest','candle'], panel:['ladder',line]};
    const game = play(undefined, false, {getItem:() => JSON.stringify(saved)});
    assert.equal(game.get('#transcript').children.at(-1).dataset.line,'privateLoft');
    assert.deepEqual(game.get('#choices').children.map(b => b.children[1]), [game.env.lodgingLocales.en.back]);
  }
});

test('the traveller can take the road to the inn immediately', () => {
  const game = play();
  game.get('#begin').onclick();
  game.canvas.events.click(game.pointAt(500,220));
  for (let i=0; i<340; i++) game.tick();
  assert.equal(game.env.pose.scene,'dusk');
});

test('the winter road offers one optional thought and remembers the way back to the door', () => {
  const game = play('walk');
  const copy = game.env.lodgingLocales.en;
  const line = () => game.get('#transcript').children.at(-1).dataset.line;
  const advance = () => { for (let i=0; i<340; i++) game.tick(); };
  const read = action => game.get('#choices').children.find(b => b.children[1] === copy.actions[action]).events.click();
  const visit = object => game.get('#objects').children.find(b => b.dataset.object === object).onclick();

  visit('village');
  assert.equal(line(),'farWindow');
  const before = [game.env.pose.x,game.env.pose.y];
  assert.equal(game.get('#inn-shortcut').hidden,true);
  game.canvas.events.click(game.pointAt(game.env.pose.x,game.env.pose.y-40));
  assert.equal(line(),'roadHarvest');
  assert.equal(game.get('#transcript').children.length,1);
  assert.equal(game.get('#body-thought').hidden,false);
  assert.equal(game.get('#body-thought').textContent,copy.condition.emptySinceTheRoad);
  assert.deepEqual(game.get('#choices').children.map(b => b.children[1]),[copy.back]);
  advance();
  assert.deepEqual([game.env.pose.x,game.env.pose.y],before);
  game.get('#close-scene').onclick();
  visit('village'); read('walkToInn'); advance();
  assert.equal(game.env.pose.scene,'dusk');
  visit('roadSign'); advance();
  assert.equal(game.env.pose.scene,'walk');
  assert.equal(game.get('#inn-shortcut').hidden,false);
  game.get('#inn-shortcut').onclick(); advance();
  assert.equal(line(),'enterInn');
  assert.equal(game.env.pose.x,491);
});

test('an old winter road conversation resumes with the landscape thought', () => {
  const saved = {scene:'walk', at:[220,230], flags:['askedWho'], panel:['traveller','roadCap'],
    histories:[['walk/traveller',[{line:'roadHarvest'},{action:'askWho'},{line:'roadCap'}]]]};
  const game = play(undefined,false,{getItem:() => JSON.stringify(saved)});
  assert.deepEqual(game.get('#transcript').children.map(entry => entry.dataset.line),['roadHarvest']);
  assert.deepEqual(game.get('#choices').children.map(b => b.children[1]),[game.env.lodgingLocales.en.back]);
});

test('the ring can come home from the ferry and pays exactly once if handed over', () => {
  const records = new Map();
  const storage = {setItem:(key,value) => records.set(key,value), getItem:key => records.get(key)};
  let game = play('ringAtInn', false, storage);
  const copy = game.env.lodgingLocales.en;
  const advance = () => { for (let i=0; i<230; i++) game.tick(); };
  function visit(id) {
    game.get('#objects').children.find(b => b.dataset.object === id).onclick();
    advance();
  }
  function choose(id) {
    const button = game.get('#choices').children.find(b => b.children[1] === copy.actions[id]);
    assert.ok(button,id);
    button.events.click();
    advance();
  }
  function reload() {
    game.env.window.events.pagehide();
    game = play(undefined,false,storage);
  }
  function reachFerry() {
    visit('roadSign'); visit('ferryPath'); choose('visitFerry');
  }
  visit('keeper'); choose('keepRing');
  assert.equal(game.env.pose.scene,'yard');
  assert.ok(game.env.pose.flags.includes('brooch'));
  reachFerry();
  game.get('#things').onclick(); choose('showRing');
  reload(); choose('reclaimRing'); choose('returnFromFerry');
  assert.equal(game.env.pose.scene,'marsh');
  visit('innSignpost'); visit('innDoor'); choose('enter');
  visit('keeper');
  assert.ok(game.get('#choices').children.some(b => b.children[1] === copy.actions.giveBrooch));
  assert.ok(!game.env.pose.flags.includes('coin'));
  visit('exit'); choose('stepOut');
  reachFerry(); visit('ferryman'); choose('showRing'); choose('payRing');
  reload();
  assert.ok(!game.env.pose.flags.includes('brooch'));
  visit('wayBack'); choose('returnFromFerry');
  visit('innSignpost'); visit('innDoor'); choose('enter');
  visit('candle'); choose('takeCandle'); visit('ladder'); choose('climb'); visit('boardGap');
  assert.equal(game.get('#transcript').children.at(-1).dataset.line,'clearGap');
  visit('hatch'); choose('descend'); visit('candle'); choose('replaceCandle');
  visit('exit'); choose('stepOut'); reachFerry(); visit('ferryman');
  assert.deepEqual(game.get('#choices').children.map(b => b.children[1]),[copy.actions.boardBoat,copy.back]);
  choose('boardBoat');
  assert.equal(game.env.pose.scene,'ferried');
});
