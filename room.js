// Actors and changing details are drawn over the engraved scene backdrops.
function drawCastleScene(ctx, place, node, player, time, resting = false, schoolFinished = false, cottageNode = 'deepSnow') {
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
  function drawSchoolteacher() {
    ctx.save();
    ctx.translate(378,210);
    if (schoolFinished) ctx.scale(-1,1);
    shadow(0,0,13);
    shape([[-7,-31],[1,-31],[-2,-17],[-4,-4],[-10,-3],[-7,-18]],'#50564f');
    shape([[1,-31],[7,-32],[8,-16],[10,-4],[4,-4],[1,-18]],'#323e41');
    shape([[-10,-6],[-4,-5],[-4,-1],[-15,0],[-15,-2]],'#273337');
    shape([[4,-6],[10,-6],[11,-1],[1,-1],[0,-3]],'#273337');
    shape([[-7,-58],[1,-61],[8,-57],[11,-49],[7,-38],[11,-24],[4,-24],
           [0,-28],[-3,-24],[-11,-22],[-9,-40],[-11,-51]],'#414e50');
    shape([[-7,-56],[-3,-60],[2,-58],[-5,-48]],'#c2bd9f');
    shape([[3,-58],[7,-55],[0,-50],[2,-50],[-6,-38]],'#849085');
    shape([[-6,-76],[3,-78],[7,-71],[5,-64],[1,-58],[-5,-60],[-7,-64],
           [-11,-65],[-8,-69]],'#b99f82');
    shape([[-8,-73],[-8,-77],[-5,-80],[3,-81],[8,-77],[8,-69],[5,-65],[3,-71],[0,-74]],'#384446');
    shape([[-7,-76],[-4,-79],[2,-79],[-3,-77]],'#8c9486');
    shape([[-9,-70],[-4,-71],[-2,-69],[-8,-68]],'#455051');
    shape([[-7,-63],[-3,-63],[1,-65],[-2,-61]],'#937e69');
    // A slim clothbound book held in the crook of his arm.
    shape([[-9,-48],[-3,-50],[3,-37],[-6,-34]],'#453e36');
    shape([[-8,-47],[-4,-48],[1,-39],[-6,-36]],'#958b70');
    shape([[5,-54],[10,-51],[9,-42],[5,-36],[-6,-37],[-5,-41],[3,-42]],'#63716d');
    shape([[-6,-41],[-1,-42],[0,-38],[-6,-37],[-9,-39]],'#bda285');
    ctx.restore();
  }
  function drawPupil(x,y,scale,facing,coat,scarf) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(facing*scale,scale);
    shadow(0,0,10);
    shape([[-7,-19],[1,-18],[-1,-3],[-6,-3]],'#46514d');
    shape([[0,-20],[7,-19],[8,-4],[3,-2]],'#384447');
    shape([[-7,-5],[-2,-4],[1,-1],[-7,0]],'#293539');
    shape([[2,-5],[8,-5],[12,-1],[3,0]],'#293539');
    shape([[-5,-39],[3,-41],[8,-36],[8,-27],[11,-16],[2,-14],[-10,-16],[-7,-29]],coat);
    shape([[-5,-38],[4,-40],[7,-37],[2,-34],[4,-26],[0,-27],[-2,-34]],scarf);
    shape([[-5,-36],[-2,-34],[-3,-26],[2,-24],[1,-21],[-7,-23]],'#596560');
    shape([[1,-25],[4,-25],[6,-22],[2,-21]],scarf);
    shape([[-6,-48],[2,-51],[6,-47],[6,-45],[9,-43],[6,-42],[3,-38],[-3,-39],[-6,-42]],'#bd9f81');
    shape([[-7,-45],[-8,-49],[-5,-53],[1,-54],[6,-51],[7,-48],
           [3,-48],[-1,-46],[-3,-42]],'#414d50');
    shape([[-7,-49],[-2,-53],[3,-52],[-2,-50]],'#8d9587');
    rect(4,-46,2,1,'#404848');
    ctx.restore();
  }
  function drawCottageHost(steppedBack) {
    ctx.save();
    ctx.translate(steppedBack ? 603 : 590,steppedBack ? 210 : 217);
    shadow(0,0,13);
    shape([[-8,-28],[1,-27],[-2,-4],[-9,-4]],'#4f514b');
    shape([[0,-28],[8,-27],[11,-4],[4,-4]],'#3c4544');
    shape([[-9,-6],[-3,-5],[-3,-1],[-14,0],[-15,-2]],'#273437');
    shape([[3,-6],[10,-6],[11,-1],[0,0],[-1,-2]],'#273437');
    shape([[-10,-51],[-5,-56],[4,-57],[11,-52],[15,-37],[12,-28],[15,-21],
           [9,-22],[6,-19],[1,-21],[-3,-19],[-11,-21],[-13,-30]],'#756a54');
    shape([[-11,-49],[-7,-57],[1,-59],[9,-55],[11,-50],[6,-52],[3,-48],
           [0,-51],[-6,-46],[-5,-51]],'#a3997e');
    shape([[-11,-40],[-7,-44],[-10,-30],[-8,-23],[-12,-24]],'#504e43');
    shape([[9,-50],[13,-46],[13,-36],[7,-30],[3,-32],[8,-39]],'#58574a');
    shape([[4,-34],[8,-31],[4,-27],[0,-28],[-1,-30]],'#b09b7f');
    shape([[-6,-68],[0,-71],[7,-67],[8,-61],[3,-55],[-2,-54],[-7,-57],
           [-8,-60],[-12,-60],[-9,-63]],'#baa48a');
    shape([[-9,-65],[-9,-70],[-3,-75],[3,-75],[9,-69],[8,-61],[4,-58],[3,-64],[0,-69],[-5,-69]],'#999e8e');
    shape([[-8,-62],[-4,-62],[-2,-61],[3,-62],[1,-57],[-4,-55],[-7,-57]],'#747d70');
    shape([[-9,-65],[-5,-66],[-3,-65],[-8,-64]],'#58605a');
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
      shape([[3,-55],[8,-54],[9,-49],[-3,-40],[-12,-41],[-6,-56],
             [-1,-56],[-5,-47]],'#5b6762');
      shape([[-6,-57],[-1,-57],[-1,-53],[-7,-53]],'#b4b39f');
      shape([[1,-70],[6,-71],[8,-68],[6,-64],[3,-64],[0,-57],
             [2,-54],[-1,-51],[-6,-54],[-5,-58],[-3,-59]],'#222d32');
      shape([[-2,-63],[2,-62],[1,-58],[-3,-54],[-6,-55],[-5,-60]],'#c1a388');
      shape([[1,-68],[5,-70],[6,-68],[2,-66]],'#91988a');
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
    const onRoad = ['bridge','school','road','lane'].includes(place);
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
    if (node === 'atWall' && player.speed === 0 &&
        Math.hypot(x - CastleStreet.lane - CastleObjects.window.stand[0], y - CastleObjects.window.stand[1]) < 2) {
      ctx.translate(0,3);
      ctx.rotate(.14);
    }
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
    ctx.save();
    ctx.translate(x+(left ? 44 : 0),y);
    ctx.scale(left ? -1 : 1,1);
    shape([[18,9],[24,8],[23,55],[18,56]],'#4d5c56');
    shape([[19,15],[21,14],[19,50]],'#a39e85');
    shape([[0,1],[32,-1],[45,7],[33,16],[1,18]],'#394949');
    shape([[0,1],[32,-1],[45,7],[31,2],[1,4]],'#d2d5bf');
    shape([[7,8],[26,7],[26,4],[34,8],[26,13],[26,10],[7,11]],'#dfd8bb');
    ctx.restore();
  }
  if (Object.hasOwn(CastleStreet, place) && castleDaylight(node)) {
    ctx.clearRect(0,0,CastleStreet.lane + 640,290);
    roadSign(578,150,false);
    ctx.save();
    ctx.translate(CastleStreet.school,0);
    roadSign(12,159,true);
    drawPupil(308,205,.92,1,'#736857','#a79a75');
    drawPupil(330,211,1.05,1,'#657568','#b0aa8d');
    drawPupil(429,205,.96,-1,'#6a6058','#ab9676');
    drawPupil(408,212,1,-1,'#505c60','#9e8975');
    drawSchoolteacher();
    if (schoolFinished) roadSign(578,145,false);
    ctx.restore();
    if (schoolFinished) {
      ctx.save();
      ctx.translate(CastleStreet.road,0);
      roadSign(12,159,true);
      roadSign(578,145,false);
      roadSign(888,145,false);
      ctx.restore();
    }
    const cottage = place === 'lane' ? node : cottageNode;
    ctx.save();
    ctx.translate(CastleStreet.lane,0);
    if (cottage !== 'opened' && cottage !== 'doorway') {
      // The door fits the opening in the cottage plate until the latch lifts.
      shape([[570,112],[616,108],[617,212],[572,215]],'#635f50');
      shape([[575,117],[611,114],[612,153],[576,156]],'#475550');
      shape([[576,165],[612,162],[613,205],[577,208]],'#48554f');
      shape([[577,118],[607,116],[580,121],[578,150]],'#90917e');
      shape([[579,158],[586,157],[586,160],[579,161]],'#c1ae84');
    } else {
      drawCottageHost(cottage === 'doorway');
    }
    roadSign(12,159,true);
    ctx.restore();
    // The lane ends in a drift. Walk behind its lip or pass in front of it.
    const behindDrift = player.y < 254 - (player.x - CastleStreet.lane) * .04;
    if (behindDrift) drawPlayer();
    ctx.save();
    ctx.translate(CastleStreet.lane,0);
    shape([[257,242],[321,235],[381,234],[428,230],[479,231],[518,225],
           [549,226],[572,222],[596,225],[536,231],[481,236],[422,234],
           [378,239],[331,239],[279,246]],'#d5dcc9');
    shape([[416,234],[482,235],[534,230],[559,229],[482,238]],'#a4b5a8');
    if (cottage === 'doorway') {
      shape([[580,216],[603,214],[560,246],[533,247]],'#716d5a');
      shape([[580,215],[602,213],[559,242],[533,244]],'#a89979');
      shape([[583,217],[594,215],[552,240],[545,241]],'#867a60');
    }
    ctx.restore();
    if (!behindDrift) drawPlayer();
    return;
  }
  if (place === 'bridge') {
    const width = 640 + CastleBridgeApproach;
    ctx.clearRect(0,0,width,290);
    drawPlayer();
    for (let i=0;i<108;i++) {
      const near = i % 3 === 0;
      const x = (i*71 + time*(near ? .012 : .005)) % width;
      const y = (i*i*17 + i*11 + time*(near ? .031 : .016)) % 290;
      rect(Math.floor(x),Math.floor(y),1,near ? 2 : 1,near ? '#d8e0df' : '#aab6be');
    }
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
  if (receiverRaised) {
    shape([[139,98],[138,126],[142,146],[149,155],[155,157],[162,145],
           [164,144],[157,158],[153,160],[148,157],[140,147],[136,126],[137,98]],'#293438');
  } else {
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
