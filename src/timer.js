export const PLAY_MS = 10 * 60 * 1000;
const KEY = 'squeeezzz.timer';

// Sisa waktu dan status istirahat disimpan, jadi memuat ulang halaman tidak mereset batas 10 menit.
// Istirahat berakhir lewat aksi pemain (resume), bukan hitung mundur.
export function createTimer(store) {
  let state = { left: PLAY_MS, resting: false };
  try { state = { ...state, ...JSON.parse(store.getItem(KEY)) }; } catch { /* data rusak: pakai default */ }
  if (state.left <= 0) state.resting = true; // data lama (hitung mundur) atau waktu habis
  const save = () => { try { store.setItem(KEY, JSON.stringify(state)); } catch { /* mode privat */ } };
  return {
    get left() { return state.left; },
    get resting() { return state.resting; },
    spend(ms) {
      if (state.resting) return 0;
      state.left = Math.max(0, state.left - ms);
      if (!state.left) state.resting = true;
      save();
      return state.left;
    },
    // Dipanggil saat pemain menekan Lanjut: istirahat selesai, 10 menit baru.
    resume() {
      if (!state.resting) return;
      state = { left: PLAY_MS, resting: false };
      save();
    },
  };
}

export const clock = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

// Panduan napas: tarik 4, tahan 4, buang 4 hitungan (1 hitungan = 1 dtk), diulang CYCLES kali.
export const BREATH_PHASES = [['Tarik napas', 4], ['Tahan', 4], ['Buang napas', 4]];
export const BREATH_CYCLES = 3;
export const BREATH_MS = BREATH_CYCLES * BREATH_PHASES.reduce((n, [, c]) => n + c, 0) * 1000;

// Fase pada waktu t (ms sejak mulai): { label, count, done }.
export function breathAt(t) {
  if (t >= BREATH_MS) return { label: 'Selesai', count: 0, done: true };
  let s = Math.floor(t / 1000) % BREATH_PHASES.reduce((n, [, c]) => n + c, 0);
  for (const [label, c] of BREATH_PHASES) {
    if (s < c) return { label, count: s + 1, done: false };
    s -= c;
  }
}
