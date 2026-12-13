#!/usr/bin/env node
/* Package Foyer as a webOS IPK.

     node tools/package-webos.mjs [--pack DIR] [--out DIR] [--no-build]

   Builds dist/ (unless --no-build), stages it with webos/appinfo.json and the icons, adds a content pack
   (a folder holding pack.js and its assets) as content/, and runs `ares-package` from the webOS CLI.
   With no --pack, the public demo pack in demo/ is used when present.

   A private pack (your own artwork) makes the IPK private too: it is written to .cache/webos/ by default,
   which Git ignores, and --out may not point anywhere else inside the repository. Install it with
   `ares-install -d <device> <ipk>`; never attach it to a release. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { aresCommand } from './ares.mjs';

const root = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const inside = (p, dir) => { const r = path.relative(dir, p); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
const die = msg => { console.error(`package-webos: ${msg}`); process.exit(1); };

const out = path.resolve(opt('--out') || path.join(root, '.cache/webos'));
if (inside(out, root) && !inside(out, path.join(root, '.cache'))) die('--out must be outside the repository or under .cache/');

let pack = opt('--pack') ? path.resolve(opt('--pack')) : path.join(root, 'demo');
const packGiven = !!opt('--pack');
if (!fs.existsSync(path.join(pack, 'pack.js'))) {
  if (packGiven) die(`no pack.js in ${pack}`);
  pack = null;
}
if (pack && inside(pack, root) && !inside(pack, path.join(root, 'demo'))) die('a pack inside the repository must be demo/');

const info = JSON.parse(fs.readFileSync(path.join(root, 'webos/appinfo.json'), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
info.version = pkg.version.replace(/-.*$/, '');   /* webOS wants plain x.y.z */

if (!args.includes('--no-build')) {
  const b = spawnSync(process.execPath, [path.join(root, 'tools/build.mjs')], { stdio: 'inherit' });
  if (b.status !== 0) die('build failed');
}
const dist = path.join(root, 'dist');
if (!fs.existsSync(path.join(dist, 'index.html'))) die('dist/ is missing: run the build');

const stage = path.join(out, 'stage');
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
fs.cpSync(dist, stage, { recursive: true, filter: s => !s.endsWith('.map') });
fs.writeFileSync(path.join(stage, 'appinfo.json'), JSON.stringify(info, null, 2) + '\n');
for (const f of ['icon.png', 'largeIcon.png', 'splash-mark.png']) fs.copyFileSync(path.join(root, 'webos', f), path.join(stage, f));
if (pack) {
  const skip = new Set(['catalogue.json', 'README.md', 'raw', '_raw']);
  fs.cpSync(pack, path.join(stage, 'content'), { recursive: true, filter: s => !skip.has(path.basename(s)) && !/\.(env|key|pem)$/i.test(s) });
}

/* Nothing secret may ride along: no key files, and no long hex strings next to key names */
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(stage);
for (const f of files) {
  if (/keys\.env$|\.env$|\.pem$|\.key$/i.test(f)) die(`refusing to package ${path.relative(stage, f)}`);
  if (/\.(js|json|css|html)$/.test(f)) {
    const t = fs.readFileSync(f, 'utf8');
    if (/(api[_-]?key|tmdb|sgdb|steamgriddb)["'\s:=]+["']?[0-9a-f]{32}/i.test(t)) die(`possible API key in ${path.relative(stage, f)}`);
  }
}
const bytes = files.reduce((n, f) => n + fs.statSync(f).size, 0);

const [aresBin, aresPre] = aresCommand('ares-package');
const ares = spawnSync(aresBin, [...aresPre, '--no-minify', '--outdir', out, stage], { encoding: 'utf8' });
process.stdout.write(ares.stdout || ''); process.stderr.write(ares.stderr || '');
if (ares.status !== 0) die('ares-package failed (is the webOS CLI installed? npm i -g @webos-tools/cli)');
const ipk = fs.readdirSync(out).filter(f => f.startsWith(info.id) && f.endsWith('.ipk')).map(f => path.join(out, f))
  .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
console.log(`\n${info.id} ${info.version}: ${files.length} files, ${(bytes / 1048576).toFixed(1)} MB staged` +
  `${pack ? `, pack: ${packGiven ? 'given folder' : 'demo/'}` : ', no content pack'}\nIPK: ${ipk}`);
