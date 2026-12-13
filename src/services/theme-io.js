/* Theme files in the running app: the built-in themes' manifests (themes/<id>/theme.json), the export of the
   current look as a real foyer-theme/2 manifest, checking a chosen theme.json with the engine's own validator,
   plain-language explanations of its findings, and the CSS custom properties a theme's tokens set.
   The build (tools/build.mjs) inlines the manifests and the schema, so file:// needs no fetch. */
import { validateTheme } from '../../engine/validate.js';
import { sha256Hex } from '../../engine/canonical.js';
import { sha256js } from '../core/sha256.js';
import { VERSION } from '../core/version.js';

export const BUILTIN_IDS = ['premiere', 'arena', 'mirage', 'diwan'];
/* Presets this version can draw. almanac and atelier are in the schema already; grid needs custom layouts. */
export const DRAWABLE = new Set(BUILTIN_IDS);
export const BUILTIN = {};
let SCHEMA = null;
export const schemaLoaded = () => !!SCHEMA;
/* Tests and tools hand the data over directly */
export function useThemeData({ themes = {}, schema = null } = {}) { Object.assign(BUILTIN, themes); if (schema) SCHEMA = schema; }

/* global __FOYER_THEMES__, __FOYER_SCHEMA__: replaced by the build with the JSON files */
export async function loadBuiltins(base = '') {
  const inl = typeof __FOYER_THEMES__ !== 'undefined' ? __FOYER_THEMES__ : null;
  const sch = typeof __FOYER_SCHEMA__ !== 'undefined' ? __FOYER_SCHEMA__ : null;
  if (inl) Object.assign(BUILTIN, inl);
  if (sch) SCHEMA = sch;
  const get = p => fetch(base + p, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
  const missing = BUILTIN_IDS.filter(id => !BUILTIN[id]);
  const [schema, ...ms] = await Promise.all([SCHEMA ? null : get('schema/foyer-theme-2.schema.json'), ...missing.map(id => get(`themes/${id}/theme.json`))]);
  if (schema) SCHEMA = schema;
  missing.forEach((id, i) => { if (ms[i]?.tokens) BUILTIN[id] = ms[i]; });
  return { themes: Object.keys(BUILTIN), schema: !!SCHEMA };
}

/* WebCrypto needs a secure context; anything else uses the plain-JS hash */
const sha256 = async bytes => (globalThis.crypto?.subtle && globalThis.isSecureContext !== false ? sha256Hex(bytes) : sha256js(bytes));

/* Check a theme file: text as chosen, so the raw-text rules run too. Resolves to the engine's report. */
export async function checkTheme(raw, { channel = 'public' } = {}) {
  let manifest;
  try { manifest = JSON.parse(raw); } catch (e) { return { ok: false, errors: [{ code: 'json.parse', path: '/', message: e.message }], warnings: [], info: {}, manifest: null }; }
  if (!SCHEMA) return { ok: false, errors: [{ code: 'host.no-schema', path: '/', message: 'the theme schema could not be loaded' }], warnings: [], info: {}, manifest };
  const r = await validateTheme(SCHEMA, manifest, { raw, channel, hostVersion: VERSION, sha256 });
  return { ...r, manifest };
}

/* The current look as a foyer-theme/2 manifest: the built-in theme's own tokens, with the owner's glass and motion.
   ids starting with foyer. are reserved, so an export is the owner's own theme over the same preset. */
export function exportManifest(themeId, { material, motion } = {}, base = BUILTIN[themeId]) {
  if (!base) return null;
  const tokens = JSON.parse(JSON.stringify(base.tokens));
  tokens.glass = { ...(tokens.glass || {}), material: material || tokens.glass?.material || 'baked' };
  tokens.motion = { ...(tokens.motion || {}), profile: motion || tokens.motion?.profile || 'full' };
  const m = {
    $schema: 'https://github.com/MahmoudSamirEbeid/Foyer/schema/foyer-theme-2.schema.json',
    format: 'foyer-theme/2', id: `home.my-${themeId}`, version: '1.0.0', engine: '^0.3',
    name: { en: `My ${base.name.en}`, ar: `${base.name.ar} الخاص بي` },
    description: { en: `${base.name.en} with my glass and motion settings, exported from Foyer.`, ar: `${base.name.ar} بإعدادات الزجاج والحركة الخاصة بي، مُصدَّر من Foyer.` },
    author: { name: 'Foyer user' }, license: 'CC-BY-4.0', preset: base.preset, tokens
  };
  for (const k of ['background', 'ambient']) if (base[k]) m[k] = JSON.parse(JSON.stringify(base[k]));
  return m;
}

/* Can this version show it? Only built-in presets are drawable; grid and the newer presets say why not. */
export function applicability(m) {
  if (!m || !m.preset) return { ok: false, why: 'unknown' };
  if (m.preset === 'grid') return { ok: false, why: 'grid' };
  if (!DRAWABLE.has(m.preset)) return { ok: false, why: 'preset', preset: m.preset };
  return { ok: true };
}

/* Does the manifest reference package files (fonts, images) that the browser preview cannot load? */
export const usesPackageFiles = m => !!(m?.assets?.length || m?.fonts?.length || ['display', 'body', 'arabic'].some(k => String(m?.tokens?.type?.[k] || '').startsWith('asset:')));

/* The part of a checked manifest Foyer keeps to apply it (data only, re-checked fields) */
export const keepable = m => ({ id: m.id, version: m.version, name: { en: m.name.en, ar: m.name.ar }, preset: m.preset, tokens: JSON.parse(JSON.stringify(m.tokens)) });

/* ---------- tokens to CSS custom properties ---------- */
const BUNDLED = { 'Readex Pro': 1, 'Bodoni Moda': 1, 'Amiri': 1, 'Saira': 1, 'Aref Ruqaa': 1, 'Alexandria': 1 };
const fam = f => f === 'system' ? 'system-ui' : BUNDLED[f] ? `'${f}'` : null;
export const VAR_NAMES = ['--ink', '--dim', '--acc', '--bg', '--surface', '--gold', '--sand', '--night', '--f-disp', '--f-ui', '--r-card', '--tscale'];

/* full = false: colours only (built-in themes, whose type and shapes stay in their CSS).
   full = true: an imported theme's tokens over its preset, fonts only from the bundled set. */
export function tokenVars(tokens, preset, full = false) {
  const c = tokens?.color || {}, v = {};
  if (c.ink) v['--ink'] = c.ink;
  if (c.inkDim) v['--dim'] = c.inkDim;
  if (c.accent) v['--acc'] = c.accent;
  if (c.background) v['--bg'] = c.background;
  if (c.surface) v['--surface'] = c.surface;
  if (!full) return v;
  if (preset === 'diwan') { if (c.accent) v['--gold'] = c.accent; if (c.ink) v['--sand'] = c.ink; if (c.background) v['--night'] = c.background; }
  const ty = tokens.type || {}, ar = fam(ty.arabic);
  const d = fam(ty.display), b = fam(ty.body);
  if (d) v['--f-disp'] = [d, ar, 'serif'].filter(Boolean).join(', ');
  if (b) v['--f-ui'] = [b, ar, 'sans-serif'].filter(Boolean).join(', ');
  if (Number.isInteger(tokens.radius?.card)) v['--r-card'] = tokens.radius.card + 'px';
  if (typeof ty.scale === 'number') v['--tscale'] = String(ty.scale);
  return v;
}
/* Fonts the manifest names that this build does not bundle */
export const missingFonts = tokens => ['display', 'body', 'arabic'].map(k => tokens?.type?.[k]).filter(f => f && f !== 'system' && !String(f).startsWith('asset:') && !BUNDLED[f]);

/* ---------- plain-language findings, [English, Arabic] ---------- */
const fieldName = p => {
  const seg = String(p || '').split('/').filter(Boolean);
  const last = seg[seg.length - 1] || '';
  const map = { ink: ['text colour', 'لون النص'], inkDim: ['secondary text colour', 'لون النص الثانوي'], accent: ['accent colour', 'لون التمييز'], background: ['background colour', 'لون الخلفية'], surface: ['surface colour', 'لون الأسطح'], focus: ['focus colour', 'لون التركيز'],
    id: ['id', 'المعرّف'], version: ['version', 'الإصدار'], engine: ['Foyer version range', 'نطاق إصدارات Foyer'], preset: ['layout preset', 'التخطيط الأساسي'], license: ['licence', 'الترخيص'], en: ['English text', 'النص الإنجليزي'], ar: ['Arabic text', 'النص العربي'] };
  return map[last] || [seg.join(' › ') || 'the file', seg.join(' › ') || 'الملف'];
};
export function explain(issue) {
  const { code = '', path = '', message = '' } = issue || {};
  const f = fieldName(path), num = (message.match(/(\d+(?:\.\d+)?):1/) || [])[1];
  const q = s => `“${s}”`;
  switch (code) {
    case 'json.parse': return ['This file is not valid JSON, so it cannot be a theme.', 'هذا الملف ليس JSON صالحًا، فلا يمكن أن يكون مظهرًا.'];
    case 'host.no-schema': return ['Foyer could not load its theme schema, so it cannot check this file.', 'تعذّر على Foyer تحميل مخطط المظاهر، فلا يمكنه فحص هذا الملف.'];
    case 'schema.required': { const k = (message.match(/"([^"]+)"/) || [])[1] || ''; return [`A required part is missing: ${q(k)}${path && path !== '/' ? ` in ${path}` : ''}.`, `جزء مطلوب غير موجود: ${q(k)}${path && path !== '/' ? ` في ${path}` : ''}.`]; }
    case 'schema.unevaluatedProperties': { const k = path.split('/').pop(); return [`${q(k)} is not something a Foyer theme can contain.`, `${q(k)} ليس مما يمكن أن يحتويه مظهر Foyer.`]; }
    case 'schema.pattern': return path.includes('/color/') ? [`The ${f[0]} must be a hex colour such as #f6f1e7.`, `يجب أن يكون ${f[1]} لونًا سداسيًا مثل ‎#f6f1e7.`] : [`The ${f[0]} (${path}) is not in the expected form.`, `${f[1]} (${path}) ليس بالصيغة المتوقعة.`];
    case 'schema.enum': case 'schema.const': return [`The ${f[0]} has a value Foyer does not know (${path}).`, `${f[1]} يحمل قيمة لا يعرفها Foyer (${path}).`];
    case 'schema.type': return [`The ${f[0]} has the wrong kind of value (${path}).`, `${f[1]} يحمل نوعًا خاطئًا من القيم (${path}).`];
    case 'schema.minimum': case 'schema.maximum': case 'schema.minLength': case 'schema.maxLength': case 'schema.minItems': case 'schema.maxItems':
      return [`The ${f[0]} is outside the allowed range (${path}).`, `${f[1]} خارج النطاق المسموح (${path}).`];
    case 'schema.anyOf': return [`The ${f[0]} must be one of Foyer's fonts or a font in the package (${path}).`, `يجب أن يكون ${f[1]} أحد خطوط Foyer أو خطًا داخل الحزمة (${path}).`];
    case 'text.forbidden': return ['The file contains text that looks like code. Themes are data only and cannot run code.', 'يحتوي الملف على نص يشبه الشيفرة. المظاهر بيانات فقط ولا يمكنها تشغيل شيفرة.'];
    case 'package.manifest-too-large': return ['theme.json is larger than 64 KB.', 'حجم theme.json أكبر من ٦٤ كيلوبايت.'];
    case 'id.reserved': return ['Theme ids starting with “foyer.” belong to the built-in themes.', 'المعرّفات التي تبدأ بـ “foyer.” محجوزة للمظاهر المدمجة.'];
    case 'engine.incompatible': return [`It was written for another version of Foyer (${message.replace(/^written for /, '')}).`, `كُتب لإصدار آخر من Foyer (${message.replace(/^written for /, '')}).`];
    case 'text.bidi-control': return ['Some text contains hidden direction-override characters that can disguise what it says.', 'يحتوي بعض النص على محارف خفية لعكس الاتجاه قد تخفي ما يقوله.'];
    case 'text.url': return ['Names and descriptions cannot contain web addresses.', 'لا يمكن أن تحتوي الأسماء والأوصاف على عناوين ويب.'];
    case 'text.no-arabic': return ['The Arabic name has no Arabic letters.', 'الاسم العربي لا يحتوي على حروف عربية.'];
    case 'license.restricted': return ['Its licence does not allow sharing it publicly.', 'ترخيصه لا يسمح بمشاركته علنًا.'];
    case 'license.private-only': return ['Its licence allows private use only; never publish it.', 'ترخيصه للاستخدام الخاص فقط؛ لا تنشره أبدًا.'];
    case 'asset.missing-ref': return ['It refers to an image or font that is not in the package.', 'يشير إلى صورة أو خط غير موجود في الحزمة.'];
    case 'asset.unused': return ['The package lists a file it never uses.', 'تذكر الحزمة ملفًا لا تستخدمه.'];
    case 'contrast.ink': return [`Text would be hard to read: contrast ${num}:1, at least 4.5:1 is needed.`, `سيصعب قراءة النص: التباين ${num}:1 والمطلوب ٤٫٥:١ على الأقل.`];
    case 'contrast.ink-dim': return issue.severity === 'warning' || /keep it to large text/.test(message) ? [`Secondary text contrast is ${num}:1; fine for large text only.`, `تباين النص الثانوي ${num}:1؛ مناسب للنص الكبير فقط.`] : [`Secondary text would be hard to read: contrast ${num}:1, at least 3:1 is needed.`, `سيصعب قراءة النص الثانوي: التباين ${num}:1 والمطلوب ٣:١ على الأقل.`];
    case 'contrast.focus': return [`The focus colour would be hard to see from the sofa: ${num}:1, at least 3:1 is needed.`, `سيصعب رؤية لون التركيز من الأريكة: ${num}:1 والمطلوب ٣:١ على الأقل.`];
    case 'cost.live-glass': return ['It asks for live blur, the costliest effect on a TV. Foyer uses it only if you turn it on.', 'يطلب التمويه الحي، أغلى مؤثر على التلفاز. لا يستخدمه Foyer إلا إذا شغّلته.'];
    case 'motion.large-scale': return ['Its focus zoom is large and may cover neighbouring items.', 'تكبير التركيز فيه كبير وقد يغطي العناصر المجاورة.'];
    case 'cost.over-budget': return ['Its pictures would need more memory than Foyer allows (theoretical estimate).', 'تحتاج صوره ذاكرة أكثر مما يسمح به Foyer (تقدير نظري).'];
    case 'cost.over-declared': return ['Its pictures need more memory than the author declared.', 'تحتاج صوره ذاكرة أكثر مما صرّح به المؤلف.'];
    case 'cost.oversized-image': return ['An image is larger than the screen; it only costs memory.', 'إحدى الصور أكبر من الشاشة؛ وهذا يكلف ذاكرة فقط.'];
    case 'layout.missing': return ['A grid theme needs a layout.', 'يحتاج المظهر الشبكي إلى تخطيط.'];
    case 'layout.not-grid': return ['Only grid themes may bring their own layout.', 'المظاهر الشبكية وحدها يمكنها أن تحمل تخطيطها الخاص.'];
    case 'layout.unreachable': return ['Part of its layout cannot be reached with the arrow keys.', 'جزء من تخطيطه لا يمكن الوصول إليه بالأسهم.'];
    case 'layout.no-apps': return ['Its layout has no place for your apps.', 'لا مكان لتطبيقاتك في تخطيطه.'];
    case 'layout.overlap': case 'layout.out-of-grid': case 'layout.empty-area': return ['Its layout has areas that overlap or leave the screen.', 'في تخطيطه مناطق متداخلة أو خارج الشاشة.'];
    case 'background.no-images': case 'ambient.no-images': return ['It asks for its own pictures but lists none.', 'يطلب صوره الخاصة لكنه لا يذكر أيًا منها.'];
    default: return [`${message || code} (${code})`, `مشكلة تقنية: ${code}`];
  }
}

/* An example theme for the import screen: Diwan's layout in a cool night palette. Valid foyer-theme/2. */
export const EXAMPLE_THEME = {
  format: 'foyer-theme/2', id: 'org.example.nile-night', version: '1.0.0', engine: '^0.3',
  name: { en: 'Nile Night', ar: 'ليل النيل' },
  description: { en: 'An example: the Diwan layout in a cool, silver-blue night palette.', ar: 'مثال: تخطيط الديوان بألوان ليلية فضية زرقاء هادئة.' },
  author: { name: 'Foyer examples' }, license: 'CC0-1.0', preset: 'diwan',
  tokens: { color: { background: '#0a1424', ink: '#eef2f8', inkDim: '#eef2f8b0', accent: '#9cc3ff' }, radius: { card: 6, pill: 999 }, type: { display: 'Amiri', body: 'Readex Pro', arabic: 'Amiri', scale: 1 }, glass: { material: 'solid', veil: 0.5, rim: false }, motion: { profile: 'gentle', focusScale: 1, durationMs: 240 }, focus: { style: 'underline' } }
};
