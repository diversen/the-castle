// Mix the indoor and outdoor ambience locally.
globalThis.InnAmbience = (() => {
  let context, windFilter, windLevel;
  let room = 'dusk';
  let raven, hearth, winterWind, ferryWater, pigs, loft;
  let soundEnabled = false;
  let windFade, windTarget;
  let footstepBuffer;
  const footstepVolume = 0.5;

  function makeFootstep() {
    const rate = context.sampleRate;
    const duration = 0.16;
    const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
    const samples = buffer.getChannelData(0);
    let grain = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      grain += (Math.random() * 2 - 1 - grain) * 0.09;
      const heel = Math.min(1, t / 0.008) * Math.exp(-32 * t);
      const contact = heel * (0.042 * Math.sin(2 * Math.PI * 115 * t) + 0.09 * grain);
      samples[i] = footstepVolume * contact * Math.min(1, (duration - t) / 0.012);
    }
    return buffer;
  }

  function loop(samples, output) {
    const buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(output);
    source.start();
  }

  function build() {
    context = new AudioContext();
    footstepBuffer = makeFootstep();
    // One call from the NPS Grand Teton field recording, trimmed and filtered.
    // https://www.nps.gov/subjects/sound/sounds-common-raven.htm
    raven = new Audio('audio/raven.wav?v=0.1.5');
    // Fireplace Burning by AugustSandberg (CC0), edited into a 37-second loop.
    // https://freesound.org/people/AugustSandberg/sounds/508844/
    hearth = new Audio('audio/hearth.mp3?v=0.1.5');
    hearth.loop = true;
    // Winter wind in conifers, recorded by TRP (CC0). Filtered and crossfaded for looping.
    // https://freesound.org/people/TRP/sounds/575245/
    winterWind = new Audio('audio/winter-wind.ogg?v=0.1.5');
    winterWind.loop = true;
    winterWind.volume = 0;
    winterWind.onplaying = winterWind.onerror = () => setRoom(room);
    // Gentle river waves, recorded by TRP (CC0), levelled and crossfaded for looping.
    // https://freesound.org/people/TRP/sounds/577323/
    ferryWater = new Audio('audio/ferry-water.ogg?v=0.1.5');
    ferryWater.loop = true;
    ferryWater.volume = .38;
    // Two pigs recorded by bruno.auzet (CC0), filtered to quiet the birds and insects.
    // https://freesound.org/people/bruno.auzet/sounds/692838/
    pigs = new Audio('audio/pigsty.ogg?v=0.1.5');
    pigs.loop = true;
    pigs.volume = .42;
    // The same CC0 winter wind, muffled under the roof, with soft wood and crockery taps.
    loft = new Audio('audio/loft.ogg?v=0.1.5');
    loft.loop = true;
    loft.volume = .105;
    const rate = context.sampleRate;
    windFilter = context.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.Q.value = 0.5;
    windLevel = context.createGain();
    windLevel.gain.value = 0;
    windLevel.connect(context.destination);
    windFilter.connect(windLevel);

    const wind = new Float32Array(rate * 6);
    for (let i = 0; i < wind.length; i++) {
      const swell = 0.8 + 0.2 * Math.sin(2 * Math.PI * i / wind.length);
      wind[i] = (Math.random() * 2 - 1) * swell;
    }
    loop(wind, windFilter);
    setRoom(room);
  }

  function fadeRecordedWind(target) {
    if (target === windTarget) return;
    windTarget = target;
    cancelAnimationFrame(windFade);
    const from = winterWind.volume;
    const start = performance.now();
    function fade(now) {
      const t = Math.max(0, Math.min(1, (now - start) / 1200));
      winterWind.volume = from + (target - from) * t;
      if (t < 1) windFade = requestAnimationFrame(fade);
    }
    windFade = requestAnimationFrame(fade);
  }

  function setRoom(next) {
    if (next !== room) raven?.pause();
    room = next;
    if (!context) return;
    const outdoors = outdoorScene(room);
    const silent = deathEnding(room);
    const now = context.currentTime;
    windFilter.frequency.setTargetAtTime(outdoors ? 680 : 240, now, 0.18);
    const recorded = !winterWind.paused && !winterWind.error && winterWind.readyState >= 2;
    fadeRecordedWind(outdoors && !silent ? .23 : 0);
    // Retain the muffled indoor wind and cover browsers that cannot play the recording.
    const windVolume = silent ? 0 : outdoors ? (recorded ? 0 : .12) : .014;
    windLevel.gain.setTargetAtTime(windVolume, now, silent ? 0.35 : 0.18);
    hearth.muted = outdoors || silent || room === 'pigsty' || room === 'pigstyDay' || room === 'loftDay';
    hearth.volume = room === 'dream' || room === 'loft' ? .12 : .55;
    syncRoomSounds();
  }

  function syncLoop(track, inRoom) {
    if (soundEnabled && inRoom) {
      if (track.paused) track.play().catch(() => {});
    } else if (!track.paused) track.pause();
  }

  function syncRoomSounds() {
    syncLoop(ferryWater, room === 'landing');
    syncLoop(pigs, room === 'pigsty' || room === 'pigstyDay');
    syncLoop(loft, room === 'loft' || room === 'loftDay');
  }

  async function play(enabled) {
    if (enabled && !context) build();
    if (!context) return;
    soundEnabled = enabled;
    syncRoomSounds();
    if (enabled) {
      // Use a media element so the recording also plays when index.html opens from disk.
      hearth.play().catch(() => {});
      winterWind.play().catch(() => setRoom(room));
      await context.resume();
    } else {
      raven.pause();
      hearth.pause();
      winterWind.pause();
      await context.suspend();
    }
  }
  function callRaven(replay) {
    if (!raven || (!replay && !raven.paused)) return;
    raven.currentTime = 0;
    // The scene interaction still works when the browser blocks media playback.
    raven.play().catch(() => {});
  }

  function playFootstep() {
    if (context?.state !== 'running') return;
    const source = context.createBufferSource();
    source.buffer = footstepBuffer;
    source.playbackRate.value = 0.93 + Math.random() * 0.14;
    source.connect(context.destination);
    source.start();
  }

  function playWhistle() {
    if (context?.state !== 'running') return;
    // Two short breaths, a rest, then the first pitch held.
    for (const [offset, frequency, seconds] of [[0,784,.16],[.22,880,.18],[.68,784,.67]]) {
      const now = context.currentTime + offset;
      const tone = context.createOscillator();
      const level = context.createGain();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      level.gain.setValueAtTime(.0001, now);
      level.gain.exponentialRampToValueAtTime(.10, now + .025);
      level.gain.setValueAtTime(.085, now + seconds - .05);
      level.gain.exponentialRampToValueAtTime(.0001, now + seconds);
      tone.connect(level);
      level.connect(context.destination);
      tone.onended = () => { tone.disconnect(); level.disconnect(); };
      tone.start(now);
      tone.stop(now + seconds);
    }
  }

  return { play, setRoom, callRaven, playFootstep, playWhistle };
})();
