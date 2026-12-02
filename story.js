// Original folk tale. Scenes and choices use the same IDs in every language.
// bell and brooch are the saved inventory keys for the whistle and gold ring.
const lodgingObjects = {
  traveller: { bounds:({x,y}) => [Math.round(x)-16, Math.round(y)-80, 32, 80] },
  innDoor: { passage:true, bounds:[463,101,66,114], stand:[491,230] },
  sign: { bounds:[398,121,45,40], stand:[420,228] },
  raven: { speaker:'bird', bounds:[145,49,36,27] },
  boardGap: { bounds:[452,188,54,25], stand:[479,221] },
  ferryPath: { bounds:[0,239,190,43], stand:[190,247], trailEnd:[-30,275], routes:{dusk:'downToFerryDusk', yard:'downToFerry'} },
  ferryman: { speaker:'boatman', bounds:[295,125,54,83], stand:[354,218] },
  wayBack: { bounds:[455,226,185,51], stand:[455,237], trailEnd:[670,266], routes:{landingDusk:'upFromFerryDusk', landing:'upFromFerry'} },
  gallows: { bounds:[125,24,89,106] },
  village: { bounds:[389,83,115,39] },
  yardTrail: {
    bounds:[448,178,180,60], stand:[455,224], bends:[[564,209],[602,202],[613,199],[615,191]], trailEnd:[608,184],
    // The rest of the painted lane can be selected from a distance.
    distantPath:[[564,177],[491,169],[450,162],[425,153],[434,147],[468,137],[457,132],[400,120]],
    routes:{walk:'eveningYard', walkDay:'innYard'}
  },
  roadSign: { bounds:[0,183,190,46], stand:[190,215], trailEnd:[-30,199], routes:{dusk:'roadFromYard', yard:'roadFromYardDay'} },
  windbreak: { bounds:[430,113,130,89], stand:[482,215] },
  keeper: { speaker:'keeper', bounds:[401,104,35,49], stand:[388,225] },
  candle: { bounds:[376,129,25,34], stand:[366,220] },
  ladder: { passage:true, bounds:[548,16,56,163], stand:[559,230] },
  styEntrance: { passage:true, bounds:[311,111,58,87], stand:[340,218] },
  styDoor: { passage:true, bounds:[64,83,65,128], stand:[111,226] },
  mashPail: { bounds:[151,173,29,39], stand:[182,224] },
  trough: { bounds:[365,141,157,64], stand:[389,224] },
  hatch: { passage:true, bounds:[50,173,94,43], stand:[132,222] },
  foldedLinen: { bounds:[407,147,76,28], stand:[423,221] },
  bed: { bounds:[506,179,110,49], stand:[523,234] },
  exit: { passage:true, bounds:[5,96,48,109], stand:[41,222] },
  hearth: { bounds:[182,94,61,103], stand:[221,220] },
  table: { bounds:[432,149,73,58], stand:[462,223] }
};

// Both scene menus follow this story order. Alternate starts for the same beat stay together.
const lodgingStarts = {
  walk: ['walk', [283,237], []],
  arrival: ['dusk', [338,247], []],
  parlour: ['evening', [67,228], []],
  pigsty: ['pigsty', [112,226], ['offeredBoard','agreedToFeedPigs']],
  dream: ['dream', [512,231], ['bedReady']],
  breakfast: ['morning', [507,231], ['bedReady']],
  yard: ['yard', [480,232], ['bedReady','bootsOn']],
  bellYard: ['yard', [420,240], ['bedReady','bootsOn','bell']],
  loft: ['morning', [388,225], ['bedReady','bootsOn','bell','heardClue']],
  ringAtInn: ['morning', [558,228], ['bedReady','bootsOn','bell','heardClue','loftPermission','brooch']],
  roadHungry: ['landing', [482,215], ['bedReady','bootsOn']],
  roadFed: ['landing', [482,215], ['bedReady','bootsOn','ate']],
  landing: ['landing', [468,245], ['bedReady','bootsOn','bell','returnedBrooch','coin']]
};

function deathEnding(scene) { return scene === 'lost'; }
function isEnding(scene) { return deathEnding(scene) || scene === 'cold' || scene === 'across' || scene === 'ferried'; }
function onForestRoad(scene) { return scene === 'walk' || scene === 'walkDay'; }
function atLanding(scene) { return scene === 'landing' || scene === 'landingDusk'; }
function outdoorScene(scene) {
  return onForestRoad(scene) || scene === 'dusk' || scene === 'yard' || atLanding(scene) || isEnding(scene);
}

// A conversation follows its speaker across rooms. The pig speaks through the trough encounter.
function conversationKey(scene, id) {
  const speaker = scene === 'pigstyDay' && id === 'trough' ? 'pig' : lodgingObjects[id]?.speaker;
  return speaker && 'talk/' + speaker;
}

function isKeeperRewardEntry(entry) {
  return entry.line === 'pinReward' || entry.action === 'takeCoin' || entry.line === 'farePocket';
}

function trailRoute(scene, subject) {
  return lodgingObjects[subject]?.routes?.[scene];
}

function lodgingSubjects(scene, flags) {
  if (isEnding(scene)) return [];
  if (onForestRoad(scene)) return ['traveller','village','yardTrail'];
  if (scene === 'landingDusk') return ['traveller','windbreak','wayBack'];
  if (scene === 'landing') return ['traveller','ferryman','windbreak','wayBack'];
  if (scene === 'dusk' || scene === 'yard') {
    return ['traveller','innDoor','styEntrance','sign','raven','gallows','roadSign','ferryPath'];
  }
  if (scene === 'dream') return ['traveller','bed','exit','hearth','table'];
  if (scene === 'loftDay') return ['traveller','hatch','boardGap','foldedLinen'];
  if (scene === 'loft') return ['traveller','hatch','foldedLinen'];
  if (scene === 'pigstyDay') return ['traveller','trough','styDoor'];
  if (scene === 'pigsty') return flags.has('hasPail') || flags.has('pigsFed')
    ? ['traveller','trough','styDoor'] : ['traveller','mashPail','trough','styDoor'];
  if (scene === 'evening') {
    return ['traveller','keeper','candle','ladder','bed','exit'];
  }
  return ['traveller','keeper','hearth','candle','ladder','bed','exit'];
}

function carryingCandle(scene, flags) {
  return ['loft','loftDay','evening','morning'].includes(scene) && flags.has('candle');
}

function hasBed(flags) {
  return flags.has('bedTalk') || flags.has('bedReady') || (flags.has('askedToStay') && flags.has('offeredBoard') && flags.has('pigsFed'));
}

function keeperAtFire(scene, flags) {
  return scene === 'morning' && ((flags.has('brooch') && !flags.has('keptRing')) || waitingReward(flags));
}

function waitingReward(flags) {
  return flags.has('returnedBrooch') && !flags.has('coin') && !flags.has('paidByCoin');
}

function marshCondition(flags) {
  if (flags.has('ate') || flags.has('breakfast')) return 'roadSteady';
  return flags.has('crust') ? 'roadCrust' : 'roadFaint';
}

function hungerThought(scene, flags) {
  if (atLanding(scene) && marshCondition(flags) === 'roadFaint') return 'roadEmpty';
  const morning = scene === 'walkDay' || scene === 'morning' || scene === 'yard' || scene === 'pigstyDay' || scene === 'loftDay' || scene === 'landing';
  if (flags.has('breakfast')) return flags.has('ate') ? 'twoMeals' : 'morningBread';
  if (flags.has('ate')) return morning ? 'restedOnBroth' : 'warmWithBroth';
  if (flags.has('crust')) return morning ? 'oneCrustSinceYesterday' : 'ryeStillOnTeeth';
  return morning ? 'nightWithoutFood' : 'emptySinceTheRoad';
}

function lodgingEncounter(scene, id, flags) {
  switch (id) {
    case 'village': return scene === 'walkDay' ? 'dayWindow' : 'farWindow';
    case 'traveller':
      if (onForestRoad(scene)) return 'roadHarvest';
      if (scene === 'landingDusk') return 'roadBreath';
      if (scene === 'pigstyDay' || (scene === 'pigsty' && flags.has('ate'))) return 'quietStyThought';
      if (scene === 'pigsty') {
        if (flags.has('pigsFed')) return 'styAtPeace';
        return flags.has('agreedToFeedPigs') ? 'styBreath' : 'firstStyThought';
      }
      if (scene === 'loftDay') return 'dayLoftThought';
      if (scene === 'loft') return 'loftThought';
      if (scene === 'dusk') return 'soreFeet';
      if (scene === 'evening') return hasBed(flags) ? 'givenWord' : 'thawingHands';
      if (scene === 'dream') return 'dreamBreath';
      if (scene === 'morning') return 'warmCup';
      return 'morningAir';
    case 'boardGap': return flags.has('brooch') || flags.has('returnedBrooch') || flags.has('paidByRing') ? 'clearGap' : 'boardDust';
    case 'ferryman':
      if (flags.has('paidByCoin') || flags.has('paidByRing')) return 'boatWaiting';
      return flags.has('coin') ? 'ferryReady' : 'ferryPrice';
    case 'innDoor': return scene === 'yard' ? 'dayDoor' : 'enterInn';
    case 'gallows': return 'hill';
    case 'sign': return 'paintedSign';
    case 'windbreak':
      if (scene === 'landingDusk') return marshCondition(flags) === 'roadFaint' ? 'failingLight' : 'eveningStakes';
      return marshCondition(flags);
    case 'raven': return scene === 'yard' ? 'morningRaven' : 'perchedRaven';
    case 'keeper':
      if (scene === 'morning') {
        if (keeperAtFire(scene, flags)) return waitingReward(flags) ? 'ringOnFinger' : 'byTheFire';
        if (flags.has('breakfast')) return 'breakfastCleared';
        if (flags.has('slicedBread')) return 'breadPlate';
        return 'morningCoffee';
      }
      if (flags.has('bedReady')) return 'paidBed';
      if (flags.has('ate')) return hasBed(flags) ? 'supperFinished' : 'emptyBowl';
      if (flags.has('served')) return 'soupServed';
      if (flags.has('pigsFed')) return 'workDone';
      if (flags.has('agreedToFeedPigs')) return 'styDirections';
      if (flags.has('offeredBoard')) return flags.has('askedToStay') ? 'workForBoard' : 'broth';
      if (flags.has('askedAboutPayment') || flags.has('askedToStay')) return 'paymentQuestion';
      if (flags.has('supper')) return 'broth';
      return flags.has('bedTalk') ? 'potOnHearth' : 'offer';
    case 'candle':
      if (carryingCandle(scene,flags)) return 'bareSocket';
      return 'borrowLight';
    case 'ladder':
      if (scene !== 'morning') return 'privateLoft';
      if (!flags.has('loftPermission')) return flags.has('heardClue') ? 'askBeforeClimbing' : 'privateLoft';
      return carryingCandle(scene,flags) ? 'dayRungs' : 'darkRungs';
    case 'foldedLinen': return 'loftLinen';
    case 'styEntrance':
      if (scene === 'yard') return 'quietLatch';
      return flags.has('pigsFed') ? 'fedStyDoor' : 'stableLatch';
    case 'styDoor': return scene === 'pigstyDay' ? 'daylightStyDoor' : 'returnFromSty';
    case 'mashPail': return flags.has('agreedToFeedPigs') && !flags.has('bedReady') ? 'bucketOfMash' : 'untouchedPail';
    case 'trough':
      if (scene === 'pigstyDay') return 'morningTrough';
      if (flags.has('pigsFed')) return 'feedingPigs';
      return flags.has('hasPail') ? 'troughReady' : 'emptyTrough';
    case 'hatch': return scene === 'loftDay' ? 'belowDay' : 'belowStairs';
    case 'bed':
      if (scene === 'evening') {
        if (hasBed(flags)) return 'firstSleep';
        return flags.has('offeredBoard') && flags.has('askedToStay') ? 'benchBeforeWork' : 'noBed';
      }
      if (scene === 'dream') return flags.has('triedBell') ? 'bedAfterChime' : 'hearthChime';
      return 'emptyBed';
    case 'exit':
      if (carryingCandle(scene,flags)) return 'draught';
      if (scene === 'morning' && waitingReward(flags)) return 'pinReward';
      if (keeperAtFire(scene,flags)) return 'byTheFire';
      if (scene === 'dream') return 'dreamDoor';
      if (scene === 'morning' && !flags.has('bootsOn')) {
        if (flags.has('ate') || flags.has('breakfast')) return 'steadyBoots';
        return flags.has('crust') ? 'slowBoots' : 'heavyBoots';
      }
      return scene === 'morning' ? 'openDoor' : 'eveningExit';
    case 'hearth':
      if (scene === 'morning') return flags.has('bell') ? 'sweptAsh' : 'ashHandle';
      return flags.has('triedBell') ? 'bellStuck' : 'bellInFire';
    case 'table': return 'emptyPlace';
  }
}

const wake = {to:'wake'};
const agreeToFeedPigs = {mark:'agreedToFeedPigs',next:'styDirections'};
const boardBoat = {to:'ferryCrossing'};
const lodgingDialogue = {
  roadHarvest:['player',{}],
  farWindow:['narrator',{}], dayWindow:['narrator',{}],
  emptyPocket:['narrator',{}], inBag:['narrator',{}],
  ashHandle:['narrator',{searchAsh:{mark:'bell',next:'pocketBell'}}],
  pocketBell:['narrator',{}], sweptAsh:['narrator',{}], ringAlone:['narrator',{}],
  pigSpeaks:['pig',{askPig:{topic:true,next:'pigAnswers'}}], pigAnswers:['pig',{}],
  birdSpeaks:['bird',{askWhat:{topic:true,next:'birdShiny'}}],
  birdShiny:['bird',{askBird:{topic:true,mark:'heardClue',next:'birdClue'}}],
  birdClue:['bird',{}], birdThanks:['bird',{}],
  pinLost:['keeper',{askToLook:{topic:true,mark:'loftPermission',next:'loftWelcome'}}],
  loftWelcome:['keeper',{}], privateLoft:['narrator',{}], askBeforeClimbing:['player',{}],
  dayRungs:['narrator',{climb:{to:'upstairsDay'}}], belowDay:['narrator',{descend:{to:'downstairsDay'}}],
  dayLoftThought:['player',{}],
  boardDust:['narrator',{lookInGap:{next:'pinGlimmer'}}],
  pinGlimmer:['narrator',{takeBrooch:{mark:'brooch',next:'pinPocket'}}],
  clearGap:['narrator',{}], pinPocket:['narrator',{}],
  ringDown:['narrator',{}], byTheFire:['narrator',{}],
  ringOnFinger:['narrator',{goToYardDoor:{approach:'exit'}}], ringReturned:['narrator',{goToYardDoor:{approach:'exit'}}],
  ringKept:['narrator',{}],
  pinReward:['keeper',{takeCoin:{mark:'coin',next:'farePocket'}}],
  farePocket:['narrator',{stepOut:{mark:'bootsOn',to:'yard'}}],
  ferryReady:['boatman',{payFare:{unmark:'coin',mark:'paidByCoin',next:'farePaid'}}],
  farePaid:['narrator',{tellFinder:{topic:true,next:'finderTale'},boardBoat}],
  finderTale:['boatman',{tellCandle:{next:'boatWaiting'}}], boatWaiting:['narrator',{boardBoat}],
  ringOffer:['boatman',{payRing:{unmark:'brooch',mark:'paidByRing',next:'ringFare'},reclaimRing:{next:'ringBack'}}],
  ringBack:['narrator',{}], ringFare:['boatman',{boardBoat}],
  ferryPrice:['boatman',{}],
  failingLight:['player',{}],
  eveningStakes:['player',{}],
  roadBreath:['player',{}],
  roadSteady:['narrator',{takeCover:{next:'underRoof'}}],
  roadCrust:['player',{takeCover:{next:'underRoof'}}],
  roadFaint:['player',{takeCover:{next:'underRoof'}}],
  underRoof:['narrator',{}],
  soreFeet:['player',{thinkOfSupper:{next:'spoonOnHook'},traceRoad:{next:'lastFerry'}}],
  thawingHands:['player',{offerWork:{next:'woodAsh'},findAPlace:{next:'benchEnd'}}],
  givenWord:['player',{weighPromise:{next:'smallVoice'},thinkOfSleep:{next:'doorAtHome'}}],
  dreamBreath:['player',{listenBelow:{next:'sleepWater'},holdStill:{next:'quiltBreath'}}],
  warmCup:['player',{listenToRoom:{next:'morningBoards'},lookAtCup:{next:'handleTurned'}}],
  morningAir:['player',{lookAtTracks:{next:'unevenTracks'},thinkOfReturning:{next:'homeLatch'}}],
  spoonOnHook:['player',{}], lastFerry:['player',{}], benchEnd:['player',{}],
  woodAsh:['player',{}], quiltBreath:['player',{}], unevenTracks:['player',{}],
  smallVoice:['player',{}], doorAtHome:['player',{}], sleepWater:['player',{}],
  handleTurned:['player',{}],
  morningBoards:['player',{}], homeLatch:['player',{}],
  enterInn:['narrator',{enter:{to:'inside'}}], dayDoor:['narrator',{enter:{to:'backInside'}}],
  hill:['narrator',{}], paintedSign:['narrator',{}],
  perchedRaven:['narrator',{listenAgain:{next:'ravenCallsAgain'}}],
  morningRaven:['narrator',{listenAgain:{next:'ravenCallsAgain'}}],
  ravenCallsAgain:['narrator',{}],
  offer:['keeper',{askFood:{mark:'askedAboutPayment'},askBed:{mark:'askedToStay'}}],
  paymentQuestion:['keeper',{noMoney:{unmark:'askedAboutPayment',mark:'offeredBoard'}}],
  workForBoard:['keeper',{agreeToFeedPigs}], benchBeforeWork:['player',{}],
  benchPromised:['keeper',{}], benchGranted:['keeper',{}],
  bedAndSupper:['keeper',{goToBed:{approach:'bed'},askFood:{mark:'supper',next:'broth'}}],
  broth:['keeper',{agreeToFeedPigs,justSleep:{mark:'bedReady',next:'bedPrice'}}],
  bedPrice:['narrator',{}],
  potOnHearth:['narrator',{askFood:{mark:'supper',next:'broth'}}],
  darkRungs:['player',{}],
  borrowLight:['narrator',{takeCandle:{mark:'candle',next:'inHand'}}],
  inHand:['narrator',{}], bareSocket:['narrator',{replaceCandle:{unmark:'candle',next:'borrowLight'}}],
  draught:['player',{}], loftThought:['player',{listenDown:{next:'spoonBelow'}}], spoonBelow:['player',{}],
  loftLinen:['narrator',{}],
  belowStairs:['narrator',{descend:{to:'downstairs'}}],
  styDirections:['keeper',{goToYardDoor:{approach:'exit'},justSleep:{mark:'bedReady',next:'bedPrice'}}],
  stableLatch:['narrator',{enterSty:{to:'intoSty'}}], fedStyDoor:['narrator',{enterSty:{to:'intoSty'}}],
  quietLatch:['narrator',{enterSty:{to:'intoStyDay'}}],
  firstStyThought:['player',{}], quietStyThought:['player',{}],
  untouchedPail:['narrator',{}], morningTrough:['narrator',{}],
  bucketOfMash:['narrator',{liftPail:{mark:'hasPail',approach:'trough'}}],
  emptyTrough:['narrator',{findPail:{approach:'mashPail'}}],
  troughReady:['narrator',{pourMash:{mark:'pigsFed',next:'feedingPigs'}}],
  feedingPigs:['narrator',{goToStyDoor:{approach:'styDoor'}}],
  styBreath:['player',{}], styAtPeace:['player',{}],
  returnFromSty:['narrator',{stepOut:{unmark:'hasPail',to:'outOfSty'}}],
  daylightStyDoor:['narrator',{stepOut:{to:'outOfStyDay'}}],
  workDone:['keeper',{takeSupper:{mark:'served',next:'soupServed'}}],
  soupServed:['narrator',{eat:{mark:'ate'}}],
  emptyBowl:['narrator',{emptyPurse:{mark:'bedReady',next:'bedPrice'}}],
  supperFinished:['narrator',{}], paidBed:['narrator',{}],
  noBed:['narrator',{}], firstSleep:['narrator',{sleep:{unmark:'candle',to:'dream'}}],
  eveningExit:['narrator',{stepOut:{to:'dusk'}}],
  hearthChime:['narrator',{followChime:{approach:'hearth'}}], bedAfterChime:['narrator',{wake}],
  dreamDoor:['narrator',{turnLatch:{to:'loop'}}], sameRoom:['narrator',{}],
  bellInFire:['narrator',{tryBell:{mark:'triedBell',next:'bellStuck'}}],
  bellStuck:['narrator',{wake}], emptyPlace:['narrator',{}],
  morningCoffee:['keeper',{cutBread:{mark:'slicedBread'}}],
  breadPlate:['narrator',{eatBreakfast:{mark:'breakfast',next:'afterBreakfast'}}],
  afterBreakfast:['narrator',{}], breakfastCleared:['keeper',{}],
  steadyBoots:['narrator',{stepOut:{mark:'bootsOn',to:'yard'}}],
  slowBoots:['narrator',{stepOut:{mark:'bootsOn',to:'yard'}}],
  heavyBoots:['narrator',{stepOut:{mark:'bootsOn',to:'yard'}}],
  daybreak:['narrator',{}], emptyBed:['narrator',{}], openDoor:['narrator',{stepOut:{to:'yard'}}]
};

const lodgingPassages = {
  upstairsDay:{scene:'loftDay',at:[132,222]}, downstairsDay:{scene:'morning',at:[558,228]},
  downToFerry:{scene:'landing',at:[468,245]}, ferryCrossing:{scene:'ferried',at:[78,230]},
  roadFromYard:{scene:'walk',at:[569,217],mark:'knowsRoad'},
  roadFromYardDay:{scene:'walkDay',at:[569,217]},
  downToFerryDusk:{scene:'landingDusk',at:[468,245]},
  ringDownstairs:{scene:'morning',at:[558,228],read:['ladder','ringDown']},
  keepOnStep:{scene:'yard',at:[484,231],read:['innDoor','ringKept']},
  eveningYard:{scene:'dusk',at:[98,209]}, innYard:{scene:'yard',at:[98,209]},
  upFromFerryDusk:{scene:'dusk',at:[98,259]}, upFromFerry:{scene:'yard',at:[98,259]},
  snowByMorning:{scene:'lost',at:[462,219]},
  intoSty:{scene:'pigsty',at:[111,226]}, outOfSty:{scene:'dusk',at:lodgingObjects.styEntrance.stand},
  intoStyDay:{scene:'pigstyDay',at:[111,226]}, outOfStyDay:{scene:'yard',at:lodgingObjects.styEntrance.stand},
  downstairs:{scene:'evening', at:[558,228]},
  inside:{scene:'evening', at:[65,228]}, dusk:{scene:'dusk', at:[483,231]},
  dream:{scene:'dream', at:[512,231], read:['bed','hearthChime']},
  loop:{scene:'dream', at:[505,230], read:['bed','sameRoom']},
  wake:{scene:'morning', at:[507,231], read:['bed','daybreak']},
  yard:{scene:'yard', at:[484,231]}, backInside:{scene:'morning', at:[65,228]}
};

function heldItems(flags) {
  return ['bell','brooch','coin','candle','hasPail'].filter(item => flags.has(item));
}

function encounterChoices(scene, id, line, flags, history = []) {
  // After the keeper answers about the bench, carry on with the job or meal.
  const topic = ['benchPromised','benchGranted'].includes(line) ? lodgingEncounter(scene,id,flags) : line;
  const choices = {...lodgingDialogue[topic][1]};
  if (id === 'keeper' && flags.has('offeredBoard')) {
    delete choices.justSleep;
    delete choices.emptyPurse;
    if (!flags.has('askedToStay') && ['broth','styDirections','workDone','soupServed','emptyBowl'].includes(topic)) {
      choices.askToStay = {mark:'askedToStay',next:flags.has('pigsFed') ? 'benchGranted' : 'benchPromised'};
    }
    if (hasBed(flags) && (topic === 'workDone' || line === 'benchGranted')) choices.goToBed = {approach:'bed'};
  }
  if (id === 'things' && line === 'inBag') {
    if (flags.has('bell')) choices.ringBell = {next:'ringAlone'};
    if (flags.has('coin') && scene === 'landing') choices.offerFare = {approach:'ferryman'};
  }
  if (flags.has('bell')) {
    if (line === 'morningRaven' || line === 'morningTrough') choices.ringBell = {next:'ringAlone'};
    if (line === 'ringAlone' && scene === 'yard') {
      choices.listenBird = {next:flags.has('returnedBrooch') ? 'birdThanks' : 'birdSpeaks'};
      if (id === 'things') choices.listenBird.deliverTo = 'raven';
    }
    if (line === 'ringAlone' && scene === 'pigstyDay') {
      choices.listenPig = {next:'pigSpeaks'};
      if (id === 'things') choices.listenPig.deliverTo = 'trough';
    }
  }
  if (scene === 'loftDay' && line === 'belowDay' && flags.has('brooch') && !flags.has('keptRing')) {
    choices.descend = {unmark:'candle',to:'ringDownstairs'};
  }
  if (scene === 'morning' && flags.has('brooch') &&
      (id === 'keeper' || ['ringDown','byTheFire'].includes(line) || (id === 'things' && line === 'inBag'))) {
    choices.giveBrooch = {unmark:'brooch',mark:'returnedBrooch',next:'ringReturned'};
    if (id !== 'keeper') choices.giveBrooch.deliverTo = 'keeper';
    if (!flags.has('candle') && !flags.has('keptRing')) {
      choices.keepRing = {mark:'keptRing',to:'keepOnStep',deliverTo:'exit'};
    }
  }
  if (scene === 'landing' && flags.has('brooch') && (line === 'ferryPrice' || line === 'inBag')) {
    choices.showRing = {next:'ringOffer'};
    if (id === 'things') choices.showRing.deliverTo = 'ferryman';
  }
  if (scene === 'morning' && id === 'keeper' && flags.has('heardClue') &&
      !flags.has('loftPermission') && !flags.has('returnedBrooch') &&
      ['morningCoffee','afterBreakfast','breakfastCleared','breadPlate'].includes(line)) {
    choices.askKeeperPin = {topic:true,next:'pinLost'};
  }
  if (id === 'ferryman' && line === 'boatWaiting' && flags.has('paidByCoin') &&
      history.some(entry => entry.line === 'farePaid') && !history.some(entry => entry.action === 'tellCandle')) {
    choices.tellFinder = lodgingDialogue.farePaid[1].tellFinder;
  }
  // An answered question can still lead to an unasked follow-up after the player returns.
  for (const [action, effect] of Object.entries(choices)) {
    if (effect.topic && history.some(entry => entry.line === effect.next)) {
      delete choices[action];
      Object.assign(choices, encounterChoices(scene, id, effect.next, flags, history));
    }
  }
  return choices;
}
