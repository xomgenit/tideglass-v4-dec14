// TIDEGLASS BANNER sound: tiny WebAudio synth, no audio files.
// Splash on flood rise, thock on hits, bell on victory, gull cry on select.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export const sfx = {
  select: () => tone(880, 0.09, 'triangle', 0.05, 220),
  move: () => tone(330, 0.12, 'sine', 0.05, -90),
  hit: () => tone(150, 0.16, 'square', 0.07, -70),
  splash: () => { tone(520, 0.35, 'sine', 0.09, -380); tone(760, 0.28, 'triangle', 0.05, -500); },
  ability: () => tone(660, 0.18, 'triangle', 0.07, 330),
  drown: () => tone(240, 0.5, 'sine', 0.09, -160),
  victory: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.09), i * 140)),
  defeat: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'sine', 0.09), i * 180)),
};
