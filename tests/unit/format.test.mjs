import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../../src/core/state.js';
import { fixD, L } from '../../src/core/i18n.js';
import { N, Y, fmtTime, clockHTML, hijri, dateLong, relDate, hm, inMins, arabicDigits } from '../../src/core/format.js';

const set = (lang, digits = 'arab') => { S.lang = lang; S.digits = digits; };
beforeEach(() => set('en'));
const at = (h, m) => new Date(2026, 11, 13, h, m);   /* local time: Intl formats in the local zone too */

test('English uses Latin digits', () => {
  assert.equal(Y(2024), '2024');
  assert.equal(N(1234), '1,234');
});

test('Arabic uses Arabic-Indic digits by default', () => {
  set('ar');
  assert.equal(Y(2024), '٢٠٢٤');
  assert.equal(N(24), '٢٤');
  assert.equal(fixD('٤ رجب'), '٤ رجب');
});

test('Arabic with Latin digits', () => {
  set('ar', 'latn');
  assert.equal(Y(2024), '2024');
  assert.equal(N(24), '24');
  assert.equal(fixD('٤ رجب ١٤٤٨'), '4 رجب 1448');
  assert.equal(L(['Diwan', 'الديوان ٢']), 'الديوان 2');
});

test('arabicDigits converts 0-9', () => {
  assert.equal(arabicDigits('PIN 4071'), 'PIN ٤٠٧١');
});

test('12-hour time, split into digits and day period', () => {
  assert.deepEqual(fmtTime(at(16, 1)), { h: '4:01', dp: 'pm' });
  assert.deepEqual(fmtTime(at(0, 5)), { h: '12:05', dp: 'am' });
  assert.deepEqual(fmtTime(at(12, 0)), { h: '12:00', dp: 'pm' });
  set('ar');
  assert.deepEqual(fmtTime(at(16, 1)), { h: '٤:٠١', dp: 'م' });
  assert.deepEqual(fmtTime(at(9, 30)), { h: '٩:٣٠', dp: 'ص' });
  set('ar', 'latn');
  assert.deepEqual(fmtTime(at(16, 1)), { h: '4:01', dp: 'م' });
});

test('clockHTML sets the day period small', () => {
  assert.equal(clockHTML(at(16, 1)), '4:01<small>pm</small>');
});

test('Hijri date (Umm al-Qura)', () => {
  assert.equal(hijri(at(12, 0)), '4 Rajab 1448 AH');
  set('ar');
  const h = hijri(at(12, 0));
  assert.match(h, /رجب/);
  assert.match(h, /١٤٤٨/);
  set('ar', 'latn');
  assert.match(hijri(at(12, 0)), /1448/);
});

test('long and release dates', () => {
  assert.equal(dateLong(at(12, 0)), 'Sunday 13 December');
  assert.equal(relDate('Oct 2, 2025'), '2 October 2025');
  assert.equal(relDate('soon'), 'soon');
  assert.equal(relDate(''), '');
});

test('durations', () => {
  assert.equal(hm(167), '2 h 47 min');
  assert.equal(inMins(55), 'in 55 min');
  assert.equal(inMins(75), 'in 1 h 15 min');
  set('ar');
  assert.equal(hm(167), '٢ س ٤٧ د');
  assert.equal(inMins(55), 'بعد ٥٥ د');
});
