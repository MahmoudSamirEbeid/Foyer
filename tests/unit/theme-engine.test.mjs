import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateTheme } from '../../engine/validate.js';
import { contrast, sniff, satisfies, nextSlot, checkLayout } from '../../engine/checks.js';
import { canonicalize } from '../../engine/canonical.js';
import { compile } from '../../engine/schema-lite.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const schema = JSON.parse(fs.readFileSync(path.join(root, 'schema/foyer-theme-2.schema.json'), 'utf8'));
const load = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const sha256 = async b => crypto.createHash('sha256').update(b).digest('hex');
const clone = o => JSON.parse(JSON.stringify(o));
const codes = r => r.errors.map(e => e.code);
const run = (m, opts = {}) => validateTheme(schema, m, { sha256, hostVersion: '0.3.0', channel: 'public', ...opts });

const courtyard = load('examples/themes/courtyard/theme.json');

function png(w, h) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

async function withImage(m, bytes, file = 'assets/wall.png', type = 'image/png') {
  const t = clone(m);
  t.assets = [{ id: 'wall', file, sha256: await sha256(bytes), type, license: 'CC0-1.0', attribution: 'Test image' }];
  t.background = { source: 'fixed', images: ['asset:wall'], scrim: 'soft' };
  const files = new Map([['theme.json', new Uint8Array(Buffer.from(JSON.stringify(t)))], [file, bytes]]);
  return { t, files };
}

test('built-in themes and the example pass', async () => {
  for (const id of ['premiere', 'arena', 'mirage', 'diwan']) {
    const r = await run(load(`themes/${id}/theme.json`), { channel: 'builtin' });
    assert.deepEqual(r.errors, [], id);
    assert.match(r.info.digest, /^sha256:[0-9a-f]{64}$/);
  }
  assert.equal((await run(courtyard)).ok, true);
});

test('unknown properties are refused', async () => {
  const t = clone(courtyard); t.tokens.css = 'body{}';
  assert.ok(codes(await run(t)).includes('schema.unevaluatedProperties'));
});

test('code-like and deceptive text is refused', async () => {
  const a = clone(courtyard); a.name.en = '<script>alert(1)</script>';
  assert.ok(codes(await run(a, { raw: JSON.stringify(a) })).includes('text.forbidden'));
  const b = clone(courtyard); b.description.en = 'Calm javascript:void(0)';
  assert.ok(codes(await run(b)).includes('text.url'));
  const c = clone(courtyard); c.name.en = 'Court‮yard';
  assert.ok(codes(await run(c)).includes('text.bidi-control'));
  const d = clone(courtyard); d.name.ar = 'الفناء‏';
  assert.equal((await run(d)).ok, true, 'right-to-left marks stay allowed');
});

test('colours must be readable', async () => {
  const t = clone(courtyard); t.tokens.color.ink = '#3a3330';
  assert.ok(codes(await run(t)).includes('contrast.ink'));
  const f = clone(courtyard); f.tokens.color.accent = '#2a2420';
  assert.ok(codes(await run(f)).includes('contrast.focus'));
});

test('ids, versions and licences are checked', async () => {
  const a = clone(courtyard); a.id = 'foyer.fake';
  assert.ok(codes(await run(a)).includes('id.reserved'));
  const b = clone(courtyard); b.engine = '^0.4';
  assert.ok(codes(await run(b)).includes('engine.incompatible'));
  const c = clone(courtyard); c.license = 'CC-BY-NC-4.0';
  assert.ok(codes(await run(c)).includes('license.restricted'));
  const p = await run(c, { channel: 'private' });
  assert.equal(p.ok, true);
  assert.ok(p.warnings.some(w => w.code === 'license.private-only'));
});

test('layouts must stay in the grid, not overlap and list apps', async () => {
  const a = clone(courtyard); a.layout.slots[1].colStart = 4;
  assert.ok(codes(await run(a)).includes('layout.overlap'));
  const b = clone(courtyard); b.layout.slots = b.layout.slots.filter(s => s.component !== 'app-row');
  assert.ok(codes(await run(b)).includes('layout.no-apps'));
  const c = clone(courtyard); c.layout.slots[4].rowEnd = 8;
  assert.ok(codes(await run(c)).includes('layout.out-of-grid'));
  const d = clone(courtyard); d.preset = 'mirage';
  assert.ok(codes(await run(d)).includes('layout.not-grid'));
  assert.deepEqual(checkLayout(courtyard.layout), []);
});

test('arrow movement between slots', () => {
  const rects = [{ c0: 1, c1: 7, r0: 1, r1: 3 }, { c0: 7, c1: 13, r0: 1, r1: 3 }, { c0: 1, c1: 13, r0: 3, r1: 5 }];
  assert.equal(nextSlot(rects, 0, 'right'), 1);
  assert.equal(nextSlot(rects, 1, 'left'), 0);
  assert.equal(nextSlot(rects, 0, 'down'), 2);
  assert.equal(nextSlot(rects, 2, 'up') >= 0, true);
  assert.equal(nextSlot(rects, 0, 'up'), -1);
});

test('asset references must resolve', async () => {
  const t = clone(courtyard); t.background = { source: 'fixed', images: ['asset:nowhere'] };
  assert.ok(codes(await run(t)).includes('asset.missing-ref'));
});

test('package files are verified by hash, content and size', async () => {
  const good = await withImage(courtyard, png(64, 36));
  const ok = await run(good.t, { files: good.files });
  assert.deepEqual(ok.errors, []);

  const tampered = await withImage(courtyard, png(64, 36));
  tampered.files.set('assets/wall.png', png(64, 37));
  assert.ok(codes(await run(tampered.t, { files: tampered.files })).includes('asset.hash-mismatch'));

  const disguised = await withImage(courtyard, png(64, 36), 'assets/wall.jpg', 'image/jpeg');
  assert.ok(codes(await run(disguised.t, { files: disguised.files })).includes('asset.content-mismatch'));

  const huge = await withImage(courtyard, png(4000, 10));
  assert.ok(codes(await run(huge.t, { files: huge.files })).includes('asset.too-big'));

  const extra = await withImage(courtyard, png(64, 36));
  extra.files.set('scripts/run.js', new Uint8Array([1]));
  extra.files.set('assets/stray.png', png(8, 8));
  const ec = codes(await run(extra.t, { files: extra.files }));
  assert.ok(ec.includes('package.extra-file'));
  assert.ok(ec.includes('package.unlisted-file'));

  const svg = await withImage(courtyard, new Uint8Array(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')));
  assert.ok(codes(await run(svg.t, { files: svg.files })).includes('asset.unknown-format'));
});

test('memory estimate uses the two largest images', async () => {
  const { t, files } = await withImage(courtyard, png(1920, 1080));
  const r = await run(t, { files });
  assert.equal(r.info.estimatedDecodedMB, 15.8);
  assert.equal(r.info.tier, 'light');
});

test('headers are read without decoding', () => {
  assert.deepEqual(sniff(png(1920, 1080)), { type: 'image/png', width: 1920, height: 1080 });
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x04, 0x38, 0x07, 0x80, 0x03, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(sniff(jpeg), { type: 'image/jpeg', width: 1920, height: 1080 });
  const webp = new Uint8Array(30); webp.set(Buffer.from('RIFF'), 0); webp.set(Buffer.from('WEBPVP8X'), 8);
  webp[24] = 0x7f; webp[25] = 0x07; webp[27] = 0x37; webp[28] = 0x04;
  assert.deepEqual(sniff(webp), { type: 'image/webp', width: 1920, height: 1080 });
  assert.equal(sniff(new Uint8Array(Buffer.from('GIF89a......'))), null);
});

test('contrast follows WCAG', () => {
  assert.equal(Math.round(contrast('#ffffff', '#000000')), 21);
  assert.equal(Math.round(contrast('#777777', '#ffffff') * 100) / 100, 4.48);
  assert.ok(contrast('#ffffff80', '#000000') < contrast('#ffffff', '#000000'));
});

test('version ranges', () => {
  assert.equal(satisfies('0.3.0-alpha.0', '^0.3'), true);
  assert.equal(satisfies('0.3.9', '^0.3'), true);
  assert.equal(satisfies('0.4.0', '^0.3'), false);
  assert.equal(satisfies('1.9.9', '^1.2'), true);
  assert.equal(satisfies('2.0.0', '^1.2'), false);
  assert.equal(satisfies('0.9.0', '>=0.3 <1'), true);
  assert.equal(satisfies('1.0.0', '>=0.3 <1'), false);
});

test('canonical JSON ignores key order', () => {
  assert.equal(canonicalize({ b: 1, a: { d: [1, { z: 0, y: 1 }], c: 'x' } }), canonicalize({ a: { c: 'x', d: [1, { y: 1, z: 0 }] }, b: 1 }));
});

test('the schema compiler refuses keywords it does not understand', () => {
  assert.throws(() => compile({ type: 'object', patternProperties: {} }), /unsupported keyword/);
});
