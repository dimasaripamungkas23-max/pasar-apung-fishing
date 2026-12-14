// Synthesised sound: no audio files, everything is WebAudio oscillators and
// filtered noise — river ambience, cast whoosh, splash, reel clicks, the
// bite alarm, and a little pentatonic catch jingle. Starts on first input
// (browser autoplay rules); M mutes.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambientStarted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
    return true;
  }

  function noiseBuffer(seconds) {
    const buffer = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function startAmbient() {
    if (ambientStarted) return;
    ambientStarted = true;
    // River: looping brown-ish noise through a slow-breathing lowpass.
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(3);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain).connect(filter.frequency);
    src.connect(filter).connect(gain).connect(master);
    src.start();
    lfo.start();
    // Distant market birds now and then.
    const chirp = () => {
      if (!ctx) return;
      tone(1800 + Math.random() * 900, 0.09, 'sine', 0.025, 2400);
      setTimeout(chirp, 2600 + Math.random() * 5200);
    };
    setTimeout(chirp, 1800);
  }

  function tone(freq, seconds, type = 'sine', volume = 0.15, slideTo = null, delay = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + seconds);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + seconds + 0.05);
  }

  function noise(seconds, filterFreq, volume, type = 'bandpass', delay = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(seconds + 0.1);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    src.connect(filter).connect(gain).connect(master);
    src.start(t);
    src.stop(t + seconds + 0.1);
  }

  return {
    unlock: ensure,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    muted: () => muted,
    cast() { noise(0.45, 900, 0.16); tone(320, 0.4, 'sine', 0.05, 720); },
    splash(big = false) { noise(big ? 0.5 : 0.3, big ? 700 : 1100, big ? 0.3 : 0.18, 'lowpass'); },
    nibble() { tone(880, 0.07, 'triangle', 0.08); },
    bite() { tone(1240, 0.12, 'square', 0.07); tone(1560, 0.16, 'square', 0.07, null, 0.1); },
    hook(perfect) {
      noise(0.25, 600, 0.25, 'lowpass');
      if (perfect) [880, 1174, 1568].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, null, i * 0.07));
    },
    reelClick() { tone(2100, 0.03, 'square', 0.03); },
    strain() { tone(140, 0.2, 'sawtooth', 0.05, 110); },
    snap() { noise(0.2, 2600, 0.3, 'highpass'); tone(220, 0.5, 'sawtooth', 0.1, 60); },
    escape() { noise(0.4, 800, 0.2, 'lowpass'); tone(520, 0.45, 'sine', 0.09, 240); },
    catchFish(rarity = 0) {
      const base = [523, 587, 659, 784, 880];
      const notes = rarity >= 3 ? [523, 659, 784, 1046, 1318, 1568] : base.slice(0, 3 + Math.min(2, rarity));
      notes.forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, null, i * 0.09));
      noise(0.35, 900, 0.16, 'lowpass');
    },
    coin() { tone(1568, 0.12, 'square', 0.06); tone(2093, 0.22, 'square', 0.06, null, 0.08); },
    buy() { tone(784, 0.14, 'triangle', 0.12); tone(1046, 0.2, 'triangle', 0.12, null, 0.09); },
    denied() { tone(196, 0.22, 'square', 0.07); },
    dayEnd(win) {
      (win ? [523, 659, 784, 1046] : [392, 349, 311, 262]).forEach((f, i) => tone(f, 0.5, 'triangle', 0.13, null, i * 0.16));
    },
  };
}
