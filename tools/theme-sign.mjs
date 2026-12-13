#!/usr/bin/env node
// Signs and verifies theme packages and the theme index with Ed25519.
//
//   node tools/theme-sign.mjs keygen <private-key-file> <public-key-file>
//   node tools/theme-sign.mjs sign   <theme-folder> <private-key-file>
//   node tools/theme-sign.mjs verify <theme-folder> <public-key-file>
//   node tools/theme-sign.mjs index  <serial> <private-key-file> <public-key-file> <out-folder> <theme-folder>...
//
// Private keys never belong in this repository: keygen refuses to write one inside it.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateKeys, signTheme, verifyTheme, buildIndex, signIndex, digestJSON } from '../engine/signing-node.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const insideRepo = f => !path.relative(root, path.resolve(f)).startsWith('..');

const [, , cmd, ...a] = process.argv;
try {
  if (cmd === 'keygen') {
    const [priv, pub] = a;
    if (insideRepo(priv)) throw new Error('refusing to write a private key inside the repository');
    const k = generateKeys();
    fs.writeFileSync(priv, k.privateKeyPem, { mode: 0o600, flag: 'wx' });
    fs.writeFileSync(pub, JSON.stringify(k.publicKey, null, 2) + '\n');
    console.log(`key ${k.publicKey.keyId} created`);
  } else if (cmd === 'sign') {
    const [dir, priv] = a;
    const sig = signTheme(readJSON(path.join(dir, 'theme.json')), fs.readFileSync(priv, 'utf8'));
    fs.writeFileSync(path.join(dir, 'theme.sig'), JSON.stringify(sig, null, 2) + '\n');
    console.log(`signed ${sig.statement.id} ${sig.statement.version} with ${sig.keyId}`);
  } else if (cmd === 'verify') {
    const [dir, pub] = a;
    const st = verifyTheme(readJSON(path.join(dir, 'theme.json')), readJSON(path.join(dir, 'theme.sig')), [readJSON(pub)]);
    console.log(`valid signature for ${st.id} ${st.version}`);
  } else if (cmd === 'index') {
    const [serial, priv, pub, out, ...dirs] = a;
    const packages = dirs.map(d => {
      const m = readJSON(path.join(d, 'theme.json'));
      return { id: m.id, version: m.version, name: m.name, preset: m.preset, license: m.license, digest: digestJSON(m), path: path.basename(d) };
    });
    const index = buildIndex({ serial: Number(serial), keys: [readJSON(pub)], packages });
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 2) + '\n');
    fs.writeFileSync(path.join(out, 'index.sig'), JSON.stringify(signIndex(index, fs.readFileSync(priv, 'utf8')), null, 2) + '\n');
    console.log(`index serial ${serial} with ${packages.length} packages, expires ${index.expires}`);
  } else {
    console.error('usage: theme-sign keygen|sign|verify|index ...');
    process.exitCode = 2;
  }
} catch (e) {
  console.error(`error: ${e.message}`);
  process.exitCode = 1;
}
