/* Settings backup: export to a small JSON file and check a file before importing it. Pure.
   The check never trusts the file: unknown keys and bad values are listed and ignored, and nothing changes
   until the owner has seen what will. Imported theme packages are not part of a backup. */
export const SETTINGS_FORMAT = 'foyer-settings/1';
export const MAX_BYTES = 64 * 1024;

const KEYS = ['theme', 'lang', 'digits', 'material', 'motion', 'dist', 'real', 'sounds', 'loc', 'apps', 'perfAuto'];

export function exportSettings(S, { version, now = new Date() } = {}) {
  return {
    format: SETTINGS_FORMAT, app: 'Foyer', version, exported: now.toISOString(),
    settings: { theme: S.theme, lang: S.lang, digits: S.digits, material: S.material, motion: S.motion, dist: S.dist, real: !!S.real, sounds: !!S.sounds, loc: S.loc,
      apps: { order: [...(S.apps?.order || [])], hidden: [...(S.apps?.hidden || [])], names: { ...(S.apps?.names || {}) }, console: S.apps?.console ?? null },
      perfAuto: S.perf?.auto !== false }
  };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ctx: { themes: [ids], cities: [ids], apps: [ids], inputs: [ids], presets: [ids] }
   Returns { ok, errors: [{ code, detail }], ignored: [{ key, code, detail }], changes: [{ key, from, to }], next }.
   next holds only the accepted values; apply it with Object.assign (apps replaces S.apps). */
export function checkSettings(text, cur, ctx) {
  const errors = [], ignored = [], changes = [], next = {};
  const fail = (code, detail = '') => ({ ok: false, errors: [...errors, { code, detail }], ignored, changes, next: {} });
  if (typeof text !== 'string') return fail('not-text');
  if (new TextEncoder().encode(text).length > MAX_BYTES) return fail('too-large', String(MAX_BYTES));
  let doc; try { doc = JSON.parse(text); } catch (e) { return fail('not-json'); }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return fail('not-object');
  if (doc.format !== SETTINGS_FORMAT) return fail('wrong-format', String(doc.format ?? ''));
  const s = doc.settings;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return fail('no-settings');

  const one = (key, ok) => { if (!(key in s)) return; const v = s[key]; if (!ok(v)) { ignored.push({ key, code: 'bad-value', detail: JSON.stringify(v)?.slice(0, 40) ?? '' }); return; } next[key] = v; };
  one('theme', v => ctx.themes.includes(v));
  one('lang', v => v === 'en' || v === 'ar');
  one('digits', v => v === 'arab' || v === 'latn');
  one('material', v => ['baked', 'live', 'solid'].includes(v));
  one('motion', v => ['full', 'gentle', 'off'].includes(v));
  one('dist', v => [2, 2.5, 3].includes(v));
  one('real', v => typeof v === 'boolean');
  one('sounds', v => typeof v === 'boolean');
  one('loc', v => ctx.cities.includes(v));
  one('perfAuto', v => typeof v === 'boolean');
  for (const k of Object.keys(s)) if (!KEYS.includes(k)) ignored.push({ key: k, code: 'unknown-key', detail: '' });

  if ('apps' in s) {
    const a = s.apps;
    if (!a || typeof a !== 'object' || Array.isArray(a)) ignored.push({ key: 'apps', code: 'bad-value', detail: '' });
    else {
      const known = new Set(ctx.apps), ids = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
      const order = ids(a.order).filter(x => known.has(x)), hidden = ids(a.hidden).filter(x => known.has(x));
      const dropped = [...ids(a.order), ...ids(a.hidden)].filter(x => !known.has(x));
      if (dropped.length) ignored.push({ key: 'apps', code: 'unknown-apps', detail: [...new Set(dropped)].slice(0, 6).join(', ') });
      const names = {};
      for (const [id, p] of Object.entries(a.names && typeof a.names === 'object' && !Array.isArray(a.names) ? a.names : {})) {
        if (ctx.inputs.includes(id) && ctx.presets.includes(p)) names[id] = p; else ignored.push({ key: 'apps.names', code: 'bad-value', detail: `${id}: ${String(p).slice(0, 20)}` });
      }
      let console = a.console ?? null;
      if (console !== null && !ctx.inputs.includes(console)) { ignored.push({ key: 'apps.console', code: 'bad-value', detail: String(console).slice(0, 20) }); console = cur.apps?.console ?? null; }
      next.apps = { order: [...new Set(order)], hidden: [...new Set(hidden)], names, console };
    }
  }

  for (const k of Object.keys(next)) {
    const from = k === 'perfAuto' ? cur.perf?.auto !== false : cur[k];
    if (k === 'apps') {
      const c = cur.apps || {};
      if (!same(next.apps.order, c.order || [])) changes.push({ key: 'apps.order', from: null, to: null });
      if (!same([...next.apps.hidden].sort(), [...(c.hidden || [])].sort())) changes.push({ key: 'apps.hidden', from: (c.hidden || []).length, to: next.apps.hidden.length });
      if (!same(next.apps.names, c.names || {})) changes.push({ key: 'apps.names', from: null, to: next.apps.names });
      if ((next.apps.console ?? null) !== (c.console ?? null)) changes.push({ key: 'apps.console', from: c.console ?? null, to: next.apps.console });
    } else if (!same(from, next[k])) changes.push({ key: k, from, to: next[k] });
  }
  return { ok: true, errors, ignored, changes, next };
}
