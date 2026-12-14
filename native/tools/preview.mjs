#!/usr/bin/env node
/* Renders the native interface on the desktop with Qt 5.12's own qmlscene (the TV's QML engine version) and a
   stand-in for the TV services, and saves screenshots. Windows hosts only: it uses the MinGW Qt from the pinned
   toolchain (node native/tools/build.mjs fetch).

   node native/tools/preview.mjs [--theme premiere] [--lang en|ar] [--digits arab|latn] [--pack demo|<dir>|none]
                                 [--steps "shot:home,down,shot:apps"] [--motion full|off]
   Shots go to .cache/native/preview/shots. The pack defaults to the repository's demo pack (free artwork). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

/* Qt refuses a plugin whose path differs in letter case from the folder on disk, so every path is the real one */
const real = p => fs.realpathSync.native(p);
const here = real(path.dirname(fileURLToPath(import.meta.url)));
const root = path.resolve(here, '../..');
const NATIVE = path.join(root, 'native');
const TC = real(path.resolve(process.env.FOYER_TOOLCHAIN || path.join(root, '.cache/native-toolchain')));
const OUT = path.join(root, '.cache/native/preview');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const die = m => { console.error(`preview: ${m}`); process.exit(1); };
if (process.platform !== 'win32') die('the desktop preview runs on Windows hosts (it uses the pinned MinGW Qt)');

const qt = path.join(TC, 'qt-mingw/5.12.12/mingw73_32');
const qmlscene = path.join(qt, 'bin/qmlscene.exe');
if (!fs.existsSync(qmlscene)) die(`no qmlscene at ${qmlscene}: run node native/tools/build.mjs fetch`);

const theme = arg('theme', 'premiere'), lang = arg('lang', 'en'), digits = arg('digits', 'arab'), motion = arg('motion', 'full');
const packArg = arg('pack', 'demo');
const steps = arg('steps', 'shot:home,down,wait:900,shot:apps').split(',').map(s => {
  const [k, v] = s.split(':');
  return k === 'shot' ? { shot: `${theme}-${lang}-${v}.png` } : k === 'wait' ? { wait: +v } : { go: k };
});

/* ---- stage the QML as the IPK would, plus the preview files ---- */
fs.rmSync(path.join(OUT, 'qml'), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
fs.cpSync(path.join(NATIVE, 'qml'), path.join(OUT, 'qml'), { recursive: true });
for (const f of ['preview.qml', 'MockFoyer.qml']) fs.copyFileSync(path.join(NATIVE, 'dev', f), path.join(OUT, 'qml', f));
const gen = (tool, out) => { const r = spawnSync(process.execPath, [path.join(here, tool), out], { encoding: 'utf8' }); if (r.status !== 0) die(`${tool}: ${r.stderr}`); };
gen('strings.mjs', path.join(OUT, 'strings.json'));
gen('jslib.mjs', path.join(OUT, 'qml/lib/foyer.js'));

/* themes: CSS #rrggbbaa colours become Qt's #aarrggbb, as the C++ Theme service does */
const qtColor = c => typeof c === 'string' && /^#[0-9a-f]{8}$/i.test(c) ? `#${c.slice(7, 9)}${c.slice(1, 7)}` : c;
const convert = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && typeof v === 'object' ? convert(v) : qtColor(v)]));
const themes = {};
for (const id of fs.readdirSync(path.join(root, 'themes'))) {
  const f = path.join(root, 'themes', id, 'theme.json');
  if (!fs.existsSync(f)) continue;
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  j.tokens.color = convert(j.tokens.color);
  themes[j.preset || id] = j;
}
if (!themes[theme]) die(`no theme ${theme}`);

/* content pack: evaluated as the C++ ContentPack service does (pack.js in a sandbox, window.FOYER_PACK) */
let pack = null, packUrl = '';
if (packArg !== 'none') {
  const dir = packArg === 'demo' ? path.join(root, 'demo') : path.resolve(packArg);
  const file = path.join(dir, 'pack.js');
  if (!fs.existsSync(file)) die(`no pack.js in ${dir}`);
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx, { timeout: 2000 });
  pack = ctx.window.FOYER_PACK || null;
  packUrl = pathToFileURL(file).href;
}

/* fonts converted by fonts.py */
const fontDir = path.join(root, '.cache/native/fonts');
const fonts = fs.existsSync(path.join(fontDir, 'fonts.json'))
  ? Object.values(JSON.parse(fs.readFileSync(path.join(fontDir, 'fonts.json'), 'utf8')).families).flat().map(f => pathToFileURL(path.join(fontDir, f)).href)
  : [];
if (!fonts.length) console.log('preview: no converted fonts (python -E -P native/tools/fonts.py); system fonts will be used');

/* What a TV would list: webOS launch points without icons (the pack supplies artwork where it knows the app),
   and two HDMI inputs. Titles and ids only, as listLaunchPoints returns them. */
const apps = [
  ['netflix', 'Netflix'], ['youtube.leanback.v4', 'YouTube'], ['com.mbc.shahid', 'Shahid'], ['amazon', 'Prime Video'],
  ['com.apple.appletv', 'Apple TV'], ['com.osn.osnplus', 'OSN+'], ['spotify-beehive', 'Spotify'], ['anghami', 'Anghami'],
  ['com.webos.app.browser', 'Web Browser'], ['com.palm.app.settings', 'Settings'],
].map(([appId, title]) => ({ id: appId, launchPointId: `${appId}_default`, title, icon: '', largeIcon: '', bgImage: '', bgColor: '', removable: true, systemApp: false }));
const inputs = [1, 2, 3].map(n => ({ id: `HDMI_${n}`, port: n, label: `HDMI ${n}`, connected: n !== 3, appId: `com.webos.app.hdmi${n}` }));

const now = new Date(2026, 11, 13, 21, 41);
const hijri = ['en-GB-u-ca-islamic-umalqura', `ar-EG-u-ca-islamic-umalqura${digits === 'latn' ? '-nu-latn' : ''}`]
  .map(l => new Intl.DateTimeFormat(l, { day: 'numeric', month: 'long', year: 'numeric' }).format(now));
const config = { theme, lang, digits, motion, now: now.getTime(), hijri, steps, startMs: 2500, out: path.join(OUT, 'shots').replace(/\\/g, '/') };
const strings = JSON.parse(fs.readFileSync(path.join(OUT, 'strings.json'), 'utf8'));
fs.writeFileSync(path.join(OUT, 'qml/mock.js'), `.pragma library\n// Generated by native/tools/preview.mjs\n` +
  Object.entries({ config, themes, strings, pack, packUrl, apps, inputs, fonts }).map(([k, v]) => `var ${k} = ${JSON.stringify(v)};`).join('\n') + '\n');

/* ---- run ---- */
/* Qt checks the letter case of QML plugin paths through the Windows shell, which this app's data folder confuses,
   so Qt's QML modules are used from a copy in the system temp folder. */
const qmlMods = path.join(real(os.tmpdir()), 'foyer-preview-qml-5.12.12');
if (!fs.existsSync(path.join(qmlMods, 'QtQuick.2/qmldir'))) fs.cpSync(path.join(qt, 'qml'), qmlMods, { recursive: true });
const env = { ...process.env, PATH: `${path.join(qt, 'bin')};${process.env.PATH}`, QT_PLUGIN_PATH: path.join(qt, 'plugins'),
  QML2_IMPORT_PATH: qmlMods, QT_QPA_PLATFORM: 'windows', QML_DISABLE_DISK_CACHE: '1', QT_FORCE_STDERR_LOGGING: '1', QT_SCALE_FACTOR: '1', QT_AUTO_SCREEN_SCALE_FACTOR: '0' };
delete env.QT_QUICK_BACKEND;
const t0 = Date.now();
const r = spawnSync(qmlscene, [path.join(OUT, 'qml/preview.qml')], { env, encoding: 'utf8', timeout: 90000, windowsHide: true });
const log = `${r.stdout || ''}${r.stderr || ''}`.split(/\r?\n/).filter(Boolean);
console.log(log.join('\n'));
console.log(`preview ${theme}/${lang}: exit ${r.status} in ${((Date.now() - t0) / 1000).toFixed(1)} s, shots in ${path.relative(root, path.join(OUT, 'shots'))}`);
process.exit(r.status === 0 ? 0 : 1);
