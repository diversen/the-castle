// Actors and changing details are drawn over the engraved scene backdrops.
const walkingStepLength = 32;

// Sample the centre and half-width of the open channel, in world coordinates.
// Distance is measured in channel widths so the same wave narrows into the distance.
const riverSections = [
  [-4,152,7], [42,141,7], [96,135,6.6], [150,133,6], [205,134,6],
  [237,133,5.5], [277,127,5.4], [316,120,5], [347,117,4.7],
  [374,112,4.3], [399,106,3.8], [430,101,3], [465,101.4,2.7],
  [505,105,2.4], [547,106,2.4], [572,105,2.2], [606,99.9,1.9], [644,97.3,1.8]
];
const riverStrip = [];
let riverDistance = 0;
for (let i = 1; i < riverSections.length; i++) {
  const [x0,y0,w0] = riverSections[i-1];
  const [x1,y1,w1] = riverSections[i];
  const steps = Math.ceil((x1-x0)/2);
  for (let j = 0; j < steps; j++) {
    const t = j/steps;
    const width = w0 + (w1-w0)*t;
    riverStrip.push({x:x0+(x1-x0)*t, y:y0+(y1-y0)*t, width, distance:riverDistance});
    riverDistance += (x1-x0)/steps / width;
  }
}

function drawRiverCurrent(ctx, time) {
  ctx.clearRect(0,90,640,75);
  const drift = time / 510;
  function ribbon(edge, color) {
    ctx.beginPath();
    for (const section of riverStrip) ctx.lineTo(section.x, section[edge]);
    for (let i = riverStrip.length-1; i >= 0; i--) {
      const section = riverStrip[i];
      ctx.lineTo(section.x, section.spine);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  for (const section of riverStrip) {
    const angle = (section.distance + drift)*.36;
    const swell = Math.sin(angle + .45*Math.sin(angle*.5));
    const height = .2 + .18*swell + .05*Math.sin(2*angle+.8);
    section.spine = section.y + section.width*height;
    // Let each ripple taper into open water between crests.
    section.trough = section.spine - section.width*.58*Math.max(0, swell);
    section.crest = section.spine - section.width*.52*Math.max(0, swell-.16);
  }
  ribbon('trough', '#6b8582');
  ribbon('crest', '#b9c9be');
}

function drawLodgingScene(ctx, scene, flags, player, time) {
  const flamePhase = time * .005;
  const lightInHand = carryingCandle(scene, flags);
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
    const atFire = keeperAtFire(scene, flags);
    ctx.translate(atFire ? 242 : 417, atFire ? 191 : 185);
    if (atFire) ctx.rotate(-.20);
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
    if (atFire) {
      // The back of her coif and the tied apron face the traveller.
      shape([[-10,-72],[-6,-78],[3,-79],[10,-74],[9,-63],[5,-58],[-4,-60],[-9,-65]],linen);
      shape([[-9,-54],[1,-57],[10,-53],[12,-39],[-12,-37]],'#515952');
      shape([[-12,-38],[11,-40],[12,-37],[0,-35],[-3,-26],[-5,-34],[-12,-35]],linen);
    }
    if (flags.has('returnedBrooch')) rect(1,-36,3,1.5,'#dbc078');
    ctx.restore();
  }
  function drawCounter() {
    // The guests sit along the worn front edge. The keeper serves from the far end.
    shape([[244,173],[415,154],[433,160],[433,193],[255,210],[244,205]],'#4b4135');
    shape([[255,174],[433,158],[433,193],[255,210]],'#635442');
    for (const [x,y] of [[261,177],[304,173],[347,169],[390,165]]) {
      shape([[x,y],[x+35,y-3],[x+35,y+19],[x,y+22]],'#493f35');
      shape([[x+2,y+2],[x+33,y-1],[x+33,y+16],[x+2,y+19]],'#625543');
      shape([[x+4,y+14],[x+20,y+8],[x+28,y+7],[x+15,y+11]],'#76654f');
    }
    shape([[253,203],[433,186],[433,193],[255,211]],'#393632');
    shape([[242,167],[417,148],[435,152],[432,159],[253,177],[242,174]],'#423a32');
    shape([[242,167],[417,148],[435,152],[255,172]],'#a58c69');
    shape([[253,172],[435,152],[432,155],[254,175]],'#b29a77');
    shape([[258,168],[323,160],[339,160],[283,166]],'#75644e');
    shape([[358,157],[398,152],[406,152],[378,155]],'#766953');
  }

  function drawDrinker(x, y, clothing, headwear, elbowAngle) {
    ctx.save();
    ctx.translate(x,y);
    const [wool,fold,edge] = clothing;
    shadow(0,0,20);
    // A three-legged stool, with the bent knees and boot toes visible beyond it.
    shape([[-12,-27],[5,-28],[7,-24],[-12,-22],[-16,-23]],'#948063');
    shape([[-13,-23],[-10,-23],[-14,-1],[-17,0]],'#504538');
    shape([[2,-25],[6,-25],[8,-2],[5,-1]],'#463e35');
    shape([[-5,-24],[-1,-24],[0,-6],[-3,-5]],'#655443');
    shape([[-6,-34],[7,-35],[19,-28],[16,-12],[12,-8],[9,-10],[11,-24],[-4,-25]],'#393c37');
    shape([[10,-12],[16,-12],[16,-8],[22,-6],[22,-4],[10,-4]],'#393530');
    shape([[-9,-33],[4,-33],[14,-25],[9,-11],[6,-4],[1,-5],[5,-23],[-7,-25]],'#62594b');
    shape([[2,-10],[9,-9],[9,-4],[17,-2],[17,0],[0,0]],'#403a33');
    shape([[0,-2],[8,-2],[17,-1],[16,0],[1,1]],'#89765a');
    // The left shoulder and nape are towards the door; a sliver of right cheek
    // and the turned nose keep the direction readable at the game's native scale.
    shape([[-5,-52],[2,-54],[10,-49],[11,-40],[7,-34],[11,-28],[-1,-26],[-14,-29],[-10,-37],[-11,-45]],wool);
    shape([[-9,-47],[-5,-50],[-5,-41],[-9,-30],[-14,-29]],fold);
    shape([[-9,-48],[-6,-51],[0,-53],[4,-51],[-4,-48]],edge);
    shape([[-2,-51],[4,-54],[8,-51],[6,-48],[1,-47]],'#93856c');
    shape([[0,-64],[8,-64],[10,-59],[13,-56],[10,-55],[9,-51],[5,-50],[1,-53],[-2,-58]],'#c2a185');
    shape([[3,-57],[6,-54],[10,-55],[8,-51],[4,-52]],'#977e69');
    rect(7,-59,2,1,'#453e36');
    if (headwear === 'cap') {
      shape([[-6,-62],[-6,-67],[-2,-71],[5,-71],[9,-66],[11,-64],[3,-60],[-4,-58]],'#875f4e');
      shape([[-6,-63],[8,-66],[11,-64],[4,-62],[-5,-59]],'#b1886a');
      shape([[-5,-60],[2,-62],[1,-55],[-3,-54]],'#564a3c');
    } else if (headwear === 'kerchief') {
      shape([[-7,-62],[-4,-67],[2,-69],[7,-67],[10,-62],[5,-64],[1,-58],[-3,-54],[-7,-55]],'#b8ab87');
      shape([[-4,-64],[1,-66],[-2,-61],[-6,-57]],'#d0c29f');
      shape([[-6,-57],[-2,-57],[-4,-51],[-10,-46],[-8,-53],[-11,-53]],'#9e916f');
      shape([[-11,-47],[-4,-51],[3,-50],[9,-45],[4,-42],[-3,-45],[-12,-43]],edge);
    } else {
      shape([[-7,-61],[-5,-66],[1,-68],[7,-67],[9,-63],[3,-63],[2,-59],[-1,-60],[-1,-54],[-6,-53]],'#93958a');
      shape([[-6,-64],[0,-67],[5,-66],[-2,-64]],'#bdb9a3');
      shape([[5,-55],[10,-56],[10,-52],[7,-49],[4,-51]],'#a8a391');
    }
    // Rotate the forearm, hand and tankard together around the resting elbow.
    shape([[1,-48],[6,-48],[10,-41],[8,-35],[3,-35],[-1,-42]],wool);
    shape([[1,-44],[4,-38],[8,-38],[8,-35],[2,-35]],fold);
    ctx.translate(7,-36);
    ctx.rotate(elbowAngle);
    shape([[-3,0],[0,-4],[9,-8],[11,-5],[5,0],[0,2]],edge);
    shape([[8,-8],[12,-10],[15,-9],[16,-6],[11,-4],[8,-5]],'#b89776');
    shape([[11,-13],[14,-13],[15,-11],[11,-11],[11,-8],[14,-8],[15,-6],[10,-6],[9,-8],[9,-11]],'#998f77');
    shape([[12,-14],[22,-15],[21,-5],[14,-4]],'#707366');
    shape([[11,-13],[14,-13],[15,-11],[11,-11],[11,-8],[14,-8],[15,-6],[10,-6],[9,-8],[9,-11]],'#998f77');
    shape([[12,-14],[22,-15],[22,-13],[13,-12]],'#c0b89c');
    shape([[15,-11],[16,-11],[17,-6],[15,-6]],'#a3a28b');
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
    ctx.restore();
  }
  function swine(x, y, scale, facing, pale, fed) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(facing * scale, scale);
    shadow(0,0,27);
    const hide = pale ? '#ae9680' : '#756e60';
    const shade = pale ? '#857363' : '#54544b';
    shape([[-24,-16],[-17,-18],[-17,-7],[-19,-1],[-24,0],[-22,-7]],shade);
    shape([[9,-17],[16,-17],[16,-5],[13,-1],[9,-1]],shade);
    shape([[-34,-19],[-35,-27],[-29,-38],[-18,-43],[2,-45],[15,-41],[26,-34],
           [28,-24],[21,-16],[15,-13],[-5,-12],[-23,-15]],hide);
    shape([[-32,-29],[-23,-39],[-8,-43],[6,-42],[-12,-38],[-22,-34]],pale ? '#c8b49a' : '#918a74');
    shape([[-31,-24],[-17,-16],[5,-15],[17,-19],[13,-13],[2,-12],[-7,-14],[-17,-13],[-28,-17]],shade);
    // Short, tapered bristles turn with the haunch and gather at the shoulder.
    shape([[-28,-29],[-25,-35],[-21,-37],[-24,-34]],shade);
    shape([[-26,-26],[-23,-32],[-20,-34],[-23,-30]],shade);
    shape([[6,-36],[12,-34],[16,-30],[11,-33]],shade);
    shape([[8,-33],[13,-31],[17,-27],[12,-30]],shade);
    shape([[-28,-22],[-18,-19],[-21,-10],[-25,-4],[-24,-1],[-30,-1],[-28,-8]],hide);
    shape([[12,-21],[20,-20],[19,-12],[15,-6],[16,-2],[10,-1],[11,-9]],hide);
    shape([[-30,-3],[-24,-4],[-24,-1],[-31,0]],'#47463f');
    shape([[10,-3],[16,-4],[16,-1],[10,0]],'#47463f');
    shape([[-32,-30],[-39,-32],[-40,-37],[-37,-40],[-33,-39],[-33,-36],[-36,-36],[-36,-38],[-38,-36],[-37,-34],[-32,-34]],shade);
    ctx.translate(21,-31);
    ctx.rotate((fed ? .44 : .02) + Math.sin(time * (fed ? .0034 : .0016) + x) * (fed ? .09 : .06));
    shape([[-6,-4],[0,-10],[10,-8],[16,-1],[26,5],[27,11],[19,13],[9,12],[0,7],[-5,4]],hide);
    shape([[0,-8],[1,-17],[8,-14],[9,-6],[5,-2]],shade);
    shape([[3,-13],[6,-11],[5,-6]],pale ? '#bc9884' : '#928273');
    shape([[21,5],[27,4],[29,7],[28,11],[23,12]],pale ? '#ac8978' : '#918071');
    rect(26,7,1.5,2,'#493f39'); rect(12,-3,2,1.5,'#322f2b');
    ctx.restore();
  }

  function feedPail(x,y,full) {
    ctx.save();
    ctx.translate(x,y);
    ctx.beginPath(); ctx.arc(0,-11,8,Math.PI,2*Math.PI);
    ctx.strokeStyle = '#47483f'; ctx.lineWidth = 1.8; ctx.stroke();
    shape([[-10,-12],[10,-13],[8,1],[-7,2]],'#756653');
    shape([[-10,-12],[-6,-15],[6,-15],[10,-13],[6,-10],[-6,-10]],full ? '#b99f72' : '#48483e');
    shape([[-8,-6],[9,-7],[9,-5],[-8,-4]],'#40463f');
    rect(-5,-9,1,9,'#a49071');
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

  function chimneySmoke(x, y, scale, phase) {
    // The smoke lifts straight out of the pot before the wind carries it to the right.
    const curl = Math.sin(time * .0012 + phase);
    const tip = Math.sin(time * .0012 + phase - 1.4);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(-.8, 0);
    ctx.bezierCurveTo(-1, -5, 1 + curl, -8, 6, -10 + curl);
    ctx.bezierCurveTo(10, -12 + curl, 13, -11 + tip, 20 + tip, -16 + tip);
    ctx.strokeStyle = 'rgba(86, 97, 94, .42)';
    ctx.lineWidth = .55;
    ctx.stroke();
    ctx.bezierCurveTo(14, -14 + tip, 11, -9 + curl, 7, -8 + curl);
    ctx.bezierCurveTo(3 + curl, -7, .8, -3, .8, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(204, 207, 192, .64)';
    ctx.fill();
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
  if (scene === 'ferried') {
    drawPlayer();
    return;
  }
  if (isEnding(scene)) return;
  if (scene === 'pigsty' || scene === 'pigstyDay') {
    const fed = scene === 'pigstyDay' || flags.has('pigsFed');
    if (scene === 'pigstyDay') {
      // Narrow patches of morning light fall across the bedding below the slats.
      for (const x of [291,316,339]) {
        shape([[x,191],[x+10,190],[x-3,207],[x-8,207],[x-17,211]],'#d6cba43f');
      }
    }
    swine(358,188,.93,1,true,fed);
    swine(501,184,.81,-1,false,fed);
    // The closed hurdle is in front of the pigs. The trough projects into the aisle.
    shape([[291,168],[351,166],[351,172],[291,175]],'#595746');
    shape([[291,189],[351,186],[351,193],[291,196]],'#595746');
    shape([[295,188],[344,171],[344,176],[298,193]],'#77735b');
    shape([[355,166],[446,162],[551,158],[552,165],[449,168],[355,173]],'#545545');
    shape([[355,186],[450,182],[552,178],[552,185],[449,189],[355,193]],'#5a5947');
    shape([[356,166],[551,158],[546,160],[357,168]],'#a59c7d');
    shape([[294,168],[346,166],[341,168],[294,170]],'#a59c7d');
    for (const [x,y] of [[288,167],[350,165],[548,157]]) {
      shape([[x-1,y-5],[x+5,y-7],[x+7,y-4],[x+7,y+37],[x,y+39]],'#494d40');
      shape([[x,y-4],[x+3,y-5],[x+3,y+22],[x+1,y+33]],'#908a70');
      rect(x+2,y+2,2,2,'#333b33');
    }
    shape([[340,173],[357,171],[356,174],[341,176]],'#383f39');
    shape([[387,178],[473,174],[487,179],[389,185],[377,182]],'#a09473');
    shape([[388,179],[472,176],[479,179],[391,182],[383,182]],fed && scene !== 'pigstyDay' ? '#baa076' : '#514b3b');
    shape([[377,182],[389,185],[487,179],[482,191],[391,198],[381,194]],'#70624d');
    shape([[389,185],[392,197],[396,197],[394,185]],'#554e3e');
    shape([[402,189],[447,185],[464,185],[419,190]],'#938467');
    shape([[390,184],[445,181],[433,183],[395,186]],'#c0b292');
    shape([[471,181],[475,180],[472,191],[469,192]],'#514e41');
    shape([[405,194],[422,191],[437,191],[424,193]],'#514e41');
    if (fed) feedPail(376,203,false);
    else if (!flags.has('hasPail')) feedPail(165,202,true);
    drawPlayer();
    if (!fed && flags.has('hasPail')) feedPail(player.x+12*player.facing,player.y-14,true);
    return;
  }
  if (scene === 'loft' || scene === 'loftDay') {
    if (scene === 'loftDay' && !flags.has('brooch') && !flags.has('returnedBrooch') && !flags.has('paidByRing')) {
      shape([[466,204],[482,201],[487,201],[477,204]],'#cfaa5d');
      shape([[479,201],[476,199],[470,200],[476,198],[481,200]],'#ecd48a');
    }
    drawPlayer();
    return;
  }
  if (outdoorScene(scene)) {
    if (onForestRoad(scene)) {
      chimneySmoke(439.5,84.2,.72,2);
      chimneySmoke(418,86.5,.95,0);
    } else if (scene === 'dusk' || scene === 'yard') {
      chimneySmoke(519,32.8,2.1,0);
    }
    if (scene === 'landing') {
      ctx.save();
      ctx.translate(318,206);
      shadow(12,0,17);
      // His coat rests on the plank, with the mitten spread over his raised knee.
      shape([[-9,-25],[0,-26],[11,-21],[10,-5],[15,-3],[15,0],[5,0],[4,-16],[-8,-19]],'#424b48');
      shape([[-4,-26],[3,-28],[20,-27],[24,-23],[20,-7],[26,-5],[27,-2],[15,-2],[15,-19],[2,-17],[-7,-20]],'#38423f');
      shape([[-10,-58],[4,-60],[10,-51],[8,-36],[13,-20],[-14,-18],[-9,-39]],'#616c62');
      shape([[-7,-54],[-4,-51],[-10,-23],[-13,-20]],'#8d9281');
      shape([[-2,-72],[7,-72],[7,-66],[10,-63],[7,-62],[6,-57],[0,-56],[-4,-62]],'#b9a389');
      shape([[-8,-70],[-5,-77],[4,-79],[8,-74],[8,-71],[13,-70],[11,-68],[-8,-67]],'#50544b');
      shape([[10,-26],[10,-32],[13,-32],[14,-30],[15,-35],[19,-36],[22,-32],[21,-26],[17,-24]],'#986d57');
      shape([[-5,-51],[1,-50],[4,-40],[14,-34],[12,-31],[-1,-35],[-4,-40]],'#7d8676');
      rect(12,-35,5,4,'#b9a389');
      ctx.restore();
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
  if (morning) {
    // The bank of ash lies on the front lip of the stone, clear of the new fire.
    shape([[184,185],[190,182],[196,183],[201,180],[206,182],[213,185],[205,188],[188,188]],'#aaa998');
    if (flags.has('bell')) {
      shape([[201,183],[198,186],[189,188],[196,185]],'#7f8074');
    } else {
      shape([[193,184],[198,179],[204,178],[203,181],[198,184]],'#b9a16e');
      rect(199,180,3,1,'#4f5045');
    }
  }

  if (dreaming) {
    shape([[203,175],[222,164],[228,163],[225,168],[206,180],[202,179]],'#b59a60');
    shape([[204,175],[222,165],[225,165],[206,176]],'#e0cf92');
    rect(214,171,2,2,'#544f43');
    rect(219,168,2,2,'#544f43');
  }
  if (dreaming || morning) {
    // The hooked poker rests against the jamb.
    shape([[236,179],[237,179],[240,150],[243,149],[242,147],[238,148]],'#858a83');
  }
  if (scene === 'evening') {
    shape([[191,167],[203,166],[207,169],[205,175],[201,178],[195,178],[191,174]],'#333c39');
    shape([[191,167],[195,165],[202,165],[206,167],[203,169],[195,169]],'#9c8665');
  }

  // The same oak bench serves for sitting by day and sleeping under the ladder.
  shape([[504,197],[586,186],[613,192],[523,205]],'#a08b6a');
  shape([[504,197],[523,205],[613,192],[613,198],[525,212],[503,204]],'#625440');
  shape([[508,204],[515,206],[513,222],[507,224]],'#514d42');
  shape([[598,199],[605,197],[606,214],[600,216]],'#514d42');
  if (hasBed(flags) || dreaming || morning) {
    shape([[507,197],[586,187],[609,192],[526,205],[524,210],[515,205]],'#c8c2aa');
    shape([[541,194],[580,189],[602,194],[558,202],[557,207],[543,203]],'#858973');
  }

  if (!dreaming) drawInnkeeper(morning);
  drawCounter();
  if (!dreaming) {
    shape([[382,157],[386,155],[385,152],[392,151],[391,155],[395,156],[395,158],[382,159]],'#9c8968');
    if (!lightInHand) candle(388,154);
    if (scene === 'evening') {
      // A quiet sip every few seconds among otherwise settled silhouettes.
      const sip = Math.max(0, Math.cos(time * .00067)) ** 4;
      drawDrinker(349,201,['#626b62','#444c47','#939686'],'grey',-.20);
      drawDrinker(305,205,['#70604f','#50493d','#9e8968'],'kerchief',-.48);
      drawDrinker(261,209,['#675953','#484746','#847268'],'cap',-.08 - .76*sip);
    }
    if (scene === 'evening' && flags.has('served')) {
      shape([[448,156],[468,155],[465,161],[460,163],[452,162]],'#745744');
      shape([[448,156],[452,153],[463,152],[469,155],[462,158],[452,158]],'#544b3f');
      if (!flags.has('ate')) {
        shape([[452,156],[459,154],[465,155],[461,157],[454,157]],'#aa915e');
        shape([[464,157],[467,149],[470,148],[471,150],[467,158]],'#a2865e');
      }
    }
    if (morning && !flags.has('breakfast')) loaf(450,156);
  }
  drawPlayer();
}
