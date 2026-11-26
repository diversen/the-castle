globalThis.castleLocales ??= {};
globalThis.castleLocales.en = {
  lang: 'en',
  title: 'The Castle',
  sound: 'Ambient sound',
  sceneInfo: 'Scene narration',
  explore: 'People and places',
  back: 'Step back.',
  bedside: 'The space by the stove',
  bridgeReturn: 'The snow has already softened his tracks. Behind him, the inn window is still lit.',
  innReturn: 'Sunlight still lies across the floor. The innkeeper glances up from his work as K. comes in from the snow.',
  innMorning: 'K. stood up. The chairs were empty and the lamp was out. Across the room he could see the face in the portrait. Outside, boots passed along the village road.',
  // Franz Kafka, Das Schloß (1926), chapter I, opening paragraph. English rendering for this game.
  // https://de.wikisource.org/wiki/Das_Schlo%C3%9F/Das_erste_Kapitel
  excerpt: {
    text: 'It was late in the evening when K. arrived. The village lay deep in snow. Nothing could be seen of the castle hill. Mist and darkness surrounded it, and not even the faintest glimmer of light gave any hint of the great castle. For a long time K. stood on the wooden bridge that led from the country road into the village, looking up into what seemed to be emptiness.'
  },
  subjects: {
    towerWindow: 'The sunlit window', cartwheel: 'The broken cartwheel',
    villageRoad: 'To the village school', returnSign: 'Back to the bridge', teacher: 'The schoolteacher',
    schoolExit: 'To the village road', followRoad: 'Follow the road', lane: 'Into the snowy lane', window: 'The cottage window', host: 'The man in the doorway',
    portrait: 'The dark portrait', heater: 'The stove', beer: 'The beer mugs', lamp: 'The hanging lamp', stick: 'The knotted stick', loft: 'The loft ladder', hill: 'The castle hill', exit: 'Back to the bridge', door: 'The Bridge Inn', phone: 'Schwarzer at the telephone', bridge: 'The bridge', innkeeper: 'The innkeeper', sack: 'The straw sack', schwarzer: 'Schwarzer' },
  // Object descriptions paraphrase Das Schloß, chapter I (1926), pp. 1–2, 6, 9–12.
  // https://de.wikisource.org/wiki/Das_Schlo%C3%9F/Das_erste_Kapitel
  details: {
    portrait: 'A dark frame encloses a darker square. From the straw sack it might be the bare backing of a picture.',
    heater: 'The warmth reaches all the way down to the floor. A man could sleep here quite comfortably with a little straw beneath him.',
    beer: 'A few villagers have stayed over their beer. There is so little talk that a stranger could fall asleep beside them.',
    lamp: 'By this light a man lying on the floor can make out the faces at the tables. The far wall is harder to see.',
    stick: 'The wood is knotted. K. kept the stick within reach even when he lay down to sleep.'
  },
  returnTo: { school: 'Back to the bridge', road: 'Back to the school', lane: 'Back to the bend' },
  teacherRecall: 'The teacher has turned back to his pupils. K. remembers the address: the butcher’s house in Swan Lane.',
  wallPhone: 'The wall telephone',
  dayDetails: {
    cartwheel: 'A single spoke was missing. The empty notch in the hub faced the lane.',
    // Adapted from the morning view in chapter I, pp. 12–14.
    hill: 'In the clear morning air K. could pick out the separate roofs. Snow lay along their edges. He had expected one great building. From here the castle looked like a little town of its own.',
    bridge: 'In the daylight K. can follow the stream beyond the bridge. Across it, the village road runs past the inn toward the school.',
    phone: 'The receiver hangs on its hook. In the stillness K. can hear the innkeeper putting away a cup.',
    innkeeper: 'The innkeeper gathers the breakfast things. “Going up to the castle, sir? The village road is just beyond the bridge.”',
    heater: 'A little heat still comes off the iron. K.’s bed has been gathered up.',
    lamp: 'The lamp is out. Daylight from the window reaches the portrait now.',
    portrait: 'In daylight K. can see a bearded man with his head sunk on his chest, one hand spread in his hair.'
  },
  portraitQuestion: '“Is that the Count?”',
  portraitAnswer: '“The castellan,” said the innkeeper. He lowered his voice though they were quite alone.',
  cues: {
    towerWindow: 'The teacher took a child by the hand. Beyond his shoulder, up between the roofs, one small window caught the sun.',
    cartwheel: 'A broken cartwheel leans against the barn at the turn. Beyond it a narrow lane opens between the houses.',
    innkeeper: 'Warm air comes through the door. Behind the table the innkeeper looks up.',
    loft: 'The innkeeper points up the ladder. A little straw hangs through the hatch.',
    phone: 'Just above the straw sack hangs the telephone. K. can hear every word from here.',
    sack: 'K. has the straw sack. A space beside the stove is just wide enough to stretch out.',
    schwarzer: 'K. wakes to find a young man beside his bed. Two chairs have turned. The men who were drinking are watching him.'
  },
  testScene: 'Test a scene…',
  starts: {
    arrival: 'Arrival on the bridge', inn: 'Evening at the inn', stove: 'Bedding by the stove',
    waking: 'Schwarzer wakes K.', phone: 'The telephone call', morningInn: 'Morning at the inn',
    morningBridge: 'The bridge in daylight', school: 'The village school', road: 'The village road', bend: 'The bend',
    lane: 'The snowy lane', cottage: 'At the cottage door'
  },
  restart: 'Begin again',
  choices: 'Choose a reply or action',
  end: 'At the cottage door',
  morningView: 'In daylight the hill is visible from the inn, with the castle windows high above the bridge.',
  speakers: { teacher: 'The schoolteacher', narrator: 'Narrator', k: 'K.', landlord: 'The innkeeper', schwarzer: 'Schwarzer' },
  places: {
    morningInn: ['Morning at the Bridge Inn', 'Empty chairs stand beside the cleared table. The innkeeper is still here. Daylight falls across the door and the portrait.'],
    waking: ['A visitor in the night', 'Schwarzer stands beside K.’s bed. The men have turned to listen.'],
    bridge: ['The wooden bridge', 'Snow falls on a low wooden bridge. Beyond the bridge, two castle towers rise out of the mist. An inn window glows nearby.'],
    inn: ['The Bridge Inn', 'A stove warms the room. Two men sit at their beer. A ladder leads to the loft.'],
    school: ['The village school', 'Beside the chapel, children crowd around a slight, upright teacher at the school gate.'],
    road: ['The village road', 'The road runs past a woodshed and bends between two gables. One small window shines on the distant tower.'],
    lane: ['The snowy lane', 'High banks of snow shut out the hill. A single frosted window looks onto the lane.'],
    call: ['The telephone', 'The telephone hangs above K.’s bedding. The men have turned their chairs to watch.']
  },
  // Morning walk, freely adapted from chapter I, pp. 13–20.
  lines: {
    schoolyard: 'Children spilled out of the low schoolhouse behind the chapel. They talked so fast K. could scarcely catch a word. The teacher had been watching him from the gate.',
    greeting: 'The children fell silent. “You were looking at the castle?”',
    stranger: '“You don’t care for it, then? None of the strangers do.” He said it as though K. had already answered.',
    count: '“How should I know the Count?” Then, in French, so the children would not follow: “Please remember who is listening.”',
    address: '“There’s no difference here between the village people and the castle. I live with the butcher in Swan Lane.” He gave K. the address and waited.',
    schoolGate: 'K. looked up. One pane in the tower caught the sun. From here the road seemed to run straight to the foot of the hill.',
    sighted: 'K. set off with the bright pane in sight. At the end of the school fence the road began to turn.',
    road: 'An upstairs window was frozen to the edges. Beyond the roofs K. could just make out a little square of sunlight on the tower.',
    bend: 'Beside the broken wheel K. stopped and looked back. He could barely make out the school roof. The bright pane on the tower was exactly as small as it had been at the gate. A narrow lane broke away beside the barn.',
    turned: 'K. left the wheel behind and turned between the houses. The roofs closed over his view of the tower.',
    deepSnow: 'The snow came over the tops of his boots. One more step would bring him within reach of the cottage wall.',
    atWall: 'His stick broke through the crust. K. caught himself against the wall. On the other side of the frosted pane he heard a chair scrape. He gathered a handful of snow.',
    opened: 'The snow broke against the glass. A latch lifted. An old man in a brown fur jacket stood in the doorway, his head tipped to one side.',
    doorway: 'The old man stepped back. A plank slid out across the drift. For the first time that morning there was a way in.',
    arrival: 'By the time K. reached the wooden bridge, the village lay deep in snow. He stood looking up into the dark. Somewhere above him there was supposed to be a castle.',
    listen: 'K. let his eyes grow used to the dark. The longer he looked, the less certain he was where the hill ended and the sky began. The light in the inn window held steady.',
    threshold: 'A bed? Every bed in the house is taken. There’s a straw sack up in the loft. Fetch it down if you like. You can sleep by the stove.',
    loft: 'From the top rung K. could reach the sack. A few stalks fell between the rungs. Nobody below looked up.',
    stove: 'K. laid the sack beside the stove and tucked his little rucksack under his head. The men sat over their beer. It was warm enough here.',
    asleep: 'K. closed his eyes. The heat of the stove reached his cheek.',
    wake: '“Who gave you leave to sleep here?” A young man stood over the sack. Beyond him the men had turned their chairs to face K.',
    leave: 'The village belongs to the Count. A man who sleeps in the village is, in effect, sleeping at the castle. Surely you asked somebody?',
    survey: 'The land surveyor? Then the office will know your name. Stay where you are, please. I can telephone from here.',
    waiting: 'Schwarzer asked Fritz to inquire at the central office. He put the receiver down. At the table a man held his mug in both hands. K. could hear nothing from the other end.',
    wait: 'The telephone rang. Schwarzer listened for a moment and slammed the receiver down. “No trace of a land surveyor! Just as I said.” The men stayed in their chairs.',
    protest: 'K. asked his question from beneath the blanket. He had drawn it up to his ears. From there he could see the feet of the nearest chair.',
    silence: 'K. slipped under the blanket. If anyone came at him, he would feel the boards move first. He waited.',
    callback: 'The telephone rang again. Under the blanket it sounded louder than before. K. put his head out. This time Schwarzer listened for a long while.',
    confirm: 'There has been a misunderstanding. The office confirms that a land surveyor has been engaged. You may, of course, stay the night.',
    morning: 'K. stepped out into the morning. Above the rooftops, one of the castle windows caught the sun.'
  },
  actions: {
    lookUp: 'Look for the sunlit window.', followTower: 'Follow the road towards the tower.', tryLane: 'Try the narrow lane.', anotherStep: 'Take one more step.',
    greet: '“Good morning, sir.”',
    stranger: '“I only arrived last night.”', count: '“Do you know the Count?”',
    visit: '“May I come and see you? I hardly know anyone here.”', farewell: '“Then I shall come.”',
    knock: 'Toss a snowball against the window.',
    listen: 'Stand a little longer and look up.', enter: 'Cross to the inn and ask for a bed.',
    accept: '“Straw will do. Thank you.”', fetch: 'Carry the sack down to the stove.', sleep: 'Lie down and close your eyes.',
    permit: '“Leave? From whom?”', name: '“My name is K. I am the land surveyor the Count sent for.”',
    phone: 'Let him make the call.', object: '“Ask them who is to measure their land, then.”',
    drift: 'Let yourself fall asleep.', waitHere: 'Wait.', sleepAgain: 'Try to sleep again.', listenOn: 'Listen to Schwarzer.',
    requestRest: '“May I come in for a moment? I’m very tired.”',
    quiet: 'Pull the blanket over your head.', rest: '“Then I bid you good night.”'
  }
};
