// Generate the hill wind and hearth locally.
globalThis.InnAmbience = (() => {
  let context, windFilter, windLevel, hearthLevel, paperLevel;
  let room = 'dusk';
  let rustling = false;
  let raven;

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
    // One call from the NPS Grand Teton field recording, trimmed and filtered.
    // https://www.nps.gov/subjects/sound/sounds-common-raven.htm
    raven = new Audio('audio/raven.wav');
    const rate = context.sampleRate;
    windFilter = context.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.Q.value = 0.5;
    windLevel = context.createGain();
    hearthLevel = context.createGain();
    paperLevel = context.createGain();
    for (const level of [windLevel, hearthLevel, paperLevel]) {
      level.gain.value = 0;
      level.connect(context.destination);
    }
    windFilter.connect(windLevel);

    const wind = new Float32Array(rate * 6);
    const hearth = new Float32Array(rate * 9);
    for (let i = 0; i < wind.length; i++) {
      const swell = 0.8 + 0.2 * Math.sin(2 * Math.PI * i / wind.length);
      wind[i] = (Math.random() * 2 - 1) * swell;
    }
    let rumble = 0;
    for (let i = 0; i < hearth.length; i++) {
      rumble = 0.97 * rumble + 0.03 * (Math.random() * 2 - 1);
      hearth[i] = rumble;
    }
    for (let t = 0.12; t < 8.9; t += 0.14 + Math.random() * 0.7) {
      for (let i = 0; i < rate * 0.045; i++) {
        hearth[Math.floor(t * rate) + i] += (Math.random() - 0.5) * Math.exp(-130 * i / rate);
      }
    }
    loop(wind, windFilter);
    loop(hearth, hearthLevel);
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

  function setRoom(next, hearPaper) {
    if (next !== room) raven?.pause();
    room = next;
    rustling = hearPaper;
    if (!context) return;
    const outdoors = ['dusk','yard'].includes(room);
    const now = context.currentTime;
    windFilter.frequency.setTargetAtTime(outdoors ? 680 : 240, now, 0.18);
    windLevel.gain.setTargetAtTime(outdoors ? 0.12 : 0.014, now, 0.18);
    hearthLevel.gain.setTargetAtTime(outdoors ? 0 : room === 'dream' ? .035 : .15, now, 0.18);
    paperLevel.gain.setTargetAtTime(rustling ? .045 : 0, now, 0.12);
  }

  async function play(enabled) {
    if (!enabled) raven?.pause();
    if (enabled && !context) build();
    if (context) await (enabled ? context.resume() : context.suspend());
  }
  function callRaven(replay) {
    if (!raven || (!replay && !raven.paused)) return;
    raven.currentTime = 0;
    // The scene interaction still works when the browser blocks media playback.
    raven.play().catch(() => {});
  }
  return { play, setRoom, callRaven };
})();
