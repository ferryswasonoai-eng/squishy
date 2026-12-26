// Mockup: foto -> peta tinggi -> wajah tercetak (emboss) di permukaan squishy kaca.
// Semua diproses di perangkat; foto tidak dikirim ke mana pun.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { glassMaterial } from './scene3d.js';

const $ = (id) => document.getElementById(id);
const COLORS = ['#ff8fc7', '#3f9df0', '#8fdd63', '#fbf7ee', '#b48be8', '#ffb347'];
const MAP = 256; // resolusi peta tinggi
const state = { img: null, color: COLORS[0] };

// ---------- Peta tinggi dari foto ----------
const src = $('src'), sg = src.getContext('2d', { willReadFrequently: true });
const hm = document.createElement('canvas'); hm.width = hm.height = MAP;
const hg = hm.getContext('2d', { willReadFrequently: true });
let heights = new Float32Array(MAP * MAP);

function demoFace() { // ilustrasi, bukan foto orang
  const c = document.createElement('canvas'); c.width = c.height = 400;
  const g = c.getContext('2d');
  g.fillStyle = '#888'; g.fillRect(0, 0, 400, 400);
  g.fillStyle = '#ddd'; g.beginPath(); g.ellipse(200, 210, 120, 150, 0, 0, 7); g.fill();
  g.fillStyle = '#333';
  for (const x of [150, 250]) { g.beginPath(); g.ellipse(x, 180, 18, 24, 0, 0, 7); g.fill(); }
  g.fillRect(185, 215, 30, 5); g.lineWidth = 8; g.strokeStyle = '#333';
  g.beginPath(); g.arc(200, 255, 50, 0.2, Math.PI - 0.2); g.stroke();
  g.fillStyle = '#555'; g.beginPath(); g.ellipse(200, 100, 110, 40, 0, Math.PI, 0); g.fill();
  return c;
}

function buildHeights() {
  const img = state.img;
  const z = +$('zoom').value, s = Math.min(img.width, img.height) / z;
  const cx = img.width / 2 + (+$('px').value) * (img.width - s) / 2;
  const cy = img.height / 2 + (+$('py').value) * (img.height - s) / 2;
  hg.filter = 'grayscale(1) blur(2px)';
  hg.drawImage(img, cx - s / 2, cy - s / 2, s, s, 0, 0, MAP, MAP);
  hg.filter = 'none';
  const px = hg.getImageData(0, 0, MAP, MAP).data;
  const lum = new Float32Array(MAP * MAP);
  for (let i = 0; i < lum.length; i++) lum[i] = px[i * 4] / 255;
  // Auto-kontras: persentil 3–97 dipetakan ke -0.5..0.5.
  const sorted = Float32Array.from(lum).sort();
  const lo = sorted[Math.floor(lum.length * 0.03)], hi = sorted[Math.floor(lum.length * 0.97)] || 1;
  const sign = $('invert').checked ? -1 : 1;
  for (let i = 0; i < lum.length; i++) heights[i] = sign * (Math.min(1, Math.max(0, (lum[i] - lo) / (hi - lo || 1))) - 0.5);
  sg.drawImage(hm, 0, 0, 128, 128);
}

const sample = (u, v) => { // bilinear, u,v 0..1
  const x = Math.min(MAP - 1.001, Math.max(0, u * (MAP - 1))), y = Math.min(MAP - 1.001, Math.max(0, v * (MAP - 1)));
  const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * MAP + x0;
  return (heights[i] * (1 - fx) + heights[i + 1] * fx) * (1 - fy) + (heights[i + MAP] * (1 - fx) + heights[i + MAP + 1] * fx) * fy;
};

// ---------- Adegan ----------
const canvas = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.transmissionResolutionScale = 0.5;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(-1, 1.5, 2); scene.add(key);
scene.background = new THREE.Color('#fff1c9');
const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 50); camera.position.z = 6.5;

// Bantal kenyal: elipsoid pipih; wajah tercetak di separuh depan, dibatasi oval agar tampak "dicetak".
const base = new THREE.SphereGeometry(1, 220, 150);
const rest = Float32Array.from(base.attributes.position.array);
const colors = new Float32Array(rest.length / 3 * 3);
base.setAttribute('color', new THREE.BufferAttribute(colors, 3));
let mesh = null;

function shape() {
  const p = base.attributes.position, depth = +$('depth').value;
  const tint = new THREE.Color(state.color).lerp(new THREE.Color('#ffffff'), 0.18);
  for (let i = 0; i < p.count; i++) {
    const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2];
    let px = x * 1.05, py = y * 1.15, pz = z * 0.55; // pipih
    if (z > 0) {
      const r = Math.hypot(x / 0.78, y / 0.9);
      const mask = 1 - Math.min(1, Math.max(0, (r - 0.72) / 0.28)); // tepi oval memudar
      const h = sample((x / 0.78 + 1) / 2, (1 - y / 0.9) / 2) * mask * depth;
      const len = Math.hypot(x, y, z) || 1;
      px += (x / len) * h; py += (y / len) * h; pz += (z / len) * h;
    }
    p.setXYZ(i, px, py, pz);
    tint.toArray(colors, i * 3);
  }
  base.attributes.color.needsUpdate = true;
  p.needsUpdate = true;
  base.computeVertexNormals();
}

function rebuild() { buildHeights(); shape(); }
if (!mesh) { mesh = new THREE.Mesh(base, glassMaterial(state.color)); scene.add(mesh); }

// ---------- Kontrol ----------
state.img = demoFace(); rebuild();
for (const id of ['zoom', 'px', 'py', 'invert']) $(id).oninput = rebuild;
$('depth').oninput = shape;
$('colors').append(...COLORS.map((c) => {
  const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', `Warna ${c}`);
  b.onclick = () => { state.color = c; mesh.material.attenuationColor.set(c); mesh.material.emissive.set(c); shape(); };
  return b;
}));
$('pickbtn').onclick = () => $('file').click();
$('file').onchange = async () => {
  const f = $('file').files[0];
  if (!f) return;
  const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
  state.img = bmp; rebuild();
  $('info').textContent = 'Foto diproses di perangkat; tidak diunggah.';
  $('file').value = '';
};

let rotY = 0, rotX = 0, drag = null, press = 0, pressing = false;
canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, rx: rotX, ry: rotY, moved: false }; pressing = true; };
canvas.onpointermove = (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 8) { drag.moved = true; pressing = false; } rotY = drag.ry + dx * 0.008; rotX = drag.rx + dy * 0.008; };
canvas.onpointerup = canvas.onpointercancel = () => { drag = null; pressing = false; };

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

let last = performance.now();
renderer.setAnimationLoop((t) => {
  const dt = Math.min((t - last) / 1000, 0.05); last = t;
  press += ((pressing ? 1 : 0) - press) * (1 - Math.exp(-14 * dt)); // remasan sederhana (hanya penyok skala)
  if (!drag) rotY *= Math.exp(-2 * dt), rotX *= Math.exp(-2 * dt);
  mesh.rotation.set(rotX, rotY, 0);
  mesh.scale.set(1 + 0.12 * press, 1 - 0.14 * press, 1 + 0.1 * press);
  renderer.render(scene, camera);
});
window.__ready = true;
