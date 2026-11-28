// The original adventure's hotspot, conversation-history and walking systems.
(() => {
  const $ = selector => document.querySelector(selector);
  const canvas = $('#room'), ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let copy;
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
  let flags = new Set();
  let sceneSince = 0;
  const histories = new Map();
  let currentLine, remainingActions;
  const saveKey = 'borrowed-shadow.v1:' + location.pathname;
  const viewport = $('.scene-art'), world = $('#world'), fadeLayer = $('#scene-fade');
  const viewWidth = 640, viewHeight = 290;
  const fadeOutSeconds = .7, darkPauseSeconds = .2, fadeInSeconds = 1.1;
  let doorwayFade = null, cameraX = 0, cameraY = 0, zoom = 1, cameraRoom;
  const arrows = new Set();
  const directions = { ArrowRight:[1,0], ArrowLeft:[-1,0], ArrowDown:[0,1], ArrowUp:[0,-1] };
  const keyboardSpeed = 72, clickSpeed = 98;
  function outdoors() { return outdoorScene(scene); }
  function subjects() { return lodgingSubjects(scene); }
  function boundsOf(id) {
    const { bounds } = lodgingObjects[id];
    return typeof bounds === 'function' ? bounds(player) : bounds;
  }
  function historyFor(id) {
    const key = scene + '/' + id;
    if (!histories.has(key)) histories.set(key, []);
    return histories.get(key);
  }
  function renderEntry({line, action}) {
    const kind = action ? 'player' : lodgingDialogue[line][0];
    const entry = document.createElement('div');
    entry.className = 'entry ' + kind;
    const byline = document.createElement('span');
    byline.className = 'byline';
    byline.textContent = copy.speakers[kind];
    const paragraph = document.createElement('p');
    paragraph.textContent = action ? copy.actions[action] : copy.lines[line];
    if (line) entry.dataset.line = line;
    entry.append(byline, paragraph);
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
    InnAmbience.setRoom(scene, scene === 'dream' && !flags.has('letter'));
    canvas.dataset.scene = scene;
    canvas.dataset.innLight = outdoors() ? '' : scene === 'evening' ? 'night' : scene === 'morning' ? 'day' : scene;
    canvas.dataset.carriedLight = String(carryingCandle(scene, flags));
    $('#place').textContent = copy.places[scene][0];
    const note = copy.places[scene][1];
    const ended = roadEnding(scene);
    world.inert = ended;
    $('#info').hidden = ended;
    $('.caption').hidden = ended;
    $('#ending').hidden = !ended;
    if (ended) {
      $('#ending-title').textContent = copy.places[scene][0];
      $('#ending-text').textContent = note;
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
      button.textContent = copy.subjects[id];
      button.onclick = () => approach(id);
      return button;
    }));
    updateCamera(true);
  }
  function updateCamera(force = false, travellerMoved = false) {
    const area = outdoors() ? 'yard' : 'inn';
    const reframe = area !== cameraRoom;
    zoom = area === 'inn' ? 1.14 : 1;
    const width = viewWidth / zoom, height = viewHeight / zoom;
    // The traveller can turn and take a few steps before either edge of the camera follows.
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

  function dialogueOptions(id, line) {
    const entries = Object.entries(lodgingDialogue[line][1]);
    if (id === 'traveller') entries.push(['feelStrength', {next:hungerThought(scene, flags)}]);
    return entries;
  }
  function openPanel(id, line = lodgingEncounter(scene, id, flags), remainingThoughts) {
    $('#info').open = false;
    activeObject = id;
    if (id === 'raven' && audible && !document.hidden) InnAmbience.callRaven(line === 'ravenCallsAgain');
    $('.dialogue').dataset.subject = id;
    const [x,,w] = boundsOf(id);
    $('.dialogue').dataset.side = x + w/2 - cameraX > viewWidth/zoom/2 ? 'left' : 'right';
    $('.dialogue').hidden = false;
    $('#subject').textContent = copy.subjects[id];
    const history = historyFor(id);
    if (history.at(-1)?.line !== line) history.push({line});
    $('#transcript').replaceChildren(...history.map(renderEntry));
    currentLine = line;
    remainingActions = remainingThoughts?.map(([action]) => action);
    const group = $('#choices');
    group.replaceChildren();
    function add(label, callback) {
      const button = document.createElement('button'), number = document.createElement('span');
      number.textContent = (group.childElementCount + 1) + '.';
      button.append(number, document.createTextNode(label));
      button.addEventListener('click', callback);
      group.append(button);
    }
    const options = remainingThoughts ?? dialogueOptions(id, line);
    for (const [action, effect] of options) {
      add(copy.actions[action], () => {
        history.push({action});
        if (effect.mark || effect.unmark) {
          if (effect.mark) flags.add(effect.mark);
          if (effect.unmark) flags.delete(effect.unmark);
          refresh();
        }
        if (effect.to) {
          beginPassage(lodgingPassages[effect.to]);
        } else if (id === 'traveller') {
          openPanel(id, effect.next, options.filter(([other]) => other !== action));
        } else openPanel(id, effect.next);
      });
    }
    add(copy.back, leaveScene);
    group.firstElementChild.focus({preventScroll:true});
    $('.reading').scrollTop = $('#transcript').lastElementChild?.offsetTop || 0;
  }
  function spawn(x, y) {
    arrows.clear();
    player = { x, y, targetX: x, targetY: y, facing: 1, distanceWalked: 0, speed: 0, lateral: 1, view: 'side' };
  }

  function approach(id) {
    if (doorwayFade || !subjects().includes(id)) return;
    arrows.clear();
    closePanel();
    $('#info').open = false;
    pending = id;
    const stand = lodgingObjects[id].stand;
    if (stand) {
      [player.targetX, player.targetY] = stand;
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
    pending = null;
    if (id === 'gallows' || id === 'raven' || id === 'hearth') player.view = 'back';
    if (id === 'keeper') {
      player.view = 'side';
      player.facing = 1;
    }
    openPanel(id);
  }
  function beginPassage(destination) {
    if (doorwayFade) return;
    closePanel();
    doorwayFade = {destination, elapsed:0, crossed:false};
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
        sceneSince = lastTime;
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
      if (fade.destination.read) openPanel(...fade.destination.read);
      else (roadEnding(scene) ? $('#ending') : canvas).focus({preventScroll:true});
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
      const [x,y,w,h] = boundsOf(id);
      return p.x >= x && p.x <= x+w && p.y >= y && p.y <= y+h;
    });
  }

  function walk(x,y) {
    pending = null;
    player.targetX = Math.max(16, Math.min(viewWidth - 16, x));
    player.targetY = Math.max(213, Math.min(280,y));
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
    if (doorwayFade || roadEnding(scene)) return;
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
    if (doorwayFade || roadEnding(scene) || event.repeat || arrows.has(event.key)) return;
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
    if (event.key === 'Escape' && !doorwayFade) leaveScene();
    if (/^[1-9]$/.test(event.key)) $('#choices').children[Number(event.key)-1]?.click();
  });
  const sceneMenu = $('#test-scene');
  function setLanguage(lang) {
    copy = Object.hasOwn(lodgingLocales, lang) ? lodgingLocales[lang] : lodgingLocales.en;
    document.documentElement.lang = copy.lang;
    document.title = copy.title;
    $('#game-title').textContent = copy.title;
    $('#begin').textContent = copy.begin;
    $('#languages').setAttribute('aria-label', copy.language);
    $('#languages input[value="' + copy.lang + '"]').checked = true;
    $('#info summary').setAttribute('aria-label', copy.sceneInfo);
    $('#info summary').title = copy.sceneInfo;
    $('#restart').textContent = copy.restart;
    $('#choices').setAttribute('aria-label', copy.choices);
    $('#objects').setAttribute('aria-label', copy.explore);
    $('#close-scene').setAttribute('aria-label', copy.back);
    sound.textContent = copy.sound;
    sceneMenu.setAttribute('aria-label', copy.testScene);
    sceneMenu.replaceChildren();
    for (const [id, label] of [['', copy.testScene], ...Object.entries(copy.starts)]) {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = label;
      option.disabled = !id;
      sceneMenu.append(option);
    }
    sceneMenu.value = '';
  }

  function startScene([location, at, initialFlags] = lodgingStarts.arrival) {
    doorwayFade = null;
    fadeLayer.hidden = true;
    viewport.inert = false;
    pending = null;
    histories.clear();
    flags = new Set(initialFlags);
    closePanel();
    cameraRoom = null;
    scene = location;
    sceneSince = lastTime || 0;
    spawn(...at);
    refresh();
    sceneMenu.value = '';
  }
  sceneMenu.onchange = () => {
    if (!Object.hasOwn(lodgingStarts, sceneMenu.value)) return;
    startScene(lodgingStarts[sceneMenu.value]);
    if (!activeObject) canvas.focus({ preventScroll: true });
  };
  $('#restart').onclick = () => { startScene(); canvas.focus(); };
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
      const previousFootfall = Math.floor(player.distanceWalked / walkingStepLength);
      player.distanceWalked += step;
      if (audible && !document.hidden && Math.floor(player.distanceWalked / walkingStepLength) > previousFootfall) {
        InnAmbience.playFootstep();
      }
      player.x += dx / distance * step;
      player.y += dy / distance * step;
    } else {
      player.speed = 0;
      if (pending) arrive();
    }
    updateCamera(false, distance > 0.1);
    drawLodgingScene(ctx, scene, flags, player, reducedMotion ? 0 : time - sceneSince);
    if (hovered) {
      ctx.strokeStyle = '#e4c986';
      ctx.setLineDash([3,4]);
      const [x,y,w,h] = boundsOf(hovered);
      ctx.strokeRect(x,y,w,h);
      ctx.setLineDash([]);
    }
    requestAnimationFrame(frame);
  }
  function saveSession() {
    if (!player) return;
    // A chosen crossing is committed even if the page reloads during its fade.
    const destination = doorwayFade?.destination;
    const panel = destination ? destination.read : activeObject && [activeObject, currentLine, remainingActions];
    try {
      sessionStorage.setItem(saveKey, JSON.stringify({
        scene: destination?.scene ?? scene, at: destination?.at ?? [player.x, player.y],
        facing: destination ? 1 : player.facing, view: destination ? 'side' : player.view,
        flags: [...flags], histories: [...histories], panel, lang: copy.lang, audible
      }));
    } catch { /* The game can also run with browser storage disabled. */ }
  }
  window.addEventListener('pagehide', saveSession);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveSession(); });

  function readSession() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(saveKey));
      if (saved && Object.hasOwn(lodgingLocales.en.places, saved.scene) &&
          Array.isArray(saved.at) && saved.at.length === 2 && saved.at.every(Number.isFinite) &&
          Array.isArray(saved.flags)) return saved;
    } catch { /* Missing or unreadable progress starts at the title screen. */ }
  }
  const saved = readSession();
  setLanguage(saved?.lang ?? new URLSearchParams(location.search).get('lang'));
  $('#languages').onchange = event => setLanguage(event.target.value);
  function begin(resume) {
    $('#opening').hidden = true;
    $('#game').hidden = false;
    startScene(resume && [resume.scene, resume.at, resume.flags]);
    (roadEnding(scene) ? $('#ending') : canvas).focus({ preventScroll: true });
    if (resume) {
      player.facing = resume.facing === -1 ? -1 : 1;
      player.view = ['side','front','back'].includes(resume.view) ? resume.view : 'side';
      updateCamera(true);
      for (const history of Array.isArray(resume.histories) ? resume.histories : []) {
        if (!Array.isArray(history) || !Array.isArray(history[1])) continue;
        const [key, entries] = history;
        histories.set(key, entries.filter(e => e && (e.action ? Object.hasOwn(copy.actions, e.action) : Object.hasOwn(lodgingDialogue, e.line))));
      }
      const [id, line, actions] = Array.isArray(resume.panel) ? resume.panel : [];
      if (subjects().includes(id) && Object.hasOwn(lodgingDialogue, line)) {
        const remaining = Array.isArray(actions) ? dialogueOptions(id, lodgingEncounter(scene, id, flags)).filter(([key]) => actions.includes(key)) : undefined;
        openPanel(id, line, remaining);
      }
    }
    audible = !sound.hidden && (resume?.audible ?? true);
    syncSound();
    if (resume && audible) {
      // Some browsers require fresh user activation for audio after a reload.
      document.addEventListener('click', syncSound, {once:true});
      document.addEventListener('keydown', syncSound, {once:true});
    }
    requestAnimationFrame(frame);
  }
  $('#begin').onclick = () => begin();
  if (saved) begin(saved);
})();
