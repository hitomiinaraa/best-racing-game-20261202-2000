// Small WebAudio beeps, created only after the first user interaction.
//
// Browsers refuse to start an AudioContext before a gesture, so the
// context is built lazily by ensureAudio() from a click or key press.
// Every sound is a short oscillator blip; there are no audio files.

let context = null;

export function ensureAudio() {
  if (context !== null) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  context = new AudioCtor();
}

function beep(frequency, duration, delay = 0, type = 'square') {
  if (context === null) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.06, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

export function playCountdownBeep(isGo) {
  beep(isGo ? 880 : 440, isGo ? 0.35 : 0.15);
}

export function playCheckpointSound() {
  beep(660, 0.09);
  beep(990, 0.12, 0.09);
}

export function playLapSound() {
  beep(523, 0.1);
  beep(784, 0.16, 0.1);
}

export function playMissedSound() {
  beep(196, 0.22, 0, 'sawtooth');
}

export function playFinishSound() {
  beep(523, 0.12);
  beep(659, 0.12, 0.12);
  beep(784, 0.12, 0.24);
  beep(1046, 0.3, 0.36);
}
