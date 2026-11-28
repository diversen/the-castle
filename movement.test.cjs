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
    matchMedia: () => ({matches: reducedMotion}), requestAnimationFrame: callback => { frame = callback; }
  });
  for (const file of ['locales/en.js','locales/da.js','story.js','room.js','ambience.js','game.js']) {
    vm.runInContext(readFileSync(require.resolve('./' + file), 'utf8'), env);
  }
  // Observe the coordinates fed to the renderer while driving the normal game controls.
  const render = env.drawLodgingScene;
  env.drawLodgingScene = (ctx, scene, flags, player, time) => {
    render(ctx, scene, flags, player, time);
    env.pose = {scene, flags:[...flags], x:player.x, y:player.y};
  };
  if (start) {
    assert.equal(frame, undefined);
    get('#begin').onclick();
    get('#test-scene').value = start;
    get('#test-scene').onchange();
  }
  function tick() { frame(time += 40); }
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
  assert.equal(resumed.get('#choices').children.length, 1);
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

test('the traveller can pause for a thought at his current position in every scene', () => {
  for (const [start,line] of Object.entries({
    arrival:'soreFeet', parlour:'thawingHands', dream:'dreamBreath',
    breakfast:'warmCup', opened:'inkStroke', yard:'morningAir'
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
    for (const count of [4,3,2]) {
      const buttons = get('#choices').children;
      assert.equal(buttons.length,count);
      buttons[0].events.click();
      tick();
      assert.notEqual(get('#transcript').children.at(-1).dataset.line,line);
      assert.deepEqual(env.pose,before);
      assert.deepEqual(camera(),view);
    }
    assert.equal(get('#choices').children.length,1);
    get('#choices').firstElementChild.events.click();
    self.onclick();
    assert.equal(get('#choices').children.length,4);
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

for (const [supper, reply] of [['broth','sealed'],['crust','honest'],['none','lie']]) {
  test('the inn remembers supper and the morning reply: ' + supper + ', ' + reply, () => {
    const open = reply !== 'sealed';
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
    inspect('traveller'); choose('feelStrength'); assert.equal(lastLine(), 'emptySinceTheRoad');
    inspect('innDoor'); choose('enter');
    inspect('keeper'); choose('askBed');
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
      if (supper === 'broth') { inspect('keeper'); choose('eat'); }
      else assert.equal(lastLine(), 'noBroth');
    }
    inspect('traveller'); choose('feelStrength');
    assert.equal(lastLine(), {none:'emptySinceTheRoad',crust:'ryeStillOnTeeth',broth:'warmWithBroth'}[supper]);
    inspect('keeper');
    if (supper === 'broth') { choose('emptyPurse'); choose('askPrice'); }
    else choose('emptyPurse');
    choose('askRisk'); choose('decline');
    inspect('bed'); assert.equal(lastLine(), 'noBed');
    inspect('exit'); choose('stepOut'); assert.equal(env.pose.scene, 'dusk');
    inspect('innDoor'); choose('enter');
    inspect('keeper'); choose('reconsider'); choose('askRisk'); choose('accept');
    inspect('bed'); choose('sleep'); assert.equal(lastLine(), 'paperSound');
    inspect('table'); assert.equal(lastLine(), 'emptyPlace');
    inspect('exit'); choose('turnLatch'); assert.equal(env.pose.scene, 'dream');
    inspect('hearth'); choose('takeLetter'); assert.equal(lastLine(), 'coldPaper');
    inspect('bed'); assert.equal(lastLine(), 'bedWithLetter');
    inspect('hearth'); assert.equal(lastLine(), 'bareCoals');
    inspect('table');
    if (open) {
      choose('breakSeal'); assert.equal(lastLine(), 'insideLetter');
      inspect('exit'); choose('turnLatch'); inspect('table');
      assert.equal(lastLine(), 'insideLetter');
    }
    choose(open ? 'deliverOpen' : 'deliverSealed');
    assert.equal(env.pose.scene, 'morning');
    const morningLine = open ? 'morningQuestion' : 'morningCoffee';
    assert.equal(lastLine(), morningLine);
    inspect('exit');
    assert.equal(lastLine(), {none:'heavyBoots',crust:'slowBoots',broth:'steadyBoots'}[supper]);
    inspect('keeper');
    if (open) choose(reply === 'lie' ? 'denyReading' : 'answerHand');
    if (reply !== 'lie') choose('eatBreakfast');
    inspect('traveller'); choose('feelStrength');
    assert.equal(lastLine(), {none:'nightWithoutFood',crust:'morningBread',broth:'twoMeals'}[supper]);
    inspect('exit'); choose('stepOut');
    inspect('raven'); assert.equal(lastLine(), 'morningRaven');
    inspect('sign'); assert.equal(lastLine(), 'paintedSign');
    inspect('innDoor'); choose('enter'); inspect('keeper');
    assert.equal(env.pose.scene, 'morning');
    assert.equal(lastLine(), reply === 'lie' ? 'quietTable' : 'breakfastCleared');
    inspect('exit'); choose('stepOut');
    inspect('roadSign'); choose('followMarsh'); inspect('windbreak');
    assert.equal(lastLine(), supper === 'none' ? 'roadFaint' : 'roadSteady');
    choose('takeCover'); choose('returnBySledge');
    assert.equal(env.pose.scene, 'yard');
    inspect('roadSign'); choose('followMarsh'); inspect('windbreak');
    choose(supper === 'none' ? 'riskCrossing' : 'walkOn');
    assert.equal(env.pose.scene, supper === 'none' ? 'lost' : 'across');
    assert.equal(get('#ending').hidden, false);
    assert.equal(get('#objects').children.length, 0);
  });
}

test('the first evening offers a way back to supper and a deliberate fatal crossing', () => {
  const {get, tick, env} = play('arrival');
  function interact(object, line, action) {
    get('#objects').children.find(b => b.dataset.object === object).onclick();
    for (let i=0; i<150; i++) tick();
    assert.equal(get('#transcript').children.at(-1).dataset.line, line);
    get('#choices').children.find(b => b.children[1] === env.lodgingLocales.en.actions[action]).events.click();
    for (let i=0; i<54; i++) tick();
  }
  interact('roadSign','lastWindow','followMarsh');
  interact('windbreak','failingLight','retrace');
  assert.equal(env.pose.scene,'dusk');
  interact('innDoor','enterInn','enter');
  assert.equal(env.pose.scene,'evening');
  interact('exit','eveningExit','stepOut');
  interact('roadSign','lastWindow','followMarsh');
  interact('innSignpost','windowBehind','retrace');
  assert.equal(env.pose.scene,'dusk');
  interact('roadSign','lastWindow','followMarsh');
  interact('windbreak','failingLight','riskCrossing');
  assert.equal(env.pose.scene,'lost');
  assert.equal(get('#ending').hidden,false);
});

test('a crust alone is enough for a hard crossing, and a road ending survives reload', () => {
  const data = new Map();
  const storage = {setItem:(k,v)=>data.set(k,v), getItem:k=>data.get(k) ?? null};
  const game = play('roadHungry', false, storage);
  assert.equal(game.env.marshCondition(new Set(['crust'])), 'roadCrust');
  assert.equal(game.env.marshCondition(new Set(['breakfast'])), 'roadSteady');
  game.get('#objects').children.find(b => b.dataset.object === 'windbreak').onclick();
  for (let i=0;i<70;i++) game.tick();
  game.get('#choices').children[1].events.click();
  game.env.window.events.pagehide();
  const resumed = play(undefined,false,storage);
  assert.equal(resumed.env.pose.scene,'lost');
  const before = resumed.env.pose;
  resumed.canvas.events.keydown({key:'ArrowRight',preventDefault(){}});
  for (let i=0;i<12;i++) resumed.tick();
  assert.deepEqual(resumed.env.pose,before);
  resumed.get('#restart').onclick(); resumed.tick();
  assert.equal(resumed.env.pose.scene,'dusk');
  assert.equal(resumed.get('#ending').hidden,true);
});
