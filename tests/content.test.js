import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, apply, refresh } from '../src/content.js';
import { CATALOG } from '../src/catalog.js';

const look = (o = {}) => ({ id: 'r-bao-emas', name: 'Bao Emas', shape: 'dumpling', color: '#ffd23f', detail: 'pleats', face: 'happy', ...o });
const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('manifest valid diterima; entri rusak dibuang', () => {
  const bad = [look({ id: 'bao' }), look({ id: 'r-x', shape: 'roket' }), look({ id: 'r-y', color: 'red' }), look({ id: 'r-z', name: '<img onerror=x>' }),
    look({ id: 'r-w', face: 'evil' }), look({ id: CATALOG[0].id }), look({ id: 'r-a'.padEnd(40, 'a') }), 'x', null];
  const v = validate({ version: 3, looks: [look(), look(), ...bad] });
  assert.equal(v.version, 3);
  assert.equal(v.looks.length, 1); // duplikat dan semua entri rusak dibuang
  assert.equal(validate({ version: 0, looks: [] }), null);
  assert.equal(validate({ version: 1, looks: 'x' }), null);
  assert.equal(validate(null), null);
});

test('batas jumlah entri dan hanya field yang dikenal yang disalin', () => {
  const many = Array.from({ length: 100 }, (_, i) => look({ id: `r-b${i}`, extra: '<script>' }));
  const v = validate({ version: 1, looks: many });
  assert.equal(v.looks.length, 60);
  assert.deepEqual(Object.keys(v.looks[0]).sort(), ['color', 'detail', 'face', 'id', 'name', 'shape']);
});

test('apply mengganti konten sebelumnya dan tidak menyentuh bawaan', () => {
  const base = CATALOG.length;
  assert.equal(apply(validate({ version: 1, looks: [look()] })), 1);
  assert.equal(apply(validate({ version: 2, looks: [look({ id: 'r-lain' })] })), 1);
  assert.equal(CATALOG.length, base + 1);
  assert.equal(CATALOG.at(-1).id, 'r-lain');
  apply(null);
  assert.equal(CATALOG.length, base);
});

test('refresh: versi baru disimpan, versi sama/ gagal jaringan/ respons rusak = null', async () => {
  const storage = mem();
  const ok = (body) => async () => ({ ok: true, json: async () => body });
  const next = await refresh(null, { storage, fetcher: ok({ version: 2, looks: [look()] }) });
  assert.equal(next.version, 2);
  assert.ok(storage.getItem('squiz.content'));
  assert.equal(await refresh(next, { storage, fetcher: ok({ version: 2, looks: [] }) }), null);
  assert.equal(await refresh(next, { storage, fetcher: async () => { throw new Error('offline'); } }), null);
  assert.equal(await refresh(next, { storage, fetcher: ok({ version: 'x' }) }), null);
  assert.equal(await refresh(next, { storage, fetcher: async () => ({ ok: false }) }), null);
});
