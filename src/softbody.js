// Badan kenyal: cincin titik bermassa yang ditarik pegas ke bentuk target.
export const N = 48;
export const RECOVER_S = 5; // lama pulih ke bentuk semula setelah dilepas
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const superellipse = (a, sx, sy, p) =>
  (Math.abs(Math.cos(a) / sx) ** p + Math.abs(Math.sin(a) / sy) ** p) ** (-1 / p);
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const bump = (a, at, width) => Math.exp(-((angleDiff(a, at) / width) ** 2));
const UP = -Math.PI / 2;

// Radius relatif (1 = R) untuk sudut a; sumbu y ke bawah seperti canvas.
export function shapeRadius(shape, a) {
  const s = Math.sin(a);
  switch (shape) {
    case 'dumpling': return (s > 0 ? superellipse(a, 1.12, 0.78, 2.8) : superellipse(a, 1.12, 0.95, 2)) + 0.13 * bump(a, UP, 0.16);
    case 'mochi': return superellipse(a, 1.18, 0.82, 2.3);
    case 'cube': return superellipse(a, 0.93, 0.93, 5);
    case 'block': return superellipse(a, 1.22, 0.74, 6);
    case 'bread': return superellipse(a, 0.98, 0.95, 5) * (1 + 0.17 * (bump(a, UP - 0.7, 0.32) + bump(a, UP + 0.7, 0.32)));
    case 'gumdrop': return s > 0 ? superellipse(a, 1.02, 0.7, 4) : superellipse(a, 1.02, 1.14, 1.8);
    case 'peach': return 1 - 0.12 * bump(a, UP, 0.14) + 0.1 * bump(a, -UP, 0.22);
    case 'cat': return 0.95 + 0.38 * (bump(a, UP - 0.72, 0.17) + bump(a, UP + 0.72, 0.17));
    case 'bear': return 0.95 + 0.27 * (bump(a, UP - 0.75, 0.24) + bump(a, UP + 0.75, 0.24));
    case 'star': return 0.9 + 0.28 * Math.cos(5 * (a - UP));
    case 'cloud': return superellipse(a, 1.15, 0.85, 2) * (1 + 0.09 * Math.abs(Math.sin(4 * a)) - 0.04);
    case 'gelball': return superellipse(a, 1.04, 0.98, 2) + 0.2 * bump(a, -UP + 0.55, 0.13);
    case 'grape': return (0.93 + 0.12 * Math.abs(Math.sin(5 * (a - UP)))) * superellipse(a, 0.98, 1.1, 2);
    case 'strawberry': return s > 0 ? superellipse(a, 0.98, 1.12, 1.6) : superellipse(a, 0.98, 0.82, 2.6);
    case 'mango': { // buah lonjong miring, perut menggembung di kiri-bawah
      const t = a + 0.28; // miring ±16°
      return superellipse(t, 0.66, 1.1, 2.1) * (1 + 0.1 * bump(a, Math.PI * 0.78, 0.5) - 0.05 * bump(a, -0.15, 0.4));
    }
    case 'apple': return superellipse(a, 1.0, 1.0, 2.2) * (1 - 0.08 * bump(a, UP, 0.14) + 0.05 * bump(a, -UP, 0.3));
    case 'puck': return superellipse(a, 1.05, 0.86, 4.5);
    case 'cheese': return superellipse(a, 0.96, 0.96, 6);
    case 'pineapple': return superellipse(a, 0.86, 1.14, 2.4) * (1 + 0.03 * Math.cos(14 * a));
    case 'avocado': return s > 0 ? superellipse(a, 0.96, 0.98, 2) : superellipse(a, 0.96, 1.2, 1.6);
    case 'carrot': return s > 0 ? superellipse(a, 0.62, 1.3, 1.25) : superellipse(a, 0.62, 0.9, 2.8);
    case 'banana': return superellipse(a, 1.28, 0.55, 2.4);
    case 'watermelon': return s > 0 ? superellipse(a, 1.2, 1.05, 2) : superellipse(a, 1.2, 0.36, 4);
    case 'icecream': return (s > 0 ? superellipse(a, 0.92, 1.3, 1.3) : superellipse(a, 0.92, 1.1, 2)) * (1 + 0.04 * Math.abs(Math.sin(5 * a)));
    case 'pineapplepop': return superellipse(a, 0.95, 1.2, 2.5);
    default: return 1;
  }
}

// Posisi gelembung pop-it (satuan R, y ke bawah), mengikuti garis luar bentuk.
export function popLayout(shape) {
  const domes = [];
  const step = 0.36;
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      const x = col * step, y = row * step + (shape === 'watermelon' ? 0.12 : 0);
      if (Math.hypot(x, y) < shapeRadius(shape, Math.atan2(y, x)) - 0.2) domes.push({ x, y, row: row + 4 });
    }
  }
  return domes;
}

export function createBody(shape, x, y, R) {
  const points = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    const r = shapeRadius(shape, a) * R;
    // d = penyok saat ini, d0 = penyok saat mulai pulih, age = lama pulih (dtk).
    return { a, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: 0, vy: 0, dx: 0, dy: 0, d0x: 0, d0y: 0, age: 0 };
  });
  return { shape, points, squish: 0 };
}

/**
 * input: { cx, cy, R, squeeze 0..1, axis (radian arah tekanan), fingers: [{x,y}] }
 * Tekanan memendekkan sumbu `axis` dan menggembungkan sumbu tegak lurusnya.
 */
export function stepBody(body, { cx, cy, R, squeeze = 0, axis = 0, fingers = [] }, dt = 1 / 120) {
  const along = 1 - 0.46 * squeeze;
  const across = 1 + 0.34 * squeeze;
  const c = Math.cos(axis), s = Math.sin(axis);
  const dents = fingers.map((f) => ({ a: Math.atan2(f.y - cy, f.x - cx), d: Math.hypot(f.x - cx, f.y - cy) }));
  const P = body.points;

  const targets = P.map((p) => {
    let r = shapeRadius(body.shape, p.a) * R;
    for (const d of dents) {
      if (d.d >= r * 1.15) continue;
      const depth = r - clamp(d.d, r * 0.55, r);
      r += -depth * bump(p.a, d.a, 0.2) + depth * 0.22 * (bump(p.a, d.a - 0.55, 0.25) + bump(p.a, d.a + 0.55, 0.25));
    }
    const lx = Math.cos(p.a) * r, ly = Math.sin(p.a) * r;
    const u = (lx * c + ly * s) * along;
    const v = (-lx * s + ly * c) * across;
    // Slow-rise: penyok terbentuk seketika, lalu pulih halus selama RECOVER_S.
    const rest = shapeRadius(body.shape, p.a) * R;
    const wx = u * c - v * s - Math.cos(p.a) * rest;
    const wy = u * s + v * c - Math.sin(p.a) * rest;
    if (Math.hypot(wx, wy) >= Math.hypot(p.dx, p.dy) - 0.01 * R) {
      p.dx = p.d0x = wx;
      p.dy = p.d0y = wy;
      p.age = 0;
    } else {
      p.age = Math.min(RECOVER_S, p.age + dt);
      const t = p.age / RECOVER_S;
      const keep = 1 - t * t * (3 - 2 * t);
      p.dx = wx + (p.d0x - wx) * keep;
      p.dy = wy + (p.d0y - wy) * keep;
    }
    return { x: cx + Math.cos(p.a) * rest + p.dx, y: cy + Math.sin(p.a) * rest + p.dy };
  });
  body.squish = Math.min(1, Math.max(...P.map((p) => Math.hypot(p.dx, p.dy))) / (0.46 * R));

  P.forEach((p, i) => {
    const t = targets[i];
    const l = (i + N - 1) % N, r = (i + 1) % N;
    // Gaya tetangga menjaga permukaan tetap mulus.
    const nx = (P[l].x - targets[l].x + P[r].x - targets[r].x) / 2 - (p.x - t.x);
    const ny = (P[l].y - targets[l].y + P[r].y - targets[r].y) / 2 - (p.y - t.y);
    p.vx += ((t.x - p.x) * 210 + nx * 260 - p.vx * 9) * dt;
    p.vy += ((t.y - p.y) * 210 + ny * 260 - p.vy * 9) * dt;
  });
  for (const p of P) { p.x += p.vx * dt; p.y += p.vy * dt; }
  return body;
}
