// Actors and changing details are drawn over the engraved scene backdrops.
const walkingStepLength = 32;

function drawLodgingScene(ctx, scene, flags, player, time) {
  const flamePhase = time * .005;
  const lightInHand = carryingCandle(scene, flags);
  const loafInHand = (scene === 'loft' || scene === 'evening') && flags.has('bread') && !flags.has('served') && !flags.has('bedTalk');
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function shape(points, color) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  function shadow(x, y, width) {
    ctx.fillStyle = '#1a22234d';
    ctx.beginPath();
    ctx.ellipse(x, y + 1, width, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function drawInnkeeper(daylight) {
    ctx.save();
    ctx.translate(326,199);
    const linen = daylight ? '#b1b3a1' : '#ab9e83';
    const skin = daylight ? '#beaa92' : '#c4a486';
    shadow(0,0,15);

    shape([[-14,-7],[-7,-6],[-8,-1],[-18,0],[-17,-3],[-14,-4]],'#293237');
    shape([[4,-8],[11,-7],[13,-2],[12,0],[1,0],[0,-2],[4,-4]],'#293237');
    shape([[-10,-38],[10,-38],[12,-23],[17,-5],[6,-4],[-2,-6],[-15,-4],[-19,-6],[-13,-20]],'#4d5651');
    shape([[4,-34],[8,-31],[10,-17],[14,-6],[7,-5]],'#374442');
    shape([[-11,-25],[-10,-16],[-15,-7],[-17,-7]],'#798071');

    shape([[-7,-57],[1,-59],[9,-56],[14,-49],[13,-35],[16,-25],
           [7,-23],[-1,-26],[-11,-24],[-13,-35],[-12,-49]],'#424c49');
    shape([[-6,-55],[-2,-58],[2,-55],[-2,-47]],linen);
    shape([[-5,-49],[-1,-45],[3,-54],[5,-53],[1,-41],[-7,-40]],'#73796c');
    // A tied waist apron, with a dark turned edge and two cuts in the linen.
    shape([[-11,-38],[10,-37],[13,-27],[11,-15],[4,-16],[-3,-14],[-14,-16]],linen);
    shape([[-11,-38],[10,-37],[11,-34],[-12,-35]],'#717468');
    shape([[6,-33],[10,-31],[11,-16],[6,-17],[8,-22]],'#787b6e');
    shape([[-9,-31],[-7,-32],[-11,-18]],'#d0c5ab');

    // A pewter cup catches the window light.
    shape([[-10,-52],[-6,-48],[-9,-40],[-13,-37],[-16,-40],[-15,-46]],'#686f64');
    shape([[-15,-42],[-10,-41],[-10,-37],[-14,-36]],skin);
    shape([[-11,-43],[-4,-44],[-3,-37],[-5,-35],[-10,-36]],'#485655');
    shape([[-11,-43],[-4,-44],[-4,-42],[-10,-41]],'#c2bd9f');
    shape([[6,-54],[11,-53],[15,-46],[17,-39],[12,-36],[6,-40],[9,-44]],'#56615c');
    shape([[10,-43],[15,-45],[17,-40],[12,-37],[8,-38]],linen);
    shape([[10,-39],[13,-36],[8,-33],[0,-34],[-5,-37],[-4,-39],[2,-37]],skin);

    // Gathered linen at the nape leaves the cheek and chin in the light.
    shape([[-4,-65],[4,-66],[4,-58],[1,-54],[-4,-56]],skin);
    shape([[-9,-71],[-5,-76],[3,-75],[7,-69],[4,-64],[1,-61],[-3,-58],
           [-6,-58],[-8,-60],[-8,-63],[-11,-64],[-9,-67]],skin);
    shape([[0,-72],[4,-71],[4,-67],[1,-64],[-1,-65]],'#ad8e78');
    rect(-8,-68,3,1,'#49413c');
    rect(-8,-62,3,1,'#976e62');
    shape([[-10,-71],[-6,-76],[3,-76],[7,-70],[5,-65],[2,-63],[1,-70],[-3,-73]],'#665e51');
    shape([[-11,-72],[-9,-76],[-4,-79],[4,-79],[10,-75],[12,-70],[11,-65],
           [7,-63],[4,-66],[3,-72],[-2,-75],[-6,-74]],linen);
    shape([[4,-76],[9,-74],[10,-70],[7,-65],[6,-68],[8,-71]],'#898777');
    shape([[7,-65],[11,-66],[14,-61],[10,-62],[12,-54],[9,-56],[7,-62]],linen);
    ctx.restore();
  }
  function drawPlayerProfile(eyesClosed) {
    shape([[-4,-3],[-1,-9],[7,-8],[10,-3],[9,0],[13,4],[10,5],
           [9,9],[5,12],[0,11],[-3,5]],'#c8ac91');
    shape([[-7,1],[-8,-6],[-4,-10],[-6,-12],[-1,-11],[4,-13],[9,-9],[10,-5],
           [5,-6],[3,-3],[0,0],[-2,-2],[-3,4]],'#292f31');
    shape([[-7,-6],[-4,-10],[2,-11],[-3,-8]],'#93998e');
    rect(5,-1,5,2,'#464744');
    if (eyesClosed) shape([[5,1],[8,2],[10,1],[8,3]],'#615951');
    else rect(8,1,2,1,'#262e30');
    shape([[1,3],[5,6],[9,5],[5,10],[1,9]],'#998473');
    rect(7,7,3,1,'#615951');
    shape([[-6,7],[0,11],[7,10],[6,14],[0,17],[-7,13]],'#616054');
  }

  function candle(x, base) {
    rect(x-1,base-12,3,13,'#d1bf98');
    const lean = 3.6*Math.sin(flamePhase*.55) + 1.2*Math.sin(flamePhase);
    const tip = base-25 + 3*Math.sin(flamePhase);
    const shoulder = x + lean*.45;
    ctx.save();
    ctx.shadowColor = '#ffc67b';
    ctx.shadowBlur = 7;
    shape([[x,base-12],[x-2,base-14],[shoulder-2,base-18],[x+lean,tip],
           [shoulder+2,base-18],[x+2,base-15]],'#eba859');
    ctx.restore();
    shape([[x,base-13],[x-1.2,base-15],[shoulder,tip+4],[x+1.4,base-16]],'#fff1c2');
    rect(x,base-14,1,2,'#574339');
  }
  function loaf(x,y) {
    ctx.save();
    ctx.translate(x,y);
    shape([[-11,0],[-10,-5],[-6,-9],[2,-10],[9,-7],[12,-2],[10,2],[-5,3]],'#976e47');
    shape([[-8,-5],[-4,-8],[4,-8],[8,-5],[2,-6],[-1,-4],[-4,-5]],'#c4a67c');
    shape([[-11,0],[0,1],[11,-2],[10,2],[-5,3]],'#634e3b');
    if (loafInHand && flags.has('crust')) {
      shape([[5,-7],[9,-6],[11,-2],[9,1],[5,2],[6,0],[4,-2],[6,-3]],'#c3ac85');
    }
    ctx.restore();
  }
  function drawPlayer() {
    const onRoad = outdoorScene(scene);
    function walkingStick(handX, handY, tipX) {
      shape([[handX-2,handY-5],[handX+1,handY-6],[handX+2,handY-2],[handX+1,handY+3],
             [tipX+2,-13],[tipX,0],[tipX-2,0],[tipX,-14],[handX-2,handY+2]], '#39332b');
      rect(handX-2,handY-5,3,2,'#ab9470');
    }
    const phase = (player.distanceWalked / (2 * walkingStepLength)) % 1;
    const angle = phase * Math.PI * 2;
    const weight = Math.min(1, player.speed / 65);
    const reach = .3 + .7 * player.lateral;
    // Sink just after heel strike, then rise as the supporting leg straightens.
    const bob = Math.round(weight * (1 - 1.6 * Math.cos(2 * angle - .9)));
    const sway = Math.sin(angle - .45) * weight;
    const x = Math.round(player.x), y = Math.round(player.y);
    shadow(x,y,16);
    castShadow(x,y,.66);
    ctx.save();
    ctx.translate(x,y);
    if (player.view === 'front' || player.view === 'back') {
      const front = player.view === 'front';
      const stride = Math.cos(angle) * weight;
      for (const side of [-1, 1]) {
        const offset = Math.round(side * stride * 6);
        const hip = side * 6;
        rect(hip-3,-29-bob,7,25+offset+bob,'#48494a');
        rect(hip-4,-6+offset,9,6,'#292d30');
        rect(hip-4,-2+offset,9,2,'#696055');
      }
      ctx.translate(Math.round(sway),-bob);
      shape([[-10,-55],[8,-55],[13,-47],[15,-23],[2,-22],[0,-25],[-2,-22],[-7,-24],[-11,-21],[-15,-23],[-12,-47]],'#424a49');
      rect(-11,-38,23,3,'#584a3c');
      if (front) {
        shape([[-8,-55],[0,-49],[-4,-43]],'#929587');
        shape([[8,-55],[0,-49],[3,-43]],'#788077');
        rect(-1,-38,4,3,'#be9c67');
      } else {
        shape([[-10,-52],[10,-52],[9,-46],[0,-43],[-9,-46]],'#95816a');
      }
      if (front) {
        shape([[-10,-53],[-7,-54],[-5,-39],[-7,-36]],'#a39879');
        shape([[7,-53],[10,-51],[8,-37],[5,-40]],'#7e7965');
        shape([[-11,-31],[-6,-32],[-5,-26],[-10,-26]],'#737769');
      } else {
        shape([[-9,-48],[-6,-52],[7,-51],[10,-46],[8,-32],[-8,-32]],'#695f4a');
        shape([[-9,-47],[-6,-51],[6,-50],[8,-46],[1,-42]],'#9a8d6e');
        rect(-1,-44,2,8,'#443e33');
      }
      if (onRoad) {
        const handSide = front ? -1 : 1;
        walkingStick(handSide*13,-30-Math.round(handSide*stride*4),handSide*16);
      }
      for (const side of [-1,1]) {
        const cuff = -33 - Math.round(side*stride*4);
        rect(side*12-3,-50,6,cuff+50,'#59605c');
        if (lightInHand && side === (front ? 1 : -1)) candle(side*14,cuff+4);
        if (loafInHand && side === (front ? -1 : 1)) loaf(side*12,cuff+1);
        rect(side*12-2,cuff,5,5,'#bb997a');
      }
      shape([[-8,-71],[-3,-77],[6,-74],[8,-65],[5,-59],[1,-55],[-5,-58],[-8,-64]],
            front ? '#c8a98b' : '#383b38');
      shape([[-9,-66],[-10,-73],[-6,-77],[-8,-79],[-1,-78],[4,-80],[9,-75],[8,-69],
             [5,-72],[3,-69],[0,-72],[-4,-67],[-5,-70]],'#2c3132');
      shape([[-8,-75],[-3,-78],[1,-77],[-5,-74]],'#89908a');
      if (front) {
        rect(-6,-66,4,2,'#484944');
        rect(3,-66,3,2,'#484944');
        shape([[1,-66],[3,-62],[0,-61]],'#9d806a');
        rect(-2,-59,5,1,'#75655a');
      }
      shape([[-8,-60],[0,-55],[8,-60],[7,-54],[-1,-51],[-9,-55]],'#605e52');
      ctx.restore();
      return;
    }
    ctx.scale(player.facing,1);
    function leg(offset, far) {
      const t = (phase + offset) % 1;
      const airborne = t > .5;
      const u = Math.max(0, (t - .5) * 2);
      // The planted boot retreats by precisely the distance the body travels.
      const stride = airborne ? -16 * Math.cos(Math.PI * u) : 16 - 64 * t;
      const rest = far ? 4 : -4;
      const foot = Math.round(rest + weight * (stride * reach - rest));
      const lift = Math.round(weight * 9 * Math.sin(Math.PI * u));
      const knee = Math.round(foot * .48 + lift * .95 + 1);
      const ankle = -5 - lift;
      const kneeY = -16 - Math.round(lift * .28) - bob;
      shape([[-4,-29-bob],[3,-29-bob],[knee+4,kneeY],[foot+2,ankle],
             [foot-3,ankle],[knee-3,kneeY]], far ? '#34393d' : '#696257');
      // Roll onto the toe before the boot leaves the ground, then lead with the heel.
      const heel = Math.round(weight * Math.max(0, Math.sin((t-.3)*Math.PI/.4)) * 4);
      const toe = Math.round(weight * Math.max(0, Math.cos(t*Math.PI*2)) ** 6 * 3);
      shape([[foot-4,ankle-3-heel],[foot+2,ankle-3],[foot+3,ankle+1],
             [foot+8,-2-lift-toe],[foot+8,-lift-toe],[foot-4,-lift-heel]],
             far ? '#242b30' : '#51483f');
      shape([[foot-4,-2-lift-heel],[foot+8,-2-lift-toe],[foot+8,-lift-toe],
             [foot-4,-lift-heel]], far ? '#404246' : '#89765e');
    }
    leg(.5,true);
    leg(0,false);
    ctx.translate(Math.round(weight),-bob);
    const arm = Math.round(-Math.cos(angle) * 9 * weight * reach);
    const elbow = Math.round(arm * .55);
    // The far sleeve comes into view in front of the coat on alternate steps.
    shape([[1,-53],[6,-53],[8-elbow,-43],[10-arm,-35],[6-arm,-33],[2-elbow,-42]],'#394446');
    if (onRoad) walkingStick(9-arm,-32,12-arm);
    rect(6-arm,-35,5,5,'#a78a70');
    if (loafInHand) loaf(9-arm,-32);
    const hem = Math.round(sway * 2);
    shape([[-8,-55],[5,-57],[10,-51],[10,-38],[14,-23],[0,-22],[-3,-25],[-7,-23],[-9,-25],[-13,-21],[-15+hem,-23],[-11,-42]],'#424a49');
    shape([[-8,-54],[-3,-56],[-4,-39],[-10+hem,-25],[-15+hem,-23]],'#303b3c');
    shape([[1,-56],[8,-53],[3,-41],[-1,-49]],'#8c9183');
    rect(-10,-38,21,3,'#504539');
    rect(3,-38,4,3,'#be9c67');
    const bagX = -12 + Math.round(sway);
    shape([[bagX,-50],[bagX-5,-48],[bagX-7,-36],[bagX-4,-33],[bagX+3,-34],[bagX+5,-47]],'#5c5546');
    shape([[bagX-5,-47],[bagX,-51],[bagX+4,-48],[bagX+2,-43],[bagX-5,-44]],'#988d70');
    shape([[-10,-51],[-6,-54],[0,-53],[-2,-50],[-8,-49]],'#a99f84');
    shape([[3,-34],[8,-35],[9,-29],[4,-28]],'#727668');
    if (lightInHand) {
      shape([[-8,-53],[-2,-53],[1,-41],[12,-41],[14,-37],[-1,-35],[-5,-38]],'#606762');
      candle(15,-37);
      rect(11,-41,6,5,'#c5a485');
    } else {
      shape([[-8,-53],[-2,-53],[elbow,-43],[arm+2,-35],[arm-4,-32],
             [elbow-7,-41]],'#606762');
      rect(arm-4,-35,6,3,'#645744');
      rect(arm-3,-32,5,5,'#c5a485');
    }
    ctx.translate(0,-68);
    drawPlayerProfile(false);
    ctx.restore();
  }
  function castShadow(x,y,scale) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,.62);
    shape([[0,0],[-9,1],[-23,-9],[-42,-14],[-51,-19],[-76,-24],[-77,-29],[-84,-32],[-82,-38],[-74,-39],[-68,-36],[-66,-31],[-48,-28],[-37,-19],[-19,-16],[-8,-6]],'#34434485');
    ctx.restore();
  }

  function drawLetter(x, y, opened = false) {
    ctx.save();
    ctx.translate(x, y);
    shape([[-9,-3],[7,-6],[10,2],[-7,5]],'#66655d');
    shape([[-10,-4],[7,-7],[9,1],[-8,4]],'#e2ddbe');
    shape([[-10,-4],[7,-7],[0,-1]],'#b2ac95');
    if (opened) {
      shape([[-10,-4],[7,-7],[5,-14],[-12,-11]],'#d4ceb3');
      rect(-7,-9,8,1,'#706d60'); rect(-5,-7,6,1,'#706d60');
    } else {
      shape([[-2,-2],[1,-3],[3,-1],[2,1],[-1,1]],'#9c4e3b');
    }
    ctx.restore();
  }

  ctx.clearRect(0,0,640,290);
  if (scene === 'cold') {
    const fallen = flags.has('triedToStand');
    ctx.save();
    ctx.translate(player.x,player.y);
    shadow(fallen ? 5 : -5,0,fallen ? 42 : 25);
    // The stick lies out of reach. Both poses keep the same knee on the ground.
    shape([[27,5],[73,0],[78,1],[73,3],[27,7]],'#555249');
    shape([[-35,-4],[-31,-9],[-18,-7],[-9,-18],[1,-15],[-10,-2],[-30,0]],'#343b3b');
    if (fallen) {
      shape([[-28,-10],[-17,-13],[0,-8],[7,-5],[2,-2],[-16,-6],[-30,-3]],'#474b47');
      shape([[-13,-16],[11,-21],[24,-15],[21,-5],[2,-3],[-17,-7]],'#48534f');
      shape([[-11,-20],[2,-23],[9,-17],[4,-12],[-13,-12]],'#756b55');
      shape([[13,-14],[23,-13],[18,-6],[28,-4],[27,-1],[11,-3]],'#606762');
      ctx.translate(29,-10);
      ctx.rotate(.8);
    } else {
      shape([[-13,-19],[8,-26],[18,-21],[19,-4],[23,-2],[22,0],[12,0],[9,-16],[-6,-9]],'#424642');
      shape([[-15,-17],[-6,-42],[4,-48],[13,-41],[8,-23],[0,-14]],'#48534f');
      shape([[-17,-23],[-14,-39],[-6,-43],[-1,-36],[-6,-22]],'#756b55');
      shape([[5,-42],[12,-40],[12,-29],[19,-22],[16,-19],[5,-26]],'#606762');
      rect(16,-22,6,4,'#c5a485');
      ctx.translate(8,-53);
      ctx.rotate(.32);
    }
    drawPlayerProfile(fallen);
    ctx.restore();
    return;
  }
  if (scene === 'loft') {
    if (!flags.has('bread')) {
      loaf(442,165);
      shape([[430,160],[438,155],[448,156],[444,162],[439,164],[436,170],[425,169]],'#ada58e');
    }
    drawPlayer();
    return;
  }
  if (outdoorScene(scene)) {
    if (roadEnding(scene)) return;
    if (onMarsh(scene)) {
      // The toe points away from the inn, with the heel a little deeper in the snow.
      for (let i=0; i<11; i++) {
        const x = 466 + i*18;
        const y = 232 + i*.85 + (i%2 ? 3 : -3);
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(i%2 ? .13 : -.08);
        shape([[-7,0],[-6,-2],[-3,-3],[1,-2],[1,1],[-3,2],[-6,2]],'#97a69b');
        shape([[3,-2],[6,-2],[6,1],[3,2]],'#89998f');
        shape([[-7,1],[-4,2],[1,1],[0,2],[-5,3]],'#e2e3d2');
        ctx.restore();
      }
    }
    drawPlayer();
    return;
  }

  const dreaming = scene === 'dream';
  const morning = scene === 'morning';
  shape([[63,45],[107,43],[108,122],[64,125]],dreaming ? '#263b42' : morning ? '#d3d3ba' : '#af977e');
  shape([[63,100],[81,86],[94,91],[108,85],[108,121],[64,125]],dreaming ? '#91a39a' : '#798b84');
  shape([[82,44],[85,44],[87,124],[83,124]],'#404d4d');
  shape([[63,82],[107,79],[108,83],[64,86]],'#455352');
  const draught = 3*Math.sin(flamePhase*.4) + 1.6*Math.sin(flamePhase);
  const leftTip = 161 + 5*Math.sin(flamePhase);
  const middleTip = 151 + 5*Math.sin(flamePhase*.8) + 2*Math.sin(flamePhase + 2);
  const rightTip = 159 + 5*Math.sin(flamePhase*.9 + 1);
  shape([[199,181],[200,171],[202+draught,leftTip],[206,167],[208,172],
         [210,163],[216+draught,middleTip],[217,163],[220,169],[223,166],
         [230+draught,rightTip],[229,172],[228,180]],dreaming ? '#577e90' : '#cb8250');
  shape([[202,180],[204+draught,leftTip+6],[211,174],[211,168],[216+draught,middleTip+8],
         [218,169],[221,173],[227+draught,rightTip+7],[224,180]],dreaming ? '#a3c8cc' : '#efb975');
  shape([[209,180],[213,173],[216+draught,middleTip+15],[219,176],[223,173],[221,180]],dreaming ? '#c0d7cf' : '#ffe1a9');
  // A single ember lifts off the fire, cools, then disappears into the chimney.
  const rise = (time % 3800) / 2200;
  if (rise > 0 && rise < 1) {
    ctx.save();
    ctx.globalAlpha = Math.sin(Math.PI * rise);
    rect(217 + 4*Math.sin(rise*5), 162 - 20*rise, 1.6, 2.4, dreaming ? '#d6ece7' : '#ffd391');
    ctx.restore();
  }

  if (dreaming && !flags.has('letter')) drawLetter(215,174);
  if (scene === 'evening') {
    shape([[191,167],[203,166],[207,169],[205,175],[201,178],[195,178],[191,174]],'#333c39');
    shape([[191,167],[195,165],[202,165],[206,167],[203,169],[195,169]],'#9c8665');
    shape([[247,189],[274,188],[277,191],[276,194],[272,195],[273,206],[269,206],[268,195],
           [253,196],[251,207],[247,207],[249,196],[245,195]],'#514d40');
    shape([[245,191],[252,187],[274,187],[277,190],[269,193],[246,194]],'#958a6f');
  }

  // A low cord bed with a straw pillow and a woven cover.
  shape([[503,203],[513,186],[591,180],[614,193],[605,207],[510,214]],'#514d42');
  shape([[506,201],[518,187],[591,183],[607,192],[599,199],[512,208]],'#c1b499');
  shape([[526,189],[582,185],[602,191],[595,204],[534,209]],dreaming ? '#798e91' : '#717d72');
  shape([[536,189],[540,188],[551,207],[547,208]],'#a8ae99');
  shape([[511,207],[602,198],[611,192],[611,199],[604,204],[602,217],[598,218],[598,205],[515,214],[513,224],[508,225]],'#544f42');
  shape([[515,194],[524,188],[536,188],[544,195],[534,199],[519,201]],'#d3c9ae');

  // The empty chair marks the place where the innkeeper asked for the letter.
  rect(309,151,3,50,'#574e42'); rect(309,180,29,4,'#70644f'); rect(335,181,3,20,'#574e42');
  if (!dreaming) {
    drawInnkeeper(morning);
    shape([[298,158],[317,152],[332,155],[314,162]],'#a5997b');
    shape([[382,158],[386,156],[385,152],[392,152],[391,156],[395,157],[395,159],[382,160]],'#9c8968');
    if (!lightInHand) candle(388,154);
    if (scene === 'evening' && flags.has('served')) {
      shape([[339,154],[359,153],[356,159],[351,161],[343,160]],'#745744');
      shape([[339,154],[343,151],[354,150],[360,153],[353,156],[343,156]],flags.has('ate') ? '#544b3f' : '#bc9359');
      if (!flags.has('ate')) loaf(329,156);
    }
    if (morning) {
      if (!flags.has('deniedReading') && !flags.has('breakfast')) loaf(333,155);
      if (flags.has('brokenSeal')) drawLetter(350,156,true);
    }
  }
  drawPlayer();
  if (dreaming && flags.has('letter')) drawLetter(player.x+8*player.facing,player.y-32,flags.has('brokenSeal'));
}
