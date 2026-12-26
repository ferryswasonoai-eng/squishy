// Menyalin runtime MediaPipe dan mengunduh model tangan ke public/vendor,
// sehingga aplikasi tidak memanggil server pihak ketiga saat dipakai.
import { cp, mkdir, writeFile, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const out = 'public/vendor';
const model = `${out}/hand_landmarker.task`;
const url = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

await mkdir(`${out}/wasm`, { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  await cp(`node_modules/@mediapipe/tasks-vision/wasm/${f}`, `${out}/wasm/${f}`);
}
try {
  await access(model);
} catch {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await writeFile(model, Buffer.from(await res.arrayBuffer()));
  } catch {
    execFileSync('curl', ['-fsSL', '-o', model, url]); // fallback untuk jaringan ber-proxy
  }
}
