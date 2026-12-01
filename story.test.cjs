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
      const route = context.trailRoute(scene, target, flags);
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
