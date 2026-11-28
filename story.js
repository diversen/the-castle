// Original folk tale. Scenes and choices use the same IDs in every language.
const lodgingObjects = {
  traveller: { bounds:({x,y}) => [Math.round(x)-16, Math.round(y)-80, 32, 80] },
  innDoor: { bounds:[463,101,66,114], stand:[491,230] },
  sign: { bounds:[398,121,45,40], stand:[420,228] },
  raven: { bounds:[144,5,37,27] },
  gallows: { bounds:[125,24,89,106] },
  roadSign: { bounds:[30,154,65,57], stand:[96,228] },
  innSignpost: { bounds:[548,154,65,57], stand:[535,228] },
  windbreak: { bounds:[140,118,112,80], stand:[252,226] },
  keeper: { bounds:[300,120,44,83], stand:[273,223] },
  candle: { bounds:[376,129,25,34], stand:[366,220] },
  ladder: { bounds:[548,16,56,163], stand:[559,230] },
  hatch: { bounds:[50,173,94,43], stand:[132,222] },
  breadCloth: { bounds:[407,147,76,28], stand:[423,221] },
  bed: { bounds:[506,179,110,49], stand:[523,234] },
  exit: { bounds:[5,96,48,109], stand:[41,222] },
  hearth: { bounds:[182,94,61,103], stand:[221,220] },
  table: { bounds:[299,148,114,58], stand:[351,222] }
};

const lodgingStarts = {
  arrival: ['dusk', [338,247], []],
  parlour: ['evening', [67,228], []],
  loft: ['loft', [131,226], ['supper','candle']],
  dream: ['dream', [512,231], ['bargain']],
  breakfast: ['morning', [507,231], ['bargain','letter']],
  opened: ['morning', [507,231], ['bargain','letter','brokenSeal']],
  yard: ['yard', [480,232], ['bargain','letter','bootsOn']],
  roadHungry: ['marsh', [308,229], ['bargain','letter','bootsOn']],
  roadFed: ['marsh', [308,229], ['bargain','letter','bootsOn','ate']]
};

function roadEnding(scene) { return scene === 'lost' || scene === 'across'; }
function onMarsh(scene) { return scene === 'marsh' || scene === 'marshDusk'; }
function outdoorScene(scene) {
  return scene === 'dusk' || scene === 'yard' || onMarsh(scene) || roadEnding(scene);
}

function lodgingSubjects(scene) {
  if (roadEnding(scene)) return [];
  if (onMarsh(scene)) return ['traveller','windbreak','innSignpost'];
  if (scene === 'dusk' || scene === 'yard') {
    return ['traveller','innDoor','sign','raven','gallows','roadSign'];
  }
  if (scene === 'dream') return ['traveller','bed','exit','hearth','table'];
  if (scene === 'loft') return ['traveller','hatch','breadCloth'];
  if (scene === 'evening') return ['traveller','keeper','candle','ladder','bed','exit'];
  return ['traveller','keeper','bed','exit'];
}

function carryingCandle(scene, flags) {
  return (scene === 'loft' || scene === 'evening') && flags.has('candle') && !flags.has('served') && !flags.has('bedTalk');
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
      if (scene === 'loft') return flags.has('crust') ? 'loftCrumbs' : 'loftThought';
      if (scene === 'dusk') return 'soreFeet';
      if (scene === 'evening') return flags.has('bargain') ? 'givenWord' : 'thawingHands';
      if (scene === 'dream') return flags.has('letter') ? 'coldFingers' : 'dreamBreath';
      if (scene === 'morning') return flags.has('brokenSeal') ? 'inkStroke' : 'warmCup';
      return 'morningAir';
    case 'innDoor': return scene === 'yard' ? 'dayDoor' : 'enterInn';
    case 'gallows': return 'hill';
    case 'sign': return 'paintedSign';
    case 'roadSign': return scene === 'dusk' ? 'lastWindow' : 'beyondInn';
    case 'innSignpost': return scene === 'marshDusk' ? 'windowBehind' : 'innBehind';
    case 'windbreak':
      if (scene === 'marshDusk') return marshCondition(flags) === 'roadFaint' ? 'failingLight' : 'eveningStakes';
      return marshCondition(flags);
    case 'raven': return scene === 'yard' ? 'morningRaven' : 'perchedRaven';
    case 'keeper':
      if (scene === 'morning') {
        if (flags.has('breakfast')) return 'breakfastCleared';
        if (flags.has('deniedReading')) return 'quietTable';
        if (flags.has('admittedReading')) return 'herHand';
        return flags.has('brokenSeal') ? 'morningQuestion' : 'morningCoffee';
      }
      if (flags.has('bargain')) return 'paidBed';
      if (flags.has('considering')) return 'waitOffer';
      if (flags.has('ate')) return 'emptyBowl';
      if (flags.has('served')) return 'soupServed';
      if (flags.has('bedTalk')) return 'bedPrice';
      if (flags.has('bread')) return flags.has('crust') ? 'tornLoaf' : 'loafReturned';
      if (carryingCandle(scene,flags)) return 'shelfDirections';
      return flags.has('supper') ? 'broth' : 'offer';
    case 'candle':
      if (carryingCandle(scene,flags)) return 'bareSocket';
      return flags.has('supper') && !flags.has('served') && !flags.has('bedTalk') ? 'borrowLight' : 'tableLight';
    case 'ladder':
      if (carryingCandle(scene,flags)) return 'litRungs';
      return 'darkRungs';
    case 'breadCloth':
      if (flags.has('crust')) return 'crumbsOnLinen';
      return flags.has('bread') ? 'bareShelf' : 'wrappedLoaf';
    case 'hatch': return 'belowStairs';
    case 'bed':
      if (scene === 'evening') return flags.has('bargain') ? 'firstSleep' : 'noBed';
      if (scene === 'dream') return flags.has('letter') ? 'bedWithLetter' : 'paperSound';
      return 'emptyBed';
    case 'exit':
      if (carryingCandle(scene,flags)) return 'draught';
      if (scene === 'dream') return 'dreamDoor';
      if (scene === 'morning' && !flags.has('bootsOn')) {
        if (flags.has('ate') || flags.has('breakfast')) return 'steadyBoots';
        return flags.has('crust') ? 'slowBoots' : 'heavyBoots';
      }
      return scene === 'morning' ? 'openDoor' : 'eveningExit';
    case 'hearth': return flags.has('letter') ? 'bareCoals' : 'fireLetter';
    case 'table':
      if (!flags.has('letter')) return 'emptyPlace';
      return flags.has('brokenSeal') ? 'insideLetter' : 'herPlace';
  }
}

const lodgingDialogue = {
  lastWindow:['narrator',{followMarsh:{to:'eveningMarsh'}}], windowBehind:['narrator',{retrace:{to:'eveningYard'}}],
  failingLight:['player',{retrace:{to:'eveningYard'},riskCrossing:{to:'lostRoad'}}],
  eveningStakes:['player',{retrace:{to:'eveningYard'},walkOn:{to:'farBank'}}],
  roadBreath:['player',{}], roadEmpty:['player',{}],
  beyondInn:['narrator',{followMarsh:{to:'marshRoad'}}], innBehind:['narrator',{retrace:{to:'innYard'}}],
  roadSteady:['narrator',{walkOn:{to:'farBank'},takeCover:{next:'underRoof'}}],
  roadCrust:['player',{walkOn:{to:'farBank'},takeCover:{next:'underRoof'}}],
  roadFaint:['player',{takeCover:{next:'underRoof'},riskCrossing:{to:'lostRoad'}}],
  underRoof:['narrator',{returnBySledge:{to:'innYard'}}],
  soreFeet:['player',{thinkOfSupper:{next:'spoonOnHook'},traceRoad:{next:'lastFerry'}}],
  thawingHands:['player',{offerWork:{next:'woodAsh'},findAPlace:{next:'benchEnd'}}],
  givenWord:['player',{weighPromise:{next:'smallVoice'},thinkOfSleep:{next:'doorAtHome'}}],
  dreamBreath:['player',{listenBelow:{next:'sleepWater'},holdStill:{next:'quiltBreath'}}],
  coldFingers:['player',{feelFold:{next:'paperEdge'},listenBelow:{next:'sleepWater'}}],
  inkStroke:['player',{rememberWriting:{next:'slate'},lookAtCup:{next:'handleTurned'}}],
  warmCup:['player',{weighSilence:{next:'closedHands'},lookAtCup:{next:'handleTurned'}}],
  morningAir:['player',{lookAtTracks:{next:'unevenTracks'},thinkOfReturning:{next:'homeLatch'}}],
  spoonOnHook:['player',{}], lastFerry:['player',{}], benchEnd:['player',{}],
  woodAsh:['player',{}], quiltBreath:['player',{}], unevenTracks:['player',{}],
  smallVoice:['player',{}], doorAtHome:['player',{}], sleepWater:['player',{}],
  paperEdge:['player',{}], slate:['player',{}], handleTurned:['player',{}],
  closedHands:['player',{}], homeLatch:['player',{}],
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
  loafReturned:['keeper',{giveBread:{mark:'served',next:'soupServed'}}],
  soupServed:['narrator',{eat:{mark:'ate',next:'emptyBowl'}}],
  emptyBowl:['narrator',{emptyPurse:{next:'freeBroth'}}],
  freeBroth:['keeper',{askPrice:{next:'terms'}}],
  terms:['keeper',{askRisk:{next:'risk'}}],
  risk:['keeper',{accept:{mark:'bargain',next:'paidBed'},decline:{mark:'considering',next:'waitOffer'}}],
  waitOffer:['keeper',{reconsider:{next:'terms'}}], paidBed:['keeper',{}],
  noBed:['narrator',{}], firstSleep:['narrator',{sleep:{to:'dream'}}],
  eveningExit:['narrator',{stepOut:{to:'dusk'}}],
  paperSound:['narrator',{}], bedWithLetter:['narrator',{}],
  dreamDoor:['narrator',{turnLatch:{to:'loop'}}], sameRoom:['narrator',{}],
  fireLetter:['narrator',{takeLetter:{mark:'letter',next:'coldPaper'}}],
  coldPaper:['narrator',{}], bareCoals:['narrator',{}], emptyPlace:['narrator',{}],
  herPlace:['narrator',{deliverSealed:{to:'sealedMorning'},breakSeal:{mark:'brokenSeal',next:'insideLetter'}}],
  insideLetter:['letter',{deliverOpen:{to:'openMorning'}}],
  morningCoffee:['keeper',{eatBreakfast:{mark:'breakfast',next:'afterBreakfast'}}],
  morningQuestion:['keeper',{answerHand:{mark:'admittedReading',next:'herHand'},denyReading:{mark:'deniedReading',next:'knifePutAway'}}],
  herHand:['keeper',{eatBreakfast:{mark:'breakfast',next:'afterBreakfast'}}],
  knifePutAway:['keeper',{}], afterBreakfast:['narrator',{}],
  breakfastCleared:['keeper',{}], quietTable:['narrator',{}],
  steadyBoots:['narrator',{stepOut:{mark:'bootsOn',to:'yard'}}],
  slowBoots:['narrator',{stepOut:{mark:'bootsOn',to:'yard'}}],
  heavyBoots:['narrator',{stepOut:{mark:'bootsOn',to:'yard'}}],
  twoMeals:['player',{}], morningBread:['player',{}], restedOnBroth:['player',{}], warmWithBroth:['player',{}],
  oneCrustSinceYesterday:['player',{}], ryeStillOnTeeth:['player',{}], nightWithoutFood:['player',{}], emptySinceTheRoad:['player',{}],
  emptyBed:['narrator',{}], openDoor:['narrator',{stepOut:{to:'yard'}}]
};

const lodgingPassages = {
  eveningMarsh:{scene:'marshDusk',at:[496,229]}, eveningYard:{scene:'dusk',at:[98,231]},
  marshRoad:{scene:'marsh',at:[496,229]}, innYard:{scene:'yard',at:[98,231]},
  lostRoad:{scene:'lost',at:[78,230]}, farBank:{scene:'across',at:[78,230]},
  upstairs:{scene:'loft', at:[132,226]}, downstairs:{scene:'evening', at:[558,228]},
  inside:{scene:'evening', at:[65,228]}, dusk:{scene:'dusk', at:[483,231]},
  dream:{scene:'dream', at:[512,231], read:['bed','paperSound']},
  loop:{scene:'dream', at:[505,230], read:['bed','sameRoom']},
  sealedMorning:{scene:'morning', at:[507,231], read:['keeper','morningCoffee']},
  openMorning:{scene:'morning', at:[507,231], read:['keeper','morningQuestion']},
  yard:{scene:'yard', at:[484,231]}, backInside:{scene:'morning', at:[65,228]}
};
