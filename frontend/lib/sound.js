let ctx;
let muted = false;

export function setMuted(value) {
  muted = value;
}

// A water-drop blip made in code, so there are no audio files to ship.
export function drop(pitch = 1) {
  if (muted) return;
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.setValueAtTime(320 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(980 * pitch, t + 0.09);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.18);
}

// The sounds of the opening, at the given seconds from now. Returns a function that silences them.
// Browsers keep a page silent until it is touched, so whatever is already in the past once sound is allowed is left out.
export function opening(thuds, ticks) {
  const began = performance.now();
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  const out = ctx.createDynamicsCompressor();
  const level = ctx.createGain();
  level.gain.value = 0.8; // the compressor alone lets the first instant of a hit distort
  out.connect(level);
  let stopped = false;

  const hit = (at, from, to, length, volume, type = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length * 0.6);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + length);
  };
  const crack = (at, type, frequency, length, volume) => {
    const source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = source.buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(out);
    source.start(at);
  };

  ctx.resume().then(() => {
    if (stopped || muted) return;
    level.connect(ctx.destination);
    const zero = ctx.currentTime - (performance.now() - began) / 1000;
    for (const t of thuds.map((t) => zero + t).filter((t) => t >= ctx.currentTime)) {
      hit(t, 150, 34, 0.6, 1); // the weight, then a knock small speakers can play, then the slap of the surface
      hit(t, 320, 90, 0.16, 0.5, 'triangle');
      crack(t, 'lowpass', 900, 0.22, 1.1);
    }
    for (const t of ticks.map((t) => zero + t).filter((t) => t >= ctx.currentTime)) {
      crack(t, 'bandpass', 2600, 0.06, 2.6);
      hit(t, 1900, 1300, 0.07, 0.4, 'square');
      hit(t, 420, 170, 0.16, 0.7, 'triangle'); // the body of a big old clock
    }
  });
  return () => {
    stopped = true;
    level.disconnect();
  };
}

// Call from a tap or key press. True if the browser had been keeping the page silent until now.
export function wake() {
  if (muted || !ctx || ctx.state === 'running') return false;
  ctx.resume();
  return true;
}
