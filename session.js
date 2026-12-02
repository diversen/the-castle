// Restore the current story state from a saved session, including earlier versions of the tale.
function normalizeSession(saved, viewWidth) {
  if (!saved || !Array.isArray(saved.flags) || !Array.isArray(saved.at) ||
      saved.at.length !== 2 || !saved.at.every(Number.isFinite)) return;

  let {scene, at, panel, trail} = saved;
  const flags = new Set(saved.flags);
  const copy = lodgingLocales.en;
  if (scene === 'innDeath') {
    scene = 'evening';
    panel = null;
  }
  // The old stop at the reed cutters' shelter is now part of the ferry landing.
  if (scene === 'marsh' || scene === 'marshDusk') {
    scene = scene === 'marsh' ? 'landing' : 'landingDusk';
    at = lodgingObjects.windbreak.stand;
    if (panel?.[1] === 'lastShelter') panel = ['windbreak', lodgingEncounter(scene, 'windbreak', flags)];
    trail = trail === 'innSignpost' ? 'wayBack' : null;
  }
  if (!Object.hasOwn(copy.places, scene)) return;
  if (scene === 'yard' || scene === 'dusk') {
    // A save from the wider yard may be beyond the inn.
    at = [Math.min(at[0], viewWidth - 16), at[1]];
  }
  if (scene === 'walk' && panel?.[0] === 'traveller') {
    panel = ['traveller', lodgingEncounter(scene, 'traveller', flags)];
  }
  if (['cold','lost','across'].includes(scene)) {
    scene = flags.has('bootsOn') || flags.has('breakfast') ? 'landing' : 'landingDusk';
    at = lodgingObjects.windbreak.stand;
    panel = ['windbreak', lodgingEncounter(scene, 'windbreak', flags)];
    trail = null;
    flags.delete('triedToStand');
  }

  // Keep access for travellers already searching the loft in daylight.
  if (scene === 'loftDay' || flags.has('brooch') || flags.has('returnedBrooch')) flags.add('loftPermission');
  if (panel?.[0] === 'ladder' && panel[1] !== 'ringDown') {
    panel = ['ladder', lodgingEncounter(scene, 'ladder', flags)];
  }
  // Bringing back the loaf used to be the first part of the feeding job.
  if (flags.has('bread') || flags.has('loafHanded')) {
    flags.add('agreedToFeedPigs');
    flags.delete('bread');
    flags.delete('loafHanded');
  }

  // Read retired lines and actions for evidence of the bed offer before filtering the transcript.
  const savedHistories = Array.isArray(saved.histories) ? saved.histories : [];
  const keeperEntries = savedHistories.find(entry => entry?.[0] === 'evening/keeper')?.[1];
  const keeperHistory = Array.isArray(keeperEntries) ? keeperEntries : [];
  const offeredBed = line => panel?.[1] === line || keeperHistory.some(entry => entry?.line === line);
  if ((flags.has('askedAboutPayment') || flags.has('offeredBoard')) && keeperHistory.some(entry => entry?.action === 'askBed')) {
    flags.add('askedToStay');
  }
  if (offeredBed('bedAndSupper')) flags.add('bedTalk');
  if (offeredBed('bedPrice') || offeredBed('freeBroth') || offeredBed('terms')) flags.add('bedReady');
  if (flags.delete('bargain')) flags.add('bedReady');

  // Resume the old dream at the equivalent discovery in the hearth.
  if (scene === 'dream' && (flags.has('letter') || flags.has('readLetter') || flags.has('brokenSeal'))) {
    flags.add('triedBell');
  }
  for (const obsolete of ['letter','readLetter','brokenSeal','deniedReading']) flags.delete(obsolete);
  if (scene === 'dream' && Array.isArray(panel) && !Object.hasOwn(lodgingDialogue, panel[1])) {
    panel = flags.has('triedBell') ? ['hearth','bellStuck'] : ['bed','hearthChime'];
  }

  const histories = new Map();
  for (const history of savedHistories) {
    if (!Array.isArray(history) || typeof history[0] !== 'string' || !Array.isArray(history[1])) continue;
    const [path, entries] = history;
    const key = path.replace(/^marsh\//, 'landing/').replace(/^marshDusk\//, 'landingDusk/');
    const retained = entries.filter(entry => entry && (entry.action
      ? Object.hasOwn(copy.actions, entry.action) : Object.hasOwn(lodgingDialogue, entry.line)));
    histories.set(key, histories.has(key) ? histories.get(key).concat(retained) : retained);
  }
  const subjects = lodgingSubjects(scene, flags);
  let [id, line] = Array.isArray(panel) ? panel : [];
  if (id === 'traveller' && Object.hasOwn(copy.condition, line)) {
    // The former strength question now appears as a pinned thought.
    line = histories.get(scene + '/' + id)?.at(-1)?.line ?? lodgingEncounter(scene, id, flags);
  }
  if (id === 'keeper' && ['threshing','harvestPot','recognisePin','pinReward','farePocket'].includes(line)) {
    line = lodgingEncounter(scene, id, flags);
  }
  if (scene === 'evening' && (id === 'bed' || (id === 'keeper' && ['emptyBowl','supperFinished','workForBoard'].includes(line)))) {
    line = lodgingEncounter(scene, id, flags);
  }
  const canOpen = id === 'things' ? !isEnding(scene) : subjects.includes(id);
  return {
    ...saved, scene, at, flags: [...flags], histories: [...histories],
    panel: canOpen && Object.hasOwn(lodgingDialogue, line) ? [id, line] : null,
    trail: subjects.includes(trail) && lodgingObjects[trail].trailEnd ? trail : null,
    facing: saved.facing === -1 ? -1 : 1,
    view: ['side','front','back'].includes(saved.view) ? saved.view : 'side'
  };
}
