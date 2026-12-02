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
  canvas.getContext = () => new Proxy({}, {get: () => () => {}});
  get('#forest-river').getContext = canvas.getContext;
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
  for (const file of ['locales/en.js','locales/da.js','story.js','session.js','room.js','ambience.js','text-editor.js','game.js']) {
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
  function tick(frames = 1) {
    for (let i = 0; i < frames; i++) frame?.(time += 40);
  }
  function finishInteraction(frames) {
    if (frames !== undefined) return tick(frames);
    // Stop at the next reply. A trail with no dialogue can span a walk and a fade.
    tick();
    for (let i = 1; i < 340 && get('.dialogue').hidden; i++) tick();
  }
  function inspect(id, frames) {
    const button = get('#objects').children.find(button => button.dataset.object === id);
    assert.ok(button, 'Missing object: ' + id);
    button.onclick();
    finishInteraction(frames);
  }
  function choose(id, frames) {
    const copy = env.lodgingLocales[document.documentElement.lang];
    const button = get('#choices').children.find(button => button.children[1] === copy.actions[id]);
    assert.ok(button, 'Missing choice: ' + id);
    button.events.click();
    finishInteraction(frames);
  }
  function camera() {
    const [x,y] = world.style.transform.match(/[-\d.]+(?=%)/g).map(Number);
    return {x: -x*canvas.width/100, y: -y*canvas.height/100, zoom: parseFloat(world.style.height)/100};
  }
  function pointAt(x,y) {
    const view = camera();
    return {clientX:30 + (x-view.x)*view.zoom*1.5, clientY:20 + (y-view.y)*view.zoom*1.5};
  }
  tick();
  return {env, get, canvas, tick, inspect, choose, camera, pointAt, document};
}

test('the forest river flows automatically while the player stands still', () => {
  const game = play('walk', true);
  const frames = [];
  game.env.drawRiverCurrent = (ctx, time) => frames.push(time);
  game.tick(2);
  assert.equal(frames.length, 2);
  assert.ok(frames[1] > frames[0]);
  game.inspect('yardTrail');
  assert.equal(game.get('#forest-river').hidden, true);
  const lastFrameCount = frames.length;
  game.tick(2);
  assert.equal(frames.length, lastFrameCount);
});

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

test('the title screen shows the dialogue editor only on a loopback web address', () => {
  for (const [url, visible] of [
    ['http://localhost:8000', true], ['https://127.0.0.1', true], ['http://[::1]:8000', true],
    ['file:///demo/index.html', false], ['https://localhost.example.org', false], ['http://192.168.1.10', false]
  ]) {
    const game = play(undefined, false, undefined, url);
    assert.equal(game.get('#editor-link').hidden, !visible, url);
  }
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

test('a passage shows one visit across repeated crossings and a reload of an older game', () => {
  let saved = JSON.stringify({scene:'evening', at:[41,222], flags:[], panel:['exit','eveningExit'],
    histories:[['evening/exit', [{line:'eveningExit'},{action:'stepOut'},{line:'eveningExit'}]]]});
  const storage = {getItem:()=>saved, setItem:(_, value)=>{ saved = value; }};
  let game = play(undefined,false,storage);
  for (let visit = 0; visit < 3; visit++) {
    assert.deepEqual(game.get('#transcript').children.map(e => e.dataset.line), ['eveningExit']);
    game.choose('stepOut');
    game.inspect('innDoor');
    assert.deepEqual(game.get('#transcript').children.map(e => e.dataset.line), ['enterInn']);
    game.choose('enter');
    game.inspect('exit');
    game.env.window.events.pagehide();
    game = play(undefined,false,storage);
  }
});

test('reloading the tab restores the failed attempt to lift the dream whistle', () => {
  const data = new Map();
  const storage = {setItem: (key, value) => data.set(key, value), getItem: key => data.get(key) ?? null};
  const game = play('dream', false, storage);
  game.inspect('hearth');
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
  const {get,inspect,env} = play(undefined, false, {getItem:() => JSON.stringify(saved)});
  inspect('keeper');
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
    canvas.events.click(pointAt(420,265));
    for (let i=0; i<140; i++) tick();
    assert.ok(camera().x > left.x);
    assert.ok(Math.abs(env.pose.x-420)<.1);
    const reading = camera();
    canvas.events.click(pointAt(env.pose.x,env.pose.y-40));
    for (let i=0; i<20; i++) tick();
    assert.equal(get('.dialogue').hidden,false);
    assert.deepEqual(camera(),reading);
  }
});

test('walking down the ferry bank keeps the horizon steady and the traveller in frame', () => {
  for (const scene of ['landing', 'landingDusk']) {
    const saved = {scene, at:[468,213], flags:[]};
    const {canvas, tick, camera, env} = play(undefined, false, {getItem:() => JSON.stringify(saved)});
    const initial = camera();
    for (const [key, destination] of [['ArrowDown',280], ['ArrowUp',213]]) {
      canvas.events.keydown({key, preventDefault(){}});
      tick(70);
      canvas.events.blur();
      assert.equal(camera().y, initial.y);
      assert.ok(Math.abs(env.pose.y - destination) < .1);
      assert.ok((env.pose.y + 6 - initial.y) * initial.zoom <= canvas.height);
    }
  }
});

test('a save from beyond the inn resumes at the edge of the yard', () => {
  for (const scene of ['dusk','yard']) {
    const saved = {scene,at:[940,230],flags:['bell']};
    const {env} = play(undefined,false,{getItem:() => JSON.stringify(saved)});
    assert.equal(env.pose.scene,scene);
    assert.equal(env.pose.x,624);
    assert.equal(env.pose.y,230);
    assert.ok(env.pose.flags.includes('bell'));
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
  const {get,canvas,tick,inspect,env}=play('parlour');
  canvas.events.keydown({key:'ArrowRight',preventDefault(){}});
  canvas.events.keydown({key:'ArrowDown',preventDefault(){}});
  const start=env.pose;
  for(let i=0;i<6;i++) tick();
  assert.ok(env.pose.x>start.x && env.pose.y>start.y);
  inspect('exit', 30);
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
    const {get,tick,env,inspect,choose} = play('arrival');
    const copy = env.lodgingLocales.en;
    const lastLine = () => get('#transcript').children.at(-1).dataset.line;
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
    inspect('keeper', 1);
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
    inspect('roadSign'); assert.equal(env.pose.scene, 'walkDay');
    inspect('village'); assert.equal(lastLine(), 'dayWindow');
    inspect('yardTrail'); inspect('ferryPath');
    assert.equal(env.pose.scene, 'landing');
    inspect('windbreak');
    assert.equal(lastLine(), supper === 'none' ? 'roadFaint' : 'roadSteady');
    assert.deepEqual(get('#choices').children.map(b => b.children[1]), [copy.actions.takeCover, copy.back]);
    choose('takeCover'); assert.equal(lastLine(), 'underRoof');
    assert.deepEqual(get('#choices').children.map(b => b.children[1]), [copy.back]);
    inspect('wayBack'); assert.equal(env.pose.scene, 'yard');
    assert.equal(get('.dialogue').hidden, true);
    inspect('ferryPath'); assert.equal(env.pose.scene, 'landing');

  });
}

test('lodging permission survives a reload and still requires the agreed work', () => {
  const records = new Map();
  const storage = {getItem:key => records.get(key),setItem:(key,value) => records.set(key,value)};
  let game = play('parlour',false,storage);
  const line = () => game.get('#transcript').children.at(-1).dataset.line;
  game.inspect('keeper'); game.choose('askFood'); game.choose('noMoney'); game.choose('askToStay');
  assert.equal(line(),'benchPromised');
  game.env.window.events.pagehide();
  game = play(undefined,false,storage);
  assert.equal(line(),'benchPromised');
  game.choose('agreeToFeedPigs'); assert.equal(line(),'styDirections');
  game.inspect('bed'); assert.equal(line(),'benchBeforeWork');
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
    const {get,env,inspect} = play(undefined,false,{getItem:() => JSON.stringify(saved)});
    assert.equal(env.pose.scene,'evening');
    assert.equal(get('.dialogue').hidden,true);
    inspect('keeper');
    assert.equal(get('#transcript').children.at(-1).dataset.line,'offer');
    assert.equal(env.pose.x,388);
  }
});

test('the forest road turns uphill while the other tracks cross the edge before the fade', () => {
  const {get, tick, env, canvas, pointAt} = play('arrival');
  canvas.events.click(pointAt(220,236));
  tick(100);
  canvas.events.keydown({key:'ArrowLeft',preventDefault(){}});
  tick(120);
  assert.equal(env.pose.scene,'dusk');
  assert.equal(env.pose.x,16);
  canvas.events.blur();
  canvas.events.keydown({key:'ArrowUp',preventDefault(){}});
  tick(16);
  canvas.events.blur();
  for (const [key,outside,destination, startPoint] of [
    ['ArrowLeft',-30,'walk'], ['ArrowUp',608,'dusk'],
    ['ArrowLeft',-30,'landingDusk',[236,273]], ['ArrowRight',670,'dusk',[430,263]]
  ]) {
    if (startPoint) {
      canvas.events.click(pointAt(...startPoint));
      tick(160);
    }
    if (env.pose.scene === 'walk') {
      canvas.events.keydown({key:'ArrowRight',preventDefault(){}});
      tick(80);
      canvas.events.blur();
      assert.equal(env.pose.x,624);
      assert.equal(get('#scene-fade').hidden,true);
    }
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

test('clicking the distant forest lane follows the bend, including after a reload', () => {
  const {canvas, pointAt, tick, env} = play('walk');
  canvas.events.click(pointAt(446,143));
  for (let i=0; i<180 && env.pose.y>195; i++) tick();
  assert.equal(env.pose.scene,'walk');
  assert.ok(env.pose.x>610 && env.pose.y<=195);
  const saved = {scene:'walkDay', at:[env.pose.x,env.pose.y], flags:['bootsOn'], trail:'yardTrail'};
  const resumed = play(undefined,false,{getItem:() => JSON.stringify(saved)});
  resumed.tick(12);
  assert.ok(resumed.env.pose.y<saved.at[1]);
  resumed.tick(100);
  assert.equal(resumed.env.pose.scene,'yard');
  assert.ok(resumed.env.pose.flags.includes('bootsOn'));
});

test('the two visible yard paths lead to the forest and the ferry in both directions', () => {
  for (const [start, forest, landing] of [['arrival','walk','landingDusk'], ['yard','walkDay','landing']]) {
    const {get, env, inspect, canvas, pointAt, tick} = play(start);
    const yard = env.pose.scene;
    canvas.events.click(pointAt(105,209)); tick(340);
    assert.equal(env.pose.scene,forest);
    assert.deepEqual(get('#objects').children.filter(b => b.dataset.trail !== undefined).map(b => b.dataset.object), ['yardTrail']);
    inspect('yardTrail');
    assert.equal(env.pose.scene,yard);
    canvas.events.click(pointAt(128,255)); tick(340);
    assert.equal(env.pose.scene,landing);
    assert.equal(get('#objects').children.some(b => b.dataset.object === 'ferryman'), landing === 'landing');
    inspect('windbreak');
    assert.equal(get('#transcript').children.at(-1).dataset.line, landing === 'landing' ? 'roadFaint' : 'failingLight');
    inspect('wayBack');
    assert.equal(env.pose.scene,yard);
    assert.ok(env.pose.y > 245);
  }
});

test('old marsh endings and the former crossing choice resume at the shelter', () => {
  for (const [oldScene, flags, scene, line, actions] of [
    ['across',['ate'],'landingDusk','eveningStakes',[]],
    ['lost',[],'landingDusk','failingLight',[]],
    ['cold',['bootsOn','bell'],'landing','roadFaint',['takeCover']],
    ['across',['bootsOn','crust'],'landing','roadCrust',['takeCover']],
    ['marshDusk',[],'landingDusk','failingLight',[]]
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
  const line = () => game.get('#transcript').children.at(-1).dataset.line;
  const items = () => game.get('#things').onclick();
  function reload() {
    game.env.window.events.pagehide();
    game = play(undefined, false, storage);
  }

  items();
  assert.equal(line(), 'emptyPocket');
  game.inspect('hearth'); game.choose('tryBell'); game.choose('wake');
  game.inspect('ladder'); assert.equal(line(),'privateLoft');
  game.inspect('hearth'); game.choose('searchAsh'); game.inspect('hearth');
  assert.equal(line(),'sweptAsh');
  items(); game.choose('ringBell'); assert.equal(line(),'ringAlone');
  game.inspect('exit'); game.choose('stepOut');
  assert.ok(!game.get('#objects').children.some(button => button.dataset.object === 'distantFerry'));
  game.inspect('ferryPath');
  assert.equal(game.env.pose.scene,'landing'); game.inspect('ferryman');
  assert.equal(line(),'ferryPrice');
  game.inspect('wayBack');
  assert.equal(game.env.pose.scene,'yard');
  game.inspect('styEntrance'); game.choose('enterSty'); items(); game.choose('ringBell'); game.choose('listenPig'); game.choose('askPig');
  assert.equal(line(),'pigAnswers');
  game.inspect('trough');
  assert.ok(game.get('#transcript').children.some(e => e.dataset.line === 'pigAnswers'));
  game.choose('ringBell'); game.choose('listenPig');
  assert.ok(!game.get('#choices').children.some(b => b.dataset.choice === 'askPig'));
  assert.ok(!game.env.pose.flags.includes('heardClue'));
  game.inspect('styDoor'); game.choose('stepOut'); items(); game.choose('ringBell'); game.choose('listenBird'); game.choose('askWhat');
  assert.ok(!game.env.pose.flags.includes('heardClue'));
  reload();
  game.inspect('raven'); game.choose('ringBell'); game.choose('listenBird');
  assert.ok(!game.get('#choices').children.some(b => b.dataset.choice === 'askWhat'));
  game.choose('askBird');
  assert.equal(line(),'birdClue');
  reload(); assert.equal(line(),'birdClue');
  game.inspect('innDoor'); game.choose('enter');
  game.inspect('ladder'); assert.equal(line(),'askBeforeClimbing');
  game.inspect('keeper'); game.choose('askKeeperPin'); assert.equal(line(),'pinLost');
  game.inspect('candle'); game.choose('takeCandle');
  game.inspect('ladder'); assert.equal(line(),'askBeforeClimbing');
  assert.deepEqual(game.get('#choices').children.map(b => b.children[1]), [copy.back]);
  game.inspect('candle'); game.choose('replaceCandle');
  game.inspect('keeper');
  assert.ok(!game.get('#choices').children.some(b => b.dataset.choice === 'askKeeperPin'));
  assert.equal(game.get('#transcript').children.filter(e => e.dataset.line === 'pinLost').length,1);
  game.choose('askToLook');
  assert.equal(line(),'loftWelcome');
  reload();
  game.inspect('ladder'); assert.equal(line(),'darkRungs');
  game.inspect('candle'); game.choose('takeCandle'); game.inspect('ladder'); game.choose('climb');
  assert.equal(game.env.pose.scene,'loftDay');
  game.inspect('boardGap'); game.choose('lookInGap'); game.choose('takeBrooch');
  game.inspect('hatch'); game.choose('descend'); assert.equal(line(),'ringDown');
  assert.ok(!game.env.pose.flags.includes('candle'));
  assert.ok(game.get('#choices').children.some(b => b.children[1] === copy.actions.keepRing));
  reload(); assert.equal(line(),'ringDown');
  game.inspect('keeper'); assert.equal(line(),'byTheFire');
  assert.ok(game.get('#choices').children.some(b => b.children[1] === copy.actions.giveBrooch));
  game.inspect('bed');
  items(); assert.deepEqual(game.get('#item-list').children.map(b=>b.textContent),[copy.items.bell,copy.items.brooch]);
  game.choose('giveBrooch', 1);
  assert.ok(game.env.pose.flags.includes('brooch'));
  game.tick(240); assert.equal(line(),'ringReturned');
  reload();
  assert.ok(!game.env.pose.flags.includes('coin'));
  game.choose('goToYardDoor'); assert.equal(line(),'pinReward'); game.choose('takeCoin');
  reload();
  assert.deepEqual(game.get('#transcript').children.map(e => e.dataset.line), ['pinReward',undefined,'farePocket']);
  game.inspect('keeper');
  const log = game.get('#transcript').children;
  assert.equal(log.filter(e => e.dataset.line === 'pinReward').length,1);
  assert.ok(log.some(e => e.children[1].dataset.action === 'takeCoin'));
  assert.ok(game.get('#choices').children.some(b => b.dataset.choice === 'cutBread'));
  game.inspect('exit');
  assert.equal(game.get('#transcript').children.length,1);
  game.choose('stepOut');
  items(); game.choose('ringBell'); game.choose('listenBird'); assert.equal(line(),'birdThanks');
  game.inspect('ferryPath'); items(); game.choose('offerFare'); game.choose('payFare');
  reload(); assert.equal(line(),'farePaid');
  game.choose('tellFinder'); game.choose('tellCandle'); game.choose('boardBoat');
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

test('leaving the wood for the first time leads only to the inn', () => {
  const game = play();
  game.get('#begin').onclick();
  game.canvas.events.click(game.pointAt(100,245)); game.tick(340);
  assert.equal(game.env.pose.scene,'walk');
  game.canvas.events.click(game.pointAt(500,220)); game.tick(340);
  assert.equal(game.env.pose.scene,'dusk');
});

test('the gable window is an observation and the road always leads to the yard', () => {
  const game = play('walk');
  const copy = game.env.lodgingLocales.en;
  const line = () => game.get('#transcript').children.at(-1).dataset.line;
  game.inspect('village', 0);
  assert.equal(line(),'farWindow');
  const before = [game.env.pose.x,game.env.pose.y];
  assert.deepEqual(game.get('#choices').children.map(b => b.children[1]),[copy.back]);
  game.canvas.events.click(game.pointAt(game.env.pose.x,game.env.pose.y-40));
  assert.equal(line(),'roadHarvest');
  assert.equal(game.get('#transcript').children.length,1);
  assert.equal(game.get('#body-thought').hidden,false);
  assert.equal(game.get('#body-thought').textContent,copy.condition.emptySinceTheRoad);
  assert.deepEqual(game.get('#choices').children.map(b => b.children[1]),[copy.back]);
  game.tick(340);
  assert.deepEqual([game.env.pose.x,game.env.pose.y],before);
  game.get('#close-scene').onclick();
  game.inspect('yardTrail');
  assert.equal(game.env.pose.scene,'dusk');
  game.inspect('roadSign');
  assert.equal(game.env.pose.scene,'walk');
  assert.equal(game.get('#winter-title').hidden,true);
  game.inspect('yardTrail');
  assert.equal(game.env.pose.scene,'dusk');
  assert.equal(game.get('.dialogue').hidden,true);
  game.inspect('innDoor');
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
  function reload() {
    game.env.window.events.pagehide();
    game = play(undefined,false,storage);
  }
  game.inspect('keeper'); game.choose('keepRing');
  assert.equal(game.env.pose.scene,'yard');
  assert.ok(game.env.pose.flags.includes('brooch'));
  game.inspect('ferryPath');
  game.get('#things').onclick(); game.choose('showRing');
  reload(); game.choose('reclaimRing'); game.inspect('wayBack');
  assert.equal(game.env.pose.scene,'yard');
  game.inspect('innDoor'); game.choose('enter');
  game.inspect('keeper');
  assert.ok(game.get('#choices').children.some(b => b.children[1] === copy.actions.giveBrooch));
  assert.ok(!game.env.pose.flags.includes('coin'));
  game.inspect('exit'); game.choose('stepOut');
  game.inspect('ferryPath'); game.inspect('ferryman'); game.choose('showRing'); game.choose('payRing');
  reload();
  assert.ok(!game.env.pose.flags.includes('brooch'));
  game.inspect('wayBack');
  game.inspect('innDoor'); game.choose('enter');
  game.inspect('candle'); game.choose('takeCandle'); game.inspect('ladder'); game.choose('climb'); game.inspect('boardGap');
  assert.equal(game.get('#transcript').children.at(-1).dataset.line,'clearGap');
  game.inspect('hatch'); game.choose('descend'); game.inspect('candle'); game.choose('replaceCandle');
  game.inspect('exit'); game.choose('stepOut'); game.inspect('ferryPath'); game.inspect('ferryman');
  assert.deepEqual(game.get('#choices').children.map(b => b.children[1]),[copy.actions.boardBoat,copy.back]);
  game.choose('boardBoat');
  assert.equal(game.env.pose.scene,'ferried');
});
