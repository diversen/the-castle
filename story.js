// Original folk tale. Scenes and choices use the same IDs in every language.
const lodgingObjects = {
  traveller: { bounds:({x,y}) => [Math.round(x)-16, Math.round(y)-80, 32, 80] },
  innDoor: { bounds:[463,101,66,114], stand:[491,230] },
  sign: { bounds:[398,121,45,40], stand:[420,228] },
  raven: { bounds:[144,5,37,27] },
  gallows: { bounds:[125,24,89,106] },
  keeper: { bounds:[300,120,44,83], stand:[292,223] },
  bed: { bounds:[506,179,110,49], stand:[523,234] },
  exit: { bounds:[5,96,48,109], stand:[41,222] },
  hearth: { bounds:[182,94,61,103], stand:[221,220] },
  table: { bounds:[299,148,114,58], stand:[351,222] }
};

const lodgingStarts = {
  arrival: ['dusk', [338,247], []],
  parlour: ['evening', [67,228], []],
  dream: ['dream', [512,231], ['bargain']],
  breakfast: ['morning', [507,231], ['bargain','letter']],
  opened: ['morning', [507,231], ['bargain','letter','brokenSeal']],
  yard: ['yard', [480,232], ['bargain','letter']]
};

function lodgingSubjects(scene) {
  if (scene === 'dusk' || scene === 'yard') return ['traveller','innDoor','sign','raven','gallows'];
  if (scene === 'dream') return ['traveller','bed','exit','hearth','table'];
  return ['traveller','keeper','bed','exit'];
}

function lodgingEncounter(scene, id, flags) {
  switch (id) {
    case 'traveller':
      if (scene === 'dusk') return 'soreFeet';
      if (scene === 'evening') return flags.has('bargain') ? 'givenWord' : 'thawingHands';
      if (scene === 'dream') return flags.has('letter') ? 'coldFingers' : 'dreamBreath';
      if (scene === 'morning') return flags.has('brokenSeal') ? 'inkStroke' : 'warmCup';
      return 'morningAir';
    case 'innDoor': return scene === 'yard' ? 'dayDoor' : 'enterInn';
    case 'gallows': return 'hill';
    case 'sign': return 'paintedSign';
    case 'raven': return scene === 'yard' ? 'morningRaven' : 'perchedRaven';
    case 'keeper':
      if (scene === 'evening') return flags.has('bargain') ? 'paidBed' : 'offer';
      return flags.has('brokenSeal') ? 'morningQuestion' : 'morningCoffee';
    case 'bed':
      if (scene === 'evening') return flags.has('bargain') ? 'firstSleep' : 'noBed';
      if (scene === 'dream') return flags.has('letter') ? 'bedWithLetter' : 'paperSound';
      return 'emptyBed';
    case 'exit':
      if (scene === 'dream') return 'dreamDoor';
      return scene === 'morning' ? 'openDoor' : 'eveningExit';
    case 'hearth': return flags.has('letter') ? 'bareCoals' : 'fireLetter';
    case 'table':
      if (!flags.has('letter')) return 'emptyPlace';
      return flags.has('brokenSeal') ? 'insideLetter' : 'herPlace';
  }
}

const lodgingDialogue = {
  soreFeet:['player',{thinkOfSupper:{next:'spoonOnHook'},traceRoad:{next:'lastFerry'}}],
  thawingHands:['player',{thinkOfSupper:{next:'spoonOnHook'},findAPlace:{next:'benchEnd'}}],
  givenWord:['player',{weighPromise:{next:'smallVoice'},thinkOfSleep:{next:'doorAtHome'}}],
  dreamBreath:['player',{listenBelow:{next:'sleepWater'},thinkOfSleep:{next:'doorAtHome'}}],
  coldFingers:['player',{feelFold:{next:'paperEdge'},listenBelow:{next:'sleepWater'}}],
  inkStroke:['player',{rememberWriting:{next:'slate'},lookAtCup:{next:'handleTurned'}}],
  warmCup:['player',{weighSilence:{next:'closedHands'},lookAtCup:{next:'handleTurned'}}],
  morningAir:['player',{traceRoad:{next:'lastFerry'},thinkOfReturning:{next:'homeLatch'}}],
  spoonOnHook:['player',{}], lastFerry:['player',{}], benchEnd:['player',{}],
  smallVoice:['player',{}], doorAtHome:['player',{}], sleepWater:['player',{}],
  paperEdge:['player',{}], slate:['player',{}], handleTurned:['player',{}],
  closedHands:['player',{}], homeLatch:['player',{}],
  enterInn:['narrator',{enter:{to:'inside'}}], dayDoor:['narrator',{enter:{to:'backInside'}}],
  hill:['narrator',{}], paintedSign:['narrator',{}],
  perchedRaven:['narrator',{listenAgain:{next:'ravenCallsAgain'}}],
  morningRaven:['narrator',{listenAgain:{next:'ravenCallsAgain'}}],
  ravenCallsAgain:['narrator',{}],
  offer:['keeper',{emptyPurse:{next:'terms'}}],
  terms:['keeper',{askRisk:{next:'risk'}}],
  risk:['keeper',{accept:{mark:'bargain',next:'paidBed'},decline:{next:'waitOffer'}}],
  waitOffer:['keeper',{reconsider:{next:'terms'}}], paidBed:['keeper',{}],
  noBed:['narrator',{}], firstSleep:['narrator',{sleep:{to:'dream'}}],
  eveningExit:['narrator',{stepOut:{to:'dusk'}}],
  paperSound:['narrator',{}], bedWithLetter:['narrator',{}],
  dreamDoor:['narrator',{turnLatch:{to:'loop'}}], sameRoom:['narrator',{}],
  fireLetter:['narrator',{takeLetter:{mark:'letter',next:'coldPaper'}}],
  coldPaper:['narrator',{}], bareCoals:['narrator',{}], emptyPlace:['narrator',{}],
  herPlace:['narrator',{deliverSealed:{to:'sealedMorning'},breakSeal:{mark:'brokenSeal',next:'insideLetter'}}],
  insideLetter:['letter',{deliverOpen:{to:'openMorning'}}],
  morningCoffee:['keeper',{}], morningQuestion:['keeper',{answerHand:{next:'herHand'}}], herHand:['keeper',{}],
  emptyBed:['narrator',{}], openDoor:['narrator',{stepOut:{to:'yard'}}]
};

const lodgingPassages = {
  inside:{scene:'evening', at:[65,228]}, dusk:{scene:'dusk', at:[483,231]},
  dream:{scene:'dream', at:[512,231], read:['bed','paperSound']},
  loop:{scene:'dream', at:[505,230], read:['bed','sameRoom']},
  sealedMorning:{scene:'morning', at:[507,231], read:['keeper','morningCoffee']},
  openMorning:{scene:'morning', at:[507,231], read:['keeper','morningQuestion']},
  yard:{scene:'yard', at:[484,231]}, backInside:{scene:'morning', at:[65,228]}
};
