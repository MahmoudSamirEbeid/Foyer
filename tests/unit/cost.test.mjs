import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimate } from '../../src/services/cost.js';

const MB = 1048576, SCREEN = 1920 * 1080, PLATE = 480 * 270 * 2;
const base = { px: 0, layers: 1, anims: 0, material: 'baked', motion: 'full' };

test('decoded size is width x height x 4 bytes, plus full-screen layers and the baked glass plate', () => {
  const c = estimate({ ...base, px: 1000 * 500 });
  assert.equal(c.mb, (1000 * 500 + SCREEN + PLATE) * 4 / MB);
  assert.equal(c.layers, 1);
  assert.equal(c.anims, 0);
});

test('only baked glass carries the plate', () => {
  assert.equal(estimate({ ...base, material: 'solid' }).mb, SCREEN * 4 / MB);
  assert.equal(estimate({ ...base, material: 'live' }).mb, SCREEN * 4 / MB);
});

test('a light screen is "low"', () => {
  assert.equal(estimate(base).tier, 'low');
});

test('live blur alone moves a light screen to "med"', () => {
  assert.equal(estimate({ ...base, material: 'live' }).tier, 'med');
  assert.equal(estimate({ ...base, material: 'live', motion: 'off' }).tier, 'med');
});

test('many images make it "high"', () => {
  assert.equal(estimate({ ...base, px: 30 * SCREEN }).tier, 'high');
});

test('tier boundaries: score below 2.2 low, below 3.6 med', () => {
  /* score = mb / 30 + live 2.2 + full motion 0.6 + 0.05 per animation */
  const atMb = mb => ({ ...base, layers: 0, material: 'solid', motion: 'off', px: mb * MB / 4 });
  assert.equal(estimate(atMb(65.9)).tier, 'low');
  assert.equal(estimate(atMb(66)).tier, 'med');
  assert.equal(estimate(atMb(107.9)).tier, 'med');
  assert.equal(estimate(atMb(108)).tier, 'high');
  assert.equal(estimate({ ...atMb(60), anims: 4 }).tier, 'med');
});
