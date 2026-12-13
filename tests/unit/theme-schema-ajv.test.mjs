// Cross-checks Foyer's small schema validator against Ajv, a full JSON Schema 2020-12
// implementation, on valid packages and on many single-field mutations of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { compile } from '../../engine/schema-lite.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const schema = JSON.parse(fs.readFileSync(path.join(root, 'schema/foyer-theme-2.schema.json'), 'utf8'));
const load = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const clone = o => JSON.parse(JSON.stringify(o));

const ajv = new Ajv2020({ allErrors: true, strict: true, unicodeRegExp: true });
const full = ajv.compile(schema);
const lite = compile(schema);

const samples = [
  load('themes/premiere/theme.json'), load('themes/arena/theme.json'),
  load('themes/mirage/theme.json'), load('themes/diwan/theme.json'),
  load('examples/themes/courtyard/theme.json'),
];

function* mutations(t) {
  const set = (fn, label) => { const c = clone(t); fn(c); return [label, c]; };
  yield set(c => { c.format = 'foyer-theme/1'; }, 'format');
  yield set(c => { delete c.name; }, 'missing name');
  yield set(c => { c.name.ar = ''; }, 'empty Arabic name');
  yield set(c => { c.name.en = 'a<b'; }, 'angle bracket');
  yield set(c => { c.id = 'Bad Id'; }, 'id pattern');
  yield set(c => { c.version = '1.0'; }, 'version');
  yield set(c => { c.engine = '~0.3'; }, 'engine range');
  yield set(c => { c.license = 'GPL-3.0'; }, 'licence');
  yield set(c => { c.license = 'CC0-1.0 AND MIT'; }, 'licence expression');
  yield set(c => { c.preset = 'kiosk'; }, 'preset');
  yield set(c => { c.tokens.color.ink = 'white'; }, 'colour keyword');
  yield set(c => { c.tokens.color.ink = '#fff'; }, 'short hex');
  yield set(c => { c.tokens.color.ink = '#ffffff80'; }, 'hex with alpha');
  yield set(c => { c.tokens.radius = { card: 49 }; }, 'radius too large');
  yield set(c => { c.tokens.radius = { card: 4.5 }; }, 'radius not integer');
  yield set(c => { c.tokens.motion = { focusScale: 1.2 }; }, 'focus scale');
  yield set(c => { c.tokens.type = { display: 'Comic Sans' }; }, 'font not bundled');
  yield set(c => { c.tokens.type = { display: 'asset:my-font' }; }, 'packaged font ref');
  yield set(c => { c.tokens.focus = { style: 'glow' }; }, 'focus style');
  yield set(c => { c.tokens.extra = 1; }, 'unknown token group');
  yield set(c => { c.extra = 1; }, 'unknown top-level field');
  yield set(c => { c.author.url = 'http://example.com'; }, 'http url');
  yield set(c => { c.author.url = 'https://example.com/a b'; }, 'url with space');
  yield set(c => { c.background = { source: 'fixed', images: ['asset:x'] }; }, 'background images');
  yield set(c => { c.background = { source: 'fixed', images: ['x'] }; }, 'bad asset ref');
  yield set(c => { c.ambient = { idleMinutes: 0 }; }, 'idle minutes');
  yield set(c => { c.assets = [{ id: 'a', file: 'assets/a.svg', sha256: '0'.repeat(64), type: 'image/svg+xml', license: 'CC0-1.0', attribution: 'x' }]; }, 'svg asset');
  yield set(c => { c.assets = [{ id: 'aa', file: 'assets/aa.png', sha256: '0'.repeat(64), type: 'image/png', license: 'CC0-1.0', attribution: 'x' }]; }, 'valid asset');
  yield set(c => { c.assets = [{ id: 'aa', file: '../aa.png', sha256: '0'.repeat(64), type: 'image/png', license: 'CC0-1.0', attribution: 'x' }]; }, 'path escape');
  yield set(c => { c.fonts = [{ family: 'X', asset: 'asset:xx', scripts: ['latin', 'latin'] }]; }, 'duplicate scripts');
  yield set(c => { c.layout = { columns: 13, rows: 2, slots: [] }; }, 'layout bounds');
  yield set(c => { c.layout = { columns: 12, rows: 6, slots: [{ component: 'iframe', colStart: 1, colEnd: 2, rowStart: 1, rowEnd: 2 }] }; }, 'unknown component');
}

test('both validators agree on the shipped packages', () => {
  for (const t of samples) {
    assert.equal(full(t), true, JSON.stringify(full.errors));
    assert.deepEqual(lite(t), []);
  }
});

test('both validators agree on every mutation', () => {
  let checked = 0;
  for (const t of samples) {
    for (const [label, m] of mutations(t)) {
      const a = full(m), b = lite(m).length === 0;
      assert.equal(b, a, `${t.id}: ${label} (Ajv ${a ? 'accepts' : 'refuses'}, schema-lite ${b ? 'accepts' : 'refuses'})`);
      checked++;
    }
  }
  assert.ok(checked > 100);
});
