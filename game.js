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
  let cameraX = 0;
  let pointer = null;
  const arrows = new Set();
  const directions = { ArrowRight: [1,0], ArrowLeft: [-1,0], ArrowDown: [0,1], ArrowUp: [0,-1] };
  const keyboardSpeed = 60;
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
    if (inVillage) {
      if (place() === 'road') return ['returnSign', 'followRoad', 'lane'];
      if (node === 'schoolGate') return ['teacher', 'schoolExit', 'returnSign'];
      return [CastleEncounters[node], 'returnSign'];
    }
    if (outside) {
      const ids = ['hill', 'door'];
      if (castleDaylight(node) || CastleEncounters[node] === 'bridge' || histories.has('bridge')) ids.unshift('bridge');
      if (castleDaylight(node)) ids.push('villageRoad');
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
    if (location === 'bridge') exterior = castleDaylight(node) ? 'bridge-day' : 'bridge-night';
    if (location === 'school' || location === 'road') exterior = location;
    if (location === 'lane') exterior = 'cottage';
    canvas.dataset.exterior = exterior;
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
    const road = place() === 'road';
    const travel = CastleRoadWidth - canvas.width;
    const offset = road ? Math.max(0, Math.min(travel, player.x - canvas.width / 2)) : 0;
    if (!force && offset === cameraX) return;
    cameraX = offset;
    const pan = (offset / travel * 100) + '%';
    canvas.style.backgroundPositionX = road ? [pan, pan, 'center'].join(', ') : '';
    for (const button of $('#objects').children) {
      const [x, , width] = CastleObjects[button.dataset.object].bounds;
      button.style.left = (x - offset) / canvas.width * 100 + '%';
      button.hidden = x + width <= offset || x >= offset + canvas.width;
    }
    updateHover();
  }
  function subjectName(id) {
    if (id === 'returnSign') return copy.returnTo[place()];
    if (place() === 'morningInn' && id === 'phone') return copy.wallPhone;
    return id === 'sack' && node === 'stove' ? copy.bedside : copy.subjects[id];
  }
  function openPanel(id) {
    $('#info').open = false;
    activeObject = id;
    const [x, , width] = CastleObjects[id].bounds;
    $('.dialogue').dataset.side = x - cameraX + width / 2 > canvas.width / 2 ? 'left' : 'right';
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
    const dayDetail = castleDaylight(node) ? copy.dayDetails[id] : undefined;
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
    if (id === 'teacher' && node === 'schoolGate') {
      const response = document.createElement('p');
      response.className = 'entry';
      response.textContent = copy.teacherRecall;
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
          if (node === 'wake' || node === 'survey') openPanel(CastleEncounters[node]);
        }
      });
    }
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
    arrows.clear();
    $('#info').open = false;
    closePanel();
    pending = id;
    if (resting && (id === 'schwarzer' || id === 'phone')) return;
    resting = false;
    [player.targetX, player.targetY] = CastleObjects[id].stand;
  }
  function arrive(id = pending) {
    pending = null;
    if (id === 'followRoad') return;
    const location = place();
    const route = CastlePassages[location]?.[id];
    if (route) {
      const [entry, x] = route;
      visited.set(location, node);
      const destination = CastleStory[entry][0];
      // Enter the long road at the end adjoining the place just left.
      node = destination === 'road' ? entry : visited.get(destination) || entry;
      inVillage = destination !== 'bridge';
      outside = true;
      leaveScene();
      spawn(x,241);
      player.facing = id === 'returnSign' ? -1 : 1;
      refresh();
    } else if (id === 'door' || id === 'exit') {
      outside = id === 'exit';
      if (!outside && CastleEncounters[node] === 'bridge') node = 'threshold';
      if (outside) spawn(...CastleObjects.door.stand);
      else {
        returnedInDaylight = castleDaylight(node);
        spawn(64,226);
      }
      refresh();
      canvas.focus({ preventScroll: true });
    } else {
      if (id === 'hill' || id === 'bridge') player.view = 'back';
      if ((id === 'phone' && place() === 'call') || (id === 'sack' && ['stove','asleep'].includes(node))) resting = true;
      openPanel(id);
    }
  }
  function position(event) {
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX-bounds.left)*canvas.width/bounds.width, y: (event.clientY-bounds.top)*canvas.height/bounds.height };
  }
  function objectAt(p) {
    return subjects().find(id => {
      const [x,y,w,h] = CastleObjects[id].bounds;
      return p.x >= x && p.x <= x+w && p.y >= y && p.y <= y+h;
    });
  }
  function walk(x, y) {
    resting = false;
    pending = null;
    const outside = place() === 'bridge';
    const width = place() === 'road' ? CastleRoadWidth : canvas.width;
    player.targetX = Math.max(15, Math.min(width - 15, x));
    player.targetY = outside ? Math.max(231, Math.min(271, y)) : Math.max(213, Math.min(281,y));
  }
  function updateHover() {
    hovered = pointer && objectAt({x: pointer.x + cameraX, y: pointer.y});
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
    const p = position(event);
    p.x += cameraX;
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
    const start = CastleStarts[id];
    node = start.node;
    returnedInDaylight = false;
    inVillage = start.location === 'village';
    outside = start.location !== 'inn';
    pending = null;
    histories.clear();
    visited.clear();
    if (['road', 'lane'].includes(CastleStory[node][0])) visited.set('school', 'schoolGate');
    closePanel();
    spawn(...start.at);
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
      player.speed = Math.min(arrows.size ? keyboardSpeed : 82, player.speed + 480 * dt, brakingSpeed);
      const jump = reducedMotion && !arrows.size;
      const step = jump ? distance : Math.min(distance, player.speed * dt);
      if (Math.abs(dx) > 0.5) player.facing = Math.sign(dx);
      player.lateral = Math.abs(dx) / distance;
      // Keep the current sprite orientation when movement is close to 45 degrees.
      const verticalThreshold = player.view === 'side' ? 1.2 : 1 / 1.2;
      const vertical = Math.abs(dy) > Math.abs(dx) * verticalThreshold;
      player.view = vertical ? (dy > 0 ? 'front' : 'back') : 'side';
      if (!jump) player.distanceWalked += step;
      player.x += dx / distance * step;
      player.y += dy / distance * step;
      if (jump) player.speed = 0;
    } else {
      player.speed = 0;
      if (pending) arrive();
    }
    // Holding an arrow to a signed edge takes the same route as clicking its sign.
    const location = place();
    const width = location === 'road' ? CastleRoadWidth : canvas.width;
    if (inVillage && arrows.has('ArrowLeft') && player.x <= 16) {
      arrive('returnSign');
    } else if (arrows.has('ArrowRight') && player.x >= width - 16) {
      const exit = CastleEncounters[node];
      if (CastlePassages[location]?.[exit]) arrive(exit);
    }
    if (place() === 'road') {
      const section = player.x < 655 ? 'road' : 'bend';
      if (node !== section) {
        node = section;
        $('#line').textContent = copy.lines[node];
      }
    }
    updateCamera();
    drawCastleScene(ctx, place(), node, player, reducedMotion ? 0 : time, resting, cameraX);
    if (node === 'asleep' && activeObject === 'sack') {
      ctx.fillStyle = '#10131599';
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    if (hovered) {
      ctx.strokeStyle = '#e4c986';
      ctx.setLineDash([3,4]);
      const [x,y,w,h] = CastleObjects[hovered].bounds;
      ctx.strokeRect(x - cameraX,y,w,h);
      ctx.setLineDash([]);
    }
    requestAnimationFrame(frame);
  }
  startScene();
  requestAnimationFrame(frame);
})();
