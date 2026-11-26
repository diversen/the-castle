// A limited-palette winter landscape and two views of the same inn.
function drawCastleScene(ctx, place, node, player, time, resting = false) {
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
  function figure(footX, footY, coat, hat) {
    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(1.3, 1.3);
    shadow(0,0,13);
    rect(-7,-24,6,22,'#353837');
    rect(2,-24,6,22,'#292f30');
    rect(-9,-3,8,4,'#202628');
    rect(2,-3,10,4,'#202628');
    shape([[-8,-45],[7,-46],[13,-19],[-12,-19]],coat);
    rect(-12,-29,4,6,'#b59475');
    rect(7,-28,4,6,'#b59475');
    rect(-5,-56,12,12,'#c8a783');
    rect(-7,-57,4,11,'#74624e');
    rect(3,-51,2,2,'#3b3935');
    rect(6,-50,3,3,'#bb9677');
    rect(-7,-60,14,5,hat);
    rect(-8,-56,18,3,hat);
    rect(-6,-45,14,3,'#93806a');
    ctx.restore();
  }
  function drawSchwarzer(x, y, receiverRaised = false) {
    ctx.save();
    ctx.translate(x,y);
    shadow(0,0,13);
    // Narrow town trousers, one polished shoe turned towards the straw sack.
    shape([[0,-32],[9,-32],[9,-20],[13,-5],[7,-3],[3,-16]],'#404847');
    shape([[-9,-31],[2,-32],[0,-18],[-4,-5],[-10,-4],[-8,-20]],'#535750');
    shape([[-10,-7],[-3,-6],[-4,-1],[-16,0],[-17,-2],[-12,-4]],'#242e32');
    shape([[6,-6],[12,-6],[14,-1],[3,-1],[2,-3]],'#242e32');
    shape([[-15,-2],[-10,-4],[-6,-4],[-10,-2]],'#8f9080');

    // The far arm drops behind the skirt of the coat.
    shape([[5,-58],[10,-55],[14,-38],[12,-27],[8,-28],[9,-39]],'#384346');
    shape([[9,-30],[13,-30],[13,-25],[11,-23],[9,-25]],'#aa947d');
    shape([[-7,-60],[1,-61],[8,-58],[10,-51],[6,-40],[11,-26],
           [4,-27],[0,-32],[-2,-27],[-12,-25],[-10,-42],[-12,-50]],'#394548');
    shape([[-8,-58],[-4,-61],[2,-58],[-4,-48]],'#bcbba7');
    shape([[-6,-57],[-3,-57],[-3,-54],[-5,-49],[-6,-53]],'#493f37');
    shape([[3,-59],[7,-56],[1,-52],[3,-51],[-6,-39],[-2,-52]],'#738079');
    shape([[-10,-39],[-5,-38],[-9,-29]],'#66716a');
    rect(-4,-42,2,2,'#a19c82');

    // Swept-back hair and a long, clean-shaven jaw in left profile.
    shape([[-8,-74],[-2,-78],[6,-75],[7,-66],[3,-61],[1,-58],[-6,-59],
           [-9,-62],[-9,-65],[-13,-66],[-9,-70]],'#c4a68a');
    shape([[-10,-72],[-10,-77],[-5,-81],[1,-80],[4,-82],[8,-79],[10,-73],
           [8,-66],[4,-64],[3,-70],[-1,-72],[-5,-75]],'#283237');
    shape([[-8,-76],[-4,-79],[4,-79],[-2,-77]],'#828a80');
    shape([[-10,-71],[-5,-70],[-4,-68],[-10,-69]],'#414846');
    shape([[-8,-63],[-4,-63],[1,-65],[-2,-61],[-6,-60]],'#9b8471');

    if (receiverRaised) {
      // A single bent sleeve connects the shoulder to the hand at his ear.
      shape([[3,-55],[8,-55],[9,-49],[-3,-39],[-10,-40],[-10,-53],
             [-6,-55],[-5,-46]],'#5b6762');
      shape([[-11,-55],[-5,-56],[-5,-52],[-10,-51]],'#b4b39f');
      shape([[-6,-69],[-2,-70],[1,-67],[-1,-64],[-4,-64],[-7,-57],
             [-5,-54],[-8,-51],[-13,-54],[-12,-58],[-10,-59]],'#222d32');
      shape([[-8,-63],[-4,-62],[-5,-58],[-9,-54],[-12,-55],[-11,-60]],'#c1a388');
      shape([[-7,-68],[-3,-69],[-2,-68],[-6,-66]],'#91988a');
    } else {
      shape([[3,-56],[8,-55],[9,-48],[6,-37],[-3,-32],[-6,-36],[1,-41]],'#58645f');
      shape([[-6,-37],[-2,-33],[-5,-31],[-8,-35]],'#b4b39f');
      shape([[-8,-35],[-4,-32],[-7,-29],[-12,-30],[-14,-32]],'#c1a388');
    }
    ctx.restore();
  }
  function drawInnkeeper(daylight) {
    ctx.save();
    ctx.translate(326,199);
    const linen = daylight ? '#b1b3a1' : '#ab9e83';
    const skin = daylight ? '#beaa92' : '#c4a486';
    shadow(0,0,15);

    // One knee bends toward the door; the other boot takes his weight.
    shape([[-10,-29],[1,-28],[-4,-16],[-8,-5],[-14,-5],[-11,-18]],'#4f514b');
    shape([[0,-28],[11,-27],[10,-15],[12,-5],[4,-4],[1,-16]],'#353f40');
    shape([[-14,-7],[-7,-6],[-8,-1],[-18,0],[-17,-3],[-14,-4]],'#293237');
    shape([[4,-8],[11,-7],[13,-2],[12,0],[1,0],[0,-2],[4,-4]],'#293237');

    shape([[-7,-57],[1,-59],[9,-56],[14,-49],[13,-35],[16,-25],
           [7,-23],[-1,-26],[-11,-24],[-13,-35],[-12,-49]],'#424c49');
    shape([[-6,-55],[-2,-58],[2,-55],[-2,-47]],linen);
    shape([[-5,-49],[-1,-45],[3,-54],[5,-53],[1,-41],[-7,-40]],'#73796c');
    // A tied waist apron, with a dark turned edge and two cuts in the linen.
    shape([[-11,-38],[10,-37],[13,-27],[11,-15],[4,-16],[-3,-14],[-14,-16]],linen);
    shape([[-11,-38],[10,-37],[11,-34],[-12,-35]],'#717468');
    shape([[6,-33],[10,-31],[11,-16],[6,-17],[8,-22]],'#787b6e');
    shape([[-9,-31],[-7,-32],[-11,-18]],'#d0c5ab');

    // He holds a pewter cup in front of his apron, turned towards K.
    shape([[-10,-52],[-6,-48],[-9,-40],[-13,-37],[-16,-40],[-15,-46]],'#686f64');
    shape([[-15,-42],[-10,-41],[-10,-37],[-14,-36]],skin);
    shape([[-11,-43],[-4,-44],[-3,-37],[-5,-35],[-10,-36]],'#485655');
    shape([[-11,-43],[-4,-44],[-4,-42],[-10,-41]],'#c2bd9f');
    shape([[6,-54],[11,-53],[15,-46],[17,-39],[12,-36],[6,-40],[9,-44]],'#56615c');
    shape([[10,-43],[15,-45],[17,-40],[12,-37],[8,-38]],linen);
    shape([[10,-39],[13,-36],[8,-33],[0,-34],[-5,-37],[-4,-39],[2,-37]],skin);

    // The brim, brow and cheek each read as a single cut at game scale.
    shape([[-8,-70],[-3,-75],[5,-73],[8,-67],[6,-61],[2,-57],[-3,-56],
           [-8,-59],[-8,-63],[-12,-64],[-9,-68]],skin);
    shape([[0,-71],[7,-72],[8,-67],[5,-62],[1,-61],[-1,-63],[2,-66]],'#62665e');
    shape([[-9,-62],[-5,-62],[-2,-60],[2,-61],[0,-58],[-4,-57],[-8,-59]],'#797467');
    shape([[-10,-69],[-6,-70],[-4,-69],[-9,-67]],'#353d3e');
    shape([[-13,-71],[-9,-73],[-8,-76],[-2,-79],[5,-78],[9,-74],[8,-70],
           [1,-71],[-7,-70]],'#303b3e');
    shape([[-8,-75],[-2,-78],[4,-77],[0,-76]],'#8e9385');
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

  function drawRestingPlayer() {
    // His pack takes the weight of his head, lifting his profile off the straw.
    shape([[125,222],[127,215],[135,212],[147,214],[150,222],[145,226],[128,228]],'#5c5546');
    shape([[126,218],[130,213],[141,212],[146,215],[139,220],[131,222]],'#988d70');
    shape([[130,221],[133,220],[135,226],[132,227]],'#504539');

    // Bent knees and staggered boots keep the pose legible in silhouette.
    shape([[173,214],[186,203],[193,204],[201,214],[210,215],[211,220],[197,221],[188,213],[178,223]],'#34393d');
    shape([[177,219],[190,211],[196,211],[205,221],[211,221],[212,226],[201,226],[191,220],[180,226]],'#696257');
    shape([[203,214],[208,214],[211,208],[214,209],[214,219],[210,221],[204,220]],'#242b30');
    shape([[205,220],[210,220],[214,215],[217,216],[215,224],[211,227],[203,226]],'#51483f');
    shape([[211,225],[216,216],[217,217],[215,224],[211,227],[203,226]],'#89765e');

    shape([[148,211],[155,204],[164,204],[175,211],[183,210],[189,218],
           [186,220],[187,223],[182,222],[178,226],[162,225],[150,222]],'#424a49');
    shape([[149,216],[157,218],[170,220],[181,218],[187,221],[178,226],[158,224]],'#303b3c');
    shape([[172,210],[176,211],[173,225],[169,225]],'#504539');
    shape([[172,213],[176,214],[175,217],[171,216]],'#be9c67');
    ctx.save();
    ctx.translate(143,210);
    ctx.rotate(-1.04);
    drawPlayerProfile(node === 'asleep');
    ctx.restore();
    shape([[150,211],[155,209],[164,214],[172,210],[175,214],[164,220],[153,217]],'#606762');
    shape([[171,211],[175,207],[179,208],[180,211],[174,215]],'#c5a485');

    if (node === 'silence' || node === 'protest') {
      // The blanket comes up to his ear while he listens to the telephone.
      shape([[135,215],[141,207],[146,204],[152,207],[159,203],[168,206],
             [178,211],[188,205],[195,207],[206,221],[199,225],[171,228],[145,224]],'#777368');
      shape([[136,215],[146,204],[152,207],[148,208],[140,218]],'#a59c88');
      shape([[157,215],[167,208],[175,212],[179,214],[168,211]],'#8e8a79');
      shape([[163,225],[187,213],[193,209],[186,217],[173,225]],'#535753');
    }
  }

  function drawPlayer() {
    // Schwarzer describes a ragged traveller in his thirties with a tiny pack and a knotted stick.
    // Das Schloß, chapter I. Clothing, face and ink palette are this game's interpretation.
    const onRoad = ['bridge','school','lane'].includes(place);
    function walkingStick(handX, handY, tipX) {
      shape([[handX-2,handY-5],[handX+1,handY-6],[handX+2,handY-2],[handX+1,handY+3],
             [tipX+2,-13],[tipX,0],[tipX-2,0],[tipX,-14],[handX-2,handY+2]], '#39332b');
      rect(handX-2,handY-5,3,2,'#ab9470');
    }
    const phase = (player.distanceWalked % 64) / 64;
    const angle = phase * Math.PI * 2;
    const weight = Math.min(1, player.speed / 65);
    const reach = .3 + .7 * player.lateral;
    // Sink just after heel strike, then rise as the supporting leg straightens.
    const bob = Math.round(weight * (1 - 1.6 * Math.cos(2 * angle - .9)));
    const sway = Math.sin(angle - .45) * weight;
    const x = Math.round(player.x), y = Math.round(player.y);
    shadow(x,y,16);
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
    shape([[-8,-53],[-2,-53],[elbow,-43],[arm+2,-35],[arm-4,-32],
           [elbow-7,-41]],'#606762');
    rect(arm-4,-35,6,3,'#645744');
    rect(arm-3,-32,5,5,'#c5a485');
    ctx.translate(0,-68);
    drawPlayerProfile(false);
    ctx.restore();
  }
  function roadSign(x,y,left) {
    rect(x+19,y+7,5,48,'#70614e');
    ctx.save();
    ctx.translate(x+(left ? 44 : 0),y);
    ctx.scale(left ? -1 : 1,1);
    shape([[0,0],[32,0],[44,8],[32,16],[0,16]],'#544d43');
    shape([[6,7],[26,7],[26,4],[33,8],[26,12],[26,9],[6,9]],'#e2d8b8');
    ctx.restore();
  }
  if (place === 'school' || place === 'lane') {
    rect(0,0,640,290,'#adbdc3');
    shape([[0,116],[68,78],[146,65],[213,69],[288,94],[470,112],[640,88],[640,220],[0,220]],'#8e9ea1');
    // From this road the castle resembles a cluster of low houses with one round tower.
    for (let i=0;i<8;i++) {
      const x=83+i*15,y=63+Math.abs(i-4)*2;
      rect(x,y,16,12,'#767f7f');
      shape([[x-2,y],[x+4,y-5],[x+13,y-5],[x+18,y]],'#dde0d9');
    }
    rect(150,38,14,28,'#727d7c');
    for (const x of [150,156,161]) rect(x,34,3,6,'#757d7a');
    rect(155,44,3,5,'#c7d4cf');
    rect(0,168,640,122,'#d7dcda');
    shape([[0,214],[203,203],[346,208],[489,189],[640,193],[640,243],[0,271]],'#c1c8c6');
    if (place === 'school') {
      // The barn-like chapel beside the long schoolhouse.
      rect(0,113,150,86,'#827e71');
      shape([[0,83],[75,51],[165,114],[0,114]],'#5d696a');
      shape([[0,80],[75,47],[168,110],[161,112],[74,54],[0,88]],'#e3e5df');
      rect(66,132,27,66,'#535953');
      rect(348,93,292,85,'#89877b');
      shape([[330,97],[369,62],[640,62],[640,97]],'#e1e4df');
      rect(345,96,295,5,'#676f6c');
      for (const x of [389,444,499,554,609]) {
        rect(x,115,23,32,'#535e60');
        rect(x+3,118,17,25,'#a4b2b2');
        rect(x+10,118,2,26,'#666e67');
      }
      for (let x=204;x<640;x+=12) {
        if (x>335 && x<397) continue;
        rect(x,153,3,49,'#606c6b');
        rect(x-1,152,5,3,'#e0e4dd');
      }
      rect(198,165,141,3,'#747e78'); rect(397,165,243,3,'#747e78');
      for (const [x,y,coat] of [[312,207,'#736456'],[333,211,'#767b6a'],[409,213,'#71677a'],[429,207,'#746457']]) {
        ctx.save(); ctx.translate(x,y); ctx.scale(.69,.69);
        figure(0,0,coat,'#575448'); ctx.restore();
      }
      figure(378,210,'#4b5353','#424747');
    } else if (node === 'road' || node === 'bend') {
      // The foreground changes between stretches. The distant tower stays put.
      const first = node === 'road';
      const houseX = first ? 305 : 254;
      rect(houseX,92,202,115,first ? '#817569' : '#827d71');
      shape([[houseX-14,95],[houseX+30,55],[houseX+177,55],[houseX+212,95]],'#616f74');
      shape([[houseX-17,93],[houseX+29,51],[houseX+179,51],[houseX+184,57],
             [houseX+32,57],[houseX-7,94]],'#eceee9');
      const wx = houseX + (first ? 54 : 94);
      rect(wx,117,50,54,'#545953');
      rect(wx+4,121,42,46,first ? '#d0dbdb' : '#91a6ae');
      rect(wx+24,120,4,49,'#67716d');
      rect(wx+3,143,44,3,'#67716d');
      if (!first) shape([[wx-17,121],[wx-3,126],[wx-8,171],[wx-22,166]],'#575a4d');
      rect(wx-4,170,58,4,'#e6e9e4');
      if (!first) shape([[400,219],[442,183],[482,161],[496,161],[459,194],[441,222]],'#aebbbb');
      roadSign(first ? 578 : 408,145,false);
    } else {
      rect(470,80,170,139,'#766d5f');
      shape([[448,84],[498,39],[640,39],[640,83]],'#e5e7e0');
      rect(469,81,171,6,'#585d58');
      rect(489,109,60,52,'#4e534d');
      rect(494,114,50,42,'#a8bdc4');
      rect(518,113,4,44,'#686f66');
      rect(492,134,54,4,'#686f66');
      rect(485,158,67,5,'#e5e8e3');
      rect(569,112,49,107,['opened','doorway'].includes(node) ? '#383933' : '#5c5145');
      if (['opened','doorway'].includes(node)) {
        figure(591,217,'#78634c','#a89b88');
        if (node === 'doorway') shape([[580,214],[602,215],[562,244],[536,244]],'#9a8467');
      }
      shape([[80,194],[233,183],[350,164],[400,158],[404,170],[335,194],[330,206],[129,214]],'#e9ece6');
      roadSign(408,145,false);
    }
    roadSign(12,159,true);
    drawPlayer();
    return;
  }
  if (place === 'bridge') {
    if (!castleDaylight(node)) {
      ctx.clearRect(0,0,640,290);
      drawPlayer();
      for (let i=0;i<108;i++) {
        const near = i % 3 === 0;
        const x = (i*71 + time*(near ? .012 : .005)) % 640;
        const y = (i*i*17 + i*11 + time*(near ? .031 : .016)) % 290;
        rect(Math.floor(x),Math.floor(y),1,near ? 2 : 1,near ? '#d8e0df' : '#aab6be');
      }
      return;
    }
    const sky = ctx.createLinearGradient(0,0,0,230);
    sky.addColorStop(0,'#8398a1');
    sky.addColorStop(1,'#e1ded0');
    rect(0,0,640,290,sky);
    const stone = '#667579';
    const ridge = '#85979c';
    // Keep the roofline above the fog so it can be picked out from the bridge.
    rect(205,48,77,22,stone);
    rect(211,35,14,26,stone);
    shape([[208,36],[218,19],[228,36]],stone);
    rect(249,31,18,30,stone);
    for (let x=249;x<267;x+=7) rect(x,26,4,7,stone);
    shape([[225,49],[234,39],[250,39],[256,49]],stone);
    for (let x=211;x<280;x+=11) rect(x,53,3,5,'#414f55');
    shape([[0,140],[102,106],[163,112],[212,65],[246,60],[281,64],
           [302,75],[370,95],[640,99],[640,231],[0,231]],ridge);
    // A cut-paper treeline breaks the outline of the hill.
    for (let i=0;i<38;i++) {
      const baseX = i*18 + (i%3)*3;
      const baseY = 146 + Math.round(9*Math.sin(i*.39));
      const height = 11 + (i*7)%16;
      shape([[baseX-7,baseY],[baseX-3,baseY-7],[baseX-5,baseY-7],
             [baseX,baseY-height],[baseX+6,baseY-5],[baseX+3,baseY-5],[baseX+8,baseY]],
            '#738891');
    }
    const snow = '#d8dcd8';
    shape([[0,184],[105,148],[202,159],[318,140],[435,154],[551,121],[640,131],[640,290],[0,290]],snow);
    // A level bridge in elevation. The snow on the deck meets the inn threshold.
    rect(0,219,640,71,'#869da6');
    rect(0,229,640,48,'#aaafb0');
    rect(0,277,352,9,'#4d4c4a');
    for (let x=19;x<350;x+=108) {
      rect(x,285,10,5,'#474b4a');
      shape([[x+9,294],[x+9,287],[x+18,284],[x+29,284]],'#545857');
    }
    shape([[314,282],[373,228],[640,221],[640,290],[305,290]],snow);
    rect(0,225,355,52,snow);
    for (let x=9;x<350;x+=58) {
      rect(x,189,6,39,'#525754');
      rect(x-1,187,8,3,snow);
    }
    rect(0,193,354,5,'#505858');
    rect(0,191,354,2,snow);
    // K. is 80 pixels tall. The inn door has 108 pixels of clearance.
    rect(381,83,259,144,'#776957');
    for (let y=95;y<227;y+=15) rect(381,y,259,2,'#655b51');
    rect(393,81,8,148,'#544e46');
    rect(626,78,8,152,'#544e46');
    rect(572,13,20,44,'#655e58');
    rect(569,10,26,5,snow);
    shape([[362,86],[423,30],[640,30],[640,89]],'#414951');
    shape([[359,84],[421,25],[640,25],[640,34],[426,34],[369,86]],snow);
    rect(374,85,266,6,'#504b44');
    rect(381,224,259,9,'#5e5b53');
    rect(440,116,61,117,'#534b42');
    rect(446,122,49,108,'#433d38');
    rect(449,125,43,103,'#785f4b');
    rect(454,131,33,37,'#56483b');
    rect(454,178,33,43,'#65513f');
    rect(482,172,6,3,'#d3b782');
    rect(435,230,71,5,'#a49b88');
    rect(529,116,64,61,'#4b453d');
    rect(534,121,54,51,'#d4c6a8');
    rect(558,119,4,55,'#72614a');
    rect(532,144,57,4,'#72614a');
    rect(526,175,70,4,snow);
    rect(389,101,36,3,'#423e39');
    rect(393,104,2,8,'#46423b');
    rect(417,104,2,8,'#46423b');
    rect(390,112,33,22,'#55493c');
    // A little bridge painted on the inn sign.
    rect(394,122,25,2,'#ccb58b');
    for (const x of [397,405,414]) rect(x,119,2,10,'#ccb58b');
    roadSign(37,152,false);
    drawPlayer();
    return;
  }
  const morning = place === 'morningInn';
  // The engraved backdrop holds the joinery and furniture. The window, fire
  // and occupied places change with the story.
  ctx.clearRect(0,0,640,290);
  shape([[63,45],[107,43],[108,122],[64,125]], morning ? '#bac7bf' : '#586b70');
  shape([[64,104],[77,94],[91,103],[101,96],[108,101],[108,122],[64,125]],
    morning ? '#81918c' : '#36494f');
  shape([[64,104],[77,92],[94,103],[90,105],[77,98],[64,108]],
    morning ? '#e4e6d5' : '#82908b');
  shape([[64,68],[73,77],[80,80],[87,79],[80,82],[72,80],[64,74]],'#35474a');
  shape([[73,79],[76,69],[75,61],[78,69],[76,80]],'#35474a');
  shape([[82,43],[86,43],[87,123],[83,124]],'#354143');
  shape([[63,82],[108,79],[108,83],[63,86]],'#354143');
  if (morning) {
    // A sash shadow divides the two patches of winter light on the floor.
    shape([[109,204],[133,203],[221,255],[178,258]],'#e0ddbc39');
    shape([[138,203],[161,202],[275,252],[229,255]],'#e0ddbc39');
  }
  if (node === 'threshold' || node === 'loft') {
    shape([[555,30],[560,22],[580,19],[598,24],[597,32]],'#a59068');
    rect(582,30,2,10,'#c1a778');
  }
  const flicker = Math.round(2*Math.sin(time*.006) + Math.sin(time*.013));
  shape([[204,178],[208,165-flicker],[213,170],[218,158+flicker],[225,178]],'#c57f48');
  shape([[209,178],[212,169+flicker],[215,173],[219,165-flicker],[222,178]],'#ecc07b');
  if (node === 'stove' && !resting) {
    const [x, y, w, h] = CastleObjects.sack.bounds;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w * .42, h * .31, -.08, 0, 2 * Math.PI);
    ctx.fillStyle = '#e8ba721c';
    ctx.fill();
    ctx.strokeStyle = '#eac58f99';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 6]);
    ctx.stroke();
    ctx.restore();
  }
  if (!morning && (!['threshold','loft','stove'].includes(node) || resting)) shape([[118,226],[140,210],[199,204],[222,217],[203,226],[127,236]],'#998663');
  if (!morning) {
    shape([[350,84],[368,83],[365,86],[354,87]],'#f0c788');
  }
  const receiverRaised = place === 'call' && ['survey','callback','confirm'].includes(node);
  if (!receiverRaised) {
    rect(131,75,6,24,'#222727');
    rect(130,95,9,5,'#222727');
  }
  const watching = !morning && !['threshold', 'loft', 'stove', 'asleep'].includes(node);
  const bellReaction = ['wait','callback','confirm'].includes(node);
  for (const [x,coat] of [[379,'#61564a'],[492,'#515655']]) {
    // Before K. wakes, the men face each other over their drinks.
    const face = watching || x === 492 ? -1 : 1;
    ctx.save();
    ctx.translate(x + (watching ? -5 : 0),202);
    ctx.scale(face * 1.25,1.25);
    shape([[-13,-42],[-10,-43],[-6,-16],[-7,1],[-10,1],[-10,-16]],'#4e493c');
    shape([[-12,-40],[-4,-41],[-3,-35],[-11,-34]],'#807b65');
    shape([[-10,-17],[13,-18],[13,-14],[-9,-13]],'#928369');
    rect(8,-14,3,15,'#524d41');
    if (morning) { ctx.restore(); continue; }
    shape([[-6,-25],[6,-24],[16,-18],[14,-3],[9,-3],[9,-14],[-6,-16]],'#353b3b');
    shape([[10,-5],[15,-5],[17,-2],[21,-2],[21,0],[9,0]],'#252e30');
    shape([[-8,-40],[-3,-44],[4,-44],[9,-37],[7,-29],[11,-18],[-9,-18],[-6,-27]],coat);
    shape([[-8,-39],[-5,-40],[-6,-27],[-2,-20],[-9,-20]],'#354041');
    shape([[0,-42],[5,-43],[7,-39],[4,-36]],'#96917e');
    shape([[-1,-37],[3,-38],[7,-30],[13,-32],[15,-29],[5,-26]],'#787869');
    shape([[13,-33],[18,-33],[18,-30],[14,-29]],'#bca182');
    ctx.translate(0,bellReaction ? -3 : 0);
    shape([[-5,-51],[4,-53],[6,-50],[6,-48],[9,-46],[6,-45],[4,-41],[0,-41],[-5,-46]],'#b89d80');
    shape([[-5,-51],[0,-51],[-1,-46],[4,-43],[3,-41],[-3,-42],[-6,-47]],'#66665b');
    rect(3,-49,3,1,'#343b3a');
    shape([[-7,-52],[-6,-56],[0,-58],[5,-56],[6,-53],[10,-52],[8,-51],[-8,-50]],'#343d3e');
    shape([[-5,-54],[-2,-56],[3,-56],[-2,-54]],'#828479');
    ctx.restore();
  }
  rect(446,170,28,5,'#896c4d');
  rect(459,175,4,27,'#66503e');
  if (!morning) for (const x of [449,464]) rect(x,163,6,7,'#b3a284');
  drawInnkeeper(morning);
  if (['wake', 'leave'].includes(node)) drawSchwarzer(252,212);
  if (place === 'call') drawSchwarzer(165,198,receiverRaised);
  if (watching || castleDaylight(node)) {
    shape([[78,236],[83,232],[88,233],[109,227],[112,224],[117,225],
           [115,229],[89,236],[84,235],[80,239]],'#5b4533');
    rect(109,226,4,2,'#a28560');
  }
  if (resting) {
    drawRestingPlayer();
  } else {
    drawPlayer();
    if (node === 'stove') {
      const x = Math.round(player.x), y = Math.round(player.y);
      shape([[x-19,y-47],[x-15,y-53],[x-5,y-51],[x+1,y-31],[x-10,y-25],[x-20,y-32]],'#a18c67');
    }
  }
}
