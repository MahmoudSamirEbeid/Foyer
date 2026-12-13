/* Responsiveness and comfort: the key queue and the self-measured performance fallback. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyGate } from '../../src/core/keygate.js';
import { slowShare, stepDown, decideStep, MATERIAL_STEPS, MOTION_STEPS } from '../../src/core/perf.js';

test('key queue: at most two focus moves per frame, the rest dropped', () => {
  const g = keyGate(2, 50);
  assert.equal(g.allow(0), true);
  assert.equal(g.allow(1), true);
  assert.equal(g.allow(2), false);     /* third press in the same frame */
  assert.equal(g.allow(3), false);
  g.frame();                            /* next animation frame */
  assert.equal(g.allow(4), true);
  assert.equal(g.used, 1);
});

test('key queue: without a frame callback the window still resets', () => {
  const g = keyGate(2, 50);
  assert.ok(g.allow(0) && g.allow(10));
  assert.equal(g.allow(20), false);
  assert.equal(g.allow(61), true);     /* 61 ms later: a new window */
});

test('key queue: a held key repeating every 30 ms moves at most twice per 50 ms window', () => {
  const g = keyGate(2, 50);
  let moved = 0;
  for (let t = 0; t < 1000; t += 10) if (g.allow(t)) moved++;
  assert.ok(moved <= 2 * Math.ceil(1000 / 50), `moved ${moved}`);
});

const frames = (n, ms) => Array(n).fill(ms);

test('perf: smooth 60 Hz frames are not slow', () => {
  assert.equal(slowShare(frames(180, 16.7)), 0);
  assert.equal(decideStep(frames(180, 16.7), { material: 'baked', motion: 'full' }), null);
});

test('perf: a 30 Hz panel is not mistaken for stutter', () => {
  assert.equal(slowShare(frames(90, 33.4)), 0);
  assert.equal(decideStep(frames(90, 33.4), { material: 'baked', motion: 'full' }), null);
});

test('perf: more than 20% slow frames steps material first, then motion', () => {
  const xs = [...frames(140, 16.7), ...frames(40, 50)];      /* 22% slow */
  assert.ok(slowShare(xs) > 0.2);
  assert.deepEqual(decideStep(xs, { material: 'live', motion: 'full' }), { material: 'baked', motion: 'full' });
  assert.deepEqual(decideStep(xs, { material: 'baked', motion: 'full' }), { material: 'solid', motion: 'full' });
  assert.deepEqual(decideStep(xs, { material: 'solid', motion: 'full' }), { material: 'solid', motion: 'gentle' });
  assert.deepEqual(decideStep(xs, { material: 'solid', motion: 'gentle' }), { material: 'solid', motion: 'off' });
  assert.equal(decideStep(xs, { material: 'solid', motion: 'off' }), null);
});

test('perf: exactly 20% slow does not step; too few frames say nothing', () => {
  const xs = [...frames(160, 16.7), ...frames(40, 50)];      /* 20% */
  assert.equal(decideStep(xs, { material: 'baked', motion: 'full' }), null);
  assert.equal(decideStep(frames(10, 80), { material: 'baked', motion: 'full' }), null);
});

test('perf: the step order is live, baked, solid then full, gentle, off', () => {
  assert.deepEqual(MATERIAL_STEPS, ['live', 'baked', 'solid']);
  assert.deepEqual(MOTION_STEPS, ['full', 'gentle', 'off']);
  let s = { material: 'live', motion: 'full' }, seen = [];
  while ((s = stepDown(s))) seen.push(`${s.material}/${s.motion}`);
  assert.deepEqual(seen, ['baked/full', 'solid/full', 'solid/gentle', 'solid/off']);
});
