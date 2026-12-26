// Mengubah landmark tangan MediaPipe menjadi input remasan.
import { fingerChains } from './grip.js';
const TIPS = [4, 8, 12, 16, 20];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// 0 = telapak terbuka, 1 = mengepal. Pakai worldLandmarks (meter, 3D) bila ada.
export function closure(lm) {
  const size = dist(lm[0], lm[9]) || 1e-6;
  const open = [8, 12, 16, 20].reduce((sum, i) => sum + dist(lm[i], lm[9]), 0) / 4 / size;
  const fist = clamp01((1.05 - open) / 0.55);
  const pinch = clamp01((0.75 - dist(lm[4], lm[8]) / size) / 0.55);
  return Math.max(fist, pinch * 0.8);
}

/**
 * hands: [{ points: landmark dalam piksel layar, world: landmark 3D }]
 * Mengembalikan null bila tidak ada tangan.
 */
export function readHands(hands, R) {
  if (!hands.length) return null;
  const palms = hands.map(({ points }) => ({
    x: (points[0].x + points[5].x + points[17].x) / 3,
    y: (points[0].y + points[5].y + points[17].y) / 3,
  }));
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
  return {
    cx, cy, axis, squeeze,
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
