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
  function figure(footX, footY, coat, hat, pose = 'standing') {
    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(1.3, 1.3);
    shadow(0,0,13);
    rect(-7,-24,6,22,'#353837');
    rect(2,-24,6,22,'#292f30');
    rect(-9,-3,8,4,'#202628');
    rect(2,-3,10,4,'#202628');
    shape([[-8,-45],[7,-46],[13,-19],[-12,-19]],coat);
    if (pose === 'apron') shape([[-5,-39],[4,-39],[9,-18],[-7,-18]],'#ad9d80');
    if (pose === 'receiver') {
      shape([[-8,-43],[-14,-35],[-12,-48],[-15,-49],[-19,-32],[-14,-29],[-5,-38]],coat);
      rect(-15,-51,5,5,'#b59475');
      rect(-13,-55,4,12,'#252a28');
    } else rect(-12,-29,4,6,'#b59475');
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
  function drawPlayer() {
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
      shape([[-10,-55],[8,-55],[13,-47],[15,-23],[2,-22],[0,-25],[-2,-22],[-15,-23],[-12,-47]],'#806c56');
      rect(-11,-38,23,3,'#584a3c');
      if (front) {
        shape([[-8,-55],[0,-49],[-4,-43]],'#b19878');
        shape([[8,-55],[0,-49],[3,-43]],'#ad9170');
        rect(-1,-38,4,3,'#be9c67');
      } else {
        shape([[-10,-52],[10,-52],[9,-46],[0,-43],[-9,-46]],'#95816a');
      }
      const bag = front ? -12 : 8;
      shape([[-bag*0.6,-54],[3-bag*0.6,-54],[bag+3,-33],[bag,-33]],'#544438');
      rect(bag-3,-34,9,11,'#674c36');
      for (const side of [-1,1]) {
        const cuff = -33 - Math.round(side*stride*4);
        rect(side*12-3,-50,6,cuff+50,'#907a62');
        rect(side*12-2,cuff,5,5,'#bb997a');
      }
      rect(-8,-69,16,13,front ? '#c8a584' : '#5e5044');
      if (front) {
        rect(-5,-65,2,2,'#443c35');
        rect(4,-65,2,2,'#443c35');
        rect(-1,-62,3,3,'#ba9474');
      }
      rect(-8,-58,16,4,'#685247');
      shape([[-10,-71],[-7,-79],[6,-80],[10,-72]],'#5a554b');
      rect(-10,-73,20,3,'#403d38');
      rect(-14,-70,28,3,'#726957');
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
    shape([[1,-53],[6,-53],[8-elbow,-43],[10-arm,-35],[6-arm,-33],[2-elbow,-42]],'#665946');
    rect(6-arm,-35,5,5,'#a78a70');
    const hem = Math.round(sway * 2);
    shape([[-8,-55],[5,-57],[10,-51],[10,-38],[14,-23],[0,-22],[-3,-25],[-15+hem,-23],[-11,-42]],'#806c56');
    shape([[-8,-54],[-3,-56],[-4,-39],[-10+hem,-25],[-15+hem,-23]],'#655647');
    shape([[1,-56],[8,-53],[3,-41],[-1,-49]],'#a38a6a');
    rect(-10,-38,21,3,'#504539');
    rect(3,-38,4,3,'#be9c67');
    // A leather map case swings against the far hip.
    shape([[4,-56],[7,-55],[-7,-34],[-10,-35]],'#4e4138');
    const bagX = -14 + Math.round(sway * 2);
    rect(bagX,-35,12,11,'#634934');
    rect(bagX,-35,12,3,'#a08058');
    shape([[-8,-53],[-2,-53],[elbow,-43],[arm+2,-35],[arm-4,-32],
           [elbow-7,-41]],'#918069');
    rect(arm-4,-35,6,3,'#645744');
    rect(arm-3,-32,5,5,'#c5a485');
    rect(-5,-72,14,16,'#c8a584');
    rect(-6,-70,6,12,'#58493f');
    rect(0,-65,3,5,'#d4ae8c');
    rect(6,-66,2,2,'#403b36');
    rect(8,-64,3,4,'#bc9677');
    rect(5,-59,4,1,'#856953');
    rect(-7,-58,13,4,'#685247');
    shape([[-10,-71],[-7,-79],[4,-80],[8,-74],[8,-70]],'#5a554b');
    rect(-9,-73,18,3,'#403d38');
    rect(-12,-70,26,3,'#726957');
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
    const day = castleDaylight(node);
    const sky = ctx.createLinearGradient(0,0,0,230);
    sky.addColorStop(0,day ? '#8398a1' : '#192735');
    sky.addColorStop(1,day ? '#e1ded0' : '#82939c');
    rect(0,0,640,290,sky);
    const stone = day ? '#667579' : '#293b49';
    const ridge = day ? '#85979c' : '#445662';
    // Keep the roofline above the fog so it can be picked out from the bridge.
    rect(205,48,77,22,stone);
    rect(211,35,14,26,stone);
    shape([[208,36],[218,19],[228,36]],stone);
    rect(249,31,18,30,stone);
    for (let x=249;x<267;x+=7) rect(x,26,4,7,stone);
    shape([[225,49],[234,39],[250,39],[256,49]],stone);
    for (let x=211;x<280;x+=11) rect(x,53,3,5,day ? '#414f55' : '#233440');
    shape([[0,140],[102,106],[163,112],[212,65],[246,60],[281,64],
           [302,75],[370,95],[640,99],[640,231],[0,231]],ridge);
    // A cut-paper treeline breaks the outline of the hill.
    for (let i=0;i<38;i++) {
      const baseX = i*18 + (i%3)*3;
      const baseY = 146 + Math.round(9*Math.sin(i*.39));
      const height = 11 + (i*7)%16;
      shape([[baseX-7,baseY],[baseX-3,baseY-7],[baseX-5,baseY-7],
             [baseX,baseY-height],[baseX+6,baseY-5],[baseX+3,baseY-5],[baseX+8,baseY]],
            day ? '#738891' : '#435965');
    }
    if (!day) {
      const mist = ctx.createLinearGradient(0,82,0,153);
      mist.addColorStop(0,'#596b7800');
      mist.addColorStop(.65,'#697a87ce');
      mist.addColorStop(1,'#84949d44');
      rect(0,82,640,71,mist);
    }
    const snow = day ? '#d8dcd8' : '#afbec1';
    shape([[0,184],[105,148],[202,159],[318,140],[435,154],[551,121],[640,131],[640,290],[0,290]],snow);
    // A level bridge in elevation. The snow on the deck meets the inn threshold.
    rect(0,219,640,71,day ? '#869da6' : '#425965');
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
    rect(534,121,54,51,day ? '#d4c6a8' : '#e7bd7e');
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
    if (day) roadSign(37,152,false);
    drawPlayer();
    if (!day) for (let i=0;i<108;i++) {
      const near = i % 3 === 0;
      const x = (i*71 + time*(near ? .012 : .005)) % 640;
      const y = (i*i*17 + i*11 + time*(near ? .031 : .016)) % 290;
      rect(Math.floor(x),Math.floor(y),1,near ? 2 : 1,near ? '#d8e0df' : '#aab6be');
    }
    return;
  }
  const morning = place === 'morningInn';
  rect(0,0,640,290,morning ? '#827b6c' : '#484139');
  for(let y=14;y<204;y+=23) {
    rect(0,y,640,2,'#37342f');
    rect((y*7)%350,y+2,2,21,'#37342f');
  }
  rect(0,198,640,92,morning ? '#888071' : '#595044');
  for(let y=207;y<290;y+=17) rect(0,y,640,2,'#413c35');
  rect(0,8,640,6,'#322e2a');
  rect(0,14,640,2,'#605447');
  rect(0,193,640,5,'#322f2a');
  for (let i=0;i<5;i++) {
    const y=209+i*17;
    for (let x=(i*71)%123;x<640;x+=123) rect(x,y,2,15,'#474038');
  }
  // Crockery and mugs catch the light beside the landlord.
  rect(283,89,92,4,'#8a7357');
  rect(287,93,83,3,'#302d28');
  for(const x of [293,311,348]) {
    rect(x,79,9,10,'#a49880');
    rect(x+9,80,3,2,'#b7ab90');
    rect(x+11,82,1,4,'#a49880');
    rect(x+9,86,3,1,'#a49880');
    rect(x,79,9,2,'#c5b89a');
  }
  // The village door opens onto the same bridge K. crossed on arrival.
  rect(8,98,43,104,'#88745a');
  rect(11,101,37,98,'#34302d');
  rect(15,105,30,90,'#584a3e');
  rect(18,110,24,36,'#685747');
  rect(18,153,24,36,'#493e35');
  rect(38,148,5,3,'#c6a777');
  rect(6,199,47,4,'#9c8a70');
  rect(58,39,56,90,'#24292a');
  rect(63,44,46,80,castleDaylight(node) ? '#c8d6d7' : '#788994');
  if (morning) {
    // Snow-covered roofs establish the hour from inside as well as outside.
    shape([[63,106],[76,96],[92,106],[101,97],[109,104],[109,124],[63,124]],'#a1aeb1');
    shape([[63,106],[76,93],[94,105],[90,107],[76,99],[65,109]],'#eff1df');
    shape([[61,130],[110,130],[266,251],[161,251]],'#ded3af65');
  }
  rect(83,44,4,80,'#353735');
  rect(63,83,46,4,'#353735');
  rect(55,125,62,6,'#79705d');
  // A hatch and a ladder lead to the straw in the loft.
  rect(551,14,53,21,'#302a26');
  rect(554,33,47,4,'#957d59');
  for (const x of [560,590]) rect(x,34,5,165,'#866c4c');
  for (let y=43;y<197;y+=17) rect(562,y,31,4,'#aa8b62');
  if (node === 'threshold' || node === 'loft') {
    shape([[555,30],[560,22],[580,19],[598,24],[597,32]],'#a59068');
    rect(582,30,2,10,'#c1a778');
  }
  rect(208,0,17,126,'#292a27');
  rect(193,121,47,75,'#333631');
  rect(189,120,54,5,'#676953');
  rect(201,155,29,25,'#1e2624');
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
  rect(302,160,110,8,'#876a4a');
  rect(302,160,110,2,'#ad8a5f');
  rect(371,151,8,9,'#aa9679');
  rect(379,153,3,2,'#aa9679');
  rect(380,155,2,3,'#aa9679');
  rect(355,158,12,2,'#c0af91');
  rect(356,157,10,1,'#6b5945');
  rect(310,168,7,37,'#3b352c');
  rect(397,168,7,37,'#3b352c');
  rect(356,0,2,72,'#242825');
  shape([[343,81],[350,70],[366,70],[375,81]],'#292c29');
  if (!morning) {
    rect(350,81,18,4,'#eed59a');
    const lamp = ctx.createRadialGradient(359,87,1,359,87,100);
    lamp.addColorStop(0,'#efc37a44'); lamp.addColorStop(1,'#efc37a00');
    rect(259,0,200,188,lamp);
  }
  // The wall telephone is within earshot of the bed.
  rect(135,62,31,46,'#302e27');
  rect(139,66,23,37,'#846c4d');
  rect(145,73,11,13,'#242928');
  const receiverRaised = place === 'call' && ['survey','callback','confirm'].includes(node);
  if (!receiverRaised) {
    rect(131,75,6,24,'#222727');
    rect(130,95,9,5,'#222727');
  }
  const watching = !morning && !['threshold', 'loft', 'stove', 'asleep'].includes(node);
  const bellReaction = ['wait','callback','confirm'].includes(node);
  for (const [x,coat] of [[379,'#61564a'],[492,'#515655']]) {
    // Before K. wakes, the men face each other over their drinks.
    const face = watching ? -1 : 1;
    ctx.save();
    ctx.translate(x + (watching ? -5 : 0),202);
    ctx.scale(face * 1.25,1.25);
    rect(-11,-40,4,40,'#917354');
    rect(-11,-17,24,4,'#957657');
    rect(8,-14,4,15,'#705a44');
    if (morning) { ctx.restore(); continue; }
    shape([[-7,-25],[6,-24],[16,-18],[14,-3],[9,-3],[9,-14],[-6,-16]],'#353838');
    rect(8,-4,12,4,'#292c2d');
    shape([[-7,-42],[3,-44],[9,-37],[9,-20],[-8,-19]],coat);
    ctx.translate(0,bellReaction ? -3 : 0);
    rect(-4,-53,10,11,'#b79a7c');
    rect(5,-49,3,4,'#b79a7c');
    rect(-6,-56,13,5,'#43403a');
    rect(-7,-52,16,2,'#524c40');
    rect(4,-49,2,1,'#302d29');
    ctx.restore();
  }
  rect(446,170,28,5,'#896c4d');
  rect(459,175,4,27,'#66503e');
  if (!morning) for (const x of [449,464]) rect(x,163,6,7,'#b3a284');
  figure(326,199,'#777465','#4d443a','apron');
  if (['wake', 'leave'].includes(node)) figure(252,212,'#404a48','#373b38');
  if (place === 'call') figure(165,198,'#404a48','#373b38',receiverRaised ? 'receiver' : 'standing');
  if (watching || castleDaylight(node)) {
    shape([[78,236],[83,232],[88,233],[109,227],[112,224],[117,225],
           [115,229],[89,236],[84,235],[80,239]],'#5b4533');
    rect(109,226,4,2,'#a28560');
  }
  if (resting) {
    const covered = node === 'silence' || node === 'protest';
    rect(130,211,19,11,'#534737');
    if (!covered) {
      rect(136,207,13,12,'#c3a385');
      rect(134,206,13,5,'#574c41');
    }
    shape([[covered ? 131 : 148,219],[covered ? 137 : 151,207],[166,207],
           [182,211],[200,211],[210,220],[204,224],[140,224]],'#72665b');
  } else {
    drawPlayer();
    if (node === 'stove') {
      const x = Math.round(player.x), y = Math.round(player.y);
      shape([[x-19,y-47],[x-15,y-53],[x-5,y-51],[x+1,y-31],[x-10,y-25],[x-20,y-32]],'#a18c67');
    }
  }
}
