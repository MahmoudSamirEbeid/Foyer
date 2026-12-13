#!/usr/bin/env node
// Validates theme packages: node tools/validate-theme.mjs [--channel builtin|public|private] [--json] <theme.json or folder>...
// Exit code 1 when any package has errors.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateTheme } from '../engine/validate.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schema = JSON.parse(fs.readFileSync(path.join(root, 'schema/foyer-theme-2.schema.json'), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const sha256 = async bytes => crypto.createHash('sha256').update(bytes).digest('hex');

// Reads every file in a package folder. Symbolic links are refused, so a package cannot
// point outside itself.
export function readPackage(dir) {
  const files = new Map();
  (function walk(rel) {
    for (const ent of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
      const r = rel ? `${rel}/${ent.name}` : ent.name;
      if (ent.isSymbolicLink()) throw new Error(`${r} is a symbolic link`);
      if (ent.isDirectory()) walk(r);
      else files.set(r, new Uint8Array(fs.readFileSync(path.join(dir, r))));
    }
  })('');
  return files;
}

export async function validatePath(target, { channel = 'public', hostVersion = pkg.version } = {}) {
  const isDir = fs.statSync(target).isDirectory();
  const dir = isDir ? target : path.dirname(target);
  const file = isDir ? path.join(target, 'theme.json') : target;
  const raw = fs.readFileSync(file, 'utf8');
  let manifest;
  try { manifest = JSON.parse(raw); } catch (e) {
    return { ok: false, errors: [{ code: 'json.parse', path: '/', message: e.message }], warnings: [], info: {} };
  }
  const files = path.basename(file) === 'theme.json' ? readPackage(dir) : undefined;
  return validateTheme(schema, manifest, { raw, files, channel, hostVersion, sha256 });
}

async function main(argv) {
  const args = argv.slice(2);
  let channel = 'public', json = false;
  const targets = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--channel') channel = args[++i];
    else if (args[i] === '--json') json = true;
    else targets.push(args[i]);
  }
  if (!targets.length) { console.error('usage: validate-theme [--channel builtin|public|private] [--json] <theme.json|package folder|folder of packages>...'); return 2; }
  let failed = 0;
  const out = [];
  // A folder without theme.json is a collection: validate each package inside it.
  const expanded = targets.flatMap(t => {
    if (fs.statSync(t).isDirectory() && !fs.existsSync(path.join(t, 'theme.json'))) {
      return fs.readdirSync(t, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => path.join(t, e.name));
    }
    return [t];
  });
  for (const t of expanded) {
    // Built-in themes live in themes/ and use the reserved foyer.* ids.
    const ch = channel === 'public' && path.resolve(t).startsWith(path.join(root, 'themes')) ? 'builtin' : channel;
    const res = await validatePath(t, { channel: ch });
    out.push({ target: t, ...res });
    if (!res.ok) failed++;
    if (json) continue;
    console.log(`${res.ok ? 'PASS' : 'FAIL'}  ${t}${res.ok ? `  (${res.info.id} ${res.info.version}, ~${res.info.estimatedDecodedMB} MB decoded images, ${res.info.tier}, theoretical)` : ''}`);
    for (const e of res.errors) console.log(`  error    ${e.code}  ${e.path}  ${e.message}`);
    for (const w of res.warnings) console.log(`  warning  ${w.code}  ${w.path}  ${w.message}`);
  }
  if (json) console.log(JSON.stringify(out, null, 2));
  return failed ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv).then(code => { process.exitCode = code; });
}
