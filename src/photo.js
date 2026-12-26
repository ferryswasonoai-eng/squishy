// Foto -> sablon berwarna (kanvas 512 px, oval dengan tepi memudar). Semua di perangkat; foto tidak dikirim atau disimpan.
export const DECAL = 512;
// Setengah lebar/tinggi oval sablon (satuan R). Dipakai 2D dan 3D agar sama.
export const DECAL_EX = 0.78, DECAL_EY = 0.9;

/** img: ImageBitmap/canvas/image. zoom >= 1, px/py -1..1 (geser). Mengembalikan kanvas (dipakai ulang bila `into` diberikan). */
export function renderDecal(img, { zoom = 1.3, px = 0, py = 0 } = {}, into = null) {
  const c = into || Object.assign(document.createElement('canvas'), { width: DECAL, height: DECAL });
  const g = c.getContext('2d');
  const s = Math.min(img.width, img.height) / zoom;
  const cx = img.width / 2 + px * (img.width - s) / 2, cy = img.height / 2 + py * (img.height - s) / 2;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, DECAL, DECAL);
  g.drawImage(img, cx - s / 2, cy - s / 2, s, s, 0, 0, DECAL, DECAL);
  // Tepi oval memudar ke transparan agar tampak seperti sablon, bukan stiker persegi.
  g.globalCompositeOperation = 'destination-in';
  const r = g.createRadialGradient(DECAL / 2, DECAL / 2, 0, DECAL / 2, DECAL / 2, DECAL / 2);
  r.addColorStop(0, '#000'); r.addColorStop(0.72, '#000'); r.addColorStop(0.98, '#0000');
  g.save();
  g.translate(DECAL / 2, DECAL / 2); g.scale(1, DECAL_EY / DECAL_EX); g.translate(-DECAL / 2, -DECAL / 2);
  g.fillStyle = r; g.fillRect(-DECAL, -DECAL, DECAL * 3, DECAL * 3);
  g.restore();
  g.globalCompositeOperation = 'source-over';
  return c;
}
