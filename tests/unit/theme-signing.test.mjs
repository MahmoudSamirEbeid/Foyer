import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateKeys, signTheme, verifyTheme, buildIndex, signIndex, verifyIndex, checkPackage, digestJSON } from '../../engine/signing-node.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const theme = JSON.parse(fs.readFileSync(path.join(root, 'examples/themes/courtyard/theme.json'), 'utf8'));
const clone = o => JSON.parse(JSON.stringify(o));

// Keys are created per test run and never written to disk.
const owner = generateKeys();
const stranger = generateKeys();
const trusted = [owner.publicKey];

test('a signed theme verifies', () => {
  const sig = signTheme(theme, owner.privateKeyPem);
  assert.equal(verifyTheme(theme, sig, trusted).id, 'org.example.courtyard');
});

test('a changed theme, a foreign key or a swapped version is refused', () => {
  const sig = signTheme(theme, owner.privateKeyPem);
  const edited = clone(theme); edited.tokens.color.accent = '#ff0000';
  assert.throws(() => verifyTheme(edited, sig, trusted), /changed after it was signed/);
  assert.throws(() => verifyTheme(theme, signTheme(theme, stranger.privateKeyPem), trusted), /unknown key/);
  const bumped = clone(theme); bumped.version = '9.0.0';
  assert.throws(() => verifyTheme(bumped, sig, trusted), /different theme or version/);
  const forged = clone(sig); forged.statement.digest = digestJSON(edited);
  assert.throws(() => verifyTheme(edited, forged, trusted), /does not match/);
});

function makeIndex(serial, { issued = new Date(), revoked = [] } = {}) {
  const index = buildIndex({ serial, issued, keys: trusted, packages: [{ id: theme.id, version: theme.version, digest: digestJSON(theme) }], revoked });
  return { index, sig: signIndex(index, owner.privateKeyPem) };
}

test('the index defends against rollback, freeze and mix-and-match', () => {
  const { index, sig } = makeIndex(5);
  assert.equal(verifyIndex(index, sig, { trustedKeys: trusted, lastSerial: 4 }).serial, 5);
  assert.throws(() => verifyIndex(index, sig, { trustedKeys: trusted, lastSerial: 6 }), /older than the last one seen/);
  const old = makeIndex(7, { issued: new Date(Date.now() - 31 * 86400000) });
  assert.throws(() => verifyIndex(old.index, old.sig, { trustedKeys: trusted }), /expired/);
  const tampered = clone(index); tampered.packages[0].digest = 'sha256:' + '0'.repeat(64);
  assert.throws(() => verifyIndex(tampered, sig, { trustedKeys: trusted }), /changed after it was signed/);
  const edited = clone(theme); edited.name.en = 'Not the reviewed theme';
  assert.equal(checkPackage(index, edited).allowed, false);
  assert.equal(checkPackage(index, theme).allowed, true);
});

test('revocations block or warn', () => {
  const hard = makeIndex(8, { revoked: [{ id: theme.id, versions: '*', mode: 'hard', reason: 'crashes on load' }] }).index;
  assert.deepEqual(checkPackage(hard, theme), { allowed: false, reason: 'revoked: crashes on load', revert: true });
  const soft = makeIndex(9, { revoked: [{ id: theme.id, versions: [theme.version], mode: 'soft', reason: 'slow on 2019 sets' }] }).index;
  assert.equal(checkPackage(soft, theme).allowed, true);
  assert.match(checkPackage(soft, theme).warning, /soft-blocked/);
});
