/* The Today room's pure parts: time remaining, the hourly weather strip, the weather states,
   headlines, prayer methods for the city list, and the Arabic + Latin digits prayer-name bug. */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../../src/core/state.js';
import { T, L, tf } from '../../src/core/i18n.js';
import { minsUntil, remaining, ago } from '../../src/core/format.js';
import { nextHours, parse, wxState, wxURL, STALE_MS } from '../../src/services/weather.js';
import { prayers, nextPrayer, METHODS } from '../../src/services/prayer.js';
import { CITIES, COUNTRIES, place, cityById } from '../../src/services/location.js';
import { pickNews, newsSources, isBBC } from '../../src/services/news.js';
import { cleanNews, cleanAgenda, cleanSports } from '../../src/services/catalogue.js';

beforeEach(() => { S.lang = 'en'; S.digits = 'arab'; });

test('time remaining rounds up to whole minutes and never goes negative', () => {
  const now = new Date(2026, 11, 13, 12, 0, 0);
  assert.equal(minsUntil(now, new Date(2026, 11, 13, 12, 0, 1)), 1);
  assert.equal(minsUntil(now, new Date(2026, 11, 13, 12, 1, 0)), 1);
  assert.equal(minsUntil(now, new Date(2026, 11, 13, 12, 1, 1)), 2);
  assert.equal(minsUntil(now, new Date(2026, 11, 13, 13, 30, 0)), 90);
  assert.equal(minsUntil(now, new Date(2026, 11, 13, 11, 0, 0)), 0);
  assert.deepEqual(remaining(now, new Date(2026, 11, 13, 14, 5, 0)), { mins: 125, h: 2, m: 5 });
});

test('next prayer: time remaining matches the prayer time, and Sunrise is skipped', () => {
  const day = new Date(2026, 11, 13, 0, 0);
  const ts = prayers(day);
  const justAfterFajr = new Date(+ts[0] + 60e3);
  const n = nextPrayer(justAfterFajr, ['F', 'S', 'D', 'A', 'M', 'I']);
  assert.equal(n.i, 2, 'after Fajr comes Dhuhr, not Sunrise');
  assert.equal(n.mins, minsUntil(justAfterFajr, ts[2]));
  const late = new Date(+ts[5] + 60e3);
  assert.equal(nextPrayer(late).i, 0, 'after Isha comes tomorrow\'s Fajr');
});

test('every city has a known method and a time zone; methods give six ordered times', () => {
  for (const c of CITIES) {
    assert.ok(COUNTRIES[c.cc], c.id);
    assert.ok(METHODS[place(c).method], c.id);
    assert.doesNotThrow(() => new Intl.DateTimeFormat('en', { timeZone: c.tz }), c.tz);
    const ts = prayers(new Date(2026, 5, 21), place(c));
    for (let i = 1; i < 6; i++) assert.ok(ts[i] > ts[i - 1], `${c.id}: prayer ${i} after ${i - 1}`);
  }
  assert.equal(cityById('nowhere').id, 'cairo');
});

test('Umm al-Qura: Isha is 90 minutes after Maghrib', () => {
  const ts = prayers(new Date(2026, 11, 13), place(cityById('makkah')));
  assert.equal(Math.round((ts[5] - ts[4]) / 60e3), 90);
});

test('bug: Arabic with Latin digits keeps prayer names whole', () => {
  S.lang = 'ar'; S.digits = 'latn';
  const names = L(T.prayers);
  assert.ok(Array.isArray(names));
  assert.deepEqual(names, T.prayers[1]);
  assert.ok(names.every(n => n.length > 1));
  S.digits = 'arab';
  assert.deepEqual(L(T.prayers), T.prayers[1]);
  S.lang = 'en';
  assert.deepEqual(L(T.prayers), T.prayers[0]);
});

test('L takes { en, ar } objects from content packs', () => {
  assert.equal(L({ en: 'Dentist', ar: 'طبيب' }), 'Dentist');
  S.lang = 'ar';
  assert.equal(L({ en: 'Dentist', ar: 'طبيب' }), 'طبيب');
  assert.equal(L({ en: 'Only English' }), 'Only English');
  S.digits = 'latn';
  assert.equal(L({ en: 'x', ar: 'الساعة ٩' }), 'الساعة 9');
  assert.equal(tf('andMore', { n: 3 }), 'و 3 غيرها');
});

test('hourly selection: the next six whole hours after now', () => {
  const base = Date.UTC(2026, 11, 13, 0) / 1000, times = Array.from({ length: 48 }, (_, i) => base + i * 3600);
  const now = (base + 14 * 3600 + 20 * 60) * 1000;          /* 14:20 */
  assert.deepEqual(nextHours(times, now, 6), [15, 16, 17, 18, 19, 20]);
  assert.deepEqual(nextHours(times, (base + 15 * 3600) * 1000, 2), [16, 17], 'an hour exactly now is not "next"');
  assert.deepEqual(nextHours(times, (base + 45 * 3600) * 1000, 6), [46, 47], 'near the end of the forecast: what is left');
  assert.deepEqual(nextHours([], Date.now(), 6), []);
});

const answer = {
  current: { temperature_2m: 21.6, apparent_temperature: 20.2, weather_code: 0, is_day: 0 },
  hourly: { time: [1765620000, 1765623600], temperature_2m: [21.2, 19.6], weather_code: [0, 2], is_day: [0, 0] },
  daily: { temperature_2m_max: [24.4], temperature_2m_min: [14.5] }
};

test('weather: Open-Meteo answer parsed; bad answers give nothing', () => {
  const w = parse(answer, 1000, 'cairo');
  assert.deepEqual({ t: w.t, feels: w.feels, hi: w.hi, lo: w.lo, day: w.day, loc: w.loc }, { t: 22, feels: 20, hi: 24, lo: 15, day: 0, loc: 'cairo' });
  assert.equal(w.hours.length, 2);
  assert.equal(parse({}), null);
  assert.equal(parse({ current: { temperature_2m: 'hot' } }), null);
  assert.match(wxURL(cityById('cairo')), /hourly=temperature_2m,weather_code,is_day/);
  assert.match(wxURL(cityById('cairo')), /latitude=30\.04&longitude=31\.24/);
});

test('weather: a failed request keeps the last reading with its age, else says unavailable', () => {
  const now = 10_000_000, w = { t: 20, at: now - 60e3, loc: 'cairo' };
  assert.equal(wxState(w, false, now, 'cairo').state, 'ok');
  assert.equal(wxState(w, true, now, 'cairo').state, 'stale', 'HTTP 503: show the cached reading, marked');
  assert.equal(wxState({ ...w, at: now - STALE_MS - 1 }, false, now, 'cairo').state, 'stale');
  assert.equal(wxState({ ...w, at: now - 25 * 3600e3 }, true, now, 'cairo').state, 'none', 'a day-old reading is dropped');
  assert.equal(wxState(w, true, now, 'riyadh').state, 'none', 'another city\'s reading is never shown');
  assert.equal(wxState(null, false, now, 'cairo').state, 'loading');
  assert.equal(wxState(null, true, now, 'cairo').state, 'none');
});

test('ago: minutes, hours and days in both languages', () => {
  const now = new Date(2026, 11, 13, 12);
  assert.equal(ago(new Date(+now - 35 * 60e3), now), '35 min ago');
  assert.equal(ago(new Date(+now - 2 * 3600e3), now), '2 hr ago');
  assert.equal(ago(new Date(+now + 60e3), now), 'now');
  S.lang = 'ar';
  assert.match(ago(new Date(+now - 5 * 3600e3), now), /٥/);
  S.digits = 'latn';
  assert.match(ago(new Date(+now - 5 * 3600e3), now), /5/);
});

test('headlines: interface language first, newest first; sources credited without samples', () => {
  const list = cleanNews([
    { source: 'BBC News', title: 'Old', published: '2026-12-12T08:00:00Z', lang: 'en' },
    { source: 'BBC News', title: 'New', published: '2026-12-13T08:00:00Z', lang: 'en' },
    { source: 'BBC عربي', title: 'عربي', published: '2026-12-13T09:00:00Z', lang: 'ar' },
    { source: 'Sample feed', title: 'Sample', published: '2026-12-13T07:00:00Z', lang: 'en', sample: true },
    { title: 'no source' }, null
  ]);
  assert.equal(list.length, 4);
  assert.deepEqual(pickNews(list, 'en').map(h => h.title), ['New', 'Sample', 'Old']);
  assert.deepEqual(pickNews(list, 'ar').map(h => h.title), ['عربي']);
  assert.deepEqual(pickNews(list.filter(h => h.lang === 'en'), 'ar').map(h => h.title), ['New', 'Sample', 'Old'], 'no Arabic headlines: show the English ones');
  assert.deepEqual(newsSources(list), ['BBC News', 'BBC عربي']);
  assert.ok(isBBC('BBC News') && isBBC('BBC عربي') && !isBBC('ABC'));
});

test('agenda and sports: malformed entries are dropped, the rest sorted', () => {
  const a = cleanAgenda([{ time: '18:00', title: { en: 'B', ar: 'ب' } }, { time: '9:30', title: { en: 'A' } }, { time: 'soon', title: { en: 'x' } }, { time: '10:00' }]);
  assert.deepEqual(a.map(e => e.time), ['09:30', '18:00']);
  const s = cleanSports([{ home: { en: 'A' }, away: { en: 'B' }, time: '2026-12-14T19:00:00Z' }, { home: { en: 'C' }, away: { en: 'D' }, time: '2026-12-13T19:00:00Z' }, { home: { en: 'E' }, time: '2026-12-13T19:00:00Z' }]);
  assert.deepEqual(s.map(m => m.home.en), ['C', 'A']);
  assert.deepEqual(cleanNews(undefined), []);
  assert.deepEqual(cleanAgenda('x'), []);
});
