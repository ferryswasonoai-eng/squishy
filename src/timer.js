export const PLAY_MS = 10 * 60 * 1000;
export const REST_MS = 5 * 60 * 1000;
const KEY = 'squeeezzz.timer';

// Sisa waktu disimpan, jadi memuat ulang halaman tidak mereset batas 10 menit.
export function createTimer(store, now = () => Date.now()) {
  let state = { left: PLAY_MS, restUntil: 0 };
  try { state = { ...state, ...JSON.parse(store.getItem(KEY)) }; } catch { /* data rusak: pakai default */ }
  const save = () => { try { store.setItem(KEY, JSON.stringify(state)); } catch { /* mode privat */ } };
  const refresh = () => {
    if (state.restUntil && now() >= state.restUntil) { state = { left: PLAY_MS, restUntil: 0 }; save(); }
  };
  return {
    get left() { refresh(); return state.left; },
    get restLeft() { refresh(); return Math.max(0, state.restUntil - now()); },
    spend(ms) {
      refresh();
      if (state.restUntil) return 0;
      state.left = Math.max(0, state.left - ms);
      if (!state.left) state.restUntil = now() + REST_MS;
      save();
      return state.left;
    },
  };
}

export const clock = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
