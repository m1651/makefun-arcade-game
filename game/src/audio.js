// EMBER DRIFT — audio.js
// All sound is synthesised with WebAudio: a few short bleeps, no audio files,
// no network. The context is created on the first player gesture (browsers
// forbid sound before one) and every call is safe when it does not exist yet.

export function createAudio() {
  const audio = {
    context: null,
    muted: false,
    masterGain: null,
  };

  audio.unlock = function unlock() {
    if (audio.context) {
      if (audio.context.state === 'suspended') audio.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      audio.context = new Ctor();
      audio.masterGain = audio.context.createGain();
      audio.masterGain.gain.value = 0.16;
      audio.masterGain.connect(audio.context.destination);
    } catch {
      audio.context = null;
    }
  };

  // One oscillator blip: frequency slides from `fromHz` to `toHz` over `seconds`.
  audio.blip = function blip(fromHz, toHz, seconds, type, volume) {
    if (!audio.context || audio.muted || !audio.masterGain) return;
    try {
      const now = audio.context.currentTime;
      const osc = audio.context.createOscillator();
      const gain = audio.context.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(fromHz, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), now + seconds);
      gain.gain.setValueAtTime(volume || 1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(audio.masterGain);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  };

  audio.playShard = function playShard(combo) {
    const step = Math.min(combo || 1, 5);
    audio.blip(520 + step * 90, 940 + step * 90, 0.12, 'sine', 0.9);
  };

  audio.playNearMiss = function playNearMiss() {
    audio.blip(1180, 1560, 0.09, 'triangle', 0.7);
  };

  audio.playHit = function playHit() {
    audio.blip(220, 42, 0.4, 'sawtooth', 1);
  };

  audio.playShield = function playShield() {
    audio.blip(340, 680, 0.18, 'triangle', 0.8);
  };

  audio.playWave = function playWave() {
    audio.blip(392, 392, 0.09, 'square', 0.6);
    setTimeout(() => audio.blip(523, 523, 0.09, 'square', 0.6), 90);
    setTimeout(() => audio.blip(659, 659, 0.14, 'square', 0.6), 180);
  };

  audio.playGameOver = function playGameOver() {
    audio.blip(392, 392, 0.16, 'triangle', 0.8);
    setTimeout(() => audio.blip(311, 311, 0.16, 'triangle', 0.8), 170);
    setTimeout(() => audio.blip(233, 110, 0.5, 'triangle', 0.8), 340);
  };

  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    return audio.muted;
  };

  return audio;
}
