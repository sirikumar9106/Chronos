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
