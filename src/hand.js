// Mengubah landmark tangan MediaPipe menjadi input remasan.
import { fingerChains } from './grip.js';
const TIPS = [4, 8, 12, 16, 20];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// 0 = telapak terbuka, 1 = mengepal. Pakai worldLandmarks (meter, 3D) bila ada.
// Ambang dikalibrasi dari rekaman tangan asli: jangkauan jari ±1,4 saat terbuka, ±0,9 saat menggenggam.
export function closure(lm) {
  const size = dist(lm[0], lm[9]) || 1e-6;
  const reach = [8, 12, 16, 20].reduce((sum, i) => sum + dist(lm[i], lm[0]), 0) / 4 / size;
  const fist = clamp01((1.35 - reach) / 0.45);
  const pinch = clamp01((0.5 - dist(lm[4], lm[8]) / size) / 0.35);
  return Math.max(fist, pinch * 0.6);
}

/**
 * hands: [{ points: landmark dalam piksel layar, world: landmark 3D }]
 * Mengembalikan null bila tidak ada tangan.
 */
export function readHands(hands, R) {
  if (!hands.length) return null;
  // Titik pegang: di antara telapak dan pangkal jari, seperti pada rekaman.
  const hold = (p, k) => (p[0][k] + p[5][k] + 2 * p[9][k] + p[13][k]) / 5;
  const palms = hands.map(({ points }) => ({ x: hold(points, 'x'), y: hold(points, 'y') }));
  let squeeze = Math.max(...hands.map((h) => closure(h.world || h.points)));
  let [cx, cy, axis] = [palms[0].x, palms[0].y, 0];
  if (hands.length > 1) {
    const [a, b] = palms;
    cx = (a.x + b.x) / 2;
    cy = (a.y + b.y) / 2;
    axis = Math.atan2(b.y - a.y, b.x - a.x);
    squeeze = Math.max(squeeze, clamp01((R * 3 - Math.hypot(b.x - a.x, b.y - a.y)) / (R * 1.6)));
  } else {
    // Arah tekanan mengikuti orientasi tangan (tegak lurus pergelangan -> jari).
    const p = hands[0].points;
    axis = Math.atan2(p[9].y - p[0].y, p[9].x - p[0].x) + Math.PI / 2;
  }
  // Panjang telapak di layar, untuk menyesuaikan ukuran squishy dengan tangan.
  const palm = Math.max(...hands.map(({ points: p }) => Math.hypot(p[9].x - p[0].x, p[9].y - p[0].y)));
  return {
    cx, cy, axis, squeeze, palm,
    fingers: hands.flatMap((h) => TIPS.map((i) => h.points[i])),
    chains: hands.flatMap((h) => fingerChains(h.points)),
  };
}

export async function createTracker(base) {
  const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
  const files = await FilesetResolver.forVisionTasks(`${base}vendor/wasm`);
  const options = (delegate) => ({
    baseOptions: { modelAssetPath: `${base}vendor/hand_landmarker.task`, delegate },
    runningMode: 'VIDEO',
    numHands: 2,
  });
  try {
    return await HandLandmarker.createFromOptions(files, options('GPU'));
  } catch {
    return HandLandmarker.createFromOptions(files, options('CPU'));
  }
}
