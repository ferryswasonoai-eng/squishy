// Pembaruan konten tanpa instal ulang: HANYA data (daftar squishy), tidak pernah kode.
// Manifest diambil dari repo, divalidasi ketat, lalu digabung ke katalog. Gambar/kode tidak diunduh.
import { CATALOG, SHAPES, FACES, DETAILS } from './catalog.js';

export const CONTENT_URL = 'https://raw.githubusercontent.com/ferryswasonoai-eng/squishy/main/content/manifest.json';
const KEY = 'squiz.content';
const MAX = 60;
const BUILTIN = CATALOG.length;
const SHAPE_OK = new Set([...SHAPES, ...CATALOG.map((c) => c.shape)]);
const FACE_OK = new Set([...FACES, 'none']);
const DETAIL_OK = new Set([...DETAILS, ...CATALOG.map((c) => c.detail)]);
const clean = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max && !/[\u0000-\u001f<>]/.test(v);

/** Mengembalikan { version, looks } yang sudah bersih, atau null bila manifest tidak valid. Entri rusak dibuang. */
export function validate(manifest) {
  if (!manifest || !Number.isInteger(manifest.version) || manifest.version < 1 || !Array.isArray(manifest.looks)) return null;
  const seen = new Set(CATALOG.slice(0, BUILTIN).map((c) => c.id));
  const looks = [];
  for (const l of manifest.looks.slice(0, MAX)) {
    if (!l || typeof l !== 'object') continue;
    const ok = /^r-[a-z0-9-]{1,30}$/.test(l.id) && !seen.has(l.id) && clean(l.name, 24)
      && SHAPE_OK.has(l.shape) && FACE_OK.has(l.face) && DETAIL_OK.has(l.detail) && /^#[0-9a-fA-F]{6}$/.test(l.color);
    if (!ok) continue;
    seen.add(l.id);
    looks.push({ id: l.id, name: l.name, shape: l.shape, color: l.color, detail: l.detail, face: l.face });
  }
  return { version: manifest.version, looks };
}

/** Menggabungkan konten ke CATALOG (mengganti entri konten sebelumnya). */
export function apply(content) {
  CATALOG.length = BUILTIN;
  if (content) CATALOG.push(...content.looks);
  return CATALOG.length - BUILTIN;
}

export function loadCached(storage = localStorage) {
  try { return validate(JSON.parse(storage.getItem(KEY))); } catch { return null; }
}

/** Ambil manifest terbaru. Mengembalikan konten baru bila versinya berubah, selain itu null. Gagal jaringan = diam. */
export async function refresh(current, { storage = localStorage, fetcher = fetch, url = CONTENT_URL } = {}) {
  try {
    const res = await fetcher(url, { cache: 'no-cache', signal: AbortSignal.timeout(6000), credentials: 'omit' });
    if (!res.ok) return null;
    const next = validate(await res.json());
    if (!next || (current && next.version === current.version)) return null;
    storage.setItem(KEY, JSON.stringify(next));
    return next;
  } catch { return null; }
}
