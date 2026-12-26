// Mockup: foto berwarna dicetak seperti sablon di permukaan squishy kaca (decal, ikut meregang).
// Semua diproses di perangkat; foto tidak dikirim ke mana pun.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { glassMaterial } from './scene3d.js';

const $ = (id) => document.getElementById(id);
const COLORS = ['#ff8fc7', '#3f9df0', '#8fdd63', '#fbf7ee', '#b48be8', '#ffb347'];
const MAP = 256; // resolusi peta tinggi
const state = { img: null, color: COLORS[0] };

// ---------- Sablon: foto berwarna asli, dicetak di permukaan ----------
const SIZE = 512; // resolusi tekstur sablon
const src = $('src'), sg = src.getContext('2d');
const decal = document.createElement('canvas'); decal.width = decal.height = SIZE;
const dg = decal.getContext('2d');
const tex = new THREE.CanvasTexture(decal);
tex.colorSpace = THREE.SRGBColorSpace;
tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
tex.anisotropy = 4;

function demoFace() { // ilustrasi berwarna, bukan foto orang
  const c = document.createElement('canvas'); c.width = c.height = 400;
  const g = c.getContext('2d');
  g.fillStyle = '#9fd3ff'; g.fillRect(0, 0, 400, 400);
  g.fillStyle = '#ffd9b3'; g.beginPath(); g.ellipse(200, 210, 120, 150, 0, 0, 7); g.fill();
  g.fillStyle = '#4a2f1f'; g.beginPath(); g.ellipse(200, 100, 115, 50, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#222';
  for (const x of [150, 250]) { g.beginPath(); g.ellipse(x, 185, 16, 22, 0, 0, 7); g.fill(); }
  g.fillStyle = '#ff7a8a'; for (const x of [130, 270]) { g.beginPath(); g.ellipse(x, 235, 22, 13, 0, 0, 7); g.fill(); }
  g.lineWidth = 8; g.strokeStyle = '#c2303f'; g.lineCap = 'round';
  g.beginPath(); g.arc(200, 250, 48, 0.25, Math.PI - 0.25); g.stroke();
  return c;
}

function buildDecal() {
  const img = state.img;
  const z = +$('zoom').value, s = Math.min(img.width, img.height) / z;
  const cx = img.width / 2 + (+$('px').value) * (img.width - s) / 2;
  const cy = img.height / 2 + (+$('py').value) * (img.height - s) / 2;
  dg.clearRect(0, 0, SIZE, SIZE);
  dg.globalCompositeOperation = 'source-over';
  dg.drawImage(img, cx - s / 2, cy - s / 2, s, s, 0, 0, SIZE, SIZE);
  // Oval wajah: tepi memudar ke transparan agar tampak sablon, bukan stiker persegi.
  dg.globalCompositeOperation = 'destination-in';
  const r = dg.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2);
  r.addColorStop(0, '#000'); r.addColorStop(0.72, '#000'); r.addColorStop(0.98, '#0000');
  dg.save(); dg.translate(SIZE / 2, SIZE / 2); dg.scale(0.78, 0.9); dg.translate(-SIZE / 2, -SIZE / 2);
  dg.fillStyle = r; dg.fillRect(-SIZE, -SIZE, SIZE * 3, SIZE * 3); dg.restore();
  dg.globalCompositeOperation = 'source-over';
  tex.needsUpdate = true;
  sg.clearRect(0, 0, 128, 128); sg.drawImage(decal, 0, 0, 128, 128);
}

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

// Bantal kenyal (elipsoid pipih). Sablon = lapisan kedua di atas kaca, UV proyeksi datar dari depan.
const geo = new THREE.SphereGeometry(1, 96, 64);
{
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3).fill(1);
  const tint = new THREE.Color(state.color).lerp(new THREE.Color('#ffffff'), 0.18);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, x * 1.05, y * 1.15, z * 0.55);
    if (z > 0) { uv[i * 2] = (x / 0.78 + 1) / 2; uv[i * 2 + 1] = (y / 0.9 + 1) / 2; } else { uv[i * 2] = uv[i * 2 + 1] = -1; }
    tint.toArray(col, i * 3);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
}
const body = new THREE.Mesh(geo, glassMaterial(state.color));
const print = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
  map: tex, transparent: true, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.08,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: 0.95, depthWrite: false,
}));
const mesh = new THREE.Group(); mesh.add(body, print); scene.add(mesh);

function tintBody() {
  const col = geo.attributes.color, tint = new THREE.Color(state.color).lerp(new THREE.Color('#ffffff'), 0.18);
  for (let i = 0; i < col.count; i++) tint.toArray(col.array, i * 3);
  col.needsUpdate = true;
  body.material.attenuationColor.set(state.color); body.material.emissive.set(state.color);
}

// ---------- Kontrol ----------
state.img = demoFace(); buildDecal();
for (const id of ['zoom', 'px', 'py']) $(id).oninput = buildDecal;
$('ink').oninput = () => { print.material.opacity = +$('ink').value; };
$('colors').append(...COLORS.map((c) => {
  const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', `Warna ${c}`);
  b.onclick = () => { state.color = c; tintBody(); };
  return b;
}));
$('pickbtn').onclick = () => $('file').click();
$('file').onchange = async () => {
  const f = $('file').files[0];
  if (!f) return;
  const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
  state.img = bmp; buildDecal();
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
