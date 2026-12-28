import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './styles.css';
import { CATALOG, SHAPES, FACES, DETAILS, COLORS } from './catalog.js';
import { createBody, stepBody } from './softbody.js';
import { drawBody } from './render.js';
import { createTracker, readHands } from './hand.js';
import { createTimer, clock, breathAt } from './timer.js';
import { squish, releaseSquish, preload, pop, sound } from './audio.js';
import { createView3D } from './scene3d.js';
import { drawGrip } from './grip.js';
import { renderDecal, DECAL_EX, DECAL_EY } from './photo.js';
import { apply as applyContent, loadCached, refresh as refreshContent } from './content.js';

const $ = (id) => document.getElementById(id);
const base = import.meta.env.BASE_URL;
const timer = createTimer(localStorage);
const custom = { id: 'custom', shape: 'dumpling', color: COLORS[0], face: 'happy', detail: 'pleats', photo: null };
let photoSrc = null; // gambar sumber (hanya di memori)
const NAMES = {
  dumpling: 'Bakpao', round: 'Bulat', mochi: 'Mochi', cube: 'Kubus', block: 'Balok', bread: 'Roti', gumdrop: 'Permen', peach: 'Persik', cat: 'Kucing', bear: 'Beruang', star: 'Bintang', cloud: 'Awan',
  happy: 'Senyum', wink: 'Kedip', sleepy: 'Ngantuk', wow: 'Kaget', grumpy: 'Cemberut', smug: 'Sok tahu',
  grape: 'Anggur', strawberry: 'Stroberi', pineapple: 'Nanas', avocado: 'Alpukat', carrot: 'Wortel', banana: 'Pisang', beads: 'Isi manik', mango: 'Mangga', apple: 'Apel', puck: 'Kotak bulat', cheese: 'Keju',
  pleats: 'Lipatan bakpao', gloss: 'Mengilap', sprinkles: 'Meses', holes: 'Bolong', glasses: 'Kacamata', mustache: 'Kumis', whisker: 'Kumis kucing',
};
applyContent(loadCached()); // konten tambahan dari pembaruan sebelumnya (data saja)
let selected = CATALOG[0]; // Gel Pink, ditiru dari rekaman asli
let tab = 'pick';

// ---------- Beranda ----------
[...'squiz'].forEach((ch, i) => {
  const s = document.createElement('span');
  s.textContent = ch;
  s.style.color = COLORS[[4, 5, 2, 0, 1][i]];
  s.style.animationDelay = `${i * 0.12}s`;
  $('brand').append(s);
});

function paint(canvas, look, label = '') {
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  const R = canvas.width * 0.34;
  const photo = look.photo;
  const cx = canvas.width / 2, cy = canvas.height * 0.48;
  drawBody(g, createBody(look.shape, cx, cy, R), photo ? { ...look, face: 'none' } : look, 0, label);
  if (photo) { // sablon hanya di atas badan (source-atop), seperti tercetak
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.drawImage(photo, cx - DECAL_EX * R, cy - DECAL_EY * R, DECAL_EX * 2 * R, DECAL_EY * 2 * R);
    g.restore();
  }
}

function renderCatalog() {
  $('pick').replaceChildren(...CATALOG.map((look) => {
    const b = document.createElement('button');
    b.className = `card${look === selected ? ' on' : ''}`;
    const c = document.createElement('canvas');
    c.width = c.height = 160;
    paint(c, look);
    b.append(c, look.name);
    b.onclick = () => { selected = look; renderCatalog(); };
    return b;
  }));
}

function renderCustom() {
  for (const key of ['shape', 'face', 'detail']) $(key).value = custom[key];
  [...$('colors').children].forEach((b) => b.classList.toggle('on', b.dataset.color === custom.color));
  paint($('preview'), custom, $('label').value.trim());
}

for (const [key, list] of [['shape', SHAPES], ['face', FACES], ['detail', DETAILS]]) {
  $(key).append(...list.map((v) => new Option(NAMES[v] || v, v)));
  $(key).onchange = () => { custom[key] = $(key).value; renderCustom(); };
}
$('colors').append(...COLORS.map((color) => {
  const b = document.createElement('button');
  b.style.background = color;
  b.dataset.color = color;
  b.setAttribute('aria-label', `Warna ${color}`);
  b.onclick = () => { custom.color = color; renderCustom(); };
  return b;
}));
$('label').oninput = renderCustom;

// ---------- Foto -> sablon ----------
const decal = () => { custom.photo = renderDecal(photoSrc, { zoom: +$('pzoom').value, px: +$('ppx').value, py: +$('ppy').value }, custom.photo); renderCustom(); };
$('photoBtn').onclick = () => $('photoFile').click();
$('photoFile').onchange = async () => {
  const f = $('photoFile').files[0];
  $('photoFile').value = '';
  if (!f) return;
  try {
    photoSrc?.close?.();
    photoSrc = await createImageBitmap(f, { imageOrientation: 'from-image' });
  } catch (err) { console.warn(err); return; }
  for (const id of ['pzoom', 'ppx', 'ppy']) $(id).value = id === 'pzoom' ? 1.3 : 0;
  custom.photo = null;
  for (const id of ['photoClear', 'photoAdj', 'photoNote']) $(id).hidden = false;
  decal();
};
for (const id of ['pzoom', 'ppx', 'ppy']) $(id).oninput = decal;
$('photoClear').onclick = () => {
  photoSrc?.close?.(); photoSrc = null; custom.photo = null;
  for (const id of ['photoClear', 'photoAdj', 'photoNote']) $(id).hidden = true;
  renderCustom();
};
$('nyebelin').onclick = () => {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  Object.assign(custom, { face: pick(['grumpy', 'smug']), detail: pick(['glasses', 'mustache']), shape: pick(['round', 'cube', 'mochi']), color: pick(COLORS) });
  $('label').value ||= 'Si Nyebelin';
  renderCustom();
};
document.querySelectorAll('nav button').forEach((b) => {
  b.onclick = () => {
    tab = b.dataset.tab;
    document.querySelectorAll('nav button').forEach((x) => x.classList.toggle('on', x === b));
    $('pick').hidden = tab !== 'pick';
    $('make').hidden = tab !== 'make';
    renderCustom();
  };
});

// ---------- Bermain ----------
const video = $('video');
const stage = $('stage');
let view = null; // 3D; kanvas 2D dipakai hanya bila WebGL tidak tersedia
let g = null;
try {
  view = createView3D(stage);
} catch (err) {
  console.warn(err);
  g = stage.getContext('2d');
}
let session = null;
let tracker = null;
let pointer = null;

const size = () => ({ w: stage.clientWidth, h: stage.clientHeight });

function fit() {
  const ratio = Math.min(devicePixelRatio || 1, 1.5);
  $('grip').width = size().w * ratio;
  $('grip').height = size().h * ratio;
  if (view) return view.resize(size().w, size().h);
  const d = Math.min(devicePixelRatio || 1, 2);
  const { w, h } = size();
  stage.width = w * d;
  stage.height = h * d;
  g.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', () => session && fit());

// Salinan video beresolusi kecil; saat diperbesar tampak buram, murah untuk HP.
const frost = document.createElement('canvas');
const frostG = frost.getContext('2d');
function backdrop(target) {
  if (!video.videoWidth || video.readyState < 2) return;
  frost.width = 40;
  frost.height = Math.max(1, Math.round(40 * video.videoHeight / video.videoWidth));
  frostG.drawImage(video, 0, 0, frost.width, frost.height);
  const [a, b] = toScreen([{ x: 1, y: 0 }, { x: 0, y: 1 }]); // pojok kiri-atas & kanan-bawah layar
  target.save();
  target.translate(b.x, a.y);
  target.scale(-1, 1);
  target.drawImage(frost, 0, 0, b.x - a.x, b.y - a.y);
  target.restore();
}

// Posisi video di layar, sesuai object-fit: cover.
function videoRect() {
  const { w, h } = size();
  const k = Math.max(w / video.videoWidth, h / video.videoHeight);
  const vw = video.videoWidth * k, vh = video.videoHeight * k;
  return { x: (w - vw) / 2, y: (h - vh) / 2, w: vw, h: vh };
}

// Koordinat video (0..1) -> layar, tampilan cermin.
function toScreen(lm) {
  const r = videoRect();
  return lm.map((p) => ({ x: r.x + (1 - p.x) * r.w, y: r.y + p.y * r.h }));
}

stage.onpointerdown = (e) => { stage.setPointerCapture(e.pointerId); pointer = { x: e.offsetX, y: e.offsetY }; };
stage.onpointermove = (e) => { if (pointer) pointer = { x: e.offsetX, y: e.offsetY }; };
stage.onpointerup = stage.onpointercancel = () => { pointer = null; };

async function start() {
  if (timer.resting) return finish();
  const s = session = { count: 0, held: false, squeeze: 0, hands: null, last: 0, videoTime: -1 };
  s.look = tab === 'make' ? { ...custom } : selected;
  s.label = tab === 'make' ? $('label').value.trim() : '';
  preload();
  $('home').hidden = true;
  $('play').hidden = false;
  fit();
  const { w, h } = size();
  s.R = Math.min(w, h) * 0.25;
  s.cx = w / 2;
  s.cy = h / 2;
  if (view) view.setLook(s.look);
  else s.body = createBody(s.look.shape, s.cx, s.cy, s.R);
  $('tag').textContent = view ? s.label : '';
  hud();
  requestAnimationFrame((t) => loop(s, t));

  if (!$('useCam').checked) { $('hint').textContent = 'Sentuh dan tahan squishy untuk meremas.'; return; }
  $('hint').textContent = 'Menyiapkan kamera… sementara itu, sentuh dan tahan squishy.';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    if (session !== s) return stream.getTracks().forEach((t) => t.stop());
    video.srcObject = stream;
    await video.play();
    tracker ||= await createTracker(base);
    if (session === s) $('hint').textContent = 'Tunjukkan tangan ke kamera, lalu remas!';
  } catch (err) {
    console.warn(err);
    if (session === s) $('hint').textContent = 'Kamera/pelacak tangan tidak tersedia. Sentuh dan tahan squishy untuk meremas.';
  }
}

function stop() {
  releaseSquish();
  session = null;
  pointer = null;
  video.srcObject?.getTracks().forEach((t) => t.stop());
  video.srcObject = null;
  $('play').hidden = true;
  $('home').hidden = false;
}

function hud() {
  $('time').textContent = `⏱ ${clock(timer.left)}`;
  $('count').textContent = `${session.count} remasan`;
}

function finish() {
  const count = session?.count;
  if (session) stop();
  $('summary').textContent = count === undefined ? '' : `${count} remasan. Semoga lebih lega.`;
  if (!$('done').open) { $('done').showModal(); startBreath(); }
}

// Panduan napas: tombol Lanjut aktif setelah semua siklus selesai.
let breathTimer = 0;
function startBreath() {
  clearInterval(breathTimer);
  const t0 = performance.now();
  $('ok').disabled = true;
  const tick = () => {
    const b = breathAt(performance.now() - t0);
    $('breath').dataset.phase = b.done ? 'done' : b.label;
    $('breathText').textContent = b.done ? 'Sudah tenang? Tekan Lanjut kalau siap.' : `${b.label} ${b.count}`;
    if (b.done) { clearInterval(breathTimer); $('ok').disabled = false; }
  };
  tick();
  breathTimer = setInterval(tick, 250);
}

function loop(s, now) {
  if (session !== s) return;
  // Jeda panjang (tab disembunyikan) tidak mengurangi waktu bermain.
  const elapsed = s.last ? (now - s.last) / 1000 : 0;
  s.last = now;
  // Waktu bermain mengikuti jam nyata; jeda > 1 dtk (tab disembunyikan) tidak dihitung.
  if (!timer.spend(elapsed > 1 ? 0 : elapsed * 1000)) return finish();
  const dt = Math.min(elapsed, 0.05); // fisika dibatasi agar tetap stabil

  if (tracker && video.readyState >= 2 && video.currentTime !== s.videoTime) {
    s.videoTime = video.currentTime;
    const res = tracker.detectForVideo(video, now);
    s.hands = readHands(res.landmarks.map((lm, i) => ({ points: toScreen(lm), world: res.worldLandmarks[i] })), s.R);
  }

  const { w, h } = size();
  const input = pointer // sentuhan mengalahkan kamera
    ? { cx: s.cx, cy: s.cy, squeeze: 0.85, axis: Math.atan2(pointer.y - s.cy, pointer.x - s.cx), fingers: [pointer] }
    : s.hands || { cx: w / 2, cy: h / 2, squeeze: 0, axis: s.axis || 0, fingers: [] };
  const follow = 1 - Math.exp(-10 * dt);
  // Pop-it diam di tengah agar gelembungnya bisa ditusuk jari.
  const fixed = view && s.look.detail === 'popit';
  s.cx += ((fixed ? w / 2 : input.cx) - s.cx) * follow;
  s.cy += ((fixed ? h / 2 : input.cy) - s.cy) * follow;
  s.axis = input.axis;
  // Ukuran mengikuti ukuran tangan, seperti memegang benda sungguhan.
  if (input.palm && !fixed) {
    const min = Math.min(w, h);
    s.R += (Math.max(min * 0.14, Math.min(min * 0.38, input.palm * 0.67)) - s.R) * follow;
  }
  s.squeeze += (input.squeeze - s.squeeze) * (1 - Math.exp(-18 * dt));

  if (s.look.detail !== 'popit' && !s.held && s.squeeze > 0.55) { s.held = true; s.count++; squish(s.squeeze); }
  else if (s.held && s.squeeze < 0.3) { s.held = false; releaseSquish(); }

  if (view) {
    const res = view.frame({ cx: s.cx, cy: s.cy, R: s.R, squeeze: s.squeeze, axis: s.axis, fingers: input.fingers, tap: !!pointer, dt: Math.min(elapsed, 0.2), video });
    if (res.pops) { pop(); s.count += res.pops; }
    $('tag').style.transform = `translate(-50%, 0) translate(${s.cx}px, ${s.cy + s.R * 1.25}px)`;
  } else {
    const frame = { cx: s.cx, cy: s.cy, R: s.R, squeeze: s.squeeze, axis: s.axis, fingers: input.fingers };
    for (let t = dt; t > 0; t -= 1 / 120) stepBody(s.body, frame, Math.min(t, 1 / 120));
    g.clearRect(0, 0, w, h);
    drawBody(g, s.body, s.look, s.body.squish, s.label, backdrop);
    input.fingers.forEach((f, k) => {
      g.fillStyle = `${COLORS[k % 5]}cc`;
      g.beginPath();
      g.arc(f.x, f.y, 9, 0, Math.PI * 2);
      g.fill();
    });
  }
  // Jari muncul di depan saat menggenggam (bukan untuk pop-it atau sentuhan).
  const gripping = !pointer && s.hands && s.look.detail !== 'popit';
  drawGrip($('grip').getContext('2d'), video, gripping ? s.hands.chains : [], gripping && videoRect(),
    Math.min(1, Math.max(0, (s.squeeze - 0.3) / 0.08))); // tegas, tanpa bayangan tembus
  hud();
  requestAnimationFrame((t) => loop(s, t));
}

// Kamera opsional dan mati secara bawaan: izin kamera baru diminta saat pemain mencentangnya lalu mulai.
$('useCam').checked = localStorage.getItem('squeeezzz.cam') === '1';
$('useCam').onchange = () => localStorage.setItem('squeeezzz.cam', $('useCam').checked ? '1' : '0');
$('start').onclick = start;
$('back').onclick = stop;
$('ok').onclick = () => { timer.resume(); $('done').close(); };
$('done').addEventListener('cancel', (e) => { if ($('ok').disabled) e.preventDefault(); }); // Esc tidak melewati napas
$('done').addEventListener('close', () => clearInterval(breathTimer));
$('mute').onclick = () => { sound.on = !sound.on; $('mute').textContent = sound.on ? '🔊' : '🔇'; };

function countTab() { document.querySelector('nav [data-tab=pick]').textContent = `${CATALOG.length} Squishy`; }
countTab();

// Pembaruan konten tanpa instal ulang (hanya data). Gagal/offline: diam saja.
{
  const cached = loadCached();
  refreshContent(cached).then((next) => {
    if (!next) return;
    const before = CATALOG.length;
    const id = selected.id;
    applyContent(next);
    selected = CATALOG.find((c) => c.id === id) || CATALOG[0];
    countTab();
    renderCatalog();
    const added = CATALOG.length - before;
    $('update').textContent = added > 0 ? `Konten diperbarui: ${added} squishy baru.` : 'Konten diperbarui.';
    $('update').hidden = false;
  });
}

$('aboutBtn').onclick = async () => {
  $('ver').textContent = `v${__APP_VERSION__}`;
  $('about').showModal();
  try { $('licenses').textContent = await (await fetch(`${base}licenses.txt`)).text(); } catch { $('licenses').textContent = 'Tidak dapat memuat teks lisensi.'; }
};
$('aboutOk').onclick = () => $('about').close();

renderCatalog();
renderCustom();
document.fonts.ready.then(renderCustom);
if (import.meta.env.PROD && !window.Capacitor?.isNativePlatform()) navigator.serviceWorker?.register(`${base}sw.js`);
