// Badan kenyal: cincin titik bermassa yang ditarik pegas ke bentuk target.
export const N = 48;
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
    case 'bread': return superellipse(a, 0.98, 0.95, 5) * (1 + 0.1 * (bump(a, UP - 0.62, 0.3) + bump(a, UP + 0.62, 0.3)));
    case 'gumdrop': return s > 0 ? superellipse(a, 1.02, 0.7, 4) : superellipse(a, 1.02, 1.14, 1.8);
    case 'peach': return 1 - 0.12 * bump(a, UP, 0.14) + 0.1 * bump(a, -UP, 0.22);
    case 'cat': return 0.95 + 0.38 * (bump(a, UP - 0.72, 0.17) + bump(a, UP + 0.72, 0.17));
    case 'bear': return 0.95 + 0.27 * (bump(a, UP - 0.75, 0.24) + bump(a, UP + 0.75, 0.24));
    case 'star': return 0.9 + 0.28 * Math.cos(5 * (a - UP));
    case 'cloud': return superellipse(a, 1.15, 0.85, 2) * (1 + 0.09 * Math.abs(Math.sin(4 * a)) - 0.04);
    default: return 1;
  }
}

export function createBody(shape, x, y, R) {
  const points = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    const r = shapeRadius(shape, a) * R;
    return { a, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: 0, vy: 0 };
  });
  return { shape, points };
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
    return { x: cx + u * c - v * s, y: cy + u * s + v * c };
  });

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
