// Original folk tale. Scenes and choices use the same IDs in every language.
const lodgingObjects = {
  traveller: { bounds:({x,y}) => [Math.round(x)-16, Math.round(y)-80, 32, 80] },
  innDoor: { bounds:[463,101,66,114], stand:[491,230] },
  sign: { bounds:[398,121,45,40], stand:[420,228] },
  raven: { bounds:[144,5,37,27] },
  boardGap: { bounds:[452,188,54,25], stand:[479,221] },
  ferryPath: { bounds:[250,142,146,89], stand:[280,224] },
  ferryman: { bounds:[295,125,54,83], stand:[354,218] },
  wayBack: { bounds:[449,220,175,53], stand:[492,248] },
  gallows: { bounds:[125,24,89,106] },
  roadSign: { bounds:[0,218,192,47], stand:[192,250], trailEnd:[-30,234], routes:{dusk:'eveningMarsh', yard:'marshRoad'} },
  innSignpost: { bounds:[458,217,182,40], stand:[458,232], trailEnd:[670,242], routes:{marshDusk:'eveningYard', marsh:'innYard'} },
  windbreak: { bounds:[140,118,112,80], stand:[252,226] },
  redCap: { bounds:[245,138,37,71], stand:[232,225] },
  keeper: { bounds:[401,104,35,49], stand:[388,225] },
  candle: { bounds:[376,129,25,34], stand:[366,220] },
  ladder: { bounds:[548,16,56,163], stand:[559,230] },
  styEntrance: { bounds:[278,131,47,70], stand:[300,222] },
  styDoor: { bounds:[64,83,65,128], stand:[111,226] },
  mashPail: { bounds:[151,173,29,39], stand:[182,224] },
  trough: { bounds:[365,141,157,64], stand:[389,224] },
  hatch: { bounds:[50,173,94,43], stand:[132,222] },
  foldedLinen: { bounds:[407,147,76,28], stand:[423,221] },
  bed: { bounds:[506,179,110,49], stand:[523,234] },
  exit: { bounds:[5,96,48,109], stand:[41,222] },
  hearth: { bounds:[182,94,61,103], stand:[221,220] },
  table: { bounds:[432,149,73,58], stand:[462,223] }
};

const lodgingStarts = {
  bellYard: ['yard', [420,240], ['metGuest','bedReady','bootsOn','bell']],
  landing: ['landing', [468,245], ['metGuest','bedReady','bootsOn','bell','returnedBrooch','coin']],
  arrival: ['dusk', [338,247], []],
  parlour: ['evening', [67,228], []],
  pigsty: ['pigsty', [112,226], ['metGuest','supper','agreedToFeedPigs']],
  loft: ['morning', [388,225], ['metGuest','bedReady','bootsOn','bell','heardClue']],
  dream: ['dream', [512,231], ['metGuest','bedReady']],
  breakfast: ['morning', [507,231], ['metGuest','bedReady']],
  yard: ['yard', [480,232], ['metGuest','bedReady','bootsOn']],
  roadHungry: ['marsh', [308,229], ['metGuest','bedReady','bootsOn']],
  roadFed: ['marsh', [308,229], ['metGuest','bedReady','bootsOn','ate']]
};

function deathEnding(scene) { return scene === 'lost'; }
function isEnding(scene) { return deathEnding(scene) || scene === 'cold' || scene === 'across' || scene === 'ferried'; }
function onMarsh(scene) { return scene === 'marsh' || scene === 'marshDusk'; }
function outdoorScene(scene) {
  return scene === 'dusk' || scene === 'yard' || onMarsh(scene) || scene === 'landing' || isEnding(scene);
}

function lodgingSubjects(scene, flags) {
  if (isEnding(scene)) return [];
  if (scene === 'landing') return ['traveller','ferryman','wayBack'];
  if (onMarsh(scene)) return ['traveller','windbreak','ferryPath','innSignpost'];
  if (scene === 'dusk' || scene === 'yard') {
    return ['traveller','innDoor','styEntrance','sign','raven','gallows','roadSign'];
  }
  if (scene === 'dream') return ['traveller','bed','exit','hearth','table'];
  if (scene === 'loftDay') return ['traveller','hatch','boardGap','foldedLinen'];
  if (scene === 'loft') return ['traveller','hatch','foldedLinen'];
  if (scene === 'pigstyDay') return ['traveller','trough','styDoor'];
  if (scene === 'pigsty') return flags.has('hasPail') || flags.has('pigsFed')
    ? ['traveller','trough','styDoor'] : ['traveller','mashPail','trough','styDoor'];
  if (scene === 'evening') {
    const people = flags.has('metGuest') || flags.has('quarrelUnsettled') ? ['traveller','redCap','keeper'] : ['traveller','redCap'];
    return [...people,'candle','ladder','bed','exit'];
  }
  return ['traveller','keeper','hearth','candle','ladder','bed','exit'];
}

function carryingCandle(scene, flags) {
  return ['loft','loftDay','evening','morning'].includes(scene) && flags.has('candle');
}

function hasBed(flags) {
  return flags.has('bedTalk') || flags.has('bedReady');
}

function marshCondition(flags) {
  if (flags.has('ate') || flags.has('breakfast')) return 'roadSteady';
  return flags.has('crust') ? 'roadCrust' : 'roadFaint';
}

function hungerThought(scene, flags) {
  if (onMarsh(scene) && marshCondition(flags) === 'roadFaint') return 'roadEmpty';
  const morning = scene === 'morning' || scene === 'yard' || scene === 'marsh' || scene === 'pigstyDay' || scene === 'loftDay' || scene === 'landing';
  if (flags.has('breakfast')) return flags.has('ate') ? 'twoMeals' : 'morningBread';
  if (flags.has('ate')) return morning ? 'restedOnBroth' : 'warmWithBroth';
  if (flags.has('crust')) return morning ? 'oneCrustSinceYesterday' : 'ryeStillOnTeeth';
  return morning ? 'nightWithoutFood' : 'emptySinceTheRoad';
}

function lodgingEncounter(scene, id, flags) {
  switch (id) {
    case 'traveller':
      if (onMarsh(scene)) return 'roadBreath';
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
    case 'boardGap': return flags.has('brooch') || flags.has('returnedBrooch') ? 'clearGap' : 'boardDust';
    case 'ferryPath': return scene === 'marsh' ? 'riverFork' : 'riverAtDusk';
    case 'ferryman': return flags.has('coin') ? 'ferryReady' : 'ferryPrice';
    case 'wayBack': return 'pathHome';
    case 'innDoor': return scene === 'yard' ? 'dayDoor' : 'enterInn';
    case 'gallows': return 'hill';
    case 'sign': return 'paintedSign';
    case 'windbreak':
      if (scene === 'marshDusk') return marshCondition(flags) === 'roadFaint' ? 'failingLight' : 'eveningStakes';
      return marshCondition(flags);
    case 'raven': return scene === 'yard' ? 'morningRaven' : 'perchedRaven';
    case 'redCap':
      if (flags.has('quarrelUnsettled')) return 'guestTurnsAway';
      if (flags.has('metGuest')) return flags.has('keptNamePrivate') ? 'guestKeepsWatch' : 'guestNods';
      if (flags.has('accusedGuest')) return 'guestWarning';
      if (flags.has('keptNamePrivate')) return 'guestRespectsPrivacy';
      return flags.has('greetedGuest') ? 'guestGreeting' : 'guestByFire';
    case 'keeper':
      if (scene === 'morning') {
        if (flags.has('returnedBrooch') && !flags.has('coin')) return 'pinReward';
        if (flags.has('breakfast')) return 'breakfastCleared';
        if (flags.has('slicedBread')) return 'breadPlate';
        return 'morningCoffee';
      }
      if (flags.has('quarrelUnsettled')) return 'keeperSilence';
      if (flags.has('bedReady')) return 'paidBed';
      if (flags.has('ate')) return hasBed(flags) ? 'supperFinished' : 'emptyBowl';
      if (flags.has('served')) return 'soupServed';
      if (flags.has('pigsFed')) return 'workDone';
      if (flags.has('agreedToFeedPigs')) return 'styDirections';
      if (flags.has('supper')) return 'broth';
      return flags.has('bedTalk') ? 'potOnHearth' : 'offer';
    case 'candle':
      if (carryingCandle(scene,flags)) return 'bareSocket';
      return 'borrowLight';
    case 'ladder':
      if (scene !== 'morning' || !flags.has('loftPermission')) return 'privateLoft';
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
      if (scene === 'evening' && flags.has('quarrelUnsettled')) return 'unofferedBed';
      if (scene === 'evening') return hasBed(flags) ? 'firstSleep' : 'noBed';
      if (scene === 'dream') return flags.has('triedBell') ? 'bedAfterChime' : 'hearthChime';
      return 'emptyBed';
    case 'exit':
      if (carryingCandle(scene,flags)) return 'draught';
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
const guestNeeds = {
  hungryTraveller:{mark:'metGuest',next:'guestBroth'},
  needRest:{mark:'metGuest',next:'guestBed'}
};
const withdrawAccusation = {mark:'metGuest',unmark:'quarrelUnsettled',next:'guestRelents'};
const goToKeeper = {approach:'keeper'};
const backToInn = {approach:'innSignpost'};
const lodgingDialogue = {
  emptyPocket:['narrator',{}], inBag:['narrator',{}],
  ashHandle:['narrator',{searchAsh:{mark:'bell',next:'pocketBell'}}],
  pocketBell:['narrator',{}], sweptAsh:['narrator',{}], ringAlone:['narrator',{}],
  pigSpeaks:['pig',{askPig:{next:'pigAnswers'}}], pigAnswers:['pig',{}],
  birdSpeaks:['bird',{askBird:{mark:'heardClue',next:'birdClue'}}],
  birdClue:['bird',{}], birdThanks:['bird',{}],
  pinLost:['keeper',{askToLook:{mark:'loftPermission',next:'loftWelcome'}}],
  loftWelcome:['keeper',{}], privateLoft:['player',{}],
  dayRungs:['narrator',{climb:{to:'upstairsDay'}}], belowDay:['narrator',{descend:{to:'downstairsDay'}}],
  dayLoftThought:['player',{}],
  boardDust:['narrator',{lookInGap:{next:'pinGlimmer'}}],
  pinGlimmer:['narrator',{takeBrooch:{mark:'brooch',next:'pinPocket'}}],
  clearGap:['narrator',{}], pinPocket:['narrator',{}],
  pinReward:['narrator',{takeCoin:{mark:'coin',next:'farePocket'}}], farePocket:['narrator',{}],
  riverAtDusk:['narrator',{}],
  riverFork:['narrator',{visitFerry:{to:'downToFerry'}}],
  ferryReady:['boatman',{payFare:{unmark:'coin',to:'ferryCrossing'}}],
  ferryPrice:['boatman',{}], pathHome:['narrator',{returnFromFerry:{to:'backToFork'}}],
  guestByFire:['redCap',{greetGuest:{mark:'greetedGuest',next:'guestGreeting'}}],
  guestGreeting:['redCap',{...guestNeeds,keepPrivate:{mark:'keptNamePrivate',next:'guestRespectsPrivacy'}}],
  guestRespectsPrivacy:['redCap',{
    askOnlyForFood:{mark:'metGuest',next:'guestGuardsBread'},
    askOnlyForBed:{mark:'metGuest',next:'guestYieldsPassage'},
    accuseGuest:{mark:'accusedGuest',next:'guestWarning'}
  }],
  guestWarning:['redCap',{
    takeItBack:withdrawAccusation,
    standByWords:{mark:'quarrelUnsettled',next:'guestTurnsAway'}
  }],
  guestTurnsAway:['narrator',{goToKeeper,takeItBack:withdrawAccusation}],
  unofferedBed:['player',{}],
  keeperSilence:['narrator',{askFood:{next:'unansweredSupper'},askBed:{next:'unansweredBed'}}],
  unansweredSupper:['narrator',{askBed:{next:'unansweredBed'},returnToGuest:{approach:'redCap'}}],
  unansweredBed:['narrator',{askFood:{next:'unansweredSupper'},returnToGuest:{approach:'redCap'}}],
  guestRelents:['redCap',{goToKeeper}],
  guestGuardsBread:['redCap',{goToKeeper}], guestYieldsPassage:['redCap',{goToKeeper}],
  guestKeepsWatch:['narrator',{goToKeeper}],
  guestBroth:['redCap',{goToKeeper}], guestBed:['redCap',{goToKeeper}],
  guestNods:['narrator',{goToKeeper}],
  failingLight:['player',{turnBackForFood:backToInn}],
  eveningStakes:['player',{followTracksBack:backToInn}],
  roadBreath:['player',{}],
  roadSteady:['narrator',{takeCover:{next:'underRoof'}}],
  roadCrust:['player',{takeCover:{next:'underRoof'}}],
  roadFaint:['player',{takeCover:{next:'underRoof'},turnBackForFood:backToInn}],
  underRoof:['narrator',{returnBySledge:{to:'innYard'}}],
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
  offer:['keeper',{askFood:{mark:'supper',next:'broth'},askBed:{mark:'bedTalk',next:'bedAndSupper'}}],
  bedAndSupper:['keeper',{goToBed:{approach:'bed'},askFood:{mark:'supper',next:'broth'}}],
  broth:['keeper',{agreeToFeedPigs:{mark:'agreedToFeedPigs',next:'styDirections'},justSleep:{mark:'bedReady',next:'bedPrice'}}],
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
  backToFork:{scene:'marsh',at:[282,225]}, downToFerry:{scene:'landing',at:[468,245]}, ferryCrossing:{scene:'ferried',at:[78,230]},
  eveningMarsh:{scene:'marshDusk',at:[496,229]}, eveningYard:{scene:'dusk',at:[98,231]},
  marshRoad:{scene:'marsh',at:[496,229]}, innYard:{scene:'yard',at:[98,231]},
  snowByMorning:{scene:'lost',at:[462,219]},
  intoSty:{scene:'pigsty',at:[111,226]}, outOfSty:{scene:'dusk',at:[300,222]},
  intoStyDay:{scene:'pigstyDay',at:[111,226]}, outOfStyDay:{scene:'yard',at:[300,222]},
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

function encounterChoices(scene, id, line, flags) {
  const choices = {...lodgingDialogue[line][1]};
  if (id === 'things' && line === 'inBag') {
    if (flags.has('bell')) {
      let reply = 'ringAlone';
      if (scene === 'yard') reply = flags.has('returnedBrooch') ? 'birdThanks' : 'birdSpeaks';
      if (scene === 'pigstyDay' || scene === 'pigsty') reply = 'pigSpeaks';
      choices.ringBell = {next:reply};
    }
    if (flags.has('coin') && scene === 'landing') choices.offerFare = {approach:'ferryman'};
  }
  if (scene === 'morning' && flags.has('brooch') && (id === 'keeper' || (id === 'things' && line === 'inBag'))) {
    choices.giveBrooch = {unmark:'brooch', mark:'returnedBrooch', next:'pinReward'};
    if (id === 'things') choices.giveBrooch.deliverTo = 'keeper';
  }
  if (scene === 'marsh' && id === 'windbreak' && ['roadSteady','roadCrust','roadFaint'].includes(line)) {
    choices.lookForFerry = {approach:'ferryPath'};
  }
  if (scene === 'morning' && id === 'keeper' && flags.has('heardClue') &&
      !flags.has('loftPermission') && !flags.has('returnedBrooch') &&
      ['morningCoffee','afterBreakfast','breakfastCleared','breadPlate'].includes(line)) {
    choices.askKeeperPin = {next:'pinLost'};
  }
  return choices;
}
