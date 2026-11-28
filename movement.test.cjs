const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

function play(start, reducedMotion = false) {
  class Element {
    children = [];
    dataset = {};
    style = {};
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
    document, window: new Element(), location: {search: ''}, URLSearchParams,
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
  assert.equal(frame, undefined);
  get('#begin').onclick();
  get('#test-scene').value = start;
  get('#test-scene').onchange();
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
    for (const count of [3,2]) {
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

for (const open of [false,true]) {
  test('the dream bargain can be declined and resumed; return the letter ' + (open ? 'open' : 'sealed'), () => {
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
    inspect('innDoor'); choose('enter');
    inspect('keeper'); choose('emptyPurse'); choose('askRisk'); choose('decline');
    inspect('bed'); assert.equal(lastLine(), 'noBed');
    inspect('exit'); choose('stepOut'); assert.equal(env.pose.scene, 'dusk');
    inspect('innDoor'); choose('enter');
    inspect('keeper'); choose('emptyPurse'); choose('askRisk'); choose('accept');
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
    if (open) choose('answerHand');
    inspect('exit'); choose('stepOut');
    inspect('raven'); assert.equal(lastLine(), 'morningRaven');
    inspect('sign'); assert.equal(lastLine(), 'paintedSign');
    inspect('innDoor'); choose('enter'); inspect('keeper');
    assert.equal(env.pose.scene, 'morning');
    assert.equal(lastLine(), morningLine);
  });
}
