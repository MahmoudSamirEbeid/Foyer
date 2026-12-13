#!/usr/bin/env node
// Guards the public repository. Fails when a file that would be published contains a
// credential, a private path or personal address, or is media without a licence entry.
//
//   node tools/check-public-tree.mjs            checks the files Git tracks (or the whole tree before git init)
//   node tools/check-public-tree.mjs --history  checks every file version in every commit, and commit metadata
//   FOYER_KEYS_FILE=<path to keys.env> node tools/check-public-tree.mjs
//                                               also searches for the exact values in a local keys file
//
// It reports file and rule only, never the matched text, so its own output cannot leak a secret.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MEDIA = /\.(jpe?g|png|webp|gif|avif|svg|woff2?|ttf|otf|mp4|webm|mp3|ogg)$/i;
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'private', 'test-results', '.cache']);

const FORBIDDEN_PATHS = [
  [/(^|\/)keys\.env$/i, 'local keys file'],
  [/(^|\/)\.env(\.|$)|\.env$/i, 'environment file'],
  [/(^|\/)_raw\//, 'raw downloads folder'],
  [/(^|\/)(foyer-)?private\//, 'private content folder'],
  [/(^|\/)(lingoplay|nova-?tv)[^/]*\//i, 'folder named after a third-party project'],
  [/\.(pem|key|p12|pfx)$/i, 'key file'],
];

const SECRET_PATTERNS = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key block'],
  [/\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}\b/, 'GitHub token'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'AWS access key'],
  [/\beyJhbGciOiJIUzI1NiJ9\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/, 'JWT (TMDB read token shape)'],
  [/(api[_-]?key|token|secret|bearer|authorization)["'\s:=]+["']?[0-9a-f]{32}\b/i, '32-hex key next to a key name'],
  [/\b(TMDB|SGDB)\s*=\s*[^\s#]{8,}/, 'key assignment in env syntax'],
  [/[A-Za-z]:[\\/]+Users[\\/]+[^\\/\s"']+|\/[a-z]\/Users\/[^/\s]+|\/(Users|home)\/(?!example\b|runner\b)[a-z0-9._-]+\//i, 'absolute path inside a user folder'],
  [/AppData[\\/]Local/i, 'local application data path'],
  [/NPSSO\s*[:=]\s*["']?[A-Za-z0-9]{30,}/i, 'PlayStation session token'],
];
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const EMAIL_OK = /@(example\.(com|org|net)|users\.noreply\.github\.com|noreply\.github\.com)$/i;

function listFiles() {
  try {
    const out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] });
    const files = out.toString('utf8').split('\0').filter(Boolean);
    if (files.length) return files;
  } catch { /* not a repository yet */ }
  const files = [];
  (function walk(rel) {
    for (const ent of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
      if (SKIP_DIRS.has(ent.name)) continue;
      const r = rel ? `${rel}/${ent.name}` : ent.name;
      if (ent.isDirectory()) walk(r); else files.push(r);
    }
  })('');
  return files;
}

function loadKeyValues() {
  const f = process.env.FOYER_KEYS_FILE;
  if (!f) return [];
  return fs.readFileSync(f, 'utf8').split(/\r?\n/)
    .map(l => l.replace(/^\s*[A-Za-z_][A-Za-z0-9_]*\s*=\s*/, '').trim().replace(/^["']|["']$/g, ''))
    .filter(v => v.length >= 12 && !v.startsWith('#'));
}

// Media must be listed in LICENSES/assets.json: an exact path, a folder ending in "/",
// or a pattern where * stands for any characters except "/".
export function covers(pattern, file) {
  if (pattern.includes('*')) {
    const re = new RegExp('^' + pattern.split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + '$');
    return re.test(file);
  }
  return pattern.endsWith('/') ? file.startsWith(pattern) : file === pattern;
}

function loadLicensedPaths() {
  const f = path.join(root, 'LICENSES/assets.json');
  if (!fs.existsSync(f)) return [];
  return JSON.parse(fs.readFileSync(f, 'utf8')).entries.map(e => e.path);
}

export function check() {
  const findings = [];
  const add = (file, rule) => findings.push({ file, rule });
  const keyValues = loadKeyValues();
  const licensed = loadLicensedPaths();
  const files = listFiles();

  for (const file of files) {
    for (const [re, rule] of FORBIDDEN_PATHS) if (re.test(file)) add(file, `forbidden path: ${rule}`);
    if (MEDIA.test(file) && !licensed.some(p => covers(p, file))) add(file, 'media without an entry in LICENSES/assets.json');
    const abs = path.join(root, file);
    if (!fs.existsSync(abs)) continue;
    const buf = fs.readFileSync(abs);
    if (buf.length > 5 * 1024 * 1024) add(file, 'file larger than 5 MB');
    if (MEDIA.test(file) && !/\.svg$/i.test(file)) {
      for (const v of keyValues) if (buf.includes(Buffer.from(v))) add(file, 'contains a value from the local keys file');
      continue;
    }
    scanText(file, buf.toString('utf8'), keyValues, add);
  }
  return { files: files.length, keyValues: keyValues.length, findings };
}

function scanText(file, text, keyValues, add) {
  for (const v of keyValues) if (text.includes(v)) add(file, 'contains a value from the local keys file');
  if (/(^|\/)tools\/check-public-tree\.mjs$/.test(file)) return; // its own patterns would match themselves
  for (const [re, rule] of SECRET_PATTERNS) if (re.test(text)) add(file, rule);
  for (const m of text.match(EMAIL) || []) if (!EMAIL_OK.test(m)) { add(file, 'email address'); break; }
}

// Scans every file version in every commit, so a secret that was committed and later
// deleted is still found.
export function checkHistory() {
  const findings = [];
  const add = (file, rule) => findings.push({ file, rule });
  const keyValues = loadKeyValues();
  const git = args => execFileSync('git', args, { cwd: root, maxBuffer: 1 << 30 });
  const objects = git(['rev-list', '--objects', '--all']).toString('utf8').split('\n').filter(Boolean);
  let blobs = 0;
  const seen = new Set();
  for (const line of objects) {
    const [sha, ...rest] = line.split(' ');
    const file = rest.join(' ');
    if (!file || seen.has(sha)) continue;
    if (git(['cat-file', '-t', sha]).toString().trim() !== 'blob') continue;
    seen.add(sha); blobs++;
    for (const [re, rule] of FORBIDDEN_PATHS) if (re.test(file)) add(file, `forbidden path in history: ${rule}`);
    const buf = git(['cat-file', 'blob', sha]);
    if (MEDIA.test(file) && !/\.svg$/i.test(file)) {
      for (const v of keyValues) if (buf.includes(Buffer.from(v))) add(file, 'contains a value from the local keys file');
      continue;
    }
    scanText(`${file} @ ${sha.slice(0, 8)}`, buf.toString('utf8'), keyValues, add);
  }
  const authors = git(['log', '--all', '--format=%an <%ae>%n%cn <%ce>%n%B']).toString('utf8');
  if (/co-authored-by:.*(claude|anthropic|openai|copilot|chatgpt)|noreply@anthropic\.com|generated with \[?claude/i.test(authors)) add('commit messages', 'AI attribution in commit metadata');
  return { files: blobs, keyValues: keyValues.length, findings };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const history = process.argv.includes('--history');
  const { files, keyValues, findings } = history ? checkHistory() : check();
  console.log(`checked ${files} ${history ? 'file versions in history' : 'files'}${keyValues ? `, searched for ${keyValues} local key values` : ''}`);
  for (const f of findings) console.log(`  ${f.file}: ${f.rule}`);
  console.log(findings.length ? `${findings.length} problem(s) found` : 'no problems found');
  process.exitCode = findings.length ? 1 : 0;
}
