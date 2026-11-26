// Generate the bridge wind, stove and mechanical telephone locally.
globalThis.CastleAmbience = (() => {
  let context, windFilter, windLevel, hearthLevel, bell;
  let room = 'bridge';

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
    const rate = context.sampleRate;
    windFilter = context.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.Q.value = 0.5;
    windLevel = context.createGain();
    hearthLevel = context.createGain();
    for (const level of [windLevel, hearthLevel]) {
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
    bell = context.createBuffer(1, rate, rate);
    const samples = bell.getChannelData(0);
    for (let strike = 0; strike < 7; strike++) {
      const start = Math.floor(strike * .085 * rate);
      const pitch = strike % 2 ? 870 : 1080;
      for (let i = 0; i < rate * .23; i++) {
        const t = i / rate;
        samples[start + i] += Math.exp(-24 * t) *
          (Math.sin(2 * Math.PI * pitch * t) + .34 * Math.sin(2 * Math.PI * pitch * 2.61 * t));
      }
    }
    loop(wind, windFilter);
    loop(hearth, hearthLevel);
    setRoom(room);
  }

  function setRoom(next) {
    room = next;
    if (!context) return;
    const outdoors = ['bridge','school','road','lane'].includes(room);
    const now = context.currentTime;
    windFilter.frequency.setTargetAtTime(outdoors ? 680 : 240, now, 0.18);
    windLevel.gain.setTargetAtTime(outdoors ? 0.12 : 0.014, now, 0.18);
    hearthLevel.gain.setTargetAtTime(outdoors ? 0 : room === 'call' ? .035 : .15, now, 0.18);
  }

  function ring(second) {
    if (context?.state !== 'running') return;
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = bell;
    level.gain.value = second ? .095 : .06;
    source.connect(level);
    level.connect(context.destination);
    source.onended = () => { source.disconnect(); level.disconnect(); };
    source.start();
  }

  async function play(enabled) {
    if (enabled && !context) build();
    if (context) await (enabled ? context.resume() : context.suspend());
  }
  return { play, setRoom, ring };
})();
