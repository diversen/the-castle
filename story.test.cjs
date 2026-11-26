const test = require('node:test');
const assert = require('node:assert/strict');
require('./story.js');
require('./locales/en.js');

test('every playable path has English copy and reaches the cottage door', () => {
  const story = globalThis.CastleStory;
  const copy = globalThis.castleLocales.en;
  const visited = new Set();
  function visit(id, path) {
    assert.ok(!path.includes(id), 'unexpected loop at ' + id);
    visited.add(id);
    const [place, speaker, choices, walkTo] = story[id];
    assert.ok(copy.subjects[globalThis.CastleEncounters[id]], id);
    assert.ok(copy.places[place][1] && copy.speakers[speaker] && copy.lines[id]);
    if (walkTo) visit(walkTo, [...path, id]);
    if (!walkTo && !Object.keys(choices).length) {
      assert.equal(id, 'doorway');
      for (const required of ['threshold', 'loft', 'stove', 'asleep', 'wake', 'survey', 'waiting', 'wait', 'callback', 'confirm', 'morning', 'schoolyard', 'address', 'road', 'bend', 'deepSnow', 'opened']) assert.ok(path.includes(required));
    }
    for (const [action, next] of Object.entries(choices)) {
      assert.ok(copy.actions[action]);
      visit(next, [...path, id]);
    }
  }
  visit('arrival', []);
  assert.equal(visited.size, Object.keys(story).length);
});
