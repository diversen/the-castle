// Mix the indoor and outdoor ambience locally.
globalThis.InnAmbience = (() => {
  let context, windFilter, windLevel, paperLevel;
  let room = 'dusk';
  let rustling = false;
  let raven, hearth, winterWind;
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
    raven = new Audio('audio/raven.wav');
    // Fireplace Burning by AugustSandberg (CC0), edited into a 37-second loop.
    // https://freesound.org/people/AugustSandberg/sounds/508844/
    hearth = new Audio('audio/hearth.mp3');
    hearth.loop = true;
    // Winter wind in conifers, recorded by TRP (CC0). Filtered and crossfaded for looping.
    // https://freesound.org/people/TRP/sounds/575245/
    winterWind = new Audio('audio/winter-wind.ogg');
    winterWind.loop = true;
    winterWind.volume = 0;
    winterWind.onplaying = winterWind.onerror = () => setRoom(room, rustling);
    const rate = context.sampleRate;
    windFilter = context.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.Q.value = 0.5;
    windLevel = context.createGain();
    paperLevel = context.createGain();
    for (const level of [windLevel, paperLevel]) {
      level.gain.value = 0;
      level.connect(context.destination);
    }
    windFilter.connect(windLevel);

    const wind = new Float32Array(rate * 6);
    for (let i = 0; i < wind.length; i++) {
      const swell = 0.8 + 0.2 * Math.sin(2 * Math.PI * i / wind.length);
      wind[i] = (Math.random() * 2 - 1) * swell;
    }
    loop(wind, windFilter);
    // Two dry strokes with a pause between them, as if someone were creasing a page.
    const paper = new Float32Array(rate * 6);
    for (const [start, length] of [[0.3, 0.48], [1.45, 0.32]]) {
      let previous = 0;
      const count = Math.floor(length * rate);
      for (let i = 0; i < count; i++) {
        const noise = Math.random() - 0.5;
        paper[Math.floor(start * rate) + i] = (noise - previous) * Math.sin(Math.PI * i / count) ** 2;
        previous = noise;
      }
    }
    loop(paper, paperLevel);
    setRoom(room, rustling);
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

  function setRoom(next, hearPaper) {
    if (next !== room) raven?.pause();
    room = next;
    rustling = hearPaper;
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
    hearth.muted = outdoors || silent || room === 'pigsty';
    hearth.volume = room === 'dream' || room === 'loft' ? .12 : .55;
    paperLevel.gain.setTargetAtTime(rustling ? .045 : 0, now, 0.12);
  }

  async function play(enabled) {
    if (enabled && !context) build();
    if (!context) return;
    if (enabled) {
      // Use a media element so the recording also plays when index.html opens from disk.
      hearth.play().catch(() => {});
      winterWind.play().catch(() => setRoom(room, rustling));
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

  return { play, setRoom, callRaven, playFootstep };
})();
