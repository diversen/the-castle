// The original adventure's hotspot, conversation-history and walking systems.
(() => {
  const $ = selector => document.querySelector(selector);
  const canvas = $('#room'), ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const requested = new URLSearchParams(location.search).get('lang') || 'en';
  const copy = Object.hasOwn(castleLocales, requested) ? castleLocales[requested] : castleLocales.en;
  document.documentElement.lang = copy.lang;
  document.title = copy.title;
  $('#info summary').setAttribute('aria-label', copy.sceneInfo);
  $('#info summary').title = copy.sceneInfo;
  $('#restart').textContent = copy.restart;
  $('#choices').setAttribute('aria-label', copy.choices);
  $('#objects').setAttribute('aria-label', copy.explore);
  $('#close-scene').setAttribute('aria-label', copy.back);

  const sound = $('#sound');
  sound.textContent = copy.sound;
  sound.hidden = !window.AudioContext;
  let audible = false;
  async function syncSound() {
    try {
      await CastleAmbience.play(audible && !document.hidden);
    } catch {
      audible = false;
    }
    sound.setAttribute('aria-pressed', String(audible));
  }
  sound.onclick = () => { audible = !audible; syncSound(); };
  document.addEventListener('visibilitychange', syncSound);

  let node, outside, inVillage, player, activeObject, pending, hovered, lastTime;
  let returnedInDaylight = false;
  let resting = false;
  const histories = new Map();
  const visited = new Map();
  const viewport = $('.scene-art'), world = $('#world');
  const fadeLayer = $('#scene-fade');
  const fadeOutSeconds = .7, darkPauseSeconds = .2, fadeInSeconds = 1.1;
  let doorwayFade = null;
  const viewWidth = 640, viewHeight = 290;
  let cameraX = 0, cameraY = 0, zoom = 1, cameraRoom;
  const streetOrigins = {
    backToBridge: 'school', teacher: 'school', schoolExit: 'school',
    backToSchool: 'road', followRoad: 'road', lane: 'road', cartwheel: 'road',
    returnSign: 'lane', window: 'lane', host: 'lane'
  };
  function onStreet() {
    return outside && castleDaylight(node);
  }
  function streetNode(section) {
    return place() === section ? node : visited.get(section);
  }
  function schoolFinished() {
    return ['schoolGate', 'sighted'].includes(streetNode('school'));
  }
  function objectOrigin(id) {
    // The distant tower is painted on the fixed skyline behind the scrolling roofs.
    if (id === 'towerWindow') return cameraX;
    if (onStreet()) return CastleStreet[streetOrigins[id] || 'bridge'];
    return place() === 'bridge' ? CastleBridgeApproach : 0;
  }
  let pointer = null;
  const arrows = new Set();
  const directions = { ArrowRight: [1,0], ArrowLeft: [-1,0], ArrowDown: [0,1], ArrowUp: [0,-1] };
  const keyboardSpeed = 72, clickSpeed = 98;
  function place() {
    if (inVillage) return CastleStory[node][0];
    if (outside) return 'bridge';
    return castleDaylight(node) ? 'morningInn' : CastleStory[node][0];
  }
  function inBedScene() {
    const scene = CastleStory[node][0];
    return node === 'asleep' || scene === 'waking' || scene === 'call';
  }
  function subjects() {
    if (inBedScene()) return [];
    if (onStreet()) {
      const ids = ['bridge', 'hill', 'door', 'villageRoad', 'backToBridge', 'teacher'];
      if (schoolFinished()) {
        ids.push('schoolExit');
        if (place() === 'school' && (node === 'schoolGate' || histories.has('towerWindow'))) ids.push('towerWindow');
        if (streetNode('school') === 'sighted') ids.push('backToSchool', 'followRoad', 'lane', 'cartwheel');
        if (streetNode('road') === 'turned') {
          const cottage = streetNode('lane');
          ids.push('returnSign', cottage === 'opened' || cottage === 'doorway' ? 'host' : 'window');
        }
      }
      return ids;
    }
    if (outside) {
      const ids = ['hill', 'door'];
      if (CastleEncounters[node] === 'bridge' || histories.has('bridge')) ids.unshift('bridge');
      return ids;
    }
    if (place() === 'morningInn') return ['innkeeper', 'portrait', 'exit', 'phone', 'heater', 'lamp', 'stick'];
    const details = ['portrait', 'heater', 'beer', 'lamp'];
    if (!['threshold','loft','stove'].includes(node)) details.push('stick');
    const ids = ['innkeeper', 'loft', 'sack', 'schwarzer', 'phone'];
    return ids.slice(0, ids.indexOf(CastleEncounters[node]) + 1)
      .filter(id => (id !== 'loft' || node === 'loft') && (id !== 'schwarzer' || place() !== 'call')).concat('exit', details);
  }
  function appendEntry(speaker, text, kind) {
    const entry = document.createElement('div');
    entry.className = 'entry ' + kind;
    const byline = document.createElement('span');
    byline.className = 'byline';
    byline.textContent = speaker;
    const line = document.createElement('p');
    line.textContent = text;
    entry.append(byline, line);
    histories.get(activeObject).push(entry);
    $('#transcript').append(entry);
    return entry;
  }
  function closePanel() {
    activeObject = null;
    $('.dialogue').hidden = true;
    $('#choices').replaceChildren();
  }
  function leaveScene() {
    closePanel();
    canvas.focus({ preventScroll: true });
  }
  $('#close-scene').onclick = leaveScene;
  function refresh() {
    $('.scene-art').inert = inBedScene();
    $('#close-scene').hidden = inBedScene();
    CastleAmbience.setRoom(place());
    const location = place();
    let exterior = '';
    if (location === 'bridge' && !onStreet()) exterior = 'bridge-night';
    canvas.dataset.exterior = exterior;
    const street = onStreet();
    viewport.dataset.street = String(street);
    const width = street ? CastleStreet.lane + viewWidth : viewWidth + objectOrigin('bridge');
    if (canvas.width !== width) canvas.width = width;
    const portrait = $('#wall-portrait');
    portrait.hidden = outside || inVillage;
    portrait.dataset.daylight = String(place() === 'morningInn');
    canvas.dataset.innLight = outside || inVillage ? '' : (place() === 'morningInn' ? 'day' : 'night');
    $('#info').open = false;
    hovered = null;
    canvas.title = '';
    canvas.style.cursor = 'default';
    $('#place').textContent = copy.places[location][0];
    canvas.setAttribute('aria-label', location === 'bridge' && castleDaylight(node) ? copy.morningView : copy.places[location][1]);
    $('#speaker').textContent = node === 'doorway' && inVillage ? copy.end : copy.speakers.narrator;
    let description = copy.cues[CastleEncounters[node]] || copy.lines[node];
    if (place() === 'bridge' && CastleStory[node][0] !== 'bridge') description = castleDaylight(node) ? copy.morningView : copy.bridgeReturn;
    if (location === 'bridge' && castleDaylight(node) && visited.has('school')) description = copy.morningView;
    if (place() === 'morningInn') description = returnedInDaylight ? copy.innReturn : copy.innMorning;
    $('#line').textContent = description;
    $('#objects').replaceChildren(...subjects().map(id => {
      const button = document.createElement('button');
      const [,y,width,height] = CastleObjects[id].bounds;
      Object.assign(button.style, {
        top: y/canvas.height*100+'%',
        width: width/canvas.width*100+'%', height: height/canvas.height*100+'%'
      });
      button.dataset.object = id;
      button.textContent = subjectName(id);
      button.onclick = () => approach(id);
      return button;
    }));
    updateCamera(true);
  }
  function updateCamera(force = false) {
    const area = onStreet() ? 'street' : outside ? place() : 'inn';
    const reframe = area !== cameraRoom;
    zoom = area === 'inn' ? 1.14 : 1;
    const width = viewWidth / zoom, height = viewHeight / zoom;
    // K. can turn and take a few steps before either edge of the camera follows.
    const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
    const aimX = area === 'inn'
      ? (player.x - 40) / (canvas.width - 80) * (canvas.width - width)
      : player.x - width / 2;
    const slack = area === 'inn' ? 2 : width * .04;
    const followX = reframe ? aimX : clamp(cameraX, aimX - slack, aimX + slack);
    const followY = reframe ? player.y - height * .84 :
      clamp(cameraY, player.y - height * .92, player.y - height * .76);
    const x = clamp(followX, 0, canvas.width - width);
    const y = clamp(followY, 0, canvas.height - height);
    if (!force && !reframe && x === cameraX && y === cameraY) return;
    cameraRoom = area;
    cameraX = x;
    cameraY = y;
    if (force || reframe) {
      world.style.width = canvas.width / width * 100 + '%';
      world.style.height = zoom * 100 + '%';
    }
    world.style.transform = `translate(${-100*x/canvas.width}%, ${-100*y/canvas.height}%)`;
    for (const button of $('#objects').children) {
      const id = button.dataset.object;
      const [localX, top, w, h] = CastleObjects[id].bounds;
      const left = objectOrigin(id) + localX;
      button.style.left = left / canvas.width * 100 + '%';
      button.hidden = left + w <= x || left >= x + width || top + h <= y || top >= y + height;
    }
    updateHover();
  }
  function subjectName(id) {
    if (id === 'backToBridge') return copy.returnTo.school;
    if (id === 'backToSchool') return copy.returnTo.road;
    if (id === 'returnSign') return copy.returnTo.lane;
    if (place() === 'morningInn' && id === 'phone') return copy.wallPhone;
    return id === 'sack' && node === 'stove' ? copy.bedside : copy.subjects[id];
  }
  function openPanel(id) {
    $('#info').open = false;
    activeObject = id;
    const [x, , width] = CastleObjects[id].bounds;
    $('.dialogue').dataset.side = objectOrigin(id) + x - cameraX + width / 2 > viewWidth / zoom / 2 ? 'left' : 'right';
    $('.dialogue').hidden = false;
    $('#subject').textContent = subjectName(id);
    if (!histories.has(id)) histories.set(id, []);
    const history = histories.get(id);
    $('#transcript').replaceChildren(...history);
    const [, speaker, choices] = CastleStory[node];
    if (id === 'hill' && !castleDaylight(node)) {
      const quote = document.createElement('blockquote');
      quote.textContent = copy.excerpt.text;
      $('#transcript').replaceChildren(quote);
    }
    const dayDetail = castleDaylight(node) && !(id === 'cartwheel' && (node === 'bend' || history.length)) ? copy.dayDetails[id] : undefined;
    if (dayDetail || Object.hasOwn(copy.details, id)) {
      const description = document.createElement('p');
      description.className = 'entry';
      description.textContent = dayDetail || copy.details[id];
      $('#transcript').replaceChildren(description);
      if (dayDetail && id === 'portrait') {
        const detail = document.createElement('img');
        detail.className = 'portrait-detail';
        detail.src = $('#wall-portrait').src;
        detail.alt = '';
        $('#transcript').append(detail);
      }
    }
    if (id === 'teacher' && schoolFinished()) {
      const response = document.createElement('p');
      response.className = 'entry';
      response.textContent = node === 'schoolGate' ? copy.cues.towerWindow : copy.teacherRecall;
      $('#transcript').append(response);
    }
    const current = id === CastleEncounters[node];
    if (current && history.at(-1)?.dataset.node !== node) {
      appendEntry(copy.speakers[speaker], copy.lines[node], speaker).dataset.node = node;
    }
    const group = $('#choices');
    group.replaceChildren();
    function add(label, onClick) {
      const button = document.createElement('button');
      const number = document.createElement('span');
      number.textContent = String(group.childElementCount + 1) + '.';
      button.append(number, document.createTextNode(label));
      button.addEventListener('click', onClick);
      group.append(button);
    }
    if (id === 'portrait' && castleDaylight(node)) {
      $('#transcript').append(...history);
      if (!history.length) add(copy.portraitQuestion, () => {
        appendEntry(copy.speakers.k, copy.portraitQuestion, 'player');
        appendEntry(copy.speakers.landlord, copy.portraitAnswer, 'landlord');
        openPanel(id);
      });
    }
    if (current) for (const [action, next] of Object.entries(choices)) {
      add(copy.actions[action], () => {
        appendEntry(copy.speakers.k, copy.actions[action], 'player');
        if (action === 'enter') return approach('door');
        node = next;
        if (action === 'followTower' || action === 'tryLane' || action === 'anotherStep') {
          refresh();
          return approach(action === 'followTower' ? 'schoolExit' : action === 'tryLane' ? 'lane' : 'window');
        }
        if (audible && !document.hidden && (next === 'wait' || next === 'callback')) {
          CastleAmbience.ring(next === 'callback');
        }
        if (action === 'sleep') resting = true;
        if (CastleEncounters[node] === id) {
          refresh();
          openPanel(id);
        } else {
          leaveScene();
          if (node === 'morning') {
            outside = false;
            spawn(...CastleObjects.sack.stand);
            player.view = 'front';
          }
          refresh();
          if (node === 'schoolGate') openPanel('teacher');
          if (node === 'wake' || node === 'survey') openPanel(CastleEncounters[node]);
        }
      });
    }
    if (id === 'teacher' && node === 'schoolGate') add(copy.actions.lookUp, () => approach('towerWindow'));
    if (!inBedScene()) add(copy.back, leaveScene);
    group.firstElementChild.focus({ preventScroll: true });
    const latest = $('#transcript').lastElementChild;
    $('.reading').scrollTop = history.length && latest ? latest.offsetTop : 0;
  }
  function spawn(x, y) {
    resting = false;
    arrows.clear();
    player = { x, y, targetX: x, targetY: y, facing: 1, distanceWalked: 0, speed: 0, lateral: 1, view: 'side' };
  }
  function approach(id) {
    if (id === 'schoolExit' && node === 'schoolGate') id = 'towerWindow';
    if (id === 'lane' && streetNode('road') !== 'turned') id = 'cartwheel';
    arrows.clear();
    $('#info').open = false;
    closePanel();
    pending = id;
    if (resting && (id === 'schwarzer' || id === 'phone')) return;
    resting = false;
    const origin = objectOrigin(id);
    const stand = CastleObjects[id].stand;
    if (!stand) {
      player.targetX = player.x;
      player.targetY = player.y;
      player.speed = 0;
      return arrive(id);
    }
    const source = streetOrigins[id] || 'bridge';
    const passage = onStreet() && CastlePassages[source]?.[id];
    if (passage) {
      // Along the street a sign is a walking destination, even across a section boundary.
      const [entry, x] = passage;
      player.targetX = CastleStreet[CastleStory[entry][0]] + x;
      player.targetY = 241;
      pending = null;
      canvas.focus({preventScroll:true});
    } else {
      const [x,y] = stand;
      player.targetX = origin + x - (id === 'window' && streetNode('lane') !== 'atWall' ? 16 : 0);
      player.targetY = y;
    }
  }
  function arrive(id = pending) {
    pending = null;
    if (id === 'followRoad') return;
    if (id === 'door' || id === 'exit') {
      doorwayFade = { door: id, elapsed: 0 };
      viewport.inert = true;
      fadeLayer.style.opacity = '0';
      fadeLayer.hidden = false;
    } else {
      if (id === 'hill' || id === 'bridge' || id === 'towerWindow') player.view = 'back';
      if (id === 'cartwheel') {
        player.facing = -1;
        player.view = 'side';
      }
      if (id === 'window' && node === 'atWall') {
        player.facing = 1;
        player.view = 'side';
      }
      if ((id === 'phone' && place() === 'call') || (id === 'sack' && ['stove','asleep'].includes(node))) resting = true;
      openPanel(id);
    }
  }
  function crossThreshold(id) {
    outside = id === 'exit';
    if (!outside && CastleEncounters[node] === 'bridge') node = 'threshold';
    if (outside) spawn(objectOrigin('door') + CastleObjects.door.stand[0], CastleObjects.door.stand[1]);
    else {
      returnedInDaylight = castleDaylight(node);
      spawn(64,226);
    }
    refresh();
  }
  function updateDoorwayFade(dt) {
    const fade = doorwayFade;
    fade.elapsed += dt;
    let progress = Math.min(1, fade.elapsed / fadeOutSeconds);
    if (fade.elapsed >= fadeOutSeconds) {
      if (fade.door) {
        crossThreshold(fade.door);
        fade.door = null;
        viewport.inert = true;
      }
      const revealTime = Math.max(0, fade.elapsed - fadeOutSeconds - darkPauseSeconds);
      progress = 1 - Math.min(1, revealTime / fadeInSeconds);
    }
    // Ease gently out of full darkness before bringing the room into the light.
    fadeLayer.style.opacity = String(progress * progress * (3 - 2 * progress));
    if (progress === 0 && !fade.door) {
      doorwayFade = null;
      fadeLayer.hidden = true;
      viewport.inert = false;
      canvas.focus({ preventScroll: true });
    }
  }
  function position(event) {
    const bounds = viewport.getBoundingClientRect();
    return { x: (event.clientX-bounds.left)*viewWidth/bounds.width, y: (event.clientY-bounds.top)*viewHeight/bounds.height };
  }
  function worldPoint(point) {
    return {x: cameraX + point.x / zoom, y: cameraY + point.y / zoom};
  }
  function objectAt(p) {
    return subjects().find(id => {
      const [x,y,w,h] = CastleObjects[id].bounds;
      const left = x + objectOrigin(id);
      return p.x >= left && p.x <= left+w && p.y >= y && p.y <= y+h;
    });
  }
  function walk(x, y) {
    resting = false;
    pending = null;
    const outside = place() === 'bridge';
    const width = onStreet() && !schoolFinished() ? CastleStreet.school + viewWidth : canvas.width;
    player.targetX = Math.max(15, Math.min(width - 15, x));
    player.targetY = outside ? Math.max(231, Math.min(271, y)) : Math.max(213, Math.min(281,y));
  }
  function updateHover() {
    hovered = pointer && objectAt(worldPoint(pointer));
    canvas.style.cursor = hovered ? 'pointer' : 'default';
    canvas.title = hovered ? subjectName(hovered) : '';
  }
  canvas.addEventListener('pointermove', event => {
    pointer = position(event);
    updateHover();
  });
  canvas.addEventListener('pointerleave', () => { pointer = null; updateHover(); });
  canvas.addEventListener('click', event => {
    if (inBedScene()) return;
    stopKeyboard();
    $('#info').open = false;
    const p = worldPoint(position(event));
    const object = objectAt(p);
    if (object) return approach(object);
    leaveScene();
    if (p.y >= (place() === 'bridge' ? 222 : 198)) walk(p.x, p.y);
  });
  function stopKeyboard() {
    if (!arrows.size) return;
    arrows.clear();
    const dx = player.targetX - player.x, dy = player.targetY - player.y;
    const remaining = Math.hypot(dx, dy);
    if (remaining > 0) {
      const coast = Math.min(remaining, player.speed * player.speed / 960);
      walk(player.x + dx / remaining * coast, player.y + dy / remaining * coast);
    }
  }
  canvas.addEventListener('keydown', event => {
    if (!Object.hasOwn(directions, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (inBedScene() || event.repeat || arrows.has(event.key)) return;
    closePanel();
    arrows.add(event.key);
    // Give a tap shorter than one animation frame a small, immediate destination.
    const [dx, dy] = directions[event.key];
    walk(player.x + dx * 2, player.y + dy * 2);
  });
  document.addEventListener('keyup', event => {
    if (!arrows.has(event.key)) return;
    if (arrows.size === 1 && player.speed > 0) stopKeyboard();
    else arrows.delete(event.key);
  });
  canvas.addEventListener('blur', stopKeyboard);
  window.addEventListener('blur', stopKeyboard);
  document.addEventListener('keydown', event => {
    if (event.target === sceneMenu) return;
    if (event.key === 'Escape' && $('#info').open) {
      $('#info').open = false;
      $('#info summary').focus();
      return;
    }
    if (!activeObject || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape' && !inBedScene()) leaveScene();
    if (/^[1-9]$/.test(event.key)) $('#choices').children[Number(event.key)-1]?.click();
  });
  const sceneMenu = $('#test-scene');
  sceneMenu.setAttribute('aria-label', copy.testScene);
  const prompt = document.createElement('option');
  prompt.value = '';
  prompt.textContent = copy.testScene;
  prompt.disabled = true;
  sceneMenu.append(prompt);
  for (const id of Object.keys(CastleStarts)) {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = copy.starts[id];
    sceneMenu.append(option);
  }

  function startScene(id = 'arrival') {
    doorwayFade = null;
    fadeLayer.hidden = true;
    const start = CastleStarts[id];
    node = start.node;
    returnedInDaylight = false;
    inVillage = start.location === 'village';
    outside = start.location !== 'inn';
    pending = null;
    histories.clear();
    visited.clear();
    if (['road', 'lane'].includes(CastleStory[node][0])) visited.set('school', 'sighted');
    if (CastleStory[node][0] === 'lane') visited.set('road', 'turned');
    closePanel();
    cameraRoom = null;
    const origin = onStreet() ? CastleStreet[place()] : 0;
    spawn(origin + start.at[0],start.at[1]);
    resting = inBedScene();
    if (id === 'morningInn') player.view = 'front';
    refresh();
    sceneMenu.value = '';
    if (resting) openPanel(CastleEncounters[node]);
  }
  sceneMenu.onchange = () => {
    if (!Object.hasOwn(CastleStarts, sceneMenu.value)) return;
    startScene(sceneMenu.value);
    if (!activeObject) canvas.focus({ preventScroll: true });
  };
  $('#restart').onclick = () => { startScene(); canvas.focus(); };
  function frame(time) {
    const dt = lastTime === undefined ? 0 : Math.min((time-lastTime)/1000,.05);
    lastTime = time;
    if (doorwayFade) updateDoorwayFade(dt);
    if (arrows.size) {
      let horizontal = 0, vertical = 0;
      for (const key of arrows) {
        horizontal += directions[key][0];
        vertical += directions[key][1];
      }
      walk(player.x + horizontal * 16, player.y + vertical * 16);
    }
    const dx = player.targetX-player.x, dy = player.targetY-player.y, distance = Math.hypot(dx,dy);
    if (distance > 0.1) {
      // Slow down over the last few pixels so the final step settles at the target.
      const brakingSpeed = Math.sqrt(2 * 480 * distance);
      player.speed = Math.min(arrows.size ? keyboardSpeed : clickSpeed, player.speed + 480 * dt, brakingSpeed);
      const step = Math.min(distance, player.speed * dt);
      if (Math.abs(dx) > 0.5) player.facing = Math.sign(dx);
      player.lateral = Math.abs(dx) / distance;
      // Keep the current sprite orientation when movement is close to 45 degrees.
      const verticalThreshold = player.view === 'side' ? 1.2 : 1 / 1.2;
      const vertical = Math.abs(dy) > Math.abs(dx) * verticalThreshold;
      player.view = vertical ? (dy > 0 ? 'front' : 'back') : 'side';
      player.distanceWalked += step;
      player.x += dx / distance * step;
      player.y += dy / distance * step;
    } else {
      player.speed = 0;
      if (pending) arrive();
    }
    if (onStreet()) {
      // Walking past a landmark offers the same decision as clicking it or its sign.
      if (node === 'schoolGate' && dx > 0 && player.x >= CastleStreet.school + CastleObjects.schoolExit.stand[0]) {
        approach('towerWindow');
      }
      if (node === 'bend' && dx > 0 && player.x >= CastleStreet.road + CastleObjects.cartwheel.stand[0] && pending !== 'cartwheel') {
        arrows.clear();
        player.targetX = player.x;
        player.targetY = player.y;
        player.speed = 0;
        arrive('cartwheel');
      }
      const section = player.x < CastleStreet.school ? 'bridge' :
        player.x < CastleStreet.road ? 'school' : player.x < CastleStreet.lane ? 'road' : 'lane';
      if (section !== place()) {
        visited.set(place(), node);
        inVillage = section !== 'bridge';
        if (section === 'lane') node = visited.get('lane') || 'deepSnow';
        else if (section === 'school') node = visited.get('school') || 'schoolyard';
        else node = section === 'bridge' ? 'morning' : visited.get('road') || 'road';
        refresh();
      }
      if (section === 'road' && node !== 'turned') {
        const beat = player.x - CastleStreet.road < 655 ? 'road' : 'bend';
        if (node !== beat) {
          node = beat;
          refresh();
        }
      }
    }
    updateCamera();
    drawCastleScene(ctx, place(), node, player, reducedMotion ? 0 : time, resting, schoolFinished(), visited.get('lane'));
    if (node === 'asleep' && activeObject === 'sack') {
      ctx.fillStyle = '#10131599';
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    if (hovered) {
      ctx.strokeStyle = '#e4c986';
      ctx.setLineDash([3,4]);
      const [x,y,w,h] = CastleObjects[hovered].bounds;
      ctx.strokeRect(x + objectOrigin(hovered),y,w,h);
      ctx.setLineDash([]);
    }
    requestAnimationFrame(frame);
  }
  startScene();
  requestAnimationFrame(frame);
})();
