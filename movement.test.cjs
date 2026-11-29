const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

function play(start, reducedMotion = false, sessionStorage) {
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
  get('.scene-art').getBoundingClientRect = () => ({left: 30, top: 20, width: 960, height: 435});
  const document = Object.assign(new Element(), {
    documentElement: {}, querySelector: get, createElement: () => new Element(), createTextNode: value => value
  });
  let frame, time = 0;
  const env = vm.createContext({
    document, window: new Element(), location: {search: ''}, URLSearchParams, sessionStorage,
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

test('reloading the tab restores the dream, the letter and the current passage', () => {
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
  assert.ok(resumed.env.pose.flags.includes('letter'));
  assert.equal(resumed.get('#opening').hidden, true);
  assert.equal(resumed.get('#transcript').children.at(-1).dataset.line, 'coldPaper');
  assert.equal(resumed.get('#choices').children.length, 2);
  resumed.get('#choices').firstElementChild.events.click();
  for (let i=0; i<110; i++) resumed.tick();
  assert.equal(resumed.get('#transcript').children.at(-1).dataset.line, 'tableFold');
});

test('an old broken-seal save keeps the morning and meal, with bread still available', () => {
  const saved = {scene:'morning', at:[273,223], lang:'da',
    flags:['ate','bargain','letter','brokenSeal','deniedReading'],
    panel:['keeper','quietTable'], histories:[['morning/keeper',[{line:'knifePutAway'}]]]};
  const {get,tick,env} = play(undefined, false, {getItem:() => JSON.stringify(saved)});
  get('#objects').children.find(b => b.dataset.object === 'keeper').onclick();
  for (let i=0; i<90; i++) tick();
  assert.equal(env.pose.scene,'morning');
  assert.ok(env.pose.flags.includes('ate') && env.pose.flags.includes('readLetter'));
  assert.ok(!env.pose.flags.includes('letter'));
  assert.equal(get('#transcript').children.at(-1).dataset.line,'morningCoffee');
  get('#choices').firstElementChild.events.click();
  assert.equal(get('#transcript').children.at(-1).dataset.line,'knifeTip');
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
    assert.equal(get('#subject').textContent,'The gallows');
    assert.deepEqual(env.pose,before);
    assert.deepEqual(camera(),initial);
    get('#close-scene').onclick();
    canvas.events.click(pointAt(166,14));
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

test('the traveller can pause for a thought at his current position in every scene', () => {
  for (const [start,line] of Object.entries({
    arrival:'soreFeet', parlour:'thawingHands', dream:'dreamBreath',
    breakfast:'warmCup', opened:'ferryBell', yard:'morningAir'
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
    }
    assert.equal(get('#choices').children.length,1);
    get('#choices').firstElementChild.events.click();
    self.onclick();
    assert.equal(get('#choices').children.length,3);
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

for (const [supper, letter] of [['broth','unread'],['crust','read'],['none','unfound']]) {
  test('the inn remembers the meal and the dream: ' + supper + ', ' + letter, () => {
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
    inspect('innDoor'); choose('enter');
    assert.equal(get('#body-thought').hidden,true);
    const keeperAvailable = () => get('#objects').children.some(b => b.dataset.object === 'keeper');
    assert.equal(keeperAvailable(),false);
    inspect('redCap'); assert.equal(lastLine(),'guestByFire');
    choose('greetGuest'); assert.equal(lastLine(),'guestGreeting');
    assert.equal(keeperAvailable(),false);
    assert.deepEqual(get('#choices').children.map(button => button.children[1]),
      [copy.actions.hungryTraveller,copy.actions.needRest,copy.actions.keepPrivate,copy.back]);
    get('#close-scene').onclick();
    assert.equal(keeperAvailable(),false);
    inspect('redCap'); assert.equal(lastLine(),'guestGreeting');
    if (supper !== 'broth') {
      choose('keepPrivate'); assert.equal(lastLine(),'guestRespectsPrivacy');
      assert.equal(keeperAvailable(),false);
      get('#close-scene').onclick();
      inspect('redCap'); assert.equal(lastLine(),'guestRespectsPrivacy');
      choose(supper === 'none' ? 'askOnlyForBed' : 'askOnlyForFood');
      assert.equal(lastLine(),supper === 'none' ? 'guestYieldsPassage' : 'guestGuardsBread');
    } else {
      choose('hungryTraveller'); assert.equal(lastLine(),'guestBroth');
    }
    assert.equal(keeperAvailable(),true);
    choose('goToKeeper');
    for (let i=0; i<80; i++) tick();
    assert.equal(lastLine(),'offer'); choose('askBed');
    if (supper === 'none') {
      choose('justSleep');
    } else {
      choose('askFood'); choose('fetchBread');
      inspect('ladder'); assert.equal(lastLine(), 'darkRungs');
      inspect('candle'); choose('takeCandle');
      inspect('exit'); assert.equal(lastLine(), 'draught');
      inspect('candle'); choose('replaceCandle');
      inspect('ladder'); assert.equal(lastLine(), 'darkRungs');
      inspect('candle'); choose('takeCandle');
      inspect('ladder'); choose('climb'); assert.equal(env.pose.scene, 'loft');
      inspect('hatch'); choose('descend');
      inspect('ladder'); choose('climb');
      inspect('breadCloth'); choose('takeLoaf');
      inspect('breadCloth'); assert.equal(lastLine(), 'bareShelf');
      if (supper === 'crust') {
        choose('eatCrust');
        inspect('breadCloth'); assert.equal(lastLine(), 'crumbsOnLinen');
      }
      inspect('hatch'); choose('descend');
      inspect('keeper'); choose('giveBread');
      if (supper === 'broth') {
        assert.equal(lastLine(),'styDirections');
        inspect('exit'); choose('enterSty');
        inspect('trough'); assert.equal(lastLine(),'emptyTrough');
        inspect('mashPail'); choose('liftPail');
        inspect('styDoor'); choose('returnToParlour');
        inspect('keeper'); assert.equal(lastLine(),'styDirections');
        assert.ok(!env.pose.flags.includes('served'));
        inspect('exit'); choose('enterSty');
        inspect('mashPail'); choose('liftPail');
        inspect('trough'); choose('pourMash');
        inspect('trough'); assert.equal(lastLine(),'feedingPigs');
        inspect('styDoor'); choose('returnToParlour');
        inspect('keeper'); assert.equal(lastLine(),'workDone');
        choose('takeSupper'); inspect('keeper'); choose('eat');
      } else assert.equal(lastLine(), 'noBroth');
    }
    inspect('traveller');
    assert.equal(get('#body-thought').textContent, {none:copy.condition.emptySinceTheRoad,crust:copy.condition.ryeStillOnTeeth,broth:copy.condition.warmWithBroth}[supper]);
    inspect('keeper');
    if (supper === 'broth') { choose('emptyPurse'); choose('askPrice'); }
    else choose('emptyPurse');
    choose('accept');
    inspect('exit'); choose('stepOut'); assert.equal(env.pose.scene, 'dusk');
    inspect('innDoor'); choose('enter');
    inspect('redCap'); assert.equal(lastLine(), supper === 'broth' ? 'guestNods' : 'guestKeepsWatch');
    inspect('keeper'); assert.equal(lastLine(), 'paidBed');
    inspect('bed'); choose('sleep'); assert.equal(lastLine(), 'paperSound');
    inspect('table'); assert.equal(lastLine(), 'emptyPlace');
    inspect('exit'); choose('turnLatch'); assert.equal(env.pose.scene, 'dream');
    if (letter === 'unfound') {
      inspect('bed');
    } else {
      inspect('hearth'); choose('takeLetter'); assert.equal(lastLine(), 'coldPaper');
      inspect('bed'); assert.equal(lastLine(), 'bedWithLetter');
      inspect('hearth'); assert.equal(lastLine(), 'bareCoals');
      inspect('table'); assert.equal(lastLine(), 'tableFold');
      if (letter === 'read') {
        choose('readLetter'); assert.equal(lastLine(), 'insideLetter');
        inspect('exit'); choose('turnLatch'); inspect('table');
        assert.equal(lastLine(), 'insideLetter');
        choose('readLastLine'); assert.equal(lastLine(), 'lastLine');
      }
    }
    choose('wake');
    assert.equal(env.pose.scene, 'morning');
    assert.equal(lastLine(), 'daybreak');
    assert.ok(!env.pose.flags.includes('letter'));
    inspect('exit');
    assert.equal(lastLine(), {none:'heavyBoots',crust:'slowBoots',broth:'steadyBoots'}[supper]);
    inspect('keeper'); assert.equal(lastLine(), 'morningCoffee');
    if (supper !== 'none') {
      choose('cutBread');
      assert.equal(lastLine(), letter === 'read' ? 'knifeTip' : 'breadPlate');
      inspect('keeper'); choose('eatBreakfast');
    }
    inspect('traveller');
    assert.equal(get('#body-thought').textContent, {none:copy.condition.nightWithoutFood,crust:copy.condition.morningBread,broth:copy.condition.twoMeals}[supper]);
    inspect('exit'); choose('stepOut');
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
    choose(supper === 'none' ? 'riskCrossing' : 'walkOn');
    assert.equal(env.pose.scene, supper === 'none' ? 'cold' : 'across');
    assert.equal(get('#ending').hidden, false);
    assert.equal(get('#objects').children.length, 0);
  });
}

test('the inn quarrel can be withdrawn or end the game after a warning', () => {
  const data = new Map();
  const storage = {setItem:(k,v)=>data.set(k,v), getItem:k=>data.get(k) ?? null, removeItem:k=>data.delete(k)};
  let game = play('parlour', false, storage);
  const copy = game.env.lodgingLocales.en;
  const line = () => game.get('#transcript').children.at(-1).dataset.line;
  function choose(id) {
    const button = game.get('#choices').children.find(b => b.children[1] === copy.actions[id]);
    assert.ok(button,id);
    button.events.click();
  }
  game.get('#objects').children.find(b => b.dataset.object === 'redCap').onclick();
  for (let i=0; i<110; i++) game.tick();
  choose('greetGuest'); choose('keepPrivate'); choose('accuseGuest');
  assert.equal(line(),'guestWarning');
  game.env.window.events.pagehide();
  choose('takeItBack'); assert.equal(line(),'guestRelents');
  choose('goToKeeper');
  for (let i=0; i<110; i++) game.tick();
  assert.equal(line(),'offer');

  game = play(undefined,false,storage);
  assert.equal(line(),'guestWarning');
  choose('faceGuest');
  for (let i=0; i<60; i++) game.tick();
  game.env.window.events.pagehide();
  game = play(undefined,false,storage);
  assert.equal(game.env.pose.scene,'innDeath');
  assert.equal(game.get('#ending').hidden,false);
  assert.equal(game.get('#ending-text').textContent,copy.places.innDeath[1]);
  assert.equal(game.get('#objects').children.length,0);
  game.get('#restart').onclick();
  assert.equal(game.get('#opening').hidden,false);
  assert.equal(data.size,0);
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
    ['ArrowLeft',-30,'marshDusk'], ['ArrowRight',670,'dusk']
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

test('the first evening offers a way back to supper and a deliberate fatal crossing', () => {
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
  visit('windbreak');
  assert.deepEqual(get('#choices').children.map(b => b.children[1]), [
    env.lodgingLocales.en.actions.riskCrossing, env.lodgingLocales.en.back
  ]);
  get('#close-scene').onclick();
  visit('innSignpost');
  assert.equal(env.pose.scene,'dusk');
  interact('innDoor','enterInn','enter');
  assert.equal(env.pose.scene,'evening');
  interact('exit','eveningExit','stepOut');
  visit('roadSign');
  visit('innSignpost');
  assert.equal(env.pose.scene,'dusk');
  visit('roadSign');
  interact('windbreak','failingLight','riskCrossing');
  assert.equal(env.pose.scene,'cold');
  assert.equal(get('#ending').hidden,false);
});

test('a crust alone is enough for a hard crossing, and a road ending survives reload', () => {
  const data = new Map();
  const storage = {setItem:(k,v)=>data.set(k,v), getItem:k=>data.get(k) ?? null, removeItem:k=>data.delete(k)};
  const game = play('roadHungry', false, storage);
  assert.equal(game.env.marshCondition(new Set(['crust'])), 'roadCrust');
  assert.equal(game.env.marshCondition(new Set(['breakfast'])), 'roadSteady');
  game.get('#objects').children.find(b => b.dataset.object === 'windbreak').onclick();
  for (let i=0;i<70;i++) game.tick();
  game.get('#choices').children[1].events.click();
  game.env.window.events.pagehide();
  let resumed = play(undefined,false,storage);
  assert.equal(resumed.env.pose.scene,'cold');
  const copy = resumed.env.lodgingLocales.en;
  assert.equal(resumed.get('#ending-text').textContent, copy.lines.coldKnee);
  const before = resumed.env.pose;
  resumed.canvas.events.keydown({key:'ArrowRight',preventDefault(){}});
  for (let i=0;i<12;i++) resumed.tick();
  assert.deepEqual(resumed.env.pose,before);
  assert.equal(resumed.get('#ending-action').textContent, copy.actions.tryToStand);
  resumed.get('#ending-action').onclick();
  resumed.env.window.events.pagehide();
  resumed = play(undefined,false,storage);
  for (let i=0;i<100;i++) resumed.tick();
  assert.equal(resumed.get('#ending-text').textContent, copy.lines.coldCheek);
  assert.equal(resumed.get('#ending-action').textContent, copy.actions.closeEyes);
  resumed.get('#ending-action').onclick();
  assert.equal(resumed.get('#scene-fade').hidden,false);
  for (let i=0;i<55;i++) resumed.tick();
  assert.equal(resumed.env.pose.scene,'lost');
  assert.equal(resumed.get('#ending-text').textContent, copy.places.lost[1]);
  assert.equal(resumed.get('#ending-action').hidden,true);
  resumed.env.window.events.pagehide();
  resumed = play(undefined,false,storage);
  assert.equal(resumed.env.pose.scene,'lost');
  resumed.get('#restart').onclick(); resumed.tick();
  assert.equal(resumed.get('#opening').hidden,false);
  assert.equal(resumed.get('#game').hidden,true);
  resumed.env.window.events.pagehide();
  assert.equal(data.size,0);
  resumed.get('#languages').onchange({target:{value:'da'}});
  resumed.get('#begin').onclick(); resumed.tick();
  assert.equal(resumed.get('#opening').hidden,true);
  assert.equal(resumed.get('#place').textContent,resumed.env.lodgingLocales.da.places.dusk[0]);
  assert.equal(resumed.env.pose.flags.length,0);
  assert.equal(resumed.env.pose.scene,'dusk');
  assert.equal(resumed.get('#ending').hidden,true);
});
