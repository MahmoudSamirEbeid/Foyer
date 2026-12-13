/* Apps & Inputs: the owner's order, visibility and input names over the content pack's app list. Pure.
   prefs = { order: [id], hidden: [id], names: { id: presetKey }, console: id | null } */

/* Names an input can take. 'port' means the TV's own name for it ("HDMI 2"). short: the name used in sentences. */
export const PRESETS = [
  { id: 'port' },
  { id: 'ps5', n: ['PlayStation 5', 'بلايستيشن ٥'], short: ['PS5', 'PS5'], icon: 'psapp', console: true },
  { id: 'xbox', n: ['Xbox', 'إكس بوكس'], short: ['Xbox', 'Xbox'], console: true },
  { id: 'receiver', n: ['Receiver', 'جهاز الصوت'], short: ['receiver', 'جهاز الصوت'] },
  { id: 'stb', n: ['Set-top box', 'جهاز الاستقبال'], short: ['set-top box', 'جهاز الاستقبال'] },
  { id: 'pc', n: ['PC', 'الكمبيوتر'], short: ['PC', 'الكمبيوتر'], console: true }
];

/* The TV's own input name: an explicit port, else an "HDMI n" subtitle, else the id */
export const portOf = a => a.port || [a.sub].flat().find(s => /^HDMI\s*\d/i.test(s || '')) || a.id.toUpperCase();

/* Inputs the pack does not list, shown hidden in Apps & Inputs as examples of what the TV's input list would add */
export function exampleInputs(apps) {
  const ports = new Set(apps.filter(a => a.kind === 'input').map(portOf));
  return ['HDMI 2', 'HDMI 3'].filter(p => !ports.has(p)).map(p => ({ id: p.replace(/\s+/g, '').toLowerCase(), n: [p, p], sub: [p, p], port: p, kind: 'input', cap: 'inputlist', icon: null, example: true }));
}

/* What an input is called now: its preset name, or its port */
export function named(a, prefs, icons = {}) {
  if (a.kind !== 'input') return a;
  const key = prefs.names?.[a.id]; if (!key) return a;
  const port = portOf(a), p = PRESETS.find(x => x.id === key); if (!p) return a;
  if (p.id === 'port') return { ...a, n: [port, port], sub: [port, port], icon: null, short: [port, port], preset: 'port' };
  return { ...a, n: p.n, short: p.short, sub: [port, port], icon: p.icon && icons[p.icon] ? p.icon : (a.icon && key === inferPreset(a) ? a.icon : null), preset: p.id };
}
/* The preset an input already matches by name (PlayStation 5 for the pack's PS5 entry) */
export function inferPreset(a) { const en = [a.n].flat()[0] || ''; return PRESETS.find(p => p.n && p.n[0].toLowerCase() === en.toLowerCase())?.id || null; }

/* Owner order first (unknown ids dropped), then anything new in pack order */
export function ordered(apps, order = []) {
  const by = new Map(apps.map(a => [a.id, a])), seen = new Set(), out = [];
  for (const id of order) if (by.has(id) && !seen.has(id)) { out.push(by.get(id)); seen.add(id); }
  for (const a of apps) if (!seen.has(a.id)) out.push(a);
  return out;
}

/* all: every app and input in the owner's order with names applied; visible: what Home shows */
export function arrange(apps, prefs = {}, icons = {}) {
  const all = ordered(apps, prefs.order).map(a => named(a, prefs, icons));
  const hidden = new Set(prefs.hidden || []);
  return { all, visible: all.filter(a => !hidden.has(a.id)) };
}

/* The input the Play room switches to: the owner's choice, else the first input that is a console (PS5 first) */
export function consoleOf(all, prefs = {}) {
  const inputs = all.filter(a => a.kind === 'input');
  return inputs.find(a => a.id === prefs.console) || inputs.find(a => !a.example) || inputs[0] || null;
}

/* Move one id up (-1) or down (+1) in the full order; returns a new order, unchanged at the ends */
export function moveId(order, id, d) {
  const o = [...order], i = o.indexOf(id), j = i + d;
  if (i < 0 || j < 0 || j >= o.length) return o;
  [o[i], o[j]] = [o[j], o[i]];
  return o;
}
/* Put id at the position of another (pointer drop) */
export function placeAt(order, id, at) {
  const o = order.filter(x => x !== id), j = o.indexOf(at), i = order.indexOf(id), k = order.indexOf(at);
  if (j < 0) return [...order];
  o.splice(i < k ? j + 1 : j, 0, id);
  return o;
}
