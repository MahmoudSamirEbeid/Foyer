#!/usr/bin/env node
/* Writes the interface text for the native app from the web app's own table (src/core/i18n.js), so both always
   say the same thing in English and Arabic.  Usage: node native/tools/strings.mjs <out.json> */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2];
if (!out) { console.error('usage: strings.mjs <out.json>'); process.exit(2); }

const { T, GENRE } = await import(pathToFileURL(path.join(root, 'src/core/i18n.js')).href);
const strings = {};
for (const [k, v] of Object.entries(T)) {
  /* a pair of strings, or (prayer names) a pair of string lists */
  const ok = x => typeof x === 'string' || (Array.isArray(x) && x.every(s => typeof s === 'string'));
  if (!Array.isArray(v) || v.length !== 2 || !v.every(ok)) throw new Error(`string ${k} is not an [English, Arabic] pair`);
  strings[k] = v;
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ format: 'foyer-strings/1', strings, genres: GENRE }) + '\n');
console.log(`strings ${Object.keys(strings).length} keys, ${Object.keys(GENRE).length} genres`);
