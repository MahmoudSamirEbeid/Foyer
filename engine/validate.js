// Validates a foyer-theme/2 package in layers: the JSON Schema, then rules a schema cannot
// express (references, contrast, layout reachability, licences, file contents, memory budget).
// The result separates errors (the package is refused) from warnings (it may be tried).

import { compile } from './schema-lite.js';
import { contrast, sniff, satisfies, checkLayout, BIDI_CONTROLS, URL_SCHEME, ARABIC } from './checks.js';
import { digestOf, sha256Hex } from './canonical.js';

export const LIMITS = {
  manifestBytes: 64 * 1024,
  imageBytes: 8 * 1024 * 1024,
  fontBytes: 2 * 1024 * 1024,
  packageBytes: 32 * 1024 * 1024,
  maxWidth: 3840,
  maxHeight: 2160,
  hostDecodedMB: 100,
};

const EXT_TYPE = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2' };
const RESTRICTED_LICENCE = /(^|\s)(CC-BY-NC[-A-Z.0-9]*|CC-BY-ND[-A-Z.0-9]*|LicenseRef-Private)(\s|$)/;
const FORBIDDEN_TEXT = [/<\s*script/i, /javascript:/i, /url\s*\(/i, /@import/i, /expression\s*\(/i];

function collectRefs(m) {
  const refs = [];
  const add = (ref, where, kind) => { if (typeof ref === 'string' && ref.startsWith('asset:')) refs.push({ id: ref.slice(6), where, kind }); };
  (m.background?.images || []).forEach((r, i) => add(r, `/background/images/${i}`, 'image'));
  (m.ambient?.images || []).forEach((r, i) => add(r, `/ambient/images/${i}`, 'image'));
  (m.fonts || []).forEach((f, i) => add(f.asset, `/fonts/${i}/asset`, 'font'));
  for (const k of ['display', 'body', 'arabic']) add(m.tokens?.type?.[k], `/tokens/type/${k}`, 'font');
  return refs;
}

function plainTexts(m) {
  const out = [];
  for (const k of ['name', 'description']) if (m[k]) for (const l of ['en', 'ar']) out.push([`/${k}/${l}`, m[k][l]]);
  if (m.author?.name) out.push(['/author/name', m.author.name]);
  (m.assets || []).forEach((a, i) => out.push([`/assets/${i}/attribution`, a.attribution]));
  return out.filter(([, v]) => typeof v === 'string');
}

/**
 * @param {object} schema      the foyer-theme/2 JSON Schema
 * @param {object} manifest    parsed theme.json
 * @param {object} [opts]
 * @param {string} [opts.raw]          theme.json text, for size and forbidden-text checks
 * @param {Map<string,Uint8Array>} [opts.files]  package files by path, when available
 * @param {string} [opts.hostVersion]  Foyer version doing the check
 * @param {'builtin'|'public'|'private'} [opts.channel]
 * @param {(bytes:Uint8Array)=>Promise<string>} [opts.sha256]
 */
export async function validateTheme(schema, manifest, opts = {}) {
  const { raw, files, hostVersion = '0.3.0', channel = 'public', sha256 = sha256Hex } = opts;
  const errors = [], warnings = [];
  const err = (code, path, message) => errors.push({ code, path, message });
  const warn = (code, path, message) => warnings.push({ code, path, message });

  // 1. Raw text, before anything trusts the parsed object.
  if (raw !== undefined) {
    const size = new TextEncoder().encode(raw).length;
    if (size > LIMITS.manifestBytes) err('package.manifest-too-large', '/', `theme.json is ${size} bytes; the limit is ${LIMITS.manifestBytes}`);
    for (const re of FORBIDDEN_TEXT) if (re.test(raw)) err('text.forbidden', '/', `theme.json contains text that looks like code (${re.source})`);
  }

  // 2. Schema.
  for (const e of compile(schema)(manifest)) err(`schema.${e.keyword}`, e.path, e.message);
  if (errors.some(e => e.code.startsWith('schema.'))) return finish();

  // 3. Identity, channel and compatibility.
  if (manifest.id.startsWith('foyer.') && channel !== 'builtin') err('id.reserved', '/id', 'ids starting with "foyer." are reserved for built-in themes');
  if (!satisfies(hostVersion, manifest.engine)) err('engine.incompatible', '/engine', `written for Foyer ${manifest.engine}; this is Foyer ${hostVersion}`);

  // 4. Text shown on screen.
  for (const [path, text] of plainTexts(manifest)) {
    if (BIDI_CONTROLS.test(text)) err('text.bidi-control', path, 'contains bidirectional override characters');
    if (URL_SCHEME.test(text)) err('text.url', path, 'shows a web address or URL scheme; put links in a url or source field');
  }
  if (!ARABIC.test(manifest.name.ar)) warn('text.no-arabic', '/name/ar', 'the Arabic name has no Arabic letters');

  // 5. Licences.
  const licences = [['/license', manifest.license], ...(manifest.assets || []).map((a, i) => [`/assets/${i}/license`, a.license])];
  for (const [path, l] of licences) {
    if (!RESTRICTED_LICENCE.test(l)) continue;
    if (channel === 'private') warn('license.private-only', path, `${l} must never be published or shared`);
    else err('license.restricted', path, `${l} is not allowed in the ${channel} channel`);
  }

  // 6. Assets and references.
  const assets = manifest.assets || [];
  const byId = new Map();
  assets.forEach((a, i) => {
    if (byId.has(a.id)) err('asset.duplicate-id', `/assets/${i}/id`, `asset id "${a.id}" is used twice`);
    byId.set(a.id, { ...a, index: i });
    const ext = a.file.split('.').pop();
    if (EXT_TYPE[ext] !== a.type) err('asset.type-mismatch', `/assets/${i}`, `${a.file} is declared as ${a.type}`);
  });
  const filesSeen = new Set();
  assets.forEach((a, i) => { if (filesSeen.has(a.file)) err('asset.duplicate-file', `/assets/${i}/file`, `${a.file} is listed twice`); filesSeen.add(a.file); });

  const refs = collectRefs(manifest);
  const used = new Set();
  for (const r of refs) {
    const a = byId.get(r.id);
    if (!a) { err('asset.missing-ref', r.where, `asset:${r.id} is not in assets`); continue; }
    used.add(r.id);
    if (r.kind === 'font' && a.type !== 'font/woff2') err('asset.wrong-kind', r.where, `asset:${r.id} is used as a font but is ${a.type}`);
    if (r.kind === 'image' && !a.type.startsWith('image/')) err('asset.wrong-kind', r.where, `asset:${r.id} is used as an image but is ${a.type}`);
  }
  for (const a of assets) if (!used.has(a.id)) warn('asset.unused', `/assets/${a.index ?? assets.indexOf(a)}`, `asset "${a.id}" is never used`);

  const bg = manifest.background;
  if (bg && ['fixed', 'collection'].includes(bg.source) && !(bg.images || []).length) err('background.no-images', '/background', `source "${bg.source}" needs images`);
  if (manifest.ambient?.source === 'collection' && !(manifest.ambient.images || []).length) err('ambient.no-images', '/ambient', 'source "collection" needs images');

  // 7. Colour.
  const c = manifest.tokens.color;
  const ratio = (fg, bgc) => Math.round(contrast(fg, bgc) * 100) / 100;
  const inkRatio = ratio(c.ink, c.background);
  if (inkRatio < 4.5) err('contrast.ink', '/tokens/color/ink', `text contrast is ${inkRatio}:1; it needs at least 4.5:1`);
  if (c.inkDim) {
    const r = ratio(c.inkDim, c.background);
    if (r < 3) err('contrast.ink-dim', '/tokens/color/inkDim', `secondary text contrast is ${r}:1; it needs at least 3:1`);
    else if (r < 4.5) warn('contrast.ink-dim', '/tokens/color/inkDim', `secondary text contrast is ${r}:1; keep it to large text`);
  }
  const focus = c.focus || c.accent;
  const fr = ratio(focus, c.background);
  if (fr < 3) err('contrast.focus', c.focus ? '/tokens/color/focus' : '/tokens/color/accent', `the focus colour has ${fr}:1 against the background; it needs at least 3:1`);

  // 8. Materials and motion.
  if (manifest.tokens.glass?.material === 'live') warn('cost.live-glass', '/tokens/glass/material', 'live blur is costly on TV hardware; Foyer offers it only when the owner turns it on');
  if ((manifest.tokens.motion?.focusScale || 1) > 1.1 && manifest.tokens.focus?.style !== 'magnify-puck') warn('motion.large-scale', '/tokens/motion/focusScale', 'focus scale above 1.1 can clip neighbouring items');

  // 9. Layout.
  if (manifest.preset === 'grid' && !manifest.layout) err('layout.missing', '/layout', 'the grid preset needs a layout');
  if (manifest.layout && manifest.preset !== 'grid') err('layout.not-grid', '/layout', 'a custom layout needs preset "grid"; built-in presets have fixed layouts');
  if (manifest.layout) for (const p of checkLayout(manifest.layout)) err(p.code, p.slot !== undefined ? `/layout/slots/${p.slot}` : '/layout', p.message);

  // 10. Files, when the package itself is available.
  const dims = new Map();
  if (files) {
    let total = 0;
    for (const [path, bytes] of files) {
      total += bytes.length;
      const allowed = path === 'theme.json' || path === 'theme.sig' || /^assets\/[^/]+$/.test(path);
      if (!allowed) err('package.extra-file', `file:${path}`, `${path} is not allowed in a theme package`);
      else if (path.startsWith('assets/') && !assets.some(a => a.file === path)) err('package.unlisted-file', `file:${path}`, `${path} is not listed in assets`);
    }
    if (total > LIMITS.packageBytes) err('package.too-large', '/', `the package is ${total} bytes; the limit is ${LIMITS.packageBytes}`);
    for (const a of assets) {
      const at = `/assets/${assets.indexOf(a)}`;
      const bytes = files.get(a.file);
      if (!bytes) { err('asset.file-missing', at, `${a.file} is missing`); continue; }
      const cap = a.type === 'font/woff2' ? LIMITS.fontBytes : LIMITS.imageBytes;
      if (bytes.length > cap) err('asset.too-large', at, `${a.file} is ${bytes.length} bytes; the limit is ${cap}`);
      const actual = await sha256(bytes);
      if (actual !== a.sha256) err('asset.hash-mismatch', at, `${a.file} does not match its sha256`);
      const s = sniff(bytes);
      if (!s) { err('asset.unknown-format', at, `${a.file} is not PNG, JPEG, WebP or WOFF2`); continue; }
      if (s.type !== a.type) { err('asset.content-mismatch', at, `${a.file} contains ${s.type}, not ${a.type}`); continue; }
      if (s.type.startsWith('image/')) {
        if (!s.width || !s.height) err('asset.no-size', at, `${a.file} has no readable size`);
        if (s.width > LIMITS.maxWidth || s.height > LIMITS.maxHeight) err('asset.too-big', at, `${a.file} is ${s.width}×${s.height}; the limit is ${LIMITS.maxWidth}×${LIMITS.maxHeight}`);
        if ((a.width && a.width !== s.width) || (a.height && a.height !== s.height)) err('asset.size-mismatch', at, `${a.file} is ${s.width}×${s.height}, not ${a.width}×${a.height}`);
        dims.set(a.id, s);
      }
    }
  }

  // 11. Memory: the worst moment is a crossfade, two decoded images at once.
  const sizeOf = id => dims.get(id) || byId.get(id) || {};
  const mbOf = id => { const s = sizeOf(id); return ((s.width || 1920) * (s.height || 1080) * 4) / (1024 * 1024); };
  // Sources without listed images use Foyer's own 1920×1080 artwork.
  const HOST_MB = 1920 * 1080 * 4 / (1024 * 1024);
  const pairCost = (list, source) => {
    if (!list.length) return source && source !== 'solid' ? 2 * HOST_MB : 0;
    return list.map(r => mbOf(r.slice(6))).sort((x, y) => y - x).slice(0, 2).reduce((x, y) => x + y, 0);
  };
  const estimate = Math.round(Math.max(pairCost(bg?.images || [], bg?.source), pairCost(manifest.ambient?.images || [], manifest.ambient?.source)) * 10) / 10;
  for (const id of new Set(refs.filter(r => r.kind === 'image').map(r => r.id))) {
    const s = sizeOf(id);
    if (s.width > 1920 || s.height > 1080) warn('cost.oversized-image', `asset:${id}`, 'Foyer draws at 1920×1080 on the TV; a larger image only costs memory');
  }
  if (estimate > LIMITS.hostDecodedMB) err('cost.over-budget', '/', `about ${estimate} MB of decoded images (theoretical); the limit is ${LIMITS.hostDecodedMB} MB`);
  if (manifest.budget?.decodedImagesMB && estimate > manifest.budget.decodedImagesMB) warn('cost.over-declared', '/budget', `estimate ${estimate} MB is above the declared ${manifest.budget.decodedImagesMB} MB`);

  return finish(estimate);

  async function finish(estimate) {
    const ok = errors.length === 0;
    const info = { id: manifest?.id, version: manifest?.version };
    if (ok) {
      info.digest = await digestOf(manifest, sha256);
      info.estimatedDecodedMB = estimate;
      info.tier = estimate <= 40 ? 'light' : estimate <= 70 ? 'medium' : 'heavy';
      info.note = 'memory figures are theoretical until measured on a TV';
    }
    return { ok, errors, warnings, info };
  }
}
