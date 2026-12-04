// Original synthesized sounds, made with the Web Audio API at run time — no audio
// files, nothing copied. A soft ping for scans, a rising chime for discoveries, a
// low blip for pickups. Created on the first user gesture, so it never blocks load.
export function createAudio() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  // Start audio on the first gesture, never before: creating the context earlier
  // only earns the browser's autoplay warning.
  const unlockOnGesture = () => ensure();
  window.addEventListener('keydown', unlockOnGesture, { once: true });
  window.addEventListener('pointerdown', unlockOnGesture, { once: true });

  function tone(freq, dur, type, gain, when = 0) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, ctx.currentTime + when);
    amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + when + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    discovered() {
      tone(523, 0.3, 'triangle', 0.1);
      tone(659, 0.3, 'triangle', 0.1, 0.12);
      tone(784, 0.5, 'triangle', 0.12, 0.24);
    },
    pickup() { tone(440, 0.15, 'square', 0.05); tone(660, 0.2, 'square', 0.05, 0.07); },
    refuel() { tone(330, 0.4, 'sine', 0.07); },
  };
}
