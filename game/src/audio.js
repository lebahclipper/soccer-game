// Striker Valley — sounds: every effect is synthesised with WebAudio, so the
// game ships no audio files and makes no network request. The context is
// created lazily on the first user gesture; headless runs stay silent.

let context = null;
let master = null;

export function ensureAudio() {
  if (context) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    context = new AC();
    master = context.createGain();
    master.gain.value = 0.35;
    master.connect(context.destination);
  } catch {
    context = null;
  }
}

function tone({ frequency, endFrequency, duration, type = 'sine', volume = 0.5, when = 0 }) {
  if (!context || !master) return;
  const start = context.currentTime + when;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (endFrequency) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function noiseBurst({ duration, volume = 0.4, when = 0 }) {
  if (!context || !master) return;
  const start = context.currentTime + when;
  const length = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(master);
  source.start(start);
}

/** A soft thump when a foot meets the ball. */
export function playKick() {
  tone({ frequency: 150, endFrequency: 55, duration: 0.12, type: 'triangle', volume: 0.6 });
}

/** The referee's whistle: one blast, or two for full time. */
export function playWhistle(blasts = 1) {
  for (let i = 0; i < blasts; i++) {
    tone({ frequency: 2350, duration: 0.28, type: 'square', volume: 0.16, when: i * 0.36 });
    tone({ frequency: 2950, duration: 0.28, type: 'square', volume: 0.1, when: i * 0.36 });
  }
}

/** A rising cheer plus crowd noise when the ball crosses the line. */
export function playGoalCheer() {
  noiseBurst({ duration: 1.4, volume: 0.5 });
  tone({ frequency: 520, endFrequency: 1040, duration: 0.5, type: 'sawtooth', volume: 0.12 });
  tone({ frequency: 660, endFrequency: 1320, duration: 0.5, type: 'sawtooth', volume: 0.1, when: 0.08 });
}

/** A short UI click for buttons. */
export function playClick() {
  tone({ frequency: 880, endFrequency: 660, duration: 0.07, type: 'sine', volume: 0.3 });
}
