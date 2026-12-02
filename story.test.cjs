const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('every English label and passage has a Danish translation', () => {
  const context = vm.createContext({});
  for (const lang of ['en', 'da']) {
    vm.runInContext(fs.readFileSync(require.resolve('./locales/' + lang + '.js'), 'utf8'), context);
  }
  function compare(original, translation, path) {
    if (typeof original === 'string') {
      assert.equal(typeof translation, 'string', path);
      assert.ok(translation.trim(), path);
      return;
    }
    assert.equal(Array.isArray(translation), Array.isArray(original), path);
    assert.deepEqual(Object.keys(translation).sort(), Object.keys(original).sort(), path);
    for (const key of Object.keys(original)) compare(original[key], translation[key], path + '.' + key);
  }
  compare(context.lodgingLocales.en, context.lodgingLocales.da, 'locale');
});

test('all checkpoint interactions, story branches and transitions have English text', () => {
  const context = vm.createContext({});
  for (const name of ['locales/en.js','story.js']) vm.runInContext(fs.readFileSync(require.resolve('./'+name),'utf8'),context);
  const {copy,objects,starts,dialogue,passages,subjects,encounter} = vm.runInContext(
    '({copy:lodgingLocales.en,objects:lodgingObjects,starts:lodgingStarts,dialogue:lodgingDialogue,passages:lodgingPassages,subjects:lodgingSubjects,encounter:lodgingEncounter})',context);
  for (const [id,[speaker,choices]] of Object.entries(dialogue)) {
    assert.ok(copy.lines[id] && copy.speakers[speaker],id);
    for (const [action,effect] of Object.entries(choices)) {
      assert.ok(copy.actions[action],action);
      if (effect.approach) assert.ok(objects[effect.approach],id);
      else if (effect.to) assert.ok(passages[effect.to],id);
      else if (effect.next) assert.ok(dialogue[effect.next],id);
      else assert.ok(effect.mark || effect.unmark,id); // Re-evaluate the encounter after changing state.
    }
  }
  for (const [id,p] of Object.entries(passages)) {
    assert.ok(copy.places[p.scene],id);
    if (p.read) assert.ok(objects[p.read[0]] && dialogue[p.read[1]],id);
  }
  for (const [id,[scene,,initial]] of Object.entries(starts)) {
    assert.ok(copy.starts[id] && copy.places[scene],id);
    const flags=new Set(initial);
    for (const target of subjects(scene,flags)) {
      assert.ok(objects[target] && copy.subjects[target],target);
      const route = context.trailRoute(scene, target);
      assert.ok(route ? passages[route] : dialogue[encounter(scene,target,flags)],target);
    }
  }
  const [room,,loftFlags] = starts.loft;
  assert.equal(room,'morning');
  const flags = new Set(loftFlags);
  assert.equal(encounter(room,'ladder',flags),'askBeforeClimbing');
  const keeper = encounter(room,'keeper',flags);
  assert.ok(context.encounterChoices(room,'keeper',keeper,flags).askKeeperPin);
});

test('a retired offer in the transcript still grants the bed when restoring a session', () => {
  const context = vm.createContext({});
  for (const file of ['locales/en.js', 'story.js', 'session.js']) {
    vm.runInContext(fs.readFileSync(require.resolve('./' + file), 'utf8'), context);
  }
  const saved = {
    scene: 'evening', at: [523,234], flags: [], panel: ['bed','noBed'],
    histories: [['evening/keeper', [{line:'offer'}, {line:'terms'}]]]
  };
  const restored = context.normalizeSession(saved, 640);
  assert.ok(restored.flags.includes('bedReady'));
  assert.deepEqual([...restored.panel], ['bed','firstSleep']);
  assert.deepEqual(restored.histories[0][1].map(entry => entry.line), ['offer']);
});

test('the scene editor includes conditional choices and assigns arrivals to their destination', () => {
  const context = vm.createContext({});
  for (const file of ['locales/en.js','story.js','scene-texts.js','text-editor.js']) {
    vm.runInContext(fs.readFileSync(require.resolve('./' + file),'utf8'), context);
  }
  const catalog = vm.runInContext('indexSceneTexts(Object.values(lodgingStarts))', context);
  const sceneHas = (scene, entry) => [...catalog.get(scene).values()].some(entries => entries.has(entry));
  for (const [scene, entry] of [
    ['walk','places/walk.description'], ['walk','lines/roadHarvest'], ['walkDay','lines/dayWindow'], ['dusk','lines/perchedRaven'],
    ['evening','lines/benchGranted'], ['dream','lines/sameRoom'], ['morning','lines/daybreak'],
    ['morning','lines/ringReturned'], ['landing','lines/roadFaint'], ['landing','actions/offerFare'], ['landing','actions/payRing'], ['landingDusk','lines/failingLight'],
    ['pigstyDay','lines/pigAnswers'], ['ferried','places/ferried.description']
  ]) assert.ok(sceneHas(scene, entry), scene + '/' + entry);
  assert.equal(sceneHas('dream','lines/daybreak'), false);
  assert.equal(sceneHas('dusk','lines/birdClue'), false);
  for (const sections of catalog.values()) for (const entries of sections.values()) {
    for (const entry of entries) {
      assert.doesNotMatch(entry, /^(opening|condition|items)\//);
      assert.ok(!['lines/inBag','lines/emptyPocket','lines/ringAlone','actions/ringBell','subjects/things','subjects/traveller'].includes(entry), entry);
      assert.equal(typeof context.localeText('en', ...entry.split('/')), 'string', entry);
    }
  }
});

test('a saved visit to the old shelter keeps the shelter conversation, inventory and route home', () => {
  const context = vm.createContext({});
  for (const file of ['locales/en.js','story.js','session.js']) {
    vm.runInContext(fs.readFileSync(require.resolve('./' + file),'utf8'), context);
  }
  const saved = {scene:'marsh', at:[252,226], flags:['bootsOn','coin','ate'], panel:['windbreak','underRoof'],
    histories:[['marsh/windbreak',[{line:'roadSteady'},{action:'takeCover'},{line:'underRoof'}]],
               ['landing/ferryman',[{line:'ferryReady'}]]]};
  const restored = context.normalizeSession(saved, 640);
  assert.equal(restored.scene,'landing');
  assert.deepEqual([...restored.panel], ['windbreak','underRoof']);
  assert.deepEqual([...restored.flags], saved.flags);
  assert.deepEqual(new Map(restored.histories).get('landing/windbreak'), saved.histories[0][1]);
  assert.equal(context.normalizeSession({...saved, panel:null, trail:'innSignpost'}, 640).trail,'wayBack');
});

test('older doorway and inventory exchanges can be reread with the character', () => {
  const context = vm.createContext({});
  for (const file of ['locales/en.js','story.js','session.js']) {
    vm.runInContext(fs.readFileSync(require.resolve('./' + file),'utf8'),context);
  }
  const saved = {scene:'yard',at:[160,222],flags:['bell','coin'],panel:['things','birdShiny'],histories:[
    ['evening/keeper',[{line:'offer'},{action:'askFood'},{line:'paymentQuestion'}]],
    ['morning/keeper',[{line:'ringOnFinger'}]],
    ['morning/exit',[{line:'openDoor'},{action:'stepOut'},{line:'pinReward'},{action:'takeCoin'},{line:'farePocket'},{action:'stepOut'}]],
    ['yard/things',[{line:'ringAlone'},{action:'listenBird'},{line:'birdSpeaks'},{action:'askWhat'},{line:'birdShiny'}]]
  ]};
  const restored = context.normalizeSession(saved,640);
  assert.deepEqual([...restored.panel], ['raven','birdShiny']);
  const logs = new Map(restored.histories);
  assert.deepEqual(logs.get('talk/keeper').map(e => e.line || e.action),
    ['offer','askFood','paymentQuestion','ringOnFinger','pinReward','takeCoin','farePocket']);
  assert.deepEqual(logs.get('talk/bird').map(e => e.line || e.action), ['listenBird','birdSpeaks','askWhat','birdShiny']);
  assert.deepEqual(context.normalizeSession(restored,640).histories,restored.histories);
});
