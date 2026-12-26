// Jari digambar ulang dari video di atas squishy, sehingga squishy tampak digenggam.
// Hanya dua ruas ujung: bagian yang melingkar di depan benda saat menggenggam.
const CHAINS = [[3, 4], [6, 7, 8], [10, 11, 12], [14, 15, 16], [18, 19, 20]];

export const fingerChains = (points) => CHAINS.map((chain) => ({
  path: chain.map((i) => points[i]),
  width: Math.hypot(points[9].x - points[0].x, points[9].y - points[0].y) * 0.23,
}));

/** toRect: posisi video (sudah object-fit: cover) di layar, { x, y, w, h }. */
export function drawGrip(g, video, chains, toRect, strength) {
  const { width, height } = g.canvas;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, width, height);
  if (!chains.length || strength <= 0 || !video.videoWidth) return;
  const d = width / g.canvas.clientWidth;
  g.setTransform(d, 0, 0, d, 0, 0);
  g.lineCap = g.lineJoin = 'round';
  // Masker tepi lembut: beberapa goresan, makin sempit makin pekat.
  for (const [scale, alpha] of [[1.08, 0.5], [0.94, 1]]) {
    g.strokeStyle = `rgba(0,0,0,${alpha * strength})`;
    for (const { path, width: w } of chains) {
      g.lineWidth = w * scale;
      g.beginPath();
      path.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x, p.y));
      g.stroke();
    }
  }
  g.globalCompositeOperation = 'source-in';
  g.translate(toRect.x + toRect.w, toRect.y);
  g.scale(-1, 1); // cermin, sama seperti latar
  g.drawImage(video, 0, 0, toRect.w, toRect.h);
  g.globalCompositeOperation = 'source-over';
}
