import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickIndex } from '../../src/core/geometry.js';

const R = (l, t, w, h) => ({ l, t, r: l + w, b: t + h, cx: l + w / 2, cy: t + h / 2 });
const mirror = r => R(1920 - r.r, r.t, r.r - r.l, r.b - r.t);
/* a 3x3 grid of 200x120 cards, 40px apart, starting at (100, 100) */
const grid = [];
for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) grid.push(R(100 + x * 240, 100 + y * 160, 200, 120));
const others = i => grid.map((r, k) => (k === i ? null : r));

test('moves to the neighbour in each direction', () => {
  assert.equal(pickIndex(others(4), grid[4], 'right'), 5);
  assert.equal(pickIndex(others(4), grid[4], 'left'), 3);
  assert.equal(pickIndex(others(4), grid[4], 'up'), 1);
  assert.equal(pickIndex(others(4), grid[4], 'down'), 7);
});

test('returns -1 when nothing lies that way', () => {
  assert.equal(pickIndex(others(2), grid[2], 'right'), -1);
  assert.equal(pickIndex(others(0), grid[0], 'up'), -1);
  assert.equal(pickIndex([], grid[0], 'down'), -1);
  assert.equal(pickIndex([null, null], grid[0], 'left'), -1);
});

test('prefers an aligned candidate over a closer one off the line', () => {
  const cur = R(100, 400, 200, 120);
  const aligned = R(700, 400, 200, 120);     /* 400px away, same row */
  const offline = R(360, 640, 200, 120);     /* 60px away horizontally, but below the row */
  assert.equal(pickIndex([offline, aligned], cur, 'right'), 1);
});

test('ignores candidates that overlap the current one by more than 16px', () => {
  const cur = R(100, 100, 200, 120);
  assert.equal(pickIndex([R(280, 100, 200, 120)], cur, 'right'), -1);   /* overlaps by 20px */
  assert.equal(pickIndex([R(290, 100, 200, 120)], cur, 'right'), 0);    /* overlaps by 10px */
});

test('ties go to the earlier candidate', () => {
  const cur = R(500, 500, 100, 100);
  const twinA = R(700, 400, 100, 100), twinB = R(700, 600, 100, 100);  /* same distance, one above and one below centre */
  assert.equal(pickIndex([twinA, twinB], cur, 'right'), 0);
  assert.equal(pickIndex([twinB, twinA], cur, 'right'), 0);
  const upLeft = R(400, 300, 100, 100), upRight = R(600, 300, 100, 100);
  assert.equal(pickIndex([upLeft, upRight], cur, 'up'), 0);
  assert.equal(pickIndex([upRight, upLeft], cur, 'up'), 0);
});

test('a mirrored (right-to-left) layout mirrors the choice: directions are physical', () => {
  const rows = [R(96, 160, 128, 128), R(242, 160, 128, 128), R(388, 160, 128, 128), R(96, 500, 420, 200), R(540, 500, 420, 200), R(1200, 500, 420, 200)];
  const m = rows.map(mirror);
  for (let i = 0; i < rows.length; i++) {
    const o = rows.map((r, k) => (k === i ? null : r)), mo = m.map((r, k) => (k === i ? null : r));
    assert.equal(pickIndex(mo, m[i], 'left'), pickIndex(o, rows[i], 'right'), `item ${i} right`);
    assert.equal(pickIndex(mo, m[i], 'right'), pickIndex(o, rows[i], 'left'), `item ${i} left`);
    assert.equal(pickIndex(mo, m[i], 'down'), pickIndex(o, rows[i], 'down'), `item ${i} down`);
    assert.equal(pickIndex(mo, m[i], 'up'), pickIndex(o, rows[i], 'up'), `item ${i} up`);
  }
  /* in the mirrored layout the first tile sits at the right, so "left" walks forward along the row */
  assert.equal(pickIndex(m.map((r, k) => (k === 0 ? null : r)), m[0], 'left'), 1);
});
