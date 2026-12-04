// audio.js — all sound is synthesized with WebAudio in code; no audio files.
// Created lazily on the first user gesture so browsers allow it.
let ctx = null;
let thrustGain = null;
let thrustOsc = null;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  // Low filtered sawtooth hum for the engine, gain driven by thrust.
  thrustOsc = ctx.createOscillator();
  thrustOsc.type = 'sawtooth';
  thrustOsc.frequency.value = 55;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 240;
  thrustGain = ctx.createGain();
  thrustGain.gain.value = 0;
  thrustOsc.connect(filter).connect(thrustGain).connect(ctx.destination);
  thrustOsc.start();
  return ctx;
}

/** Call from any user gesture (key/click) to unlock sound. */
export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') c.resume();
}

/** Engine hum follows thrust: 0 = silent, 1 = full. */
export function setThrustSound(level) {
  if (!ctx || !thrustGain) return;
  thrustGain.gain.setTargetAtTime(level * 0.06, ctx.currentTime, 0.08);
  if (thrustOsc) thrustOsc.frequency.setTargetAtTime(50 + level * 30, ctx.currentTime, 0.1);
}

function blip(freq, dur, type, vol, slideTo) {
  const c = ensureCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

/** Scan ping: a soft sweep upward. */
export function playScan() {
  blip(520, 0.5, 'sine', 0.12, 1180);
}

/** Discovery chime: two rising notes. */
export function playDiscovery() {
  blip(660, 0.25, 'triangle', 0.14);
  setTimeout(() => blip(990, 0.4, 'triangle', 0.14), 110);
}

/** Ore pickup blip. */
export function playCollect() {
  blip(880, 0.12, 'square', 0.06, 1320);
}

/** Win fanfare: three notes. */
export function playWin() {
  blip(523, 0.3, 'triangle', 0.14);
  setTimeout(() => blip(659, 0.3, 'triangle', 0.14), 140);
  setTimeout(() => blip(784, 0.55, 'triangle', 0.16), 280);
}
