// Menyusun public/licenses.txt dari berkas lisensi paket yang dibundel. Jalankan: npm run notices
import { readFile, writeFile } from 'node:fs/promises';

const pkgs = [
  ['three', 'Three.js', 'MIT'],
  ['@mediapipe/tasks-vision', 'MediaPipe Tasks Vision (termasuk runtime WASM)', 'Apache-2.0'],
  ['@fontsource/fredoka', 'Font Fredoka (via Fontsource)', 'SIL OFL 1.1'],
  ['@capacitor/core', 'Capacitor Core', 'MIT'],
  ['@capacitor/android', 'Capacitor Android', 'MIT'],
];
let out = `squiz — pemberitahuan pihak ketiga\nDibuat oleh Ferry Swasono. A Small Tribute to my Family, my biggest support system.\n\n`;
out += `Model pelacak tangan: MediaPipe Hand Landmarker (hand_landmarker.task), Google, Apache License 2.0 (model card: https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full).\n`;
out += `Suara remas: "So slimy!" oleh freesound_community, Pixabay (Pixabay Content License, atribusi tidak diwajibkan): https://pixabay.com/sound-effects/film-special-effects-so-slimy-46602/\n`;
out += `Visual, ikon, dan ilustrasi squishy: karya pemilik aplikasi.\n`;
for (const [name, title, license] of pkgs) {
  const dir = `node_modules/${name}`;
  const { version } = JSON.parse(await readFile(`${dir}/package.json`, 'utf8'));
  const text = await readFile(`${dir}/LICENSE`, 'utf8').catch(() => readFile(`${dir}/LICENSE.txt`, 'utf8'));
  out += `\n${'='.repeat(60)}\n${title} ${version} — ${license}\n${'='.repeat(60)}\n${text.trim()}\n`;
}
await writeFile('public/licenses.txt', out);
console.log(`public/licenses.txt: ${(out.length / 1024).toFixed(1)} KB`);
