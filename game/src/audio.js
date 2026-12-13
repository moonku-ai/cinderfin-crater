// Tiny WebAudio synth: cast whoosh, plop, bite ping, reel clicks, catch chime,
// plus a slow two-note crater drone. No audio files, everything is generated.

let ctx = null, master = null, droneOn = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startDrone();
  } catch (e) { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}

function noise(dur, vol, filterFreq, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

function startDrone() {
  if (!ctx || droneOn) return; droneOn = true;
  const g = ctx.createGain(); g.gain.value = 0.035; g.connect(master);
  [110, 164.8].forEach((fr, i) => {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = fr;
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.07 + i * 0.05; lg.gain.value = 0.015;
    lfo.connect(lg); lg.connect(g.gain);
    o.connect(g); o.start(); lfo.start();
  });
}

export const sfx = {
  cast()   { noise(0.35, 0.25, 900); tone(700, 0.3, 'sine', 0.06, 240); },
  plop()   { tone(320, 0.18, 'sine', 0.25, 90); noise(0.12, 0.15, 500); },
  nibble() { tone(880, 0.07, 'triangle', 0.12); },
  bite()   { tone(1320, 0.16, 'square', 0.14); tone(1760, 0.2, 'square', 0.12, null, 0.09); },
  hook(perfect) { tone(perfect ? 1560 : 980, 0.22, 'triangle', 0.25, perfect ? 2100 : 1300); noise(0.2, 0.2, 1400); },
  reel()   { noise(0.05, 0.08, 2600); },
  dart()   { noise(0.22, 0.18, 700); tone(200, 0.2, 'sawtooth', 0.05, 120); },
  snap()   { tone(1400, 0.3, 'sawtooth', 0.2, 180); noise(0.25, 0.25, 2000); },
  catchFish(rare) {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.22, null, i * 0.09));
    if (rare) [1318, 1568, 2093].forEach((f, i) => tone(f, 0.4, 'sine', 0.2, null, 0.38 + i * 0.1));
    noise(0.4, 0.12, 600);
  },
  coin()   { tone(1568, 0.12, 'square', 0.1); tone(2093, 0.22, 'square', 0.1, null, 0.07); },
  buy()    { tone(784, 0.15, 'triangle', 0.2); tone(1175, 0.25, 'triangle', 0.2, null, 0.1); },
  denied() { tone(220, 0.2, 'square', 0.12, 180); },
  contract(){ [659, 880, 1318].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, null, i * 0.1)); },
};
