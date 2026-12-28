// Geometri 3D tiap bentuk (satuan R, y ke atas, muka menghadap +z).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { shapeRadius } from './softbody.js';

// Kerapatan jaring (±5,3 rb vertex): deformasi dan normal dihitung ulang tiap frame di CPU, jadi harus ringan untuk HP kelas menengah.
export const DETAIL = 22;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Jarak terjauh dari pusat ke gugusan bola sepanjang arah n.
const GRAPES = (() => {
  const balls = [[0, 0, 0, 0.72]];
  for (let i = 0; i < 38; i++) {
    const y = 1 - (2 * (i + 0.5)) / 38, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    balls.push([Math.cos(a) * r * 0.74 * (0.8 + 0.2 * (y + 1) / 2), y * 0.86, Math.sin(a) * r * 0.62, 0.27]);
  }
  return balls;
})();
function grapeRadius(n) {
  let best = 0;
  for (const [x, y, z, r] of GRAPES) {
    const b = n.x * x + n.y * y + n.z * z;
    const disc = b * b - (x * x + y * y + z * z - r * r);
    if (disc > 0) best = Math.max(best, b + Math.sqrt(disc));
  }
  return best;
}

// Lubang keju: lekukan bulat dengan pusat tetap (arah, lebar sudut, kedalaman).
const HOLES = (() => {
  const out = [];
  for (let i = 0; i < 30; i++) {
    const y = 1 - (2 * (i + 0.5)) / 30, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const k = (i * 0.7549) % 1;
    out.push([Math.cos(a) * r, y, Math.sin(a) * r, 0.17 + 0.2 * k * k, 0.12 + 0.14 * ((i * 0.569) % 1)]);
  }
  return out;
})();
function cheeseHoles(n) {
  let cut = 0;
  for (const [x, y, z, w, d] of HOLES) {
    const ang = Math.acos(Math.min(1, n.x * x + n.y * y + n.z * z));
    if (ang < w) cut = Math.max(cut, d * Math.min(1, 2.2 * Math.sqrt(1 - (ang / w) ** 2)));
  }
  return cut;
}

// Lekukan biji stroberi: kisi oval bergeser tiap baris; mengembalikan {dim: kedalaman lekuk 0..1, seed: tonjolan biji 0..1}.
function berry(n) {
  const rows = 3, cols = 9, y = n.y * rows, row = Math.round(y);
  const u = (Math.atan2(n.x, n.z) / (Math.PI * 2)) * cols + 0.5 * (row & 1);
  const d = Math.hypot((u - Math.round(u)) * 0.65, (y - row) * 0.67);
  const top = 1 - smooth(0.8, 0.93, n.y); // tidak ada lekukan di bawah kelopak
  return { dim: (1 - smooth(0.14, 0.26, d)) * top, seed: (1 - smooth(0.02, 0.13, d)) * top };
}

function radius(shape, n) {
  // Garis luar 2D (bidang xy) dipakai juga untuk 3D agar serupa dengan thumbnail.
  const planar = Math.hypot(n.x, n.y);
  const outline = shapeRadius(shape, Math.atan2(-n.y, n.x));
  const depth = { mochi: 0.85, cube: 0.9, block: 0.6, bread: 0.62, cat: 0.82, bear: 0.82, star: 0.5, cloud: 0.7, avocado: 0.7, banana: 0.5, carrot: 0.6, strawberry: 0.85, mango: 0.72, apple: 0.97, puck: 0.9, cheese: 0.9 }[shape] || 0.95;
  const p = ['cube', 'block', 'bread', 'cheese'].includes(shape) ? 4 : shape === 'puck' ? 3 : 2;
  let r = (Math.abs(planar / outline) ** p + Math.abs(n.z / depth) ** p) ** (-1 / p);
  const az = Math.atan2(n.x, n.z);
  if (shape === 'grape') r = grapeRadius(n);
  else if (shape === 'dumpling') r *= 1 + 0.075 * smooth(0.45, 0.9, n.y) * (1 - smooth(0.96, 1, n.y)) * Math.cos(11 * az + n.y * 5) + 0.1 * smooth(0.94, 1, n.y);
  else if (shape === 'pineapple') r *= 1 + 0.045 * Math.abs(Math.sin(5 * az + 7 * n.y) * Math.sin(5 * az - 7 * n.y));
  else if (shape === 'strawberry') { const b = berry(n); r *= 1 - 0.06 * b.dim + 0.012 * b.seed; }
  else if (shape === 'cheese') r *= 1 - cheeseHoles(n);
  else if (shape === 'puck') r *= 1 - 0.035 * Math.exp(-(((n.y + 0.08) / 0.05) ** 2)) + 0.02 * smooth(0.5, 0.9, n.y) * Math.cos(9 * az) * Math.cos(9 * n.x * 2);
  return r;
}

export function bodyGeometry(look) {
  let g, holeAmt = null;
  if (look.id === 'donut') g = new THREE.TorusGeometry(0.66, 0.4, 64, 140);
  else {
    const ico = new THREE.IcosahedronGeometry(1, DETAIL);
    ico.deleteAttribute('normal');
    ico.deleteAttribute('uv');
    g = mergeVertices(ico);
    const p = g.attributes.position, n = new THREE.Vector3();
    holeAmt = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      n.fromBufferAttribute(p, i).normalize();
      const r = radius(look.shape, n);
      if (look.shape === 'cheese') holeAmt[i] = cheeseHoles(n);
      const bend = look.shape === 'banana' ? 0.28 * (n.x * r) ** 2 - 0.15 : 0;
      p.setXYZ(i, n.x * r, n.y * r + bend, n.z * r);
      if (look.detail === 'holes' && look.shape !== 'cheese') {
        const hole = Math.max(0, Math.sin(n.x * 7) * Math.sin(n.y * 8 + 1) * Math.sin(n.z * 7 + 2) - 0.25);
        p.setXYZ(i, p.getX(i) * (1 - 0.4 * hole), p.getY(i) * (1 - 0.4 * hole), p.getZ(i) * (1 - 0.4 * hole));
      }
    }
  }
  // Warna per vertex untuk kulit roti, semburat mangga, dasar lubang keju, dan lapisan gula donat.
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const main = new THREE.Color(look.color);
  const tint = main.clone().lerp(new THREE.Color('#ffffff'), look.material === 'clear' ? 0.5 : 0.18); // lebih bening
  const solid = look.material === 'silicone'; // silikon pejal: warna asli, tanpa pemutih
  const crust = new THREE.Color('#e8761c'), dough = new THREE.Color('#e8b15c');
  const nv = new THREE.Vector3();
  const deep = main.clone().multiplyScalar(0.62), hole = main.clone().multiplyScalar(0.6), blush = new THREE.Color('#e6b33a'), shadeLow = new THREE.Color('#5a8a2c');
  for (let i = 0; i < p.count; i++) {
    let c = solid ? main : tint;
    // Kulit roti: oranye di atas, memudar ke krem di sisi.
    if (look.shape === 'strawberry') c = main.clone().lerp(deep, 0.55 * berry(nv.fromBufferAttribute(p, i).normalize()).dim);
    if (look.detail === 'crust') c = main.clone().lerp(crust, smooth(0.05, 0.5, p.getY(i)));
    if (look.detail === 'mango') c = main.clone().lerp(blush, 0.22 * smooth(0.1, -0.9, p.getY(i))).lerp(shadeLow, 0.35 * smooth(0.2, 0.9, p.getY(i)));
    if (look.shape === 'cheese' && holeAmt) c = main.clone().lerp(hole, smooth(0.01, 0.12, holeAmt[i])); // dasar lubang lebih gelap
    if (look.id === 'donut' && p.getZ(i) < 0.02 + 0.07 * Math.sin(Math.atan2(p.getY(i), p.getX(i)) * 9)) c = dough;
    c.toArray(colors, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
