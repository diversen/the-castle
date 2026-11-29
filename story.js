// Original folk tale. Scenes and choices use the same IDs in every language.
const lodgingObjects = {
  traveller: { bounds:({x,y}) => [Math.round(x)-16, Math.round(y)-80, 32, 80] },
  innDoor: { bounds:[463,101,66,114], stand:[491,230] },
  sign: { bounds:[398,121,45,40], stand:[420,228] },
  raven: { bounds:[144,5,37,27] },
  gallows: { bounds:[125,24,89,106] },
  roadSign: { bounds:[0,218,192,47], stand:[192,250], trailEnd:[-30,234], routes:{dusk:'eveningMarsh', yard:'marshRoad'} },
  innSignpost: { bounds:[458,217,182,40], stand:[458,232], trailEnd:[670,242], routes:{marshDusk:'eveningYard', marsh:'innYard'} },
  windbreak: { bounds:[140,118,112,80], stand:[252,226] },
  redCap: { bounds:[245,138,37,71], stand:[232,225] },
  keeper: { bounds:[401,104,35,49], stand:[388,225] },
  candle: { bounds:[376,129,25,34], stand:[366,220] },
  ladder: { bounds:[548,16,56,163], stand:[559,230] },
  styDoor: { bounds:[64,83,65,128], stand:[111,226] },
  mashPail: { bounds:[151,173,29,39], stand:[182,224] },
  trough: { bounds:[365,141,157,64], stand:[389,224] },
  hatch: { bounds:[50,173,94,43], stand:[132,222] },
  breadCloth: { bounds:[407,147,76,28], stand:[423,221] },
  bed: { bounds:[506,179,110,49], stand:[523,234] },
  exit: { bounds:[5,96,48,109], stand:[41,222] },
  hearth: { bounds:[182,94,61,103], stand:[221,220] },
  table: { bounds:[432,149,73,58], stand:[462,223] }
};

const lodgingStarts = {
  arrival: ['dusk', [338,247], []],
  parlour: ['evening', [67,228], []],
  pigsty: ['pigsty', [112,226], ['metGuest','supper','bread','loafHanded']],
  loft: ['loft', [131,226], ['metGuest','supper','candle']],
  dream: ['dream', [512,231], ['metGuest','bedReady']],
  breakfast: ['morning', [507,231], ['metGuest','bedReady']],
  opened: ['morning', [507,231], ['metGuest','bedReady','readLetter']],
  yard: ['yard', [480,232], ['metGuest','bedReady','bootsOn']],
  roadHungry: ['marsh', [308,229], ['metGuest','bedReady','bootsOn']],
  roadFed: ['marsh', [308,229], ['metGuest','bedReady','bootsOn','ate']]
};

function deathEnding(scene) { return scene === 'lost' || scene === 'innDeath'; }
function isEnding(scene) { return deathEnding(scene) || scene === 'cold' || scene === 'across'; }
function onMarsh(scene) { return scene === 'marsh' || scene === 'marshDusk'; }
function outdoorScene(scene) {
  return scene === 'dusk' || scene === 'yard' || onMarsh(scene) || scene === 'cold' || scene === 'lost' || scene === 'across';
}

function lodgingSubjects(scene, flags) {
  if (isEnding(scene)) return [];
  if (onMarsh(scene)) return ['traveller','windbreak','innSignpost'];
  if (scene === 'dusk' || scene === 'yard') {
    return ['traveller','innDoor','sign','raven','gallows','roadSign'];
  }
  if (scene === 'dream') return ['traveller','bed','exit','hearth','table'];
  if (scene === 'loft') return ['traveller','hatch','breadCloth'];
  if (scene === 'pigsty') return flags.has('hasPail') || flags.has('pigsFed')
    ? ['traveller','trough','styDoor'] : ['traveller','mashPail','trough','styDoor'];
  if (scene === 'evening') {
    const people = flags.has('metGuest') ? ['traveller','redCap','keeper'] : ['traveller','redCap'];
    return [...people,'candle','ladder','bed','exit'];
  }
  return ['traveller','keeper','bed','exit'];
}

function carryingCandle(scene, flags) {
  return (scene === 'loft' || scene === 'evening') && flags.has('candle') && !flags.has('loafHanded') && !flags.has('served') && !flags.has('bedTalk');
}

function marshCondition(flags) {
  if (flags.has('ate') || flags.has('breakfast')) return 'roadSteady';
  return flags.has('crust') ? 'roadCrust' : 'roadFaint';
}

function hungerThought(scene, flags) {
  if (onMarsh(scene) && marshCondition(flags) === 'roadFaint') return 'roadEmpty';
  const morning = scene === 'morning' || scene === 'yard' || scene === 'marsh';
  if (flags.has('breakfast')) return flags.has('ate') ? 'twoMeals' : 'morningBread';
  if (flags.has('ate')) return morning ? 'restedOnBroth' : 'warmWithBroth';
  if (flags.has('crust')) return morning ? 'oneCrustSinceYesterday' : 'ryeStillOnTeeth';
  return morning ? 'nightWithoutFood' : 'emptySinceTheRoad';
}

function lodgingEncounter(scene, id, flags) {
  switch (id) {
    case 'traveller':
      if (onMarsh(scene)) return 'roadBreath';
      if (scene === 'pigsty') return flags.has('pigsFed') ? 'styAtPeace' : 'styBreath';
      if (scene === 'loft') return flags.has('crust') ? 'loftCrumbs' : 'loftThought';
      if (scene === 'dusk') return 'soreFeet';
      if (scene === 'evening') return flags.has('bedReady') ? 'givenWord' : 'thawingHands';
      if (scene === 'dream') return flags.has('letter') ? 'coldFingers' : 'dreamBreath';
      if (scene === 'morning') return flags.has('readLetter') ? 'ferryBell' : 'warmCup';
      return 'morningAir';
    case 'innDoor': return scene === 'yard' ? 'dayDoor' : 'enterInn';
    case 'gallows': return 'hill';
    case 'sign': return 'paintedSign';
    case 'windbreak':
      if (scene === 'marshDusk') return marshCondition(flags) === 'roadFaint' ? 'failingLight' : 'eveningStakes';
      return marshCondition(flags);
    case 'raven': return scene === 'yard' ? 'morningRaven' : 'perchedRaven';
    case 'redCap':
      if (flags.has('metGuest')) return flags.has('keptNamePrivate') ? 'guestKeepsWatch' : 'guestNods';
      if (flags.has('accusedGuest')) return 'guestWarning';
      if (flags.has('keptNamePrivate')) return 'guestRespectsPrivacy';
      return flags.has('greetedGuest') ? 'guestGreeting' : 'guestByFire';
    case 'keeper':
      if (scene === 'morning') {
        if (flags.has('breakfast')) return 'breakfastCleared';
        if (flags.has('slicedBread')) return flags.has('readLetter') ? 'knifeTip' : 'breadPlate';
        return 'morningCoffee';
      }
      if (flags.has('bedReady')) return 'paidBed';
      if (flags.has('ate')) return 'emptyBowl';
      if (flags.has('served')) return 'soupServed';
      if (flags.has('bedTalk')) return 'bedPrice';
      if (flags.has('pigsFed')) return 'workDone';
      if (flags.has('loafHanded')) return 'styDirections';
      if (flags.has('bread')) return flags.has('crust') ? 'tornLoaf' : 'loafReturned';
      if (carryingCandle(scene,flags)) return 'shelfDirections';
      return flags.has('supper') ? 'broth' : 'offer';
    case 'candle':
      if (carryingCandle(scene,flags)) return 'bareSocket';
      return flags.has('supper') && !flags.has('loafHanded') && !flags.has('served') && !flags.has('bedTalk') ? 'borrowLight' : 'tableLight';
    case 'ladder':
      if (carryingCandle(scene,flags)) return 'litRungs';
      return 'darkRungs';
    case 'breadCloth':
      if (flags.has('crust')) return 'crumbsOnLinen';
      return flags.has('bread') ? 'bareShelf' : 'wrappedLoaf';
    case 'styDoor': return 'returnFromSty';
    case 'mashPail': return 'bucketOfMash';
    case 'trough':
      if (flags.has('pigsFed')) return 'feedingPigs';
      return flags.has('hasPail') ? 'troughReady' : 'emptyTrough';
    case 'hatch': return 'belowStairs';
    case 'bed':
      if (scene === 'evening') return flags.has('bedReady') ? 'firstSleep' : 'noBed';
      if (scene === 'dream') return flags.has('letter') ? 'bedWithLetter' : 'paperSound';
      return 'emptyBed';
    case 'exit':
      if (carryingCandle(scene,flags)) return 'draught';
      if (scene === 'dream') return 'dreamDoor';
      if (scene === 'morning' && !flags.has('bootsOn')) {
        if (flags.has('ate') || flags.has('breakfast')) return 'steadyBoots';
        return flags.has('crust') ? 'slowBoots' : 'heavyBoots';
      }
      if (scene === 'evening' && flags.has('loafHanded') && !flags.has('bedTalk') && !flags.has('served')) return 'wayToSty';
      return scene === 'morning' ? 'openDoor' : 'eveningExit';
    case 'hearth': return flags.has('letter') ? 'bareCoals' : 'fireLetter';
    case 'table':
      if (!flags.has('letter')) return 'emptyPlace';
      return flags.has('readLetter') ? 'insideLetter' : 'tableFold';
  }
}

const wake = {to:'wake'};
const guestNeeds = {
  hungryTraveller:{mark:'metGuest',next:'guestBroth'},
  needRest:{mark:'metGuest',next:'guestBed'}
};
const goToKeeper = {approach:'keeper'};
const lodgingDialogue = {
  guestByFire:['redCap',{greetGuest:{mark:'greetedGuest',next:'guestGreeting'}}],
  guestGreeting:['redCap',{...guestNeeds,keepPrivate:{mark:'keptNamePrivate',next:'guestRespectsPrivacy'}}],
  guestRespectsPrivacy:['redCap',{
    askOnlyForFood:{mark:'metGuest',next:'guestGuardsBread'},
    askOnlyForBed:{mark:'metGuest',next:'guestYieldsPassage'},
    accuseGuest:{mark:'accusedGuest',next:'guestWarning'}
  }],
  guestWarning:['redCap',{
    takeItBack:{mark:'metGuest',next:'guestRelents'},
    faceGuest:{to:'fatalQuarrel'}
  }],
  guestRelents:['redCap',{goToKeeper}],
  guestGuardsBread:['redCap',{goToKeeper}], guestYieldsPassage:['redCap',{goToKeeper}],
  guestKeepsWatch:['narrator',{goToKeeper}],
  guestBroth:['redCap',{goToKeeper}], guestBed:['redCap',{goToKeeper}],
  guestNods:['narrator',{goToKeeper}],
  failingLight:['player',{riskCrossing:{to:'coldDeath'}}],
  eveningStakes:['player',{walkOn:{to:'farBank'}}],
  roadBreath:['player',{}],
  roadSteady:['narrator',{walkOn:{to:'farBank'},takeCover:{next:'underRoof'}}],
  roadCrust:['player',{walkOn:{to:'farBank'},takeCover:{next:'underRoof'}}],
  roadFaint:['player',{takeCover:{next:'underRoof'},riskCrossing:{to:'coldDeath'}}],
  underRoof:['narrator',{returnBySledge:{to:'innYard'}}],
  soreFeet:['player',{thinkOfSupper:{next:'spoonOnHook'},traceRoad:{next:'lastFerry'}}],
  thawingHands:['player',{offerWork:{next:'woodAsh'},findAPlace:{next:'benchEnd'}}],
  givenWord:['player',{weighPromise:{next:'smallVoice'},thinkOfSleep:{next:'doorAtHome'}}],
  dreamBreath:['player',{listenBelow:{next:'sleepWater'},holdStill:{next:'quiltBreath'}}],
  coldFingers:['player',{feelFold:{next:'paperEdge'},listenBelow:{next:'sleepWater'}}],
  ferryBell:['player',{rememberVoice:{next:'letterVoice'},lookAtCup:{next:'handleTurned'}}],
  warmCup:['player',{listenToRoom:{next:'morningBoards'},lookAtCup:{next:'handleTurned'}}],
  morningAir:['player',{lookAtTracks:{next:'unevenTracks'},thinkOfReturning:{next:'homeLatch'}}],
  spoonOnHook:['player',{}], lastFerry:['player',{}], benchEnd:['player',{}],
  woodAsh:['player',{}], quiltBreath:['player',{}], unevenTracks:['player',{}],
  smallVoice:['player',{}], doorAtHome:['player',{}], sleepWater:['player',{}],
  paperEdge:['player',{}], letterVoice:['player',{}], handleTurned:['player',{}],
  morningBoards:['player',{}], homeLatch:['player',{}],
  enterInn:['narrator',{enter:{to:'inside'}}], dayDoor:['narrator',{enter:{to:'backInside'}}],
  hill:['narrator',{}], paintedSign:['narrator',{}],
  perchedRaven:['narrator',{listenAgain:{next:'ravenCallsAgain'}}],
  morningRaven:['narrator',{listenAgain:{next:'ravenCallsAgain'}}],
  ravenCallsAgain:['narrator',{}],
  offer:['keeper',{askFood:{mark:'supper',next:'broth'},askBed:{next:'bedAndSupper'}}],
  bedAndSupper:['keeper',{askFood:{mark:'supper',next:'broth'},justSleep:{mark:'bedTalk',next:'bedPrice'}}],
  broth:['keeper',{fetchBread:{next:'shelfDirections'},justSleep:{mark:'bedTalk',next:'bedPrice'}}],
  shelfDirections:['keeper',{}],
  bedPrice:['keeper',{emptyPurse:{next:'terms'}}],
  darkRungs:['player',{}], litRungs:['narrator',{climb:{to:'upstairs'}}],
  tableLight:['narrator',{}], borrowLight:['narrator',{takeCandle:{mark:'candle',next:'inHand'}}],
  inHand:['narrator',{}], bareSocket:['narrator',{replaceCandle:{unmark:'candle',next:'borrowLight'}}],
  draught:['player',{}], loftThought:['player',{listenDown:{next:'spoonBelow'}}], spoonBelow:['player',{}],
  loftCrumbs:['player',{listenDown:{next:'spoonBelow'}}],
  wrappedLoaf:['narrator',{takeLoaf:{mark:'bread',next:'underArm'}}],
  underArm:['narrator',{eatCrust:{mark:'crust',next:'firstBite'}}],
  bareShelf:['narrator',{eatCrust:{mark:'crust',next:'firstBite'}}],
  firstBite:['narrator',{}], crumbsOnLinen:['narrator',{}],
  tornLoaf:['keeper',{giveBread:{mark:'bedTalk',next:'noBroth'}}],
  noBroth:['keeper',{askPrice:{next:'terms'}}],
  belowStairs:['narrator',{descend:{to:'downstairs'}}],
  loafReturned:['keeper',{giveBread:{mark:'loafHanded',unmark:'candle',next:'styDirections'}}],
  styDirections:['keeper',{goToYardDoor:{approach:'exit'},justSleep:{mark:'bedTalk',next:'bedPrice'}}],
  wayToSty:['narrator',{enterSty:{to:'intoSty'},stepOut:{to:'dusk'}}],
  bucketOfMash:['narrator',{liftPail:{mark:'hasPail',approach:'trough'}}],
  emptyTrough:['narrator',{findPail:{approach:'mashPail'}}],
  troughReady:['narrator',{pourMash:{mark:'pigsFed',next:'feedingPigs'}}],
  feedingPigs:['narrator',{goToStyDoor:{approach:'styDoor'}}],
  styBreath:['player',{}], styAtPeace:['player',{}],
  returnFromSty:['narrator',{returnToParlour:{unmark:'hasPail',to:'outOfSty'}}],
  workDone:['keeper',{takeSupper:{mark:'served',next:'soupServed'}}],
  soupServed:['narrator',{eat:{mark:'ate',next:'emptyBowl'}}],
  emptyBowl:['narrator',{emptyPurse:{next:'freeBroth'}}],
  freeBroth:['keeper',{askPrice:{next:'terms'}}],
  terms:['keeper',{accept:{mark:'bedReady',next:'paidBed'}}], paidBed:['keeper',{}],
  noBed:['narrator',{}], firstSleep:['narrator',{sleep:{to:'dream'}}],
  eveningExit:['narrator',{stepOut:{to:'dusk'}}],
  paperSound:['narrator',{followPaper:{approach:'hearth'},wake}], bedWithLetter:['narrator',{wake}],
  dreamDoor:['narrator',{turnLatch:{to:'loop'}}], sameRoom:['narrator',{}],
  fireLetter:['narrator',{takeLetter:{mark:'letter',next:'coldPaper'}}],
  coldPaper:['narrator',{carryToTable:{approach:'table'}}], bareCoals:['narrator',{}], emptyPlace:['narrator',{}],
  tableFold:['narrator',{readLetter:{mark:'readLetter',next:'insideLetter'},wake}],
  insideLetter:['letter',{readLastLine:{next:'lastLine'}}],
  lastLine:['letter',{wake}],
  morningCoffee:['keeper',{cutBread:{mark:'slicedBread'}}],
  knifeTip:['player',{eatBreakfast:{mark:'breakfast',next:'afterBreakfast'}}],
  breadPlate:['narrator',{eatBreakfast:{mark:'breakfast',next:'afterBreakfast'}}],
  afterBreakfast:['narrator',{}], breakfastCleared:['keeper',{}],
  steadyBoots:['narrator',{stepOut:{mark:'bootsOn',to:'yard'}}],
  slowBoots:['narrator',{stepOut:{mark:'bootsOn',to:'yard'}}],
  heavyBoots:['narrator',{stepOut:{mark:'bootsOn',to:'yard'}}],
  daybreak:['narrator',{}], emptyBed:['narrator',{}], openDoor:['narrator',{stepOut:{to:'yard'}}]
};

const lodgingPassages = {
  eveningMarsh:{scene:'marshDusk',at:[496,229]}, eveningYard:{scene:'dusk',at:[98,231]},
  marshRoad:{scene:'marsh',at:[496,229]}, innYard:{scene:'yard',at:[98,231]},
  fatalQuarrel:{scene:'innDeath',at:[232,225]},
  coldDeath:{scene:'cold',at:[462,219]}, snowByMorning:{scene:'lost',at:[462,219]},
  farBank:{scene:'across',at:[78,230]},
  intoSty:{scene:'pigsty',at:[111,226]}, outOfSty:{scene:'evening',at:[66,228]},
  upstairs:{scene:'loft', at:[132,226]}, downstairs:{scene:'evening', at:[558,228]},
  inside:{scene:'evening', at:[65,228]}, dusk:{scene:'dusk', at:[483,231]},
  dream:{scene:'dream', at:[512,231], read:['bed','paperSound']},
  loop:{scene:'dream', at:[505,230], read:['bed','sameRoom']},
  wake:{scene:'morning', at:[507,231], read:['bed','daybreak']},
  yard:{scene:'yard', at:[484,231]}, backInside:{scene:'morning', at:[65,228]}
};
