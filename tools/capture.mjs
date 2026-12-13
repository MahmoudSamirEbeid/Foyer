#!/usr/bin/env node
/* Capture states of the TV app to PNG with headless Chrome.
   Usage: node tools/capture.mjs <states.json> <out-folder> [--base http://127.0.0.1:8771] [--page /] [--settle 3000] [--size 1920x1080]
   states.json is a list of { "name": "...", "query": "theme=arena&lang=ar&screen=games" }; each is opened as
   <base><page>?motion=off&<query>#tv and saved as <out-folder>/<name>.png once it has settled. */
import fs from 'node:fs';
import path from 'node:path';
import { launch, wait } from './cdp.mjs';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : dflt; };
const base = opt('--base', 'http://127.0.0.1:8771').replace(/\/$/, '');
const page = opt('--page', '/');
const settle = +opt('--settle', 3000);
const [width, height] = opt('--size', '1920x1080').split('x').map(Number);
const [statesFile, out] = args;
if (!statesFile || !out) { console.error('usage: node tools/capture.mjs <states.json> <out-folder> [--base URL] [--page /] [--settle ms] [--size WxH]'); process.exit(2); }

const states = JSON.parse(fs.readFileSync(statesFile, 'utf8'));
fs.mkdirSync(out, { recursive: true });
const browser = await launch({ width, height });
let failed = 0;
try {
  for (const s of states) {
    const p = await browser.newPage({ width, height });
    try {
      await p.goto(`${base}${page}?motion=off&${s.query || ''}#tv`);
      await wait(settle);
      const file = path.join(out, `${s.name}.png`);
      await p.screenshot(file);
      const errors = p.console.filter(m => m.type === 'exception' || (m.type === 'error' && !/favicon/.test(m.text)));
      console.log(`${s.name}  ${file}${errors.length ? '  ' + errors.map(e => e.text.split('\n')[0]).join('; ') : ''}`);
    } catch (e) { failed++; console.error(`${s.name}  failed: ${e.message}`); }
    await p.close();
  }
} finally { await browser.close(); }
process.exit(failed ? 1 : 0);
