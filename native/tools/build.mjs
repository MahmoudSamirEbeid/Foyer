#!/usr/bin/env node
/* Build native Foyer for the TV (32-bit ARM, webOS 25) from Windows or Linux.

     node native/tools/build.mjs fetch                 download and verify the pinned toolchain (native/toolchain.json)
     node native/tools/build.mjs [options]             build bin/foyer (with the Home-button helper) and stage the app
       --libs tv|stubs     link against the TV's Qt libraries (FOYER_TOOLCHAIN/tvlib, never committed) or against stub
                           libraries made from native/stubs/needed-symbols.txt (CI). Default: tv when present.
       --jobs N            compile N files at once (default 1, to keep the machine quiet)
       --pack DIR          add a content pack (a folder with pack.js); the staged app and IPK are then private
       --dev               mark the package as a development build (accepts test commands on relaunch)
       --test-id ID        with --dev: package under another app ID (a throwaway copy for tests such as removal)
       --ipk               package the staged app as an IPK with ares-package (then make bin/foyer executable)
       --lint              run qmllint on every QML file
       --needed            rewrite native/stubs/needed-symbols.txt from the binary (needs --libs tv)

   Toolchain folder: FOYER_TOOLCHAIN, default .cache/native-toolchain. Output: .cache/native/. Nothing here is committed. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { spawnSync, spawn } from 'node:child_process';
import { readElf, checkTvBinary, neededQtSymbols } from './elf.mjs';
import { makeStubs } from './stubs.mjs';
import { aresCommand } from '../../tools/ares.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const NATIVE = path.join(root, 'native');
const OUT = path.join(root, '.cache/native');
const TC = path.resolve(process.env.FOYER_TOOLCHAIN || path.join(root, '.cache/native-toolchain'));
const MANIFEST = JSON.parse(fs.readFileSync(path.join(NATIVE, 'toolchain.json'), 'utf8'));
const HOST = `${process.platform}-${process.arch}`;
const WIN = process.platform === 'win32';
const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const die = m => { console.error(`build: ${m}`); process.exit(1); };
const log = m => console.log(m);
const run = (cmd, a, o = {}) => { const r = spawnSync(cmd, a, { encoding: 'utf8', ...o }); if (r.error) die(`${path.basename(cmd)}: ${r.error.message}`); return r; };
const sha256 = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const mkdir = d => fs.mkdirSync(d, { recursive: true });

/* ---------- toolchain ---------- */
const WIN_TAR = 'C:\\Windows\\System32\\tar.exe';   /* bsdtar: reads zip and 7z */
async function fetchToolchain() {
  const dl = path.join(TC, 'dl'); mkdir(dl);
  for (const d of MANIFEST.downloads.filter(d => d.hosts.includes(HOST))) {
    const file = path.join(dl, d.file ? d.file.replace(/[\\/]/g, '_') : path.basename(new URL(d.url).pathname));
    /* the marker names the archive and the members taken from it, so a changed member list extracts again */
    const sel = d.winMembers && WIN ? '-' + crypto.createHash('sha256').update(d.winMembers.join('\n')).digest('hex').slice(0, 6) : '';
    const done = path.join(TC, `.done-${d.id}-${d.sha256.slice(0, 12)}${sel}`);
    if (fs.existsSync(done)) { log(`ok   ${d.id}`); continue; }
    if (!fs.existsSync(file) || sha256(file) !== d.sha256) {
      log(`get  ${d.id}  ${d.url}`);
      const res = await fetch(d.url, { headers: { 'User-Agent': 'FoyerBuild/0.1' } });
      if (!res.ok) die(`${d.url}: HTTP ${res.status}`);
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    }
    const got = sha256(file);
    if (got !== d.sha256) { fs.rmSync(file); die(`${d.id}: SHA-256 mismatch (got ${got})`); }
    if (d.file) {   /* a single file, used as it is */
      mkdir(path.dirname(path.join(TC, d.file))); fs.copyFileSync(file, path.join(TC, d.file));
      fs.writeFileSync(done, `${d.url}\n`); log(`done ${d.id}`); continue;
    }
    const tmp = path.join(TC, `.x-${d.id}`); fs.rmSync(tmp, { recursive: true, force: true }); mkdir(tmp);
    let r;
    if (WIN) r = run(WIN_TAR, ['-xf', file, '-C', tmp, ...(d.winMembers || [])]);
    else if (file.endsWith('.7z')) r = run('7z', ['x', '-y', `-o${tmp}`, file]);
    else r = run('tar', ['-xf', file, '-C', tmp]);
    if (r.status !== 0) die(`${d.id}: extraction failed\n${r.stderr}`);
    let src = tmp;
    if (d.stripTop) { const top = fs.readdirSync(tmp); if (top.length === 1) src = path.join(tmp, top[0]); }
    const dest = path.join(TC, d.to); mkdir(dest);
    fs.cpSync(src, dest, { recursive: true, force: true, verbatimSymlinks: true });
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.writeFileSync(done, `${d.url}\n`);
    log(`done ${d.id}`);
  }
}
function tools() {
  const qtl = path.join(TC, 'qt-linux', MANIFEST.qtVersion, 'gcc_64');
  const qtm = path.join(TC, 'qt-mingw', MANIFEST.qtVersion, 'mingw73_32');
  const t = {
    zig: path.join(TC, 'zig', WIN ? 'zig.exe' : 'zig'),
    include: path.join(qtl, 'include'),
    gles: path.join(TC, 'gles'),
    moc: WIN ? path.join(qtm, 'bin/moc.exe') : path.join(qtl, 'bin/moc'),
    qmllint: WIN ? path.join(qtm, 'bin/qmllint.exe') : path.join(qtl, 'bin/qmllint'),
  };
  for (const k of ['zig', 'include', 'moc', 'gles']) if (!fs.existsSync(t[k])) die(`${k} not found at ${t[k]}: run "node native/tools/build.mjs fetch"`);
  return t;
}

/* Qt's Linux desktop headers, adjusted to the TV's Qt build: OpenGL ES 2, no Vulkan, Wayland */
function qtConfig(t) {
  const src = fs.readFileSync(path.join(t.include, 'QtGui/qtgui-config.h'), 'utf8').replace(/\r\n/g, '\n');
  const edits = [
    ['#define QT_FEATURE_opengles2 -1', '#define QT_FEATURE_opengles2 1\n#define QT_OPENGL_ES true\n#define QT_OPENGL_ES_2 true'],
    ['#define QT_FEATURE_vulkan 1', '#define QT_FEATURE_vulkan -1'],
    ['#define QT_QPA_DEFAULT_PLATFORM_NAME "xcb"', '#define QT_QPA_DEFAULT_PLATFORM_NAME "wayland-egl"'],
  ];
  let out = src;
  for (const [a, b] of edits) { if (!out.includes(a)) die(`qtgui-config.h: "${a}" not found`); out = out.replace(a, b); }
  const dir = path.join(OUT, 'qtcfg/QtGui'); mkdir(dir);
  const f = path.join(dir, 'qtgui-config.h');
  if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== out) fs.writeFileSync(f, out);
  return path.join(OUT, 'qtcfg');
}

/* ---------- compile and link ---------- */
const TARGET = ['-target', 'arm-linux-gnueabi.2.27', '-mcpu=cortex_a53'];
const DEFINES = ['-DQT_NO_DEBUG', '-DQT_CORE_LIB', '-DQT_GUI_LIB', '-DQT_QML_LIB', '-DQT_QUICK_LIB', '-DQT_NO_CAST_FROM_BYTEARRAY',
  '-DQT_USE_QSTRINGBUILDER', '-DQT_DEPRECATED_WARNINGS'];
const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];

function includes(t, cfg) {
  /* Qt's headers as system headers: their own warnings are not ours to fix */
  const sys = [cfg, t.include, ...['QtCore', 'QtGui', 'QtQml', 'QtQuick'].map(m => path.join(t.include, m)), t.gles];
  return [...sys.flatMap(i => ['-isystem', i]), '-I', path.join(NATIVE, 'src'), '-I', path.join(OUT, 'moc')];
}
function mocAll(t, inc) {
  const dir = path.join(OUT, 'moc'); mkdir(dir);
  const out = [];
  for (const h of walk(path.join(NATIVE, 'src')).filter(f => f.endsWith('.h'))) {
    if (!/\bQ_(OBJECT|GADGET)\b/.test(fs.readFileSync(h, 'utf8'))) continue;
    const o = path.join(dir, `moc_${path.basename(h, '.h')}.cpp`);
    if (!fs.existsSync(o) || fs.statSync(o).mtimeMs < fs.statSync(h).mtimeMs) {
      const r = run(t.moc, [...DEFINES, ...inc.map(x => x === '-isystem' ? '-I' : x), '-o', o, h]);
      if (r.status !== 0) die(`moc ${path.relative(root, h)}\n${r.stderr}`);
    }
    out.push(o);
  }
  return out;
}
const FLAGS = ['-std=c++17', '-O2', '-fPIC', '-fno-exceptions', '-fvisibility=hidden', '-Wall', '-Wextra', '-Wno-unused-parameter',
  '-Wno-deprecated-declarations', '-Wno-ignored-attributes'];
async function compileAll(t, inc, sources, jobs) {
  const headersNewest = Math.max(0, ...walk(path.join(NATIVE, 'src')).filter(f => f.endsWith('.h')).map(f => fs.statSync(f).mtimeMs),
    fs.statSync(path.join(OUT, 'qtcfg/QtGui/qtgui-config.h')).mtimeMs);
  const todo = [], objs = [];
  for (const s of sources) {
    const rel = path.relative(root, s).replace(/[\\/]/g, '_').replace(/\.cpp$/, '.o');
    const o = path.join(OUT, 'obj', rel); objs.push(o);
    if (fs.existsSync(o) && fs.statSync(o).mtimeMs > Math.max(fs.statSync(s).mtimeMs, headersNewest)) continue;
    todo.push([s, o]);
  }
  mkdir(path.join(OUT, 'obj'));
  let failed = false, next = 0;
  const one = ([s, o]) => new Promise(res => {
    const p = spawn(t.zig, ['c++', ...TARGET, ...FLAGS, ...DEFINES, ...inc, '-c', s, '-o', o], { stdio: ['ignore', 'inherit', 'pipe'] });
    let err = ''; p.stderr.on('data', d => { err += d; });
    p.on('close', code => {
      if (err.trim()) process.stderr.write(err);
      log(`${code === 0 ? 'cc  ' : 'FAIL'} ${path.relative(root, s)}`);
      if (code !== 0) { failed = true; fs.rmSync(o, { force: true }); }
      res();
    });
  });
  const worker = async () => { while (next < todo.length && !failed) await one(todo[next++]); };
  await Promise.all(Array.from({ length: Math.max(1, jobs) }, worker));
  if (failed) die('compile failed');
  return objs;
}
function link(t, objs, libDir) {
  const bin = path.join(OUT, 'bin/foyer'); mkdir(path.dirname(bin));
  const libs = ['Quick', 'Qml', 'Gui', 'Core'].map(m => path.join(libDir, `libQt5${m}.so.5.12.12`));
  for (const l of libs) if (!fs.existsSync(l)) die(`missing ${l}`);
  const r = run(t.zig, ['c++', ...TARGET, ...objs, '-o', bin, ...libs, '-ldl', '-lpthread', '-Wl,--allow-shlib-undefined',
    `-Wl,-rpath-link,${libDir}`, '-Wl,--as-needed', '-s']);
  if (r.status !== 0) die(`link failed\n${r.stderr}`);
  const e = readElf(fs.readFileSync(bin)), problems = checkTvBinary(e);
  if (problems.length) die(`the binary would not run on the TV:\n${problems.join('\n')}`);
  log(`link bin/foyer ${(fs.statSync(bin).size / 1024).toFixed(0)} KB, needs ${e.needed.join(' ')}`);
  return bin;
}

/* The Home-button helper (native/helper): plain C, no Qt, linked into bin/foyer and run as `bin/foyer --home-helper`.
   It cannot be a program of its own: the TV grants the system bus by executable, and refused a second one (measured
   14 Dec 2026). Its Home-button rules are tested on this computer first. */
function buildHelper(t, test) {
  const dir = path.join(NATIVE, 'helper');
  if (test) {
    const exe = path.join(OUT, 'helper', WIN ? 'test-filter.exe' : 'test-filter'); mkdir(path.dirname(exe));
    const c = run(t.zig, ['cc', '-std=c11', '-Wall', '-Wextra', '-Werror', '-O1', path.join(dir, 'test-filter.c'), path.join(dir, 'filter.c'), '-o', exe]);
    if (c.status !== 0) die(`helper test build failed\n${c.stderr}`);
    const r = run(exe, []);
    if (r.status !== 0) die(`helper tests failed\n${r.stdout}${r.stderr}`);
    log(`test ${r.stdout.trim()}`);
  }
  const objs = [];
  for (const f of ['foyer-home.c', 'filter.c']) {
    const o = path.join(OUT, 'obj', `helper_${f.replace(/\.c$/, '.o')}`); mkdir(path.dirname(o));
    const r = run(t.zig, ['cc', ...TARGET, '-std=gnu11', '-O2', '-fPIC', '-fvisibility=hidden', '-Wall', '-Wextra', '-Werror',
      '-Dmain=foyer_home_main', '-c', path.join(dir, f), '-o', o]);
    if (r.status !== 0) die(`helper build failed\n${r.stderr}`);
    objs.push(o);
  }
  log('cc   native/helper (the Home-button helper)');
  return objs;
}

/* ---------- stage and package ---------- */
async function stage(bin, packDir) {
  const info = JSON.parse(fs.readFileSync(path.join(NATIVE, 'appinfo.json'), 'utf8'));
  if (opt('--test-id')) {
    if (!args.includes('--dev') || !/^[a-z0-9.]+$/.test(opt('--test-id'))) die('--test-id needs --dev and an ID of a-z, 0-9 and dots');
    Object.assign(info, { id: opt('--test-id'), title: `${info.title} (test copy)` });
    delete info.appCategory;   // a test copy never offers itself as the Home app
  }
  const dir = path.join(OUT, 'stage', info.id);
  fs.rmSync(dir, { recursive: true, force: true }); mkdir(path.join(dir, 'bin'));
  fs.copyFileSync(bin, path.join(dir, 'bin/foyer')); fs.chmodSync(path.join(dir, 'bin/foyer'), 0o755);
  fs.writeFileSync(path.join(dir, 'appinfo.json'), JSON.stringify(info, null, 2) + '\n');
  /* a development package accepts test commands on relaunch (keys, screenshots, frame timing); never a release */
  if (args.includes('--dev')) fs.writeFileSync(path.join(dir, 'dev.json'), '{"note":"development package"}\n');
  for (const f of ['icon.png', 'largeIcon.png']) fs.copyFileSync(path.join(root, 'webos', f), path.join(dir, f));
  fs.cpSync(path.join(NATIVE, 'qml'), path.join(dir, 'qml'), { recursive: true });
  for (const id of fs.readdirSync(path.join(root, 'themes'))) {
    const f = path.join(root, 'themes', id, 'theme.json');
    if (fs.existsSync(f)) { mkdir(path.join(dir, 'themes', id)); fs.copyFileSync(f, path.join(dir, 'themes', id, 'theme.json')); }
  }
  const gen = r => { const p = run(process.execPath, [path.join(NATIVE, 'tools', r[0]), ...r.slice(1)], { stdio: ['ignore', 'pipe', 'inherit'] }); if (p.status !== 0) die(`${r[0]} failed`); };
  gen(['strings.mjs', path.join(dir, 'i18n/strings.json')]);
  gen(['jslib.mjs', path.join(dir, 'qml/lib/foyer.js')]);
  const fonts = path.join(OUT, 'fonts');
  if (fs.existsSync(path.join(fonts, 'fonts.json'))) fs.cpSync(fonts, path.join(dir, 'fonts'), { recursive: true });
  else log('note: no converted fonts (run: python -E -P native/tools/fonts.py); the TV\'s own fonts will be used');
  if (packDir) {
    if (!fs.existsSync(path.join(packDir, 'pack.js'))) die(`no pack.js in ${packDir}`);
    const skip = new Set(['catalogue.json', 'README.md', 'raw', '_raw']);
    fs.cpSync(packDir, path.join(dir, 'content'), { recursive: true, filter: s => !skip.has(path.basename(s)) && !/\.(env|key|pem)$/i.test(s) });
  }
  for (const f of walk(dir)) {
    if (/keys\.env$|\.env$|\.pem$|\.key$/i.test(f)) die(`refusing to stage ${path.relative(dir, f)}`);
    if (/\.(js|json|qml)$/.test(f) && /(api[_-]?key|tmdb|sgdb|steamgriddb)["'\s:=]+["']?[0-9a-f]{32}/i.test(fs.readFileSync(f, 'utf8'))) die(`possible API key in ${path.relative(dir, f)}`);
  }
  const files = walk(dir), bytes = files.reduce((n, f) => n + fs.statSync(f).size, 0);
  log(`stage ${info.id} ${info.version}: ${files.length} files, ${(bytes / 1048576).toFixed(1)} MB${packDir ? ', with a content pack (private)' : ''}`);
  return { dir, info };
}

/* ares-package drops the executable bit of native binaries; set it again inside data.tar.gz */
export function makeExecutable(ipk, suffix) {
  const raw = fs.readFileSync(ipk);
  if (raw.toString('latin1', 0, 8) !== '!<arch>\n') throw new Error('not an ar archive');
  const parts = [Buffer.from('!<arch>\n', 'latin1')];
  let changed = 0;
  for (let pos = 8; pos < raw.length;) {
    let h = Buffer.from(raw.subarray(pos, pos + 60));
    const name = h.toString('latin1', 0, 16).trim().replace(/\/$/, ''), size = parseInt(h.toString('latin1', 48, 58), 10);
    let data = raw.subarray(pos + 60, pos + 60 + size);
    pos += 60 + size + (size & 1);
    if (name === 'data.tar.gz') {
      const tar = Buffer.from(zlib.gunzipSync(data));
      for (let o = 0; o + 512 <= tar.length;) {
        const hdr = tar.subarray(o, o + 512);
        if (hdr.every(b => b === 0)) break;
        const nm = (hdr.toString('latin1', 345, 500).replace(/\0.*$/s, '') ? hdr.toString('latin1', 345, 500).replace(/\0.*$/s, '') + '/' : '') + hdr.toString('latin1', 0, 100).replace(/\0.*$/s, '');
        const sz = parseInt(hdr.toString('latin1', 124, 136).replace(/\0.*$/s, '').trim() || '0', 8);
        if (nm.endsWith(suffix) && hdr[156] === 0x30 /* '0': file */) {
          hdr.write('0000755\0', 100, 'latin1');
          hdr.fill(0x20, 148, 156);
          let sum = 0; for (const b of hdr) sum += b;
          hdr.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 'latin1');
          changed++;
        }
        o += 512 + Math.ceil(sz / 512) * 512;
      }
      data = zlib.gzipSync(tar, { level: 9 });
      h = Buffer.concat([h.subarray(0, 48), Buffer.from(String(data.length).padEnd(10), 'latin1'), h.subarray(58)]);
    }
    parts.push(h, data);
    if (data.length & 1) parts.push(Buffer.from('\n', 'latin1'));
  }
  if (changed !== 1) throw new Error(`expected one ${suffix} in data.tar.gz, found ${changed}`);
  fs.writeFileSync(ipk, Buffer.concat(parts));
}
function packageIpk(st) {
  const out = path.join(OUT, 'ipk'); mkdir(out);
  const [bin, pre] = aresCommand('ares-package');
  const r = run(bin, [...pre, '--no-minify', '--outdir', out, st.dir]);
  if (r.status !== 0) die(`ares-package failed (npm i -g @webos-tools/cli)\n${r.stdout}${r.stderr}`);
  const ipk = path.join(out, `${st.info.id}_${st.info.version}_arm.ipk`);
  if (!fs.existsSync(ipk)) die(`ares-package did not write ${ipk}`);
  makeExecutable(ipk, `/applications/${st.info.id}/bin/foyer`);
  log(`ipk  ${path.relative(root, ipk)} ${(fs.statSync(ipk).size / 1048576).toFixed(1)} MB (bin/foyer executable)`);
}

/* ---------- main ---------- */
async function main() {
  if (args[0] === 'fetch') return fetchToolchain();
  const t = tools(), cfg = qtConfig(t), inc = includes(t, cfg);
  const tvlib = path.join(TC, 'tvlib');
  const libsMode = opt('--libs') || (fs.existsSync(path.join(tvlib, 'libQt5Core.so.5.12.12')) ? 'tv' : 'stubs');
  let libDir = tvlib;
  if (libsMode === 'stubs') libDir = makeStubs(t.zig, path.join(NATIVE, 'stubs/needed-symbols.txt'), path.join(OUT, 'stubs'));
  else if (libsMode !== 'tv') die('--libs must be tv or stubs');
  log(`libs ${libsMode}`);
  const mocs = mocAll(t, inc);
  const sources = [...walk(path.join(NATIVE, 'src')).filter(f => f.endsWith('.cpp')), ...mocs];
  const objs = await compileAll(t, inc, sources, Number(opt('--jobs') || 1));
  const bin = link(t, [...objs, ...buildHelper(t, args.includes('--lint'))], libDir);
  if (args.includes('--needed')) {
    if (libsMode !== 'tv') die('--needed needs --libs tv');
    const lines = neededQtSymbols(bin, tvlib);
    mkdir(path.join(NATIVE, 'stubs'));
    fs.writeFileSync(path.join(NATIVE, 'stubs/needed-symbols.txt'),
      '# Qt symbols native Foyer imports: library version type size name.\n# Regenerate: node native/tools/build.mjs --libs tv --needed\n' + lines.join('\n') + '\n');
    log(`needed-symbols.txt: ${lines.length} symbols`);
  }
  if (args.includes('--lint')) {
    if (!fs.existsSync(t.qmllint)) die(`qmllint not found at ${t.qmllint}`);
    const qml = walk(path.join(NATIVE, 'qml')).filter(f => f.endsWith('.qml'));
    const r = run(t.qmllint, qml);
    if (r.status !== 0) die(`qmllint\n${r.stdout}${r.stderr}`);
    log(`lint ${qml.length} QML files`);
  }
  const st = await stage(bin, opt('--pack') && path.resolve(opt('--pack')));
  if (args.includes('--ipk')) packageIpk(st);
}
main().catch(e => die(e.stack || e.message));
