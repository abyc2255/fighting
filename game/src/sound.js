// Synthesized Web Audio: a low thud for a hit, a sharper pop for a kick,
// a rising swell for a KO. No audio files, no network. Sound starts only
// after the player has pressed a key or clicked, so it never surprises.
export function createSound() {
  let audio = null;
  let enabled = true;

  function context() {
    if (!audio) {
      try {
        audio = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
    return audio;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!enabled) return;
    const ac = context();
    if (!ac) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    amp.gain.setValueAtTime(gain, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  return {
    hit() { tone(120, 0.12, 'sine', 0.25, 60); },
    kick() { tone(90, 0.2, 'triangle', 0.3, 45); tone(700, 0.06, 'square', 0.06); },
    ko() { tone(80, 0.7, 'sawtooth', 0.2, 30); tone(160, 0.5, 'sine', 0.15, 320); },
    toggle() { enabled = !enabled; return enabled; },
  };
}
