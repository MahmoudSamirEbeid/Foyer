/* Theme Studio's file side: export builds a manifest the validator accepts, import checks with the same
   validator, findings read as plain language in both languages, and only built-in presets can be tried. */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { useThemeData, BUILTIN_IDS, exportManifest, checkTheme, applicability, explain, tokenVars, keepable, EXAMPLE_THEME, missingFonts } from '../../src/services/theme-io.js';
import { sha256js } from '../../src/core/sha256.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const json = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ARABIC = /[؀-ۿ]/;

before(() => {
  const themes = Object.fromEntries(BUILTIN_IDS.map(id => [id, json(`themes/${id}/theme.json`)]));
  useThemeData({ themes, schema: json('schema/foyer-theme-2.schema.json') });
});

test('the plain-JS SHA-256 matches node:crypto', () => {
  for (const s of ['', 'abc', 'Foyer', 'x'.repeat(1000), 'العربية']) {
    const b = new TextEncoder().encode(s);
    assert.equal(sha256js(b), crypto.createHash('sha256').update(b).digest('hex'), JSON.stringify(s.slice(0, 10)));
  }
});

test('every built-in theme exports a manifest that passes the public validator', async () => {
  for (const id of BUILTIN_IDS) {
    const m = exportManifest(id, { material: 'solid', motion: 'gentle' });
    assert.equal(m.preset, id);
    assert.equal(m.tokens.glass.material, 'solid');
    assert.equal(m.tokens.motion.profile, 'gentle');
    const r = await checkTheme(JSON.stringify(m, null, 2));
    assert.equal(r.ok, true, `${id}: ${JSON.stringify(r.errors)}`);
    assert.match(r.info.digest, /^sha256:[0-9a-f]{64}$/);
  }
});

test('the example import theme passes and can be tried', async () => {
  const r = await checkTheme(JSON.stringify(EXAMPLE_THEME));
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(applicability(r.manifest), { ok: true });
  const v = tokenVars(keepable(r.manifest).tokens, 'diwan', true);
  assert.equal(v['--gold'], '#9cc3ff');
  assert.equal(v['--night'], '#0a1424');
  assert.match(v['--f-disp'], /'Amiri'/);
  assert.equal(v['--r-card'], '6px');
});

test('a broken theme is refused with plain-language reasons in both languages', async () => {
  const bad = JSON.parse(JSON.stringify(EXAMPLE_THEME));
  bad.id = 'foyer.fake'; bad.tokens.color.ink = '#0b1526'; bad.tokens.color.accent = 'blue';
  let r = await checkTheme(JSON.stringify(bad));
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.code === 'schema.pattern'));
  bad.tokens.color.accent = '#0c1628';
  r = await checkTheme(JSON.stringify(bad));
  const codes = r.errors.map(e => e.code);
  assert.ok(codes.includes('id.reserved') && codes.includes('contrast.ink') && codes.includes('contrast.focus'), codes.join());
  for (const e of r.errors) {
    const [en, ar] = explain(e);
    assert.ok(en && !/\(\w+\.\w+\)$/.test(en), `${e.code}: English is plain language`);
    assert.match(ar, ARABIC, `${e.code}: Arabic`);
  }
  assert.match(explain(r.errors.find(e => e.code === 'contrast.ink'))[0], /contrast \d/);
  r = await checkTheme('{"format": ');
  assert.equal(r.errors[0].code, 'json.parse');
  r = await checkTheme(JSON.stringify({ ...EXAMPLE_THEME, onload: 'javascript:alert(1)' }));
  assert.ok(r.errors.some(e => e.code === 'text.forbidden'));
});

test('grid themes and presets this version cannot draw are not offered for trial', async () => {
  const court = json('examples/themes/courtyard/theme.json');
  assert.deepEqual(applicability(court), { ok: false, why: 'grid' });
  assert.deepEqual(applicability({ ...EXAMPLE_THEME, preset: 'almanac' }), { ok: false, why: 'preset', preset: 'almanac' });
  assert.deepEqual(missingFonts({ type: { display: 'Newsreader', body: 'Readex Pro', arabic: 'Markazi Text' } }), ['Newsreader', 'Markazi Text']);
});

test('built-in theme tokens are what the CSS already draws (colours only)', () => {
  const v = tokenVars(json('themes/premiere/theme.json').tokens, 'premiere');
  assert.deepEqual(Object.keys(v).sort(), ['--acc', '--bg', '--dim', '--ink', '--surface'].filter(k => v[k]).sort());
  assert.equal(v['--acc'], '#e8c27a');
  assert.equal(v['--gold'], undefined, 'built-ins never override their own palette vars');
});
