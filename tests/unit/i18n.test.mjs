import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { T, GENRE } from '../../src/core/i18n.js';
import { CAP, REAL } from '../../src/services/capabilities.js';
import { WX } from '../../src/services/weather.js';
import { THEMES } from '../../src/themes/registry.js';

const ARABIC = /[؀-ۿ]/;
const filled = s => typeof s === 'string' && s.trim().length > 0;
const pair = (where, p) => {
  assert.ok(Array.isArray(p) && p.length === 2, `${where}: expected [English, Arabic]`);
  assert.ok(filled(p[0]), `${where}: English missing`);
  assert.ok(filled(p[1]), `${where}: Arabic missing`);
};

test('every interface string has English and Arabic', () => {
  for (const [k, v] of Object.entries(T)) {
    if (k === 'prayers') {
      assert.equal(v.length, 2);
      assert.equal(v[0].length, 6); assert.equal(v[1].length, 6);
      v[0].forEach((n, i) => pair(`T.prayers[${i}]`, [n, v[1][i]]));
    } else pair(`T.${k}`, v);
  }
});

test('Arabic strings are Arabic where the English is ordinary text', () => {
  /* brand names (WATCH IT, OSN+) may stay Latin; ordinary words may not */
  for (const k of ['home', 'room_watch', 'room_play', 'room_today', 'back', 'close', 'volume', 'prayers', 'tmdb', 'wxBy', 'recBody']) {
    const ar = k === 'prayers' ? T[k][1].join(' ') : T[k][1];
    assert.match(ar, ARABIC, `T.${k}`);
  }
});

test('every capability has a known status and both texts', () => {
  for (const [k, v] of Object.entries(CAP)) {
    assert.equal(v.length, 3, k);
    assert.ok(Object.hasOwn(REAL, v[0]), `${k}: unknown status ${v[0]}`);
    pair(`CAP.${k}`, [v[1], v[2]]);
    assert.match(v[2], ARABIC, `CAP.${k}`);
  }
  for (const [k, v] of Object.entries(REAL)) pair(`REAL.${k}`, v);
});

test('every theme has a name and a description in both languages', () => {
  for (const [k, x] of Object.entries(THEMES)) {
    assert.equal(x.id, k);
    pair(`${k}.name`, x.name);
    pair(`${k}.description`, x.description);
  }
});

test('genres and weather have Arabic labels', () => {
  for (const [k, v] of Object.entries(GENRE)) pair(`GENRE ${k}`, [k, v]);
  for (const c of [0, 1, 3, 45, 48, 51, 61, 67, 71, 80, 82, 95, 99]) pair(`WX ${c}`, WX(c).slice(0, 2));
});

test('inline L([English, Arabic]) pairs in the source are complete', () => {
  const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src');
  const files = fs.readdirSync(src, { recursive: true }).filter(f => f.endsWith('.js')).map(f => path.join(src, f));
  const lit = String.raw`'((?:[^'\\]|\\.)*)'`;
  const PAIR = new RegExp(String.raw`L\(\[\s*${lit}\s*,\s*${lit}\s*\]\)`, 'g');
  let n = 0;
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    const opened = (s.match(/L\(\[\s*'/g) || []).length;
    const pairs = [...s.matchAll(PAIR)];
    assert.equal(pairs.length, opened, `${path.basename(f)}: an L([...]) with string literals is not a two-string pair`);
    for (const m of pairs) { pair(`${path.basename(f)}: ${m[1]}`, [m[1], m[2]]); n++; }
  }
  assert.ok(n > 5, `found only ${n} inline pairs`);  /* most strings now live in T, which the first test checks */
});
