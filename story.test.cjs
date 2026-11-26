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
      for (const required of ['threshold', 'loft', 'stove', 'asleep', 'wake', 'survey', 'waiting', 'wait', 'callback', 'confirm', 'morning', 'schoolyard', 'address', 'sighted', 'road', 'bend', 'turned', 'deepSnow', 'atWall', 'opened']) assert.ok(path.includes(required));
    }
    for (const [action, next] of Object.entries(choices)) {
      assert.ok(copy.actions[action]);
      visit(next, [...path, id]);
    }
  }
  visit('arrival', []);
  assert.equal(visited.size, Object.keys(story).length);
});

test('morning signs link neighbouring places in both directions', () => {
  const stops = ['bridge', 'school', 'road', 'lane'];
  const story = globalThis.CastleStory;
  for (const [index, place] of stops.entries()) {
    const exits = globalThis.CastlePassages[place];
    const neighbours = Object.entries(exits).map(([sign, [entry, x]]) => {
      assert.ok(globalThis.CastleObjects[sign]);
      assert.ok(globalThis.castleDaylight(entry));
      const destination = story[entry][0];
      assert.ok(x > 0 && x < (destination === 'road' ? globalThis.CastleRoadWidth : 640));
      return destination;
    });
    assert.deepEqual(neighbours.sort(), [stops[index-1], stops[index+1]].filter(Boolean).sort());
  }
  const farewell = story.address[2].farewell;
  assert.equal(story[farewell][0], 'school');
  assert.equal(globalThis.CastleEncounters[farewell], 'towerWindow');
  assert.equal(story.road[0], story.bend[0]);
  assert.equal(globalThis.CastleStarts.bend.node, 'bend');
  assert.equal(story.deepSnow[0], story.opened[0]);
  assert.equal(globalThis.CastleEncounters[story.atWall[2].knock], 'host');
});
