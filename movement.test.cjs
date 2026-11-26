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
  for (const file of ['locales/en.js','story.js','room.js','ambience.js','game.js']) {
    vm.runInContext(readFileSync(require.resolve('./' + file), 'utf8'), env);
  }
  // Observe the coordinates fed to the renderer while driving the normal game controls.
  env.drawCastleScene = (ctx, place, node, player) => { env.pose = {place, node, x:player.x, y:player.y}; };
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

test('holding the arrow and clicking a visible neighbour both cross the street without a cut', () => {
  const {env, get, canvas, tick, camera, pointAt} = play('road');
  const places = new Set();
  canvas.events.keydown({key:'ArrowRight', preventDefault() {}});
  let x = env.pose.x, pan = camera().x;
  for (let frames = 0; env.pose.x < env.CastleStreet.lane + 78 - 0.1; frames++) {
    assert.ok(frames < 700, 'the lane must be reachable after choosing it');
    tick();
    assert.ok(env.pose.x >= x && env.pose.x-x < 4);
    assert.ok(camera().x >= pan && camera().x-pan < 4);
    x = env.pose.x;
    pan = camera().x;
    places.add(env.pose.place);
    if (!get('.dialogue').hidden) {
      assert.equal(get('#subject').textContent, 'The broken cartwheel');
      get('#choices').firstElementChild.events.click();
    }
  }
  assert.deepEqual([...places], ['road', 'lane']);
  const sign = pointAt(env.CastleStreet.lane+33,170);
  canvas.events.pointermove(sign);
  assert.equal(canvas.title, 'Back to the bend');
  canvas.events.click(sign);
  for (let i=0; i<240; i++) {
    tick();
    assert.ok(env.pose.x <= x && x-env.pose.x < 4);
    x = env.pose.x;
  }
  assert.equal(env.pose.node, 'turned');
  assert.equal(get('.scene-art').dataset.street, 'true');
});

test('the camera reveals the inn window as K. crosses the night bridge', () => {
  const {canvas, tick, env, camera} = play('arrival');
  const windowX = env.CastleBridgeApproach + 533;
  assert.ok(windowX > camera().x + 640);
  canvas.events.keydown({key:'ArrowRight', preventDefault() {}});
  for (let i=0; i<160; i++) tick();
  assert.equal(env.pose.node, 'arrival');
  assert.ok(windowX < camera().x + 640);
});

test('the three landmarks connect the farewell to the cottage door at the reader’s pace', () => {
  const {env, get, canvas, tick, camera, pointAt} = play('school');
  const copy = env.castleLocales.en;
  function until(condition) {
    for (let i = 0; i < 700 && !condition(); i++) tick();
    assert.ok(condition());
  }
  function choice(action) {
    const button = get('#choices').children.find(b => b.children[1] === copy.actions[action]);
    assert.ok(button, action);
    button.events.click();
  }
  function reading(id) {
    return !get('.dialogue').hidden && get('#subject').textContent === copy.subjects[id];
  }
  function visible(id) {
    return get('#objects').children.find(b => b.dataset.object === id && !b.hidden);
  }
  function walkUntilVisible(id) {
    canvas.events.keydown({key:'ArrowRight', preventDefault() {}});
    until(() => visible(id));
    get('#room').events.blur();
  }
  visible('teacher').onclick();
  until(() => reading('teacher'));
  for (const action of ['greet','count','visit','farewell']) choice(action);
  get('#close-scene').onclick();
  const x = env.pose.x;
  canvas.events.click(pointAt(camera().x + 156, 42));
  assert.ok(reading('towerWindow'));
  for (let i = 0; i < 100; i++) tick();
  assert.equal(env.pose.x, x);
  assert.equal(env.pose.node, 'schoolGate');
  choice('followTower');
  until(() => env.pose.place === 'road');
  walkUntilVisible('lane');
  visible('lane').onclick();
  until(() => reading('cartwheel'));
  assert.ok(Math.abs(env.pose.x - env.CastleStreet.road - 1074) < 0.1);
  get('#close-scene').onclick();
  visible('cartwheel').onclick();
  until(() => reading('cartwheel'));
  choice('tryLane');
  until(() => env.pose.place === 'lane');
  walkUntilVisible('window');
  visible('window').onclick();
  until(() => reading('window'));
  assert.ok(!visible('host'));
  const beforeStep = env.pose.x;
  choice('anotherStep');
  until(() => reading('window'));
  assert.equal(env.pose.node, 'atWall');
  assert.ok(Math.abs(env.pose.x - beforeStep - 16) < 0.2);
  for (let i = 0; i < 100; i++) tick();
  assert.ok(!visible('host'));
  choice('knock');
  visible('host').onclick();
  until(() => reading('host'));
  choice('requestRest');
  tick();
  assert.equal(env.pose.node, 'doorway');
});

test('looking at the castle stops the current walk and keeps the same view', () => {
  for (const start of ['arrival', 'morningBridge']) {
    for (const reducedMotion of [false, true]) {
      const {canvas, tick, env, camera, pointAt, get} = play(start, reducedMotion);
      const key = start === 'arrival' ? 'ArrowRight' : 'ArrowLeft';
      canvas.events.keydown({key, preventDefault() {}});
      for (let i=0; i<90; i++) tick();
      const before = env.pose;
      const view = camera();
      if (start === 'arrival') {
        canvas.events.click(pointAt(env.CastleBridgeApproach + 240, 52));
      } else {
        const hill = get('#objects').children.find(button => button.dataset.object === 'hill');
        assert.equal(hill.hidden, false);
        hill.onclick();
      }
      assert.equal(get('#subject').textContent, 'The castle hill');
      for (let i=0; i<30; i++) {
        tick();
        assert.deepEqual(env.pose, before);
        assert.deepEqual(camera(), view);
      }
      get('#close-scene').onclick();
      tick();
      assert.deepEqual(env.pose, before);
    }
  }
});

test('the panned inn keeps the portrait aligned and holds its framing while reading', () => {
  const {get, canvas, tick, camera, pointAt} = play('morningInn');
  const initial = camera().x;
  const portrait = pointAt(465,70);
  canvas.events.pointermove(portrait);
  assert.equal(canvas.title, 'The dark portrait');
  canvas.events.click(portrait);
  for (let i=0; i<160; i++) tick();
  assert.equal(get('#subject').textContent, 'The dark portrait');
  assert.ok(camera().x > initial);
  const reading = camera();
  for (let i=0; i<80; i++) tick();
  assert.deepEqual(camera(), reading);
});

test('long clicks move K. and the camera continuously up to the inn door', () => {
  for (const reducedMotion of [true, false]) {
    const {canvas, tick, env, camera, pointAt} = play('arrival', reducedMotion);
    function takeStep() {
      const before = env.pose;
      const view = camera();
      tick();
      assert.ok(Math.hypot(env.pose.x-before.x, env.pose.y-before.y) < 4);
      assert.ok(Math.abs(camera().x-view.x) < 4);
    }
    canvas.events.click(pointAt(560,250));
    for (let i=0; i<150; i++) takeStep();
    assert.ok(Math.abs(env.pose.x-560) <= 0.1);
    assert.ok(camera().x > 0);
    const doorX = env.CastleBridgeApproach + env.CastleObjects.door.stand[0];
    canvas.events.click(pointAt(doorX,160));
    for (let i=0; i<100 && env.pose.x < doorX-0.1; i++) takeStep();
    assert.ok(Math.abs(env.pose.x-doorX) <= 0.1);
    assert.equal(env.pose.place, 'bridge');
    tick();
    assert.equal(env.pose.place, 'bridge');
    for (let i = 0; i < 18; i++) tick();
    assert.equal(env.pose.place, 'inn');
  }
});

test('the two-second doorway fade changes location under full cover in both directions', () => {
  const {env, get, tick} = play('morningBridge');
  const layer = get('#scene-fade');
  for (const [door, from, to] of [['door', 'bridge', 'morningInn'], ['exit', 'morningInn', 'bridge']]) {
    get('#objects').children.find(button => button.dataset.object === door).onclick();
    for (let i = 0; i < 30 && layer.hidden; i++) tick();
    assert.equal(layer.hidden, false);
    for (let i = 0; i < 10; i++) tick();
    assert.equal(env.pose.place, from);
    assert.ok(Number(layer.style.opacity) > 0 && Number(layer.style.opacity) < 1);
    assert.equal(get('.scene-art').inert, true);
    for (let i = 0; i < 8; i++) tick();
    assert.equal(env.pose.place, to);
    assert.equal(Number(layer.style.opacity), 1);
    for (let i = 0; i < 4; i++) tick();
    assert.equal(Number(layer.style.opacity), 1);
    for (let i = 0; i < 2; i++) tick();
    assert.ok(Number(layer.style.opacity) > 0.96 && Number(layer.style.opacity) < 1);
    for (let i = 0; i < 12; i++) tick();
    assert.ok(Number(layer.style.opacity) > 0.48 && Number(layer.style.opacity) < 0.54);
    for (let i = 0; i < 13; i++) tick();
    assert.equal(layer.hidden, false);
    tick();
    assert.equal(layer.hidden, true);
    assert.equal(get('.scene-art').inert, false);
  }
});

test('reduced-motion sign travel walks into the adjoining section with matching interactions', () => {
  const {get, canvas, tick, env, camera, pointAt} = play('morningBridge', true);
  canvas.events.click(pointAt(595,158));
  for (let i=0; i<150; i++) {
    const before = env.pose.x, view = camera().x;
    tick();
    assert.ok(Math.abs(env.pose.x-before) < 4);
    assert.ok(Math.abs(camera().x-view) < 4);
  }
  assert.equal(env.pose.node, 'schoolyard');
  assert.equal(env.pose.x, env.CastleStreet.school + 80);
  assert.ok(get('#objects').children.some(b => b.dataset.object === 'teacher' && !b.hidden));
});
