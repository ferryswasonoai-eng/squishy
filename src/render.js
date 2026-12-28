import { popLayout } from './softbody.js';

const INK = '#2b2233';

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (v) => Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount));
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

export const alpha = (hex, a, amount = 0) => shade(hex, amount).replace('rgb(', 'rgba(').replace(')', `,${a})`);

const ellipse = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
const line = (g, pts) => { g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.stroke(); };

// backdrop(g) menggambar latar yang sudah diburamkan (efek kaca buram).
export function drawBody(g, body, look, squeeze = 0, label = '', backdrop = null) {
  const P = body.points;
  const xs = P.map((p) => p.x), ys = P.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = (x1 - x0) / 2, h = (y1 - y0) / 2;
  const u = Math.min(w, h);
  const mid = (a, b) => [(a.x + b.x) / 2, (a.y + b.y) / 2];

  const outline = () => {
    g.beginPath();
    g.moveTo(...mid(P[P.length - 1], P[0]));
    P.forEach((p, i) => g.quadraticCurveTo(p.x, p.y, ...mid(p, P[(i + 1) % P.length])));
    g.closePath();
  };
  const radial = (x, y, r0, r1, stops) => {
    const f = g.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(([at, color]) => f.addColorStop(at, color));
    return f;
  };

  // Bayangan lembut berwarna di bawah (tidak menembus badan kaca).
  g.save();
  g.translate(cx, y1);
  g.scale(1, 0.22);
  g.fillStyle = radial(0, 0, 0, w, [[0, alpha(look.color, 0.45, -0.4)], [1, alpha(look.color, 0, -0.4)]]);
  ellipse(g, 0, 0, w, w);
  g.fill();
  g.restore();

  g.save();
  outline();
  g.clip();
  backdrop?.(g);
  // Jeli tembus pandang: tengah bening, tepi pekat.
  outline();
  const solid = look.material === 'silicone'; // silikon pejal: opak, bayangan di tepi
  g.fillStyle = solid
    ? radial(cx - w * 0.25, cy - h * 0.35, u * 0.05, Math.max(w, h) * 1.35, [[0, shade(look.color, 0.22)], [0.5, shade(look.color, 0)], [1, shade(look.color, -0.14)]])
    : radial(cx - w * 0.2, cy - h * 0.3, u * 0.05, Math.max(w, h) * 1.3,
      [[0, alpha(look.color, 0.6, 0.5)], [0.55, alpha(look.color, 0.82)], [1, alpha(look.color, 0.96, -0.15)]]);
  g.fill();
  // Pantulan cahaya dari bawah memberi kesan lunak.
  g.fillStyle = radial(cx + w * 0.15, cy + h * 0.75, 0, u * 0.9, [[0, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]);
  g.fill();
  // Pinggiran kaca.
  outline();
  g.lineWidth = u * 0.16;
  g.strokeStyle = 'rgba(255,255,255,.22)';
  g.stroke();

  g.translate(cx, cy);
  details(g, look, w, h, u, body.shape);
  face(g, look, w, h, u, squeeze);

  g.fillStyle = 'rgba(255,255,255,.75)';
  ellipse(g, -w * 0.45, -h * 0.52, w * 0.2, h * 0.09, -0.6);
  g.fill();
  ellipse(g, -w * 0.67, -h * 0.25, u * 0.045, u * 0.045);
  g.fill();
  g.restore();

  outline();
  const rim = g.createLinearGradient(x0, y0, x1, y1);
  rim.addColorStop(0, 'rgba(255,255,255,.95)');
  rim.addColorStop(0.5, alpha(look.color, 0.55, 0.3));
  rim.addColorStop(1, 'rgba(255,255,255,.8)');
  g.lineWidth = Math.max(1.5, u * 0.035);
  g.strokeStyle = rim;
  g.stroke();

  if (label) {
    g.save();
    g.font = `700 ${Math.max(14, u * 0.2)}px Fredoka, sans-serif`;
    const tw = g.measureText(label).width + u * 0.25;
    const ty = y1 + u * 0.16;
    g.fillStyle = 'rgba(255,255,255,.72)';
    g.beginPath();
    g.roundRect(cx - tw / 2, ty - u * 0.14, tw, u * 0.28, u * 0.14);
    g.fill();
    g.fillStyle = INK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, cx, ty);
    g.restore();
  }
}

function details(g, { detail, color }, w, h, u) { // arguments[4] = bentuk
  g.lineCap = 'round';
  g.lineWidth = u * 0.045;
  g.strokeStyle = shade(color, -0.22);
  const dots = [[-0.6, -0.15], [0.55, -0.45], [0.1, -0.68], [-0.3, 0.6], [0.65, 0.3], [-0.55, -0.55], [0.35, 0.65], [-0.72, 0.25], [0.74, -0.08]];
  if (detail === 'pleats') {
    for (let k = -3; k <= 3; k++) line(g, [[0, -h * 0.98], [k * w * 0.17, -h * 0.78], [k * w * 0.22, -h * (0.46 + 0.02 * k * k)]]);
  } else if (detail === 'holes') {
    g.fillStyle = shade(color, -0.2);
    dots.forEach(([x, y], i) => { ellipse(g, x * w, y * h, u * (0.07 + 0.03 * (i % 3)), u * 0.08); g.fill(); });
  } else if (detail === 'sprinkles' || detail === 'sugar' || detail === 'powder') {
    const palette = detail === 'sprinkles' ? ['#fff', '#3f9df0', '#ffd23f', '#8fdd63'] : ['rgba(255,255,255,.85)'];
    dots.forEach(([x, y], i) => {
      g.strokeStyle = palette[i % palette.length];
      line(g, [[x * w, y * h], [x * w + u * 0.03, y * h + u * 0.02], [x * w + u * (detail === 'sprinkles' ? 0.09 : 0.01), y * h + u * 0.04]]);
    });
  } else if (detail === 'crust') { // kulit atas oranye memudar ke krem
    const f = g.createLinearGradient(0, -h, 0, h * 0.2);
    f.addColorStop(0, '#e8761c');
    f.addColorStop(0.55, 'rgba(232,118,28,.85)');
    f.addColorStop(1, 'rgba(232,118,28,0)');
    g.fillStyle = f;
    g.fillRect(-w, -h, w * 2, h * 1.3);
  } else if (detail === 'calyx') {
    g.fillStyle = '#2f9e3c';
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) { ellipse(g, a * w * 0.3, -h * 0.84 + Math.abs(a) * u * 0.06, u * 0.2, u * 0.075, a * 0.5); g.fill(); }
  } else if (detail === 'stem') {
    g.strokeStyle = 'rgba(255,255,255,.7)';
    g.lineWidth = u * 0.07;
    line(g, [[0, -h * 0.85], [-u * 0.02, -h * 1.1], [u * 0.08, -h * 1.28]]);
    g.fillStyle = 'rgba(255,255,255,.55)';
    ellipse(g, w * 0.3, -h * 1.12, u * 0.24, u * 0.08, -0.5);
    g.fill();
  } else if (detail === 'question') {
    g.strokeStyle = shade(color, 0.3);
    g.lineWidth = u * 0.13;
    g.beginPath();
    g.arc(0, -h * 0.12, u * 0.22, Math.PI * 1.15, Math.PI * 2.4);
    g.lineTo(0, h * 0.2);
    g.stroke();
    g.fillStyle = shade(color, 0.3);
    ellipse(g, 0, h * 0.42, u * 0.075, u * 0.075);
    g.fill();
  } else if (detail === 'knot') {
    g.fillStyle = shade(color, 0.25);
    for (const [x, y] of [[-0.5, 0.78], [-0.36, 0.84], [-0.56, 0.62]]) { ellipse(g, x * w, y * h, u * 0.11, u * 0.11); g.fill(); }
  } else if (detail === 'seeds') {
    g.fillStyle = '#ffe27a';
    for (const [x, y] of dots) { ellipse(g, x * w * 0.9, y * h * 0.9, u * 0.035, u * 0.055); g.fill(); }
    g.fillStyle = '#3fae49';
    for (const a of [-1, 0, 1]) { ellipse(g, a * w * 0.25, -h * 0.82, u * 0.2, u * 0.08, a * 0.6); g.fill(); }
  } else if (detail === 'crown') {
    g.fillStyle = '#3fae49';
    for (const a of [-1, 0, 1]) { ellipse(g, a * w * 0.18, -h * 0.82, u * 0.07, u * 0.24, a * 0.55); g.fill(); }
  } else if (detail === 'pit') {
    g.fillStyle = '#8a5a34';
    ellipse(g, 0, h * 0.45, u * 0.3, u * 0.3);
    g.fill();
  } else if (detail === 'beads') {
    const c = ['#fff', '#ffd23f', '#ff5fa2', '#5fd6d0'];
    dots.forEach(([x, y], i) => { g.fillStyle = c[i % 4]; ellipse(g, x * w * 0.8, y * h * 0.8, u * 0.1, u * 0.1); g.fill(); });
  } else if (detail === 'popit') {
    const shapeId = arguments[4];
    const hues = ['#ef3340', '#ff8a1f', '#ffd21f', '#4cc94a', '#2f9df0', '#9b5de5'];
    for (const d of popLayout(shapeId)) {
      g.fillStyle = shapeId === 'icecream' ? hues[d.row % 6] : shade(color, 0.25);
      ellipse(g, d.x * u, d.y * u, u * 0.13, u * 0.13);
      g.fill();
      g.stroke();
    }
  } else if (detail === 'leaf') {
    g.fillStyle = '#57b84a';
    ellipse(g, w * 0.2, -h * 0.82, u * 0.22, u * 0.1, -0.5);
    g.fill();
  } else if (detail === 'paw') {
    g.fillStyle = '#ff9fb6';
    ellipse(g, 0, h * 0.25, w * 0.38, h * 0.32);
    g.fill();
    [[-0.52, -0.2], [-0.2, -0.45], [0.2, -0.45], [0.52, -0.2]].forEach(([x, y]) => { ellipse(g, x * w, y * h, u * 0.14, u * 0.17); g.fill(); });
  } else if (detail === 'muzzle') {
    g.fillStyle = shade(color, 0.6);
    ellipse(g, 0, h * 0.24, w * 0.34, h * 0.25);
    g.fill();
  } else if (detail === 'whisker') {
    for (const side of [-1, 1]) for (const k of [-1, 0, 1]) line(g, [[side * w * 0.52, h * 0.15 + k * u * 0.08], [side * w * 0.7, h * 0.15 + k * u * 0.11], [side * w * 0.95, h * 0.15 + k * u * 0.17]]);
  }
}

function face(g, { face: type, detail }, w, h, u, squeeze) {
  if (type === 'none') return;
  const ex = w * 0.3, ey = -h * 0.02, r = u * 0.085, my = h * 0.2;
  g.fillStyle = g.strokeStyle = INK;
  g.lineWidth = u * 0.045;
  g.lineCap = g.lineJoin = 'round';
  const squished = squeeze > 0.55;

  for (const side of [-1, 1]) {
    const x = side * ex;
    if (squished) { // mata > <
      g.beginPath(); g.moveTo(x + side * r, ey - r); g.lineTo(x - side * r * 0.6, ey); g.lineTo(x + side * r, ey + r); g.stroke();
    } else if (type === 'sleepy' || (type === 'wink' && side === 1)) {
      line(g, [[x - r, ey], [x, ey + r], [x + r, ey]]);
    } else {
      ellipse(g, x, ey, r, r * 1.1); g.fill();
      g.fillStyle = '#fff'; ellipse(g, x + r * 0.3, ey - r * 0.35, r * 0.34, r * 0.34); g.fill(); g.fillStyle = INK;
    }
    if (type === 'grumpy') { g.beginPath(); g.moveTo(x + side * r * 1.5, ey - r * 2.3); g.lineTo(x - side * r, ey - r * 1.4); g.stroke(); }
    g.fillStyle = 'rgba(255,90,120,.45)'; ellipse(g, side * w * 0.48, h * 0.16, u * 0.1, u * 0.055); g.fill(); g.fillStyle = INK;
  }

  if (squished || type === 'wow') { ellipse(g, 0, my, u * 0.08, u * (0.07 + 0.06 * squeeze)); g.fill(); }
  else if (type === 'grumpy') line(g, [[-u * 0.14, my + u * 0.06], [0, my - u * 0.07], [u * 0.14, my + u * 0.06]]);
  else if (type === 'smug') line(g, [[-u * 0.12, my + u * 0.02], [u * 0.06, my + u * 0.08], [u * 0.17, my - u * 0.05]]);
  else line(g, [[-u * 0.12, my - u * 0.02], [0, my + u * 0.13], [u * 0.12, my - u * 0.02]]);

  if (detail === 'glasses') {
    for (const side of [-1, 1]) { ellipse(g, side * ex, ey, r * 2.2, r * 2); g.stroke(); }
    g.beginPath(); g.moveTo(-ex + r * 2.2, ey); g.lineTo(ex - r * 2.2, ey); g.stroke();
  } else if (detail === 'mustache') {
    g.lineWidth = u * 0.09;
    line(g, [[0, my - u * 0.1], [-u * 0.12, my - u * 0.17], [-u * 0.28, my - u * 0.05]]);
    line(g, [[0, my - u * 0.1], [u * 0.12, my - u * 0.17], [u * 0.28, my - u * 0.05]]);
  }
}
