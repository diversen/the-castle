const sceneTextGroups = ['places', 'subjects', 'lines', 'actions'];
const sharedInteractionTexts = new Set([
  'subjects/traveller', 'subjects/things', 'lines/emptyPocket', 'lines/inBag',
  'actions/ringBell', 'lines/ringAlone'
]);

function isSceneText(group, id) {
  return sceneTextGroups.includes(group) && !sharedInteractionTexts.has(group + '/' + id);
}

// Follow the story rules once, so a scene includes branches from other visits and checkpoints.
function indexSceneTexts(starts) {
  const scenes = new Map(), seen = new Set(), pending = [];
  function visit(scene, flags, subject = '', line = '') {
    const key = [scene, subject, line, ...[...flags].sort()].join('/');
    if (seen.has(key)) return;
    seen.add(key);
    pending.push({scene, flags, subject, line});
  }
  function passage(route, flags) {
    const {scene, read, mark} = lodgingPassages[route];
    if (mark) flags = new Set([...flags, mark]);
    visit(scene, flags);
    if (read) visit(scene, flags, ...read);
  }
  for (const [scene,,initial] of starts) visit(scene, new Set(initial));
  while (pending.length) {
    const {scene, flags, subject, line} = pending.pop();
    if (!scenes.has(scene)) scenes.set(scene, new Map());
    const sections = scenes.get(scene);
    function add(section, group, id) {
      if (!isSceneText(group, id)) return;
      if (!sections.has(section)) sections.set(section, new Set());
      sections.get(section).add(group + '/' + id);
    }
    if (!subject) {
      add('scene', 'places', scene + '.title');
      add('scene', 'places', scene + '.description');
      if (scene === 'cold') {
        for (const id of ['coldKnee','coldCheek']) add('scene','lines',id);
        for (const id of ['tryToStand','closeEyes']) add('scene','actions',id);
      }
      if (isEnding(scene)) continue;
      for (const id of [...lodgingSubjects(scene, flags), 'things']) {
        add(id, 'subjects', id);
        const route = trailRoute(scene, id);
        if (route) passage(route, flags);
        else if (id === 'things') {
          visit(scene, flags, id, heldItems(flags).length ? 'inBag' : 'emptyPocket');
        } else visit(scene, flags, id, lodgingEncounter(scene, id, flags));
      }
      continue;
    }
    add(subject, 'lines', line);
    const topic = subject === 'traveller' ? lodgingEncounter(scene, subject, flags) : line;
    for (const [action, effect] of Object.entries(encounterChoices(scene, subject, topic, flags))) {
      add(subject, 'actions', action);
      let next = flags;
      if (effect.mark || effect.unmark) {
        next = new Set(flags);
        if (effect.mark) next.add(effect.mark);
        if (effect.unmark) next.delete(effect.unmark);
        visit(scene, next);
      }
      if (effect.to) passage(effect.to, next);
      // The scene visit already includes every object the player can approach.
      else if (effect.next) visit(scene, next, effect.deliverTo ?? subject, effect.next);
    }
  }
  return scenes;
}
