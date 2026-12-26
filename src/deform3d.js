// Deformasi vertex badan kenyal 3D (satuan R). Tanpa dependensi agar mudah diuji.
import { RECOVER_S } from './softbody.js';

// Arah sembulan (satuan vektor): atas, samping, dan bawah, menghindari wajah.
const BULGES = [[-0.62, 0.75, 0.23], [0.66, 0.72, 0.2], [0.98, -0.1, 0.17], [-0.95, -0.28, 0.14], [0.45, -0.85, 0.27]];

export function createSoft(base) {
  const n = base.length;
  return { base, d: new Float32Array(n), d0: new Float32Array(n), age: new Float32Array(n / 3), s: 0, v: 0, squish: 0 };
}

/**
 * input: { squeeze 0..1, axis (radian, koordinat y-atas), fingers: [{x,y}] relatif pusat, gel }
 * out menerima posisi vertex baru.
 */
export function deform(soft, { squeeze = 0, axis = 0, fingers = [], gel = false }, dt, out) {
  // Pegas kurang teredam: membal saat ditekan.
  for (let t = dt; t > 0; t -= 1 / 120) {
    const h = Math.min(t, 1 / 120);
    soft.v += ((squeeze - soft.s) * 260 - soft.v * 17) * h;
    soft.s += soft.v * h;
    // Tanpa ayunan balik melewati bentuk asal, agar memori penyok tidak terhapus.
    if (soft.s < 0) { soft.s = 0; soft.v = 0; }
  }
  const s = soft.s;
  const along = 1 - 0.3 * s, across = 1 + 0.14 * s, depth = 1 + 0.2 * s;
  const c = Math.cos(axis), sn = Math.sin(axis);
  const dents = fingers
    .map((f) => ({ x: f.x, y: f.y, deep: Math.min(0.5, Math.max(0, 1.35 - Math.hypot(f.x, f.y))) }))
    .filter((f) => f.deep > 0);
  const { base, d, d0, age } = soft;
  let max = 0;

  for (let i = 0, k = 0; i < base.length; i += 3, k++) {
    const x = base[i], y = base[i + 1], z = base[i + 2];
    const u = (x * c + y * sn) * along, w = (-x * sn + y * c) * across;
    let px = u * c - w * sn, py = u * sn + w * c, pz = z * depth;

    const len = Math.hypot(px, py, pz) || 1;
    let radial = 0;
    for (const f of dents) {
      const dist = Math.hypot(px - f.x, py - f.y);
      const front = z > 0 ? 1 : 0.45;
      radial += f.deep * front * (-Math.exp(-((dist / 0.3) ** 2)) + 0.4 * Math.exp(-(((dist - 0.52) / 0.2) ** 2)));
    }
    // Gel menyembul membulat seperti balon di sela jari.
    const onFace = z > 0.5 && Math.abs(x) < 0.55 && Math.abs(y) < 0.4; // wajah tidak tertutup
    if (s > 0.05 && !onFace) {
      const n = Math.hypot(x, y, z) || 1;
      let lump = 0;
      for (const [bx, by, bz] of BULGES) {
        const near = (x * bx + y * by + z * bz) / n;
        if (near > 0.6) lump = Math.max(lump, Math.exp((near - 1) / 0.08));
      }
      // Gel menyembul ke samping, hampir tidak di sisi yang sedang ditekan.
      const pressed = ((x * c + y * sn) / n) ** 2;
      radial += (gel ? 0.4 : 0.22) * s * lump * (1 - 0.8 * pressed);
    }
    radial = Math.max(-0.55, radial);
    px += (px / len) * radial;
    py += (py / len) * radial;
    pz += (pz / len) * radial;

    // Slow-rise: penyok terbentuk seketika, pulih halus selama RECOVER_S.
    const wx = px - x, wy = py - y, wz = pz - z;
    // Selama masih diremas jam pemulihan belum berjalan; mulai saat dilepas.
    if (squeeze > 0.3 || Math.hypot(wx, wy, wz) >= Math.hypot(d[i], d[i + 1], d[i + 2]) - 0.01) {
      d[i] = d0[i] = wx; d[i + 1] = d0[i + 1] = wy; d[i + 2] = d0[i + 2] = wz;
      age[k] = 0;
    } else {
      age[k] = Math.min(RECOVER_S, age[k] + dt);
      const t = age[k] / RECOVER_S;
      const keep = 1 - t * t * (3 - 2 * t);
      d[i] = wx + (d0[i] - wx) * keep;
      d[i + 1] = wy + (d0[i + 1] - wy) * keep;
      d[i + 2] = wz + (d0[i + 2] - wz) * keep;
    }
    out[i] = x + d[i]; out[i + 1] = y + d[i + 1]; out[i + 2] = z + d[i + 2];
    const m = Math.hypot(d[i], d[i + 1], d[i + 2]);
    if (m > max) max = m;
  }
  soft.squish = Math.min(1, max / 0.45);
  return soft;
}
