let ctx, sample = null, loading = false, playing = null;
export const sound = { on: true };
const SAMPLE_URL = `${import.meta.env.BASE_URL}sounds/squish.mp3`;

// Suara remas dari berkas (squish.mp3); disintesis hanya sebagai cadangan sebelum berkas siap/dimuat.
async function load() {
  if (sample || loading) return;
  loading = true;
  try {
    const res = await fetch(SAMPLE_URL);
    sample = await ctx.decodeAudioData(await res.arrayBuffer());
  } catch (err) {
    console.warn(err);
    loading = false;
  }
}

function fade(p, t, secs) {
  p.gain.gain.cancelScheduledValues(t);
  p.gain.gain.setValueAtTime(p.gain.gain.value, t);
  p.gain.gain.linearRampToValueAtTime(0, t + secs);
  p.source.stop(t + secs + 0.02);
}

/** Dipanggil saat sesi mulai (gestur pengguna) agar berkas sudah siap sebelum remasan pertama. */
export function preload() {
  ctx ||= new AudioContext();
  load();
}

/** Dilepas: suara dipudarkan halus, tidak terpotong. */
export function releaseSquish() {
  if (!playing || !ctx) return;
  fade(playing, ctx.currentTime, 0.18);
  playing = null;
}

export function squish(strength = 1) {
  navigator.vibrate?.(Math.round(12 + 20 * strength));
  if (!sound.on) return;
  ctx ||= new AudioContext();
  ctx.resume();
  load();
  if (sample) return play(strength);
  synth(strength);
}

function play(strength) {
  const t = ctx.currentTime;
  if (playing) fade(playing, t, 0.06); // remasan baru: pudarkan yang lama agar tidak bertumpuk
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = sample;
  source.playbackRate.value = 0.94 + Math.random() * 0.14; // variasi nada tiap remasan
  gain.gain.value = 0.7 + 0.3 * Math.min(1, strength);
  source.connect(gain).connect(ctx.destination);
  source.start(t);
  const p = playing = { source, gain };
  source.onended = () => { if (playing === p) playing = null; };
}

// Cadangan: bunyi "squish" disintesis.
function synth(strength) {
  const t0 = ctx.currentTime;
  const t = t0;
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
