#!/usr/bin/env node
/* Build dist/: one IIFE bundle for Chromium 120 (webOS), index.html, styles and fonts.
   ES modules are blocked from file:// and webOS packaged apps load from file://, hence the bundle.
   Everything the app imports is bundled, including ../engine/. The content pack is not:
   dist/index.html loads content/pack.js when that folder is present. */
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');

/* Imports written root-relative for the dev server (/src/..., /engine/...) resolve inside the repository */
const rootPaths = {
  name: 'root-paths',
  setup(b) { b.onResolve({ filter: /^\/(src|engine)\// }, a => ({ path: path.join(root, a.path) })); }
};

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

/* The built-in themes' manifests and the theme schema are inlined: dist/ runs from file://, where fetch is blocked */
const json = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const themes = Object.fromEntries(['premiere', 'arena', 'mirage', 'diwan'].map(id => [id, json(`themes/${id}/theme.json`)]));
const define = { __FOYER_THEMES__: JSON.stringify(themes), __FOYER_SCHEMA__: JSON.stringify(json('schema/foyer-theme-2.schema.json')) };

const result = await esbuild.build({
  entryPoints: [path.join(root, 'src/main.js')],
  outfile: path.join(dist, 'foyer.js'),
  bundle: true, format: 'iife', platform: 'browser', target: 'chrome120',
  minify: true, sourcemap: 'linked', legalComments: 'none',
  plugins: [rootPaths], logLevel: 'warning', metafile: true, define
});

const html = fs.readFileSync(path.join(root, 'app/index.html'), 'utf8');
const MODULE = '<script type="module" src="src/main.js"></script>';
const PACKS = /<meta name="foyer-packs" content="[^"]*">/;
if (!html.includes(MODULE) || !PACKS.test(html)) throw new Error('app/index.html: entry script or foyer-packs meta not found');
fs.writeFileSync(path.join(dist, 'index.html'), html
  .replace(MODULE, '<script src="foyer.js"></script>')
  .replace(PACKS, '<meta name="foyer-packs" content="content/pack.js">'));
fs.cpSync(path.join(root, 'styles'), path.join(dist, 'styles'), { recursive: true });
fs.cpSync(path.join(root, 'fonts'), path.join(dist, 'fonts'), { recursive: true, filter: s => !path.basename(s).startsWith('.') });

const inputs = Object.keys(result.metafile.inputs).length;
const size = fs.statSync(path.join(dist, 'foyer.js')).size;
console.log(`dist/foyer.js ${(size / 1024).toFixed(1)} KB from ${inputs} modules; index.html, styles/, fonts/. Add the content pack as dist/content/pack.js.`);
