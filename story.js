// Node and action IDs are independent of the displayed language.
globalThis.CastleStory = {
  arrival:   ['bridge', 'narrator', { listen: 'listen', enter: 'threshold' }],
  listen:    ['bridge', 'narrator', { enter: 'threshold' }],
  threshold: ['inn', 'landlord', { accept: 'loft' }],
  loft:      ['inn', 'narrator', { fetch: 'stove' }],
  stove:     ['inn', 'narrator', { sleep: 'asleep' }],
  asleep:    ['inn', 'narrator', { drift: 'wake' }],
  wake:      ['waking', 'schwarzer', { permit: 'leave', name: 'survey' }],
  leave:     ['waking', 'schwarzer', { name: 'survey' }],
  survey:    ['call', 'schwarzer', { phone: 'waiting' }],
  waiting:   ['call', 'narrator', { waitHere: 'wait' }],
  wait:      ['call', 'narrator', { object: 'protest', quiet: 'silence' }],
  protest:   ['call', 'narrator', { waitHere: 'callback' }],
  silence:   ['call', 'narrator', { sleepAgain: 'callback' }],
  callback:  ['call', 'narrator', { listenOn: 'confirm' }],
  confirm:   ['call', 'schwarzer', { rest: 'morning' }],
  morning:   ['bridge', 'narrator', {}, 'schoolyard'],
  schoolyard: ['school', 'narrator', { greet: 'greeting' }],
  greeting:   ['school', 'teacher', { stranger: 'stranger', count: 'count' }],
  stranger:   ['school', 'teacher', { count: 'count' }],
  count:      ['school', 'teacher', { visit: 'address' }],
  address:    ['school', 'teacher', { farewell: 'schoolGate' }],
  schoolGate: ['school', 'narrator', { followTower: 'sighted' }],
  sighted:    ['school', 'narrator', {}, 'road'],
  road:       ['road', 'narrator', {}, 'bend'],
  bend:       ['road', 'narrator', { tryLane: 'turned' }],
  turned:     ['road', 'narrator', {}, 'deepSnow'],
  deepSnow:   ['lane', 'narrator', { anotherStep: 'atWall' }],
  atWall:     ['lane', 'narrator', { knock: 'opened' }],
  opened:     ['lane', 'narrator', { requestRest: 'doorway' }],
  doorway:    ['lane', 'narrator', {}]
};

// Hotspots use the same canvas coordinates as the room drawing.
globalThis.CastleObjects = {
  bridge: { bounds: [8,191,315,16], stand: [142,242] },
  // K. looks up at the distant castle from wherever he is standing.
  hill: { bounds: [192,12,104,79] },
  exit: { bounds: [8,98,43,104], stand: [41,223] },
  villageRoad: { bounds: [572,145,56,62], stand: [591,242] },
  returnSign: { bounds: [10,158,52,57], stand: [42,236] },
  teacher: { bounds: [356,131,42,82], stand: [337,225] },
  towerWindow: { bounds: [141,25,26,32] },
  schoolExit: { bounds: [572,142,58,65], stand: [601,237] },
  followRoad: { bounds: [572,142,58,65], stand: [730,237] },
  lane: { bounds: [882,142,56,62], stand: [903,237] },
  cartwheel: { bounds: [1046,126,56,56], stand: [1074,230] },
  host: { bounds: [567,108,53,110], stand: [556,232] },
  window: { bounds: [484,106,70,65], stand: [508,231] },
  door: { bounds: [440,116,61,117], stand: [470,242] },
  innkeeper: { bounds: [309,120,35,82], stand: [299,216] },
  loft: { bounds: [554,30,48,174], stand: [580,219] },
  portrait: { bounds: [433,22,75,94], stand: [459,225] },
  heater: { bounds: [188,119,56,79], stand: [219,215] },
  beer: { bounds: [443,155,33,23], stand: [463,219] },
  lamp: { bounds: [341,66,37,25], stand: [358,223] },
  stick: { bounds: [77,224,42,17], stand: [102,245] },
  sack: { bounds: [118,201,109,35], stand: [169,241] },
  schwarzer: { bounds: [235,133,35,81], stand: [169,234] },
  phone: { bounds: [119,51,63,67], stand: [169,234] }
};
globalThis.CastleEncounters = {
  arrival: 'bridge', listen: 'bridge', threshold: 'innkeeper', loft: 'loft', stove: 'sack',
  asleep: 'sack', wake: 'schwarzer', leave: 'schwarzer', survey: 'phone', waiting: 'phone', callback: 'phone', wait: 'phone',
  morning: 'villageRoad', schoolyard: 'teacher', greeting: 'teacher', stranger: 'teacher',
  count: 'teacher', address: 'teacher', schoolGate: 'towerWindow', sighted: 'schoolExit',
  road: 'followRoad', bend: 'cartwheel', turned: 'lane', opened: 'host', deepSnow: 'window', atWall: 'window', doorway: 'host',
  protest: 'phone', silence: 'phone', confirm: 'phone'
};

globalThis.castleDaylight = node => node === 'morning' || ['school', 'road', 'lane'].includes(CastleStory[node][0]);

// Signs join neighbouring places. Each arrival stands just inside the corresponding exit.
globalThis.CastleRoadWidth = 1120;
globalThis.CastlePassages = {
  bridge: { villageRoad: ['schoolyard', 80] },
  school: { backToBridge: ['morning', 570], schoolExit: ['road', 80] },
  road: { backToSchool: ['schoolGate', 567], lane: ['deepSnow', 78] },
  lane: { returnSign: ['bend', 902] }
};

// Local coordinates on the adjoining plates of the morning street.
globalThis.CastleBridgeApproach = 184;
globalThis.CastleStreet = { bridge: 0, school: 768, road: 1536, lane: 2720 };
globalThis.CastleObjects.backToBridge = CastleObjects.returnSign;
globalThis.CastleObjects.backToSchool = CastleObjects.returnSign;

// The two morning locations share a story beat but have different entrances.
globalThis.CastleStarts = {
  arrival:       { node: 'arrival', location: 'bridge', at: [158,242] },
  inn:           { node: 'threshold', location: 'inn', at: [64,226] },
  stove:         { node: 'stove', location: 'inn', at: CastleObjects.loft.stand },
  waking:        { node: 'wake', location: 'inn', at: CastleObjects.sack.stand },
  phone:         { node: 'survey', location: 'inn', at: CastleObjects.sack.stand },
  morningInn:    { node: 'morning', location: 'inn', at: CastleObjects.sack.stand },
  morningBridge: { node: 'morning', location: 'bridge', at: CastleObjects.door.stand },
  school:        { node: 'schoolyard', location: 'village', at: [95,241] },
  road:          { node: 'road', location: 'village', at: [95,241] },
  bend:          { node: 'bend', location: 'village', at: [865,241] },
  lane:          { node: 'deepSnow', location: 'village', at: [78,241] },
  cottage:       { node: 'opened', location: 'village', at: CastleObjects.window.stand }
};
