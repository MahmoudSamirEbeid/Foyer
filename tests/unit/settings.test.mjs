/* Settings: backup import validation, recovery decisions, Apps & Inputs ordering and naming, credits, version. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportSettings, checkSettings, SETTINGS_FORMAT, MAX_BYTES } from '../../src/services/settings-io.js';
import { decide, LOOP_MS } from '../../src/services/recovery.js';
import { arrange, consoleOf, moveId, placeAt, exampleInputs, portOf, PRESETS } from '../../src/services/apps.js';
import { buildCredits } from '../../src/services/credits.js';
import { VERSION } from '../../src/core/version.js';
import { defaults } from '../../src/core/state.js';

const here = path.dirname(fileURLToPath(import.meta.url));

test('the app version matches package.json', () => {
  assert.equal(VERSION, JSON.parse(fs.readFileSync(path.join(here, '../../package.json'), 'utf8')).version);
});

const ctx = { themes: ['premiere', 'arena', 'mirage', 'diwan'], cities: ['cairo', 'riyadh'], apps: ['ps5', 'netflix', 'youtube', 'hdmi2'], inputs: ['ps5', 'hdmi2'], presets: PRESETS.map(p => p.id) };
const cur = () => ({ ...defaults(), apps: { order: [], hidden: ['hdmi2'], names: {}, console: null } });
const file = settings => JSON.stringify({ format: SETTINGS_FORMAT, app: 'Foyer', version: VERSION, settings });

test('settings export round-trips with no changes', () => {
  const doc = exportSettings(cur(), { version: VERSION, now: new Date(0) });
  assert.equal(doc.format, SETTINGS_FORMAT);
  assert.equal(doc.exported, '1970-01-01T00:00:00.000Z');
  const r = checkSettings(JSON.stringify(doc), cur(), ctx);
  assert.equal(r.ok, true);
  assert.deepEqual(r.changes, []);
  assert.deepEqual(r.ignored, []);
});

test('settings import: refuses what is not a Foyer settings file', () => {
  assert.equal(checkSettings('not json', cur(), ctx).errors[0].code, 'not-json');
  assert.equal(checkSettings('[]', cur(), ctx).errors[0].code, 'not-object');
  assert.equal(checkSettings(JSON.stringify({ format: 'foyer-theme/2' }), cur(), ctx).errors[0].code, 'wrong-format');
  assert.equal(checkSettings(JSON.stringify({ format: SETTINGS_FORMAT }), cur(), ctx).errors[0].code, 'no-settings');
  assert.equal(checkSettings('x'.repeat(MAX_BYTES + 1), cur(), ctx).errors[0].code, 'too-large');
  assert.equal(checkSettings(file({ theme: 'arena' }), cur(), ctx).ok, true);
});

test('settings import: lists changes, ignores bad values and unknown keys', () => {
  const r = checkSettings(file({ theme: 'arena', lang: 'ar', loc: 'riyadh', motion: 'warp', dist: 9, sounds: true, evil: '<script>', material: 'baked' }), cur(), ctx);
  assert.equal(r.ok, true);
  assert.deepEqual(r.changes.map(c => c.key).sort(), ['lang', 'loc', 'sounds', 'theme']);
  assert.deepEqual(r.ignored.map(i => `${i.key}:${i.code}`).sort(), ['dist:bad-value', 'evil:unknown-key', 'motion:bad-value']);
  assert.deepEqual(r.next, { theme: 'arena', lang: 'ar', loc: 'riyadh', sounds: true, material: 'baked' });
  assert.equal(checkSettings(file({ theme: 'courtyard' }), cur(), ctx).ignored[0].code, 'bad-value', 'only built-in themes');
});

test('settings import: apps keep only known ids, names only for inputs and known presets', () => {
  const r = checkSettings(file({ apps: { order: ['youtube', 'ghost', 'netflix'], hidden: ['ps5', 'ghost'], names: { ps5: 'xbox', netflix: 'pc', hdmi2: 'rocket' }, console: 'netflix' } }), cur(), ctx);
  assert.deepEqual(r.next.apps, { order: ['youtube', 'netflix'], hidden: ['ps5'], names: { ps5: 'xbox' }, console: null });
  assert.deepEqual(r.ignored.map(i => i.key).sort(), ['apps', 'apps.console', 'apps.names', 'apps.names']);
  assert.deepEqual(r.changes.map(c => c.key).sort(), ['apps.hidden', 'apps.names', 'apps.order']);
});

test('recovery: a theme still pending at start reverts once', () => {
  const now = 1_000_000;
  const r = decide({ pending: { id: 'org.example.nile-night', at: now - 5000 }, changedAt: null, boots: [] }, now);
  assert.equal(r.reason, 'pending');
  assert.deepEqual(r.next, { pending: null, changedAt: null, boots: [] });
  assert.equal(decide(r.next, now + 1000).reason, null, 'the next start is normal');
});

test('recovery: two starts within 60 s of a theme change mean a restart loop', () => {
  const t0 = 5_000_000;
  let rec = { pending: null, changedAt: t0, boots: [] };
  let r = decide(rec, t0 + 10_000);
  assert.equal(r.reason, null, 'one start after a change is fine');
  r = decide(r.next, t0 + 20_000);
  assert.equal(r.reason, 'loop');
  /* starts long after the change are normal */
  rec = { pending: null, changedAt: t0, boots: [] };
  r = decide(rec, t0 + LOOP_MS + 1);
  r = decide(r.next, t0 + LOOP_MS + 2000);
  assert.equal(r.reason, null);
  /* starts before any theme change are normal */
  r = decide({}, t0); r = decide(r.next, t0 + 1000); r = decide(r.next, t0 + 2000);
  assert.equal(r.reason, null);
  assert.equal(decide('garbage', t0).reason, null);
});

const pack = [
  { id: 'ps5', n: ['PlayStation 5', 'بلايستيشن ٥'], sub: ['HDMI 1', 'HDMI 1'], kind: 'input', icon: 'psapp' },
  { id: 'netflix', n: ['Netflix', 'Netflix'], kind: 'app' },
  { id: 'youtube', n: ['YouTube', 'YouTube'], kind: 'app' }
];
const all = [...pack, ...exampleInputs(pack)];

test('apps: example inputs fill the ports the pack does not use', () => {
  assert.deepEqual(exampleInputs(pack).map(a => a.id), ['hdmi2', 'hdmi3']);
  assert.equal(portOf(pack[0]), 'HDMI 1');
});

test('apps: order, hiding and renaming', () => {
  const r = arrange(all, { order: ['youtube', 'gone', 'ps5'], hidden: ['hdmi2', 'hdmi3', 'netflix'], names: { hdmi2: 'xbox' } }, { psapp: 'x' });
  assert.deepEqual(r.all.map(a => a.id), ['youtube', 'ps5', 'netflix', 'hdmi2', 'hdmi3']);
  assert.deepEqual(r.visible.map(a => a.id), ['youtube', 'ps5']);
  const x = r.all.find(a => a.id === 'hdmi2');
  assert.equal(x.n[0], 'Xbox'); assert.equal(x.sub[0], 'HDMI 2'); assert.equal(x.icon, null);
  const port = arrange(all, { names: { ps5: 'port' } }).all.find(a => a.id === 'ps5');
  assert.equal(port.n[0], 'HDMI 1'); assert.equal(port.icon, null, 'a renamed console loses the PlayStation icon');
  assert.equal(arrange(all, { names: { ps5: 'ps5' } }, { psapp: 'x' }).all[0].icon, 'psapp');
});

test('apps: move mode steps and pointer drops', () => {
  const o = ['a', 'b', 'c', 'd'];
  assert.deepEqual(moveId(o, 'b', 1), ['a', 'c', 'b', 'd']);
  assert.deepEqual(moveId(o, 'a', -1), o, 'top stays');
  assert.deepEqual(moveId(o, 'd', 1), o, 'bottom stays');
  assert.deepEqual(placeAt(o, 'a', 'c'), ['b', 'c', 'a', 'd']);
  assert.deepEqual(placeAt(o, 'd', 'b'), ['a', 'd', 'b', 'c']);
});

test('apps: the console for Play is the owner\'s choice, else the first real input', () => {
  assert.equal(consoleOf(all, {}).id, 'ps5');
  assert.equal(consoleOf(all, { console: 'hdmi3' }).id, 'hdmi3');
  assert.equal(consoleOf(all, { console: 'netflix' }).id, 'ps5', 'an app cannot be the console');
  assert.equal(consoleOf(pack.slice(1), {}), null);
});

test('credits: Open-Meteo always; TMDB only with titles; BBC only with BBC headlines', () => {
  const base = { photos: { a: { title: 'Nile', credit: 'Someone', licence: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/x' } } };
  let c = buildCredits(base);
  assert.match(c.data[0].d[0], /Open-Meteo\.com/);
  assert.ok(!c.data.some(d => /TMDB/.test(d.d[0])));
  assert.ok(!c.data.some(d => /BBC/.test(d.d[0])));
  assert.deepEqual(c.art, [{ title: 'Nile', author: 'Someone', license: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/x' }]);
  c = buildCredits({ ...base, titles: { dune: {} }, headlines: [{ source: 'BBC News', title: 'x' }], credits: [{ title: 'Pack credit', author: 'A', license: 'CC0', source: '' }] });
  assert.ok(c.data.some(d => /TMDB/.test(d.d[0])));
  assert.ok(c.data.some(d => /BBC News/.test(d.d[0])));
  assert.deepEqual(c.art.map(a => a.title), ['Pack credit'], 'catalogue.credits wins over photo metadata');
  assert.equal(c.fonts.length, 6);
});
