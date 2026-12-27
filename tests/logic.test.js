import test from 'node:test';
import assert from 'node:assert/strict';
import { createBody, stepBody, popLayout } from '../src/softbody.js';
import { createSoft, deform } from '../src/deform3d.js';
import { closure, readHands } from '../src/hand.js';
import { createTimer, PLAY_MS, BREATH_MS, breathAt, clock } from '../src/timer.js';
import { CATALOG, SHAPES } from '../src/catalog.js';

const width = (b) => Math.max(...b.points.map((p) => p.x)) - Math.min(...b.points.map((p) => p.x));
const run = (b, input, n = 240) => { for (let i = 0; i < n; i++) stepBody(b, input); return b; };
const hand = (tipDistance) => {
  const lm = Array.from({ length: 21 }, () => ({ x: 0, y: 0 }));
  lm[9] = { x: 0, y: -1 };
  for (const i of [8, 12, 16, 20]) lm[i] = { x: 0, y: -1 - tipDistance };
  lm[4] = { x: 2, y: -1 };
  return lm;
};

test('visual bawaan punya id unik; pop-it punya gelembung', () => {
  assert.equal(new Set(CATALOG.map((c) => c.id)).size, CATALOG.length);
  CATALOG.forEach((c) => {
    if (c.detail === 'popit') assert.ok(popLayout(c.shape).length >= 12, c.shape);
    else assert.ok(SHAPES.includes(c.shape), c.shape);
  });
});

test('diremas memendek, dilepas kembali ke bentuk asal', () => {
  const b = createBody('round', 0, 0, 100);
  run(b, { cx: 0, cy: 0, R: 100, squeeze: 1, axis: 0 });
  assert.ok(width(b) < 130, `${width(b)}`);
  run(b, { cx: 0, cy: 0, R: 100 }, 120 * 6);
  assert.ok(Math.abs(width(b) - 200) < 4, `${width(b)}`);
});

test('simulasi stabil untuk semua bentuk dengan jari menekan', () => {
  for (const shape of SHAPES) {
    const b = run(createBody(shape, 0, 0, 100), { cx: 0, cy: 0, R: 100, squeeze: 1, axis: 1, fingers: [{ x: 10, y: 0 }, { x: 0, y: -60 }] }, 1200);
    assert.ok(b.points.every((p) => Math.hypot(p.x, p.y) < 300), shape);
  }
});

test('telapak terbuka = 0, mengepal = 1', () => {
  assert.equal(closure(hand(0.4)), 0); // jangkauan 1,4: terbuka
  assert.equal(closure(hand(-0.1)), 1); // jangkauan 0,9: menggenggam
});

test('tanpa tangan = null; dua tangan berdekatan = remasan', () => {
  assert.equal(readHands([], 100), null);
  const at = (x) => ({ points: hand(1.2).map((p) => ({ x: p.x + x, y: p.y })) });
  assert.equal(readHands([at(0), at(120)], 100).squeeze, 1);
});

test('batas 10 menit bertahan saat dimuat ulang, istirahat berakhir hanya lewat Lanjut', () => {
  const data = {};
  const store = { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
  createTimer(store).spend(60_000);
  assert.equal(createTimer(store).left, PLAY_MS - 60_000);
  assert.equal(createTimer(store).spend(PLAY_MS), 0);
  assert.equal(createTimer(store).resting, true);
  const t = createTimer(store); // dimuat ulang saat istirahat: tetap istirahat, tidak ada hitung mundur
  assert.equal(t.resting, true);
  assert.equal(t.spend(1000), 0);
  t.resume();
  assert.equal(createTimer(store).resting, false);
  assert.equal(createTimer(store).left, PLAY_MS);
  assert.equal(clock(PLAY_MS), '10:00');
});

test('data lama dengan waktu habis dianggap istirahat', () => {
  const store = { getItem: () => JSON.stringify({ left: 0, restUntil: 5 }), setItem() {} };
  assert.equal(createTimer(store).resting, true);
});

test('panduan napas 4-4-4 selama 3 siklus lalu selesai', () => {
  assert.equal(BREATH_MS, 36_000);
  assert.deepEqual(breathAt(0), { label: 'Tarik napas', count: 1, done: false });
  assert.deepEqual(breathAt(4000), { label: 'Tahan', count: 1, done: false });
  assert.deepEqual(breathAt(11_999), { label: 'Buang napas', count: 4, done: false });
  assert.deepEqual(breathAt(12_000), { label: 'Tarik napas', count: 1, done: false });
  assert.equal(breathAt(BREATH_MS - 1).done, false);
  assert.equal(breathAt(BREATH_MS).done, true);
});

test('setelah dilepas pulih perlahan: masih penyok di 2,5 dtk, utuh sebelum 6 dtk', () => {
  const b = run(createBody('round', 0, 0, 100), { cx: 0, cy: 0, R: 100, squeeze: 1, axis: 0 });
  const free = { cx: 0, cy: 0, R: 100 };
  run(b, free, 120 * 2.5);
  assert.ok(width(b) > 130 && width(b) < 180, `${width(b)}`);
  assert.ok(b.squish > 0.3);
  run(b, free, 120 * 3.5);
  assert.ok(Math.abs(width(b) - 200) < 4, `${width(b)}`);
  assert.ok(b.squish < 0.01);
});

test('3D: diremas memendek, masih penyok di 2,5 dtk, utuh setelah 6 dtk', () => {
  const base = Float32Array.from([1, 0, 0, -1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const soft = createSoft(base), out = new Float32Array(base.length);
  const go = (input, seconds) => { for (let i = 0; i < seconds * 60; i++) deform(soft, input, 1 / 60, out); };
  go({ squeeze: 1 }, 2);
  assert.ok(out[0] - out[3] < 1.6, `${out[0] - out[3]}`);
  go({}, 2.5);
  assert.ok(out[0] - out[3] < 1.85 && soft.squish > 0.3);
  go({}, 4);
  assert.ok(Math.abs(out[0] - out[3] - 2) < 0.03, `${out[0] - out[3]}`);
});

test('gel cair kembali bulat dalam setengah detik', () => {
  const base = Float32Array.from([1, 0, 0, -1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const soft = createSoft(base), out = new Float32Array(base.length);
  const go = (input, seconds) => { for (let i = 0; i < seconds * 60; i++) deform(soft, { lobes: true, recover: 0.3, ...input }, 1 / 60, out); };
  go({ squeeze: 1 }, 2);
  go({}, 0.5);
  assert.ok(Math.abs(out[0] - out[3] - 2) < 0.05, `${out[0] - out[3]}`);
});
