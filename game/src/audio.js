// Tiny WebAudio sound effects, synthesized live: no audio files, works
// offline, and stays silent until the first click unlocks the context.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  card() { tone(520, 0.09, 'triangle', 0.08, 760); },
  hit() { tone(180, 0.14, 'square', 0.1, 70); },
  block() { tone(320, 0.12, 'triangle', 0.1, 240); },
  hurt() { tone(140, 0.2, 'sawtooth', 0.1, 60); },
  draw() { tone(700, 0.06, 'sine', 0.05, 900); },
  gold() { tone(990, 0.1, 'sine', 0.08); tone(1320, 0.14, 'sine', 0.08, null, 0.07); },
  heal() { tone(523, 0.16, 'sine', 0.08); tone(784, 0.2, 'sine', 0.08, null, 0.1); },
  death() { tone(300, 0.4, 'triangle', 0.12, 50); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.1, null, i * 0.16)); },
  click() { tone(600, 0.05, 'sine', 0.05); },
};
