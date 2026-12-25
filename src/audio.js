let ctx;
export const sound = { on: true };

// Bunyi "squish" disintesis, tanpa berkas audio.
export function squish(strength = 1) {
  navigator.vibrate?.(Math.round(12 + 20 * strength));
  if (!sound.on) return;
  ctx ||= new AudioContext();
  ctx.resume();
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(320 + Math.random() * 90, t);
  osc.frequency.exponentialRampToValueAtTime(90, t + 0.16);
  gain.gain.setValueAtTime(0.25 * strength + 0.05, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.21);
}
