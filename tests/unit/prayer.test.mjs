import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prayers, nextPrayer, CAIRO } from '../../src/services/prayer.js';

/* Reference: Aladhan API, method 5 (Egyptian General Authority of Survey), Cairo 30.0444 N 31.2357 E, given here in UTC. */
const REF = {
  '2026-12-13': ['03:09', '04:42', '09:49', '12:38', '14:56', '16:19'],  /* Cairo is UTC+2 in December */
  '2026-06-21': ['01:08', '02:54', '09:57', '13:32', '16:59', '18:33']   /* UTC+3 (summer time) */
};
const utcMinutes = d => d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
const hhmm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
/* noon local time keeps the calendar date the same in any time zone the tests run in */
const day = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); };

for (const [iso, ref] of Object.entries(REF)) {
  test(`Cairo prayer times on ${iso} are within 3 minutes of the published Egyptian-method times`, () => {
    const ts = prayers(day(iso));
    assert.equal(ts.length, 6);
    ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].forEach((name, i) => {
      const diff = Math.abs(utcMinutes(ts[i]) - hhmm(ref[i]));
      assert.ok(diff <= 3, `${name}: ${ts[i].toISOString()} vs ${ref[i]} UTC (${diff.toFixed(1)} min)`);
    });
  });
}

test('times are in order through the day', () => {
  const ts = prayers(day('2026-12-13'));
  for (let i = 1; i < ts.length; i++) assert.ok(ts[i] > ts[i - 1]);
});

test('the default place is Cairo', () => {
  assert.deepEqual(prayers(day('2026-12-13')), prayers(day('2026-12-13'), CAIRO));
});

test('nextPrayer finds the next one and counts the minutes', () => {
  const now = new Date(Date.UTC(2026, 11, 13, 14, 1));  /* 16:01 in Cairo */
  const p = nextPrayer(now, ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']);
  assert.equal(p.i, 4);
  assert.equal(p.name, 'Maghrib');
  assert.ok(Math.abs(p.mins - 55) <= 3, `minutes to Maghrib: ${p.mins}`);
  assert.equal(p.all.length, 6);
});

test('sunrise is never the next prayer', () => {
  const now = new Date(Date.UTC(2026, 11, 13, 4, 0));  /* 06:00 in Cairo, before sunrise */
  assert.equal(nextPrayer(now).i, 2);
});

test('after Isha the next prayer is tomorrow\'s Fajr', () => {
  const now = new Date(Date.UTC(2026, 11, 13, 19, 0));  /* 21:00 in Cairo */
  const p = nextPrayer(now);
  assert.equal(p.i, 0);
  assert.ok(p.time > now);
  assert.ok(p.mins > 6 * 60 && p.mins < 9 * 60, `minutes to Fajr: ${p.mins}`);
});
