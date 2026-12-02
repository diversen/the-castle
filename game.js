// The original adventure's hotspot, conversation-history and walking systems.
(() => {
  const $ = selector => document.querySelector(selector);
  const canvas = $('#room'), ctx = canvas.getContext('2d');
  const river = $('#forest-river'), riverContext = river.getContext('2d');
  let copy;
  const sky = $('#sky'), lowClouds = $('#low-clouds'), highClouds = $('#high-clouds');
  const sound = $('#sound');
  sound.hidden = !window.AudioContext;
  let audible = false;
  async function syncSound() {
    try {
      await InnAmbience.play(audible && !document.hidden);
    } catch {
      audible = false;
    }
    sound.setAttribute('aria-pressed', String(audible));
  }
  sound.onclick = () => { audible = !audible; syncSound(); };
  document.addEventListener('visibilitychange', syncSound);


  let scene, player, activeObject, pending, hovered, pointer, lastTime;
  let trailSteps = [];
  let frameRequest, onArrival;
  let flags = new Set();
  const histories = new Map();
  let visit = [];
  let currentLine;
  const saveKey = 'borrowed-shadow.v1:' + location.pathname;
  const viewport = $('.scene-art'), world = $('#world'), fadeLayer = $('#scene-fade');
  const viewWidth = 640, viewHeight = 290;
  const fadeOutSeconds = .7, darkPauseSeconds = .2, fadeInSeconds = 1.1;
  let doorwayFade = null, cameraX = 0, cameraY = 0, zoom = 1, cameraRoom;
  const arrows = new Set();
  const directions = { ArrowRight:[1,0], ArrowLeft:[-1,0], ArrowDown:[0,1], ArrowUp:[0,-1] };
  const keyboardSpeed = 72, clickSpeed = 98;
  const walkTop = 213;
  function outdoors() { return outdoorScene(scene); }
  function subjects() { return lodgingSubjects(scene, flags); }
  function boundsOf(id) {
    if (id === 'keeper' && keeperAtFire(scene,flags)) return [218,105,38,86];
    const { bounds } = lodgingObjects[id];
    return typeof bounds === 'function' ? bounds(player) : bounds;
  }
  function historyFor(id) {
    if (lodgingObjects[id]?.passage) return visit;
    const key = conversationKey(scene, id) ?? scene + '/' + id;
    if (!histories.has(key)) histories.set(key, []);
    return histories.get(key);
  }
  function recordEntry(id, entry) {
    const source = scene + '/' + id;
    historyFor(id).push(conversationKey(scene, id) ? {...entry, source} : entry);
    if (id === 'exit' && isKeeperRewardEntry(entry)) {
      const keeper = historyFor('keeper');
      if (!keeper.some(e => entry.line ? e.line === entry.line : e.action === entry.action)) {
        keeper.push({...entry, source});
      }
    }
  }
  function renderEntry({line, action}) {
    const kind = action ? 'player' : lodgingDialogue[line][0];
    const entry = document.createElement('div');
    entry.className = 'entry';
    const byline = document.createElement('span');
    byline.className = 'byline';
    byline.textContent = copy.speakers[kind];
    const paragraph = document.createElement('p');
    if (action) paragraph.className = 'chosen-action';
    else if (kind === 'player') paragraph.className = 'thought';
    paragraph.textContent = action ? copy.actions[action] : copy.lines[line];
    if (action) paragraph.dataset.action = action;
    else paragraph.dataset.lineText = line;
    if (line) entry.dataset.line = line;
    entry.append(byline, paragraph);
    return entry;
  }
  function closePanel() {
    visit = [];
    activeObject = null;
    $('#things').setAttribute('aria-expanded', 'false');
    $('.dialogue').hidden = true;
    $('#choices').replaceChildren();
  }
  function leaveScene() {
    closePanel();
    canvas.focus({ preventScroll: true });
  }
  $('#close-scene').onclick = leaveScene;

  const endingAction = $('#ending-action');
  endingAction.onclick = () => {
    if (scene !== 'cold' || doorwayFade) return;
    if (flags.has('triedToStand')) {
      beginPassage(lodgingPassages.snowByMorning);
    } else {
      flags.add('triedToStand');
      refresh();
    }
  };
  function focusScene() {
    const target = scene === 'cold' ? endingAction : isEnding(scene) ? $('#ending') : canvas;
    target.focus({preventScroll:true});
  }

  function refresh() {
    InnAmbience.setRoom(scene);
    canvas.dataset.scene = scene;
    river.hidden = !onForestRoad(scene);
    sky.dataset.scene = scene;
    sky.style.display = outdoors() && scene !== 'cold' && scene !== 'lost' ? '' : 'none';
    canvas.dataset.innLight = outdoors() ? '' : scene === 'evening' ? 'night' : scene === 'morning' ? 'day' : scene;
    canvas.dataset.carriedLight = String(carryingCandle(scene, flags));
    const firstWalk = scene === 'walk' && !flags.has('knowsRoad');
    $('#place').textContent = copy.places[scene][0];
    $('#winter-title').hidden = !firstWalk;
    $('#winter-title').textContent = copy.winterTitle;
    const note = copy.places[scene][1];
    const ended = isEnding(scene);
    world.inert = ended;
    $('#things').hidden = ended;
    $('#info').hidden = ended;
    $('.caption').hidden = ended;
    $('#ending').hidden = !ended;
    $('#ending').dataset.scene = scene;
    endingAction.hidden = scene !== 'cold';
    if (ended) {
      $('#ending-title').textContent = copy.places[scene][0];
      const text = $('#ending-text');
      text.className = scene === 'cold' ? 'thought' : '';
      if (scene === 'cold') {
        const fallen = flags.has('triedToStand');
        text.dataset.lineText = fallen ? 'coldCheek' : 'coldKnee';
        endingAction.dataset.action = fallen ? 'closeEyes' : 'tryToStand';
        text.textContent = copy.lines[text.dataset.lineText];
        endingAction.textContent = copy.actions[endingAction.dataset.action];
      } else {
        delete text.dataset.lineText;
        text.textContent = note;
      }
    }
    $('#line').textContent = note;
    $('#speaker').textContent = copy.speakers.narrator;
    canvas.setAttribute('aria-label', note);
    $('#info').open = false;
    $('#objects').replaceChildren(...subjects().map(id => {
      const button = document.createElement('button');
      const [,,w,h] = boundsOf(id);
      Object.assign(button.style, {width:w/viewWidth*100+'%', height:h/viewHeight*100+'%'});
      button.dataset.object = id;
      if (lodgingObjects[id].trailEnd) button.dataset.trail = '';
      button.textContent = copy.subjects[id];
      button.onclick = () => approach(id);
      return button;
    }));
    updateCamera(true);
    window.sceneTextEditor?.show(scene, copy, flags, applySavedText, histories);
  }
  function updateCamera(force = false, travellerMoved = false) {
    const area = outdoors() ? scene : 'inn';
    const reframe = area !== cameraRoom;
    const wideView = scene === 'dusk' || scene === 'yard' || atLanding(scene);
    zoom = isEnding(scene) ? 1 : wideView ? 1.06 : 1.14;
    const width = viewWidth / zoom, height = viewHeight / zoom;
    // The traveller can turn and take a few steps before either edge of the camera follows.
    const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
    const aimX = (player.x - 40) / (canvas.width - 80) * (canvas.width - width);
    const followX = reframe ? aimX : clamp(cameraX, aimX - 2, aimX + 2);
    // Keep the raven and the sky in view until the traveller walks into the foreground.
    const anchor = outdoors() ? .98 : .84;
    const margin = outdoors() ? .01 : .08;
    const aimY = player.y - height * anchor;
    const followY = reframe ? aimY : clamp(cameraY, aimY - height * margin, aimY + height * margin);
    const x = clamp(followX, 0, canvas.width - width);
    // Frame the full walking depth at the fork and ferry so the bank stays level against the skyline.
    const y = wideView ? canvas.height - height : clamp(followY, 0, canvas.height - height);
    const cameraChanged = force || reframe || x !== cameraX || y !== cameraY;
    if (!cameraChanged && !travellerMoved) return;
    if (carryingCandle(scene, flags)) {
      const handSide = player.view === 'back' ? -1 : player.view === 'front' ? 1 : player.facing;
      world.style.setProperty('--hand-x', (player.x + 12 * handSide) / canvas.width * 100 + '%');
      world.style.setProperty('--hand-y', (player.y - 48) / canvas.height * 100 + '%');
    }
    cameraRoom = area;
    cameraX = x;
    cameraY = y;
    if (force || reframe) {
      world.style.width = canvas.width / width * 100 + '%';
      world.style.height = zoom * 100 + '%';
    }
    if (cameraChanged) world.style.transform = `translate(${-100*x/canvas.width}%, ${-100*y/canvas.height}%)`;
    for (const button of $('#objects').children) {
      const id = button.dataset.object;
      if (!cameraChanged && id !== 'traveller') continue;
      const [left, top, w, h] = boundsOf(id);
      if (force || id === 'traveller') {
        button.style.left = left / canvas.width * 100 + '%';
        button.style.top = top / canvas.height * 100 + '%';
      }
      button.hidden = left + w <= x || left >= x + width || top + h <= y || top >= y + height;
    }
    updateHover();
  }

  $('#things').onclick = () => {
    if (doorwayFade || isEnding(scene)) return;
    if (activeObject === 'things' && ['emptyPocket','inBag'].includes(currentLine)) return leaveScene();
    pending = null;
    arrows.clear();
    player.targetX = player.x;
    player.targetY = player.y;
    player.speed = 0;
    historyFor('things').length = 0;
    openPanel('things', heldItems(flags).length ? 'inBag' : 'emptyPocket');
  };

  function openPanel(id, line) {
    const history = historyFor(id);
    const initialThought = id === 'traveller' ? lodgingEncounter(scene, id, flags) : null;
    line ??= initialThought ?? lodgingEncounter(scene, id, flags);
    $('#info').open = false;
    activeObject = id;
    if (line === 'hearthChime' && audible && !document.hidden) InnAmbience.playWhistle();
    if (id === 'raven' && audible && !document.hidden) InnAmbience.callRaven(line === 'ravenCallsAgain');
    $('.dialogue').dataset.subject = id;
    const inventory = id === 'things';
    $('#things').setAttribute('aria-expanded', String(inventory && ['emptyPocket','inBag'].includes(line)));
    const list = $('#item-list');
    const showItems = inventory && line === 'inBag';
    list.hidden = !showItems;
    if (showItems) {
      list.replaceChildren(...heldItems(flags).map(item => {
        const li = document.createElement('li');
        li.dataset.item = item;
        li.textContent = copy.items[item];
        return li;
      }));
    }
    const [x,,w] = boundsOf(inventory ? 'traveller' : id);
    $('.dialogue').dataset.side = x + w/2 - cameraX > viewWidth/zoom/2 ? 'left' : 'right';
    $('.dialogue').hidden = false;
    $('#subject').textContent = copy.subjects[id];
    const bodyThought = $('#body-thought');
    bodyThought.hidden = id !== 'traveller';
    bodyThought.textContent = bodyThought.hidden ? '' : copy.condition[hungerThought(scene, flags)];
    const conversation = conversationKey(scene, id);
    const lastEntry = history.at(-1);
    const alreadyShown = initialThought || (conversation && !lastEntry?.action)
      ? history.some(entry => entry.line === line)
      : lastEntry?.line === line;
    if (!alreadyShown) recordEntry(id, {line});
    $('#transcript').replaceChildren(...history.map(renderEntry));
    currentLine = line;
    const group = $('#choices');
    group.replaceChildren();
    function add(label, callback, action) {
      const button = document.createElement('button'), number = document.createElement('span');
      number.textContent = (group.childElementCount + 1) + '.';
      button.append(number, document.createTextNode(label));
      if (action) button.dataset.choice = action;
      button.addEventListener('click', callback);
      group.append(button);
    }
    const choices = encounterChoices(scene, id, initialThought ?? line, flags, conversation ? history : []);
    for (const [action, effect] of Object.entries(choices)) {
      if (initialThought && effect.next && history.some(entry => entry.line === effect.next)) continue;
      function perform(subject) {
        // Keep repeatable interactions available without copying the same exchange into the log.
        const log = historyFor(subject);
        const repeated = effect.next && log.some((entry, i) =>
          entry.line === effect.next && log[i - 1]?.action === action);
        if (!conversationKey(scene, subject) || (!repeated && !effect.approach && !effect.to)) {
          recordEntry(subject, {action});
        }
        if ((action === 'ringBell' || action === 'tryBell') && audible && !document.hidden) InnAmbience.playWhistle();
        if (effect.mark || effect.unmark) {
          if (effect.mark) flags.add(effect.mark);
          if (effect.unmark) flags.delete(effect.unmark);
          refresh();
        }
        if (effect.approach) {
          approach(effect.approach);
        } else if (effect.to) {
          beginPassage(lodgingPassages[effect.to]);
        } else openPanel(subject, effect.next);
      }
      add(copy.actions[action], () => {
        if (effect.deliverTo) approach(effect.deliverTo, perform);
        else perform(id);
      }, action);
    }
    add(copy.back, leaveScene);
    group.firstElementChild.focus({preventScroll:true});
    $('.reading').scrollTop = showItems ? 0 : $('#transcript').lastElementChild?.offsetTop || 0;
  }
  function spawn(x, y) {
    arrows.clear();
    player = { x, y, targetX: x, targetY: y, facing: 1, distanceWalked: 0, speed: 0, lateral: 1, view: 'side' };
  }

  function trailHeight(trail, x) {
    const [sx,sy] = trail.stand, [ex,ey] = trail.trailEnd;
    return sy + (ey-sy) * (x-sx) / (ex-sx);
  }
  function trailPoints(trail) {
    return [trail.stand, ...(trail.bends ?? []), trail.trailEnd];
  }
  function nearestOnTrail(point, points) {
    let nearest;
    for (let i = 1; i < points.length; i++) {
      const [x,y] = points[i-1];
      const dx = points[i][0] - x, dy = points[i][1] - y;
      const along = ((point.x-x)*dx + (point.y-y)*dy) / (dx*dx + dy*dy);
      const t = Math.max(0, Math.min(1, along));
      const at = [x + t*dx, y + t*dy];
      const distance = Math.hypot(point.x-at[0], point.y-at[1]);
      if (!nearest || distance < nearest.distance) nearest = {at, next:i, distance};
    }
    return nearest;
  }
  function approach(id, whenReached) {
    if (doorwayFade || !subjects().includes(id)) return;
    arrows.clear();
    closePanel();
    $('#info').open = false;
    pending = id;
    onArrival = whenReached;
    const object = lodgingObjects[id];
    const stand = id === 'keeper' && keeperAtFire(scene, flags) ? [256,224] : object.stand;
    if (stand) {
      [player.targetX, player.targetY] = stand;
      if (object.trailEnd) {
        const points = trailPoints(object);
        const join = nearestOnTrail(player, points);
        [player.targetX, player.targetY] = join.at;
        trailSteps = points.slice(join.next);
      }
      canvas.focus({preventScroll:true});
    } else {
      player.targetX = player.x;
      player.targetY = player.y;
      player.speed = 0;
      arrive();
    }
  }
  function arrive() {
    const id = pending;
    const object = lodgingObjects[id];
    if (object.trailEnd && trailSteps.length) {
      [player.targetX, player.targetY] = trailSteps.shift();
      return;
    }
    pending = null;
    if (object.trailEnd) {
      const route = trailRoute(scene, id);
      return beginPassage(lodgingPassages[route]);
    }
    if (id === 'gallows' || id === 'raven' || id === 'hearth') player.view = 'back';
    if (id === 'keeper') {
      player.view = 'side';
      player.facing = 1;
    }
    if (onArrival) {
      const finish = onArrival;
      onArrival = null;
      finish(id);
    } else openPanel(id);
  }
  function beginPassage(destination) {
    if (doorwayFade) return;
    closePanel();
    if (destination.mark) flags.add(destination.mark);
    doorwayFade = {destination, elapsed:0, crossed:false};
    if (deathEnding(destination.scene)) InnAmbience.setRoom(destination.scene);
    viewport.inert = true;
    fadeLayer.hidden = false;
    fadeLayer.style.opacity = '0';
  }
  function updatePassage(dt) {
    const fade = doorwayFade;
    fade.elapsed += dt;
    let progress = Math.min(1, fade.elapsed / fadeOutSeconds);
    if (fade.elapsed >= fadeOutSeconds) {
      if (!fade.crossed) {
        scene = fade.destination.scene;
        spawn(...fade.destination.at);
        refresh();
        fade.crossed = true;
      }
      const revealTime = Math.max(0, fade.elapsed - fadeOutSeconds - darkPauseSeconds);
      progress = 1 - Math.min(1, revealTime / fadeInSeconds);
    }
    fadeLayer.style.opacity = String(progress * progress * (3 - 2 * progress));
    if (progress === 0 && fade.crossed) {
      doorwayFade = null;
      fadeLayer.hidden = true;
      viewport.inert = false;
      if (fade.destination.approach) approach(fade.destination.approach);
      else if (fade.destination.read) openPanel(...fade.destination.read);
      else focusScene();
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
      const trail = lodgingObjects[id];
      if (trail.distantPath) {
        const points = trailPoints(trail).concat(trail.distantPath);
        return nearestOnTrail(p, points).distance <= 10;
      }
      const [x,y,w,h] = boundsOf(id);
      return p.x >= x && p.x <= x+w && p.y >= y && p.y <= y+h;
    });
  }

  function walk(x,y) {
    pending = null;
    player.targetX = Math.max(16, Math.min(viewWidth - 16, x));
    player.targetY = Math.max(walkTop, Math.min(280,y));
  }
  function updateHover() {
    hovered = pointer && objectAt(worldPoint(pointer));
    canvas.style.cursor = hovered ? 'pointer' : 'default';
    canvas.title = hovered ? copy.subjects[hovered] : '';
  }
  canvas.addEventListener('pointermove', event => {
    pointer = position(event);
    updateHover();
  });
  canvas.addEventListener('pointerleave', () => { pointer = null; updateHover(); });
  canvas.addEventListener('click', event => {
    if (doorwayFade || isEnding(scene)) return;
    stopKeyboard();
    $('#info').open = false;
    const p = worldPoint(position(event));
    const object = objectAt(p);
    if (object) return approach(object);
    leaveScene();
    if (p.y >= 198) walk(p.x, p.y);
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
    if (doorwayFade || isEnding(scene) || event.repeat || arrows.has(event.key)) return;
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
    if (event.target === sceneMenu || event.target?.closest?.('#scene-editor')) return;
    if (event.key === 'Escape' && $('#info').open) {
      $('#info').open = false;
      $('#info summary').focus();
      return;
    }
    if (!activeObject || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape' && !doorwayFade) leaveScene();
    if (/^[1-9]$/.test(event.key)) $('#choices').children[Number(event.key)-1]?.click();
  });
  const sceneMenu = $('#test-scene');
  const debugMode = $('#debug-mode');
  const canTestScenes = location.hostname === 'localhost' && ['http:', 'https:'].includes(location.protocol);
  $('.mode-option').hidden = !canTestScenes;
  const localEditor = localTextEditorHost();
  $('#editor-link').hidden = !localEditor;
  function applySavedText(data) {
    const {lang, group, id, value} = data ?? {};
    if (!['da','en'].includes(lang) || typeof value !== 'string' || typeof localeText(lang, group, id) !== 'string') return;
    setLocaleText(lang, group, id, value);
    window.sceneTextEditor?.updateField(data);
    if (copy?.lang !== lang || !scene) return;
    if (group === 'lines' || group === 'actions') {
      const attribute = group === 'lines' ? 'data-line-text' : 'data-action';
      for (const label of document.querySelectorAll('[' + attribute + '="' + id + '"]')) label.textContent = value;
      if (group === 'actions') for (const button of document.querySelectorAll('[data-choice="' + id + '"]')) {
        button.lastChild.textContent = value;
      }
    } else if (group === 'places' && id === scene + '.title') {
      $('#place').textContent = $('#ending-title').textContent = value;
    } else if (group === 'places' && id === scene + '.description') {
      $('#line').textContent = value;
      canvas.setAttribute('aria-label', value);
      if (isEnding(scene) && scene !== 'cold') $('#ending-text').textContent = value;
    } else if (group === 'opening') {
      $('#winter-title').textContent = value;
    } else if (group === 'subjects') {
      if (id === activeObject) $('#subject').textContent = value;
      if (id === 'things') $('#things-label').textContent = value;
      for (const button of $('#objects').children) if (button.dataset.object === id) button.textContent = value;
      updateHover();
    } else if (group === 'condition' && activeObject === 'traveller' && id === hungerThought(scene, flags)) {
      $('#body-thought').textContent = value;
    } else if (group === 'items') {
      for (const item of $('#item-list').children) if (item.dataset.item === id) item.textContent = value;
    }
  }
  if (localEditor && 'BroadcastChannel' in window) {
    const channel = new BroadcastChannel('gallows-dialogue');
    channel.onmessage = ({data}) => applySavedText(data);
  }
  function setLanguage(lang) {
    copy = Object.hasOwn(lodgingLocales, lang) ? lodgingLocales[lang] : lodgingLocales.en;
    document.documentElement.lang = copy.lang;
    document.title = copy.title;
    $('#game-title').textContent = copy.title;
    $('#begin').textContent = copy.begin;
    $('#debug-label').textContent = copy.debugMode;
    $('#editor-link').textContent = copy.editorName;
    $('#languages').setAttribute('aria-label', copy.language);
    $('#languages input[value="' + copy.lang + '"]').checked = true;
    $('#info summary').setAttribute('aria-label', copy.sceneInfo);
    $('#info summary').title = copy.sceneInfo;
    $('#restart').textContent = copy.restart;
    $('#things-label').textContent = copy.subjects.things;
    $('#choices').setAttribute('aria-label', copy.choices);
    $('#objects').setAttribute('aria-label', copy.explore);
    $('#close-scene').setAttribute('aria-label', copy.back);
    sound.textContent = copy.sound;
    sceneMenu.setAttribute('aria-label', copy.testScene);
    sceneMenu.replaceChildren();
    for (const id of ['', ...Object.keys(lodgingStarts)]) {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = id ? copy.starts[id] : copy.testScene;
      option.disabled = !id;
      sceneMenu.append(option);
    }
    sceneMenu.value = '';
  }

  function startScene([location, at, initialFlags] = lodgingStarts.walk, savedHistories = []) {
    doorwayFade = null;
    fadeLayer.hidden = true;
    viewport.inert = false;
    pending = null;
    histories.clear();
    for (const [key, entries] of savedHistories) histories.set(key, entries);
    flags = new Set(initialFlags);
    closePanel();
    cameraRoom = null;
    scene = location;
    spawn(...at);
    refresh();
    sceneMenu.value = '';
  }
  sceneMenu.onchange = () => {
    if (!canTestScenes || sceneMenu.hidden || !Object.hasOwn(lodgingStarts, sceneMenu.value)) return;
    startScene(lodgingStarts[sceneMenu.value]);
    if (!activeObject) canvas.focus({ preventScroll: true });
  };
  $('#restart').onclick = () => {
    cancelAnimationFrame(frameRequest);
    lastTime = undefined;
    arrows.clear();
    player = null;
    pointer = null;
    closePanel();
    $('#info').open = false;
    audible = false;
    syncSound();
    try {
      sessionStorage.removeItem(saveKey);
    } catch { /* The title screen is also available when storage is disabled. */ }
    $('#game').hidden = true;
    $('#opening').hidden = false;
    $('#languages input:checked').focus();
  };
  function frame(time) {
    const dt = lastTime === undefined ? 0 : Math.min((time-lastTime)/1000,.05);
    lastTime = time;
    if (doorwayFade) updatePassage(dt);
    if (arrows.size) {
      let horizontal = 0, vertical = 0;
      for (const key of arrows) {
        horizontal += directions[key][0];
        vertical += directions[key][1];
      }
      walk(player.x + horizontal * 16, player.y + vertical * 16);
      if (onForestRoad(scene)) {
        // Walking up at the mouth of the bend picks up the ruts beyond the free-walking area.
        const [turnX] = lodgingObjects.yardTrail.trailEnd;
        if (vertical < 0 && player.y <= walkTop+1 && Math.abs(player.x-turnX) <= 42) approach('yardTrail');
      } else if ((horizontal < 0 && player.x <= 17) || (horizontal > 0 && player.x >= viewWidth-17)) {
        const trail = subjects().find(id => {
          const object = lodgingObjects[id];
          return object.trailEnd && Math.sign(object.trailEnd[0] - player.x) === horizontal &&
            Math.abs(player.y - trailHeight(object, player.x)) <= 15;
        });
        if (trail) approach(trail);
      }
    }
    const dx = player.targetX-player.x, dy = player.targetY-player.y, distance = Math.hypot(dx,dy);
    const joiningTrail = lodgingObjects[pending]?.trailEnd && trailSteps.length > 0;
    if (distance > 0.1) {
      // Slow down over the last few pixels so the final step settles at the target.
      const brakingSpeed = joiningTrail ? clickSpeed : Math.sqrt(2 * 480 * distance);
      player.speed = Math.min(arrows.size ? keyboardSpeed : clickSpeed, player.speed + 480 * dt, brakingSpeed);
      const step = Math.min(distance, player.speed * dt);
      if (Math.abs(dx) > 0.5) player.facing = Math.sign(dx);
      player.lateral = Math.abs(dx) / distance;
      // Keep the current sprite orientation when movement is close to 45 degrees.
      const verticalThreshold = player.view === 'side' ? 1.2 : 1 / 1.2;
      const vertical = Math.abs(dy) > Math.abs(dx) * verticalThreshold;
      player.view = vertical ? (dy > 0 ? 'front' : 'back') : 'side';
      const previousFootfall = Math.floor(player.distanceWalked / walkingStepLength);
      player.distanceWalked += step;
      if (audible && !document.hidden && Math.floor(player.distanceWalked / walkingStepLength) > previousFootfall) {
        InnAmbience.playFootstep();
      }
      player.x += dx / distance * step;
      player.y += dy / distance * step;
    } else {
      if (!joiningTrail) player.speed = 0;
      if (pending) arrive();
    }
    updateCamera(false, distance > 0.1);
    if (sky.style.display !== 'none') {
      const driftPeriod = atLanding(scene) || scene === 'across' ? 185_000 : 210_000;
      lowClouds.setAttribute('transform', 'translate(' + (time % driftPeriod / driftPeriod * viewWidth) + ' 0)');
      const highPeriod = driftPeriod * 2;
      highClouds.setAttribute('transform', 'translate(' + (time % highPeriod / highPeriod * viewWidth) + ' 0)');
    }
    if (!river.hidden) drawRiverCurrent(riverContext, time);
    drawLodgingScene(ctx, scene, flags, player, time);
    if (hovered) {
      ctx.strokeStyle = '#e4c986';
      ctx.setLineDash([3,4]);
      const trail = lodgingObjects[hovered];
      if (trail.distantPath) {
        ctx.beginPath();
        ctx.moveTo(...trail.stand);
        for (const point of trailPoints(trail).slice(1).concat(trail.distantPath)) ctx.lineTo(...point);
        ctx.stroke();
      } else {
        const [x,y,w,h] = boundsOf(hovered);
        ctx.strokeRect(x,y,w,h);
      }
      ctx.setLineDash([]);
    }
    frameRequest = requestAnimationFrame(frame);
  }
  function saveSession() {
    if (!player) return;
    // A chosen crossing is committed even if the page reloads during its fade.
    const destination = doorwayFade?.destination;
    const panel = destination ? destination.read : activeObject && [activeObject, currentLine];
    try {
      sessionStorage.setItem(saveKey, JSON.stringify({
        scene: destination?.scene ?? scene, at: destination?.at ?? [player.x, player.y],
        facing: destination ? 1 : player.facing, view: destination ? 'side' : player.view,
        trail: !destination && lodgingObjects[pending]?.trailEnd ? pending : undefined,
        flags: [...flags], histories: [...histories], panel,
        visit: !destination && lodgingObjects[activeObject]?.passage ? visit : undefined,
        lang: copy.lang, audible, debugMode: !sceneMenu.hidden
      }));
    } catch { /* The game can also run with browser storage disabled. */ }
  }
  window.addEventListener('pagehide', saveSession);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveSession(); });

  function readSession() {
    try {
      return normalizeSession(JSON.parse(sessionStorage.getItem(saveKey)), viewWidth);
    } catch { /* Missing or unreadable progress starts at the title screen. */ }
  }
  const saved = readSession();
  setLanguage(saved?.lang ?? new URLSearchParams(location.search).get('lang'));
  $('#languages').onchange = event => setLanguage(event.target.value);
  function begin(resume) {
    debugMode.checked = canTestScenes && (resume ? resume.debugMode === true : debugMode.checked);
    sceneMenu.hidden = !debugMode.checked;
    $('#opening').hidden = true;
    $('#game').hidden = false;
    startScene(resume && [resume.scene, resume.at, resume.flags], resume?.histories);
    focusScene();
    if (resume) {
      player.facing = resume.facing;
      player.view = resume.view;
      updateCamera(true);
      if (resume.panel) {
        visit = resume.visit;
        openPanel(...resume.panel);
      }
      if (resume.trail) approach(resume.trail);
    }
    audible = !sound.hidden && (resume?.audible ?? true);
    syncSound();
    if (resume && audible) {
      // Some browsers require fresh user activation for audio after a reload.
      document.addEventListener('click', syncSound, {once:true});
      document.addEventListener('keydown', syncSound, {once:true});
    }
    frameRequest = requestAnimationFrame(frame);
  }
  $('#begin').onclick = () => begin();
  if (saved) begin(saved);
})();
