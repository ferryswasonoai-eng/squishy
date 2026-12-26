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
  noise(0.22, 900, 250, 0.35 * strength); // decit gel basah
}

function noise(duration, from, to, volume) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const t = ctx.currentTime;
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.Q.value = 5;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + duration);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(t);
}

// "Pletok" pop-it.
export function pop() {
  navigator.vibrate?.(9);
  if (!sound.on) return;
  ctx ||= new AudioContext();
  ctx.resume();
  noise(0.06, 2200 + Math.random() * 700, 700, 0.9);
}
