// Pure checks used by the theme validator: colour contrast, image and font headers,
// version ranges and slot layouts. No I/O, no dependencies.

/* ---------- colour ---------- */

export function parseHex(hex) {
  const m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(hex);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: n >> 16 & 255, g: n >> 8 & 255, b: n & 255, a: m[2] ? parseInt(m[2], 16) / 255 : 1 };
}

export function over(fg, bg) {
  const mix = (f, b) => Math.round(f * fg.a + b * (1 - fg.a));
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a: 1 };
}

export function luminance({ r, g, b }) {
  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

// WCAG 2.2 contrast ratio. A translucent foreground is composited over the background first.
export function contrast(fgHex, bgHex) {
  const bg = parseHex(bgHex), fg0 = parseHex(fgHex);
  if (!bg || !fg0) return NaN;
  const fg = fg0.a < 1 ? over(fg0, bg) : fg0;
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

/* ---------- file headers ---------- */

const u16be = (b, i) => b[i] << 8 | b[i + 1];
const u32be = (b, i) => (b[i] << 24 >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const u24le = (b, i) => b[i] | b[i + 1] << 8 | b[i + 2] << 16;
const ascii = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));

// Reads the type and pixel size from the first bytes of a file, without decoding it.
// Anything that is not PNG, JPEG, WebP or WOFF2 returns null.
export function sniff(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length >= 24 && u32be(b, 0) === 0x89504e47 && u32be(b, 4) === 0x0d0a1a0a && ascii(b, 12, 4) === 'IHDR') {
    return { type: 'image/png', width: u32be(b, 16), height: u32be(b, 20) };
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      if (marker === 0xff) { i++; continue; }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const len = u16be(b, i + 2);
      const isSOF = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSOF) return { type: 'image/jpeg', width: u16be(b, i + 7), height: u16be(b, i + 5) };
      if (len < 2) break;
      i += 2 + len;
    }
    return { type: 'image/jpeg', width: 0, height: 0 };
  }
  if (b.length >= 30 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') {
    const chunk = ascii(b, 12, 4);
    if (chunk === 'VP8 ') return { type: 'image/webp', width: (b[26] | b[27] << 8) & 0x3fff, height: (b[28] | b[29] << 8) & 0x3fff };
    if (chunk === 'VP8L') {
      const bits = (b[21] | b[22] << 8 | b[23] << 16 | b[24] << 24) >>> 0;
      return { type: 'image/webp', width: (bits & 0x3fff) + 1, height: (bits >> 14 & 0x3fff) + 1 };
    }
    if (chunk === 'VP8X') return { type: 'image/webp', width: u24le(b, 24) + 1, height: u24le(b, 27) + 1 };
    return { type: 'image/webp', width: 0, height: 0 };
  }
  if (b.length >= 4 && ascii(b, 0, 4) === 'wOF2') return { type: 'font/woff2' };
  return null;
}

/* ---------- versions ---------- */

export function parseVersion(v) {
  const m = /^(\d+)\.(\d+)(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?$/.exec(v);
  return m ? { major: +m[1], minor: +m[2], patch: +(m[3] || 0), pre: m[4] || '' } : null;
}

export function compareVersions(a, b) {
  const x = typeof a === 'string' ? parseVersion(a) : a, y = typeof b === 'string' ? parseVersion(b) : b;
  for (const k of ['major', 'minor', 'patch']) if (x[k] !== y[k]) return x[k] < y[k] ? -1 : 1;
  if (x.pre === y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  return x.pre < y.pre ? -1 : 1;
}

// Supports "^0.3", "^1.2.3", ">=0.3", ">=0.3 <1". Pre-release tags of the host are ignored,
// so a 0.3.0-alpha build accepts packages written for ^0.3.
export function satisfies(version, range) {
  const v = parseVersion(version);
  if (!v) return false;
  const core = { ...v, pre: '' };
  const caret = /^\^(\d+\.\d+(?:\.\d+)?)$/.exec(range);
  if (caret) {
    const lo = parseVersion(caret[1]);
    const hi = lo.major > 0 ? { major: lo.major + 1, minor: 0, patch: 0, pre: '' }
      : { major: 0, minor: lo.minor + 1, patch: 0, pre: '' };
    return compareVersions(core, lo) >= 0 && compareVersions(core, hi) < 0;
  }
  const cmp = /^>=(\d+\.\d+(?:\.\d+)?)(?: <(\d+(?:\.\d+){0,2}))?$/.exec(range);
  if (cmp) {
    const lo = parseVersion(cmp[1]);
    const hiStr = cmp[2] && (cmp[2].split('.').length === 1 ? `${cmp[2]}.0.0` : cmp[2]);
    const hi = hiStr && parseVersion(hiStr);
    return compareVersions(core, lo) >= 0 && (!hi || compareVersions(core, hi) < 0);
  }
  return false;
}

/* ---------- layout ---------- */

export const FOCUSABLE = new Set(['hero', 'app-row', 'app-grid', 'dock', 'app-list', 'input-row', 'now-playing', 'headlines', 'calendar']);
export const APP_SLOTS = new Set(['app-row', 'app-grid', 'dock', 'app-list']);

// Chooses the slot a remote arrow would move to: the nearest slot whose centre lies
// beyond the current one in that direction, preferring slots that overlap on the cross axis.
export function nextSlot(rects, from, dir) {
  const a = rects[from];
  const cx = r => (r.c0 + r.c1) / 2, cy = r => (r.r0 + r.r1) / 2;
  let best = -1, bestScore = Infinity;
  rects.forEach((r, i) => {
    if (i === from) return;
    let main, cross, overlap;
    if (dir === 'right') { main = cx(r) - cx(a); cross = Math.abs(cy(r) - cy(a)); overlap = r.r0 < a.r1 && r.r1 > a.r0; }
    if (dir === 'left') { main = cx(a) - cx(r); cross = Math.abs(cy(r) - cy(a)); overlap = r.r0 < a.r1 && r.r1 > a.r0; }
    if (dir === 'down') { main = cy(r) - cy(a); cross = Math.abs(cx(r) - cx(a)); overlap = r.c0 < a.c1 && r.c1 > a.c0; }
    if (dir === 'up') { main = cy(a) - cy(r); cross = Math.abs(cx(r) - cx(a)); overlap = r.c0 < a.c1 && r.c1 > a.c0; }
    if (main <= 0) return;
    const score = main + cross * 2 + (overlap ? 0 : 1000);
    if (score < bestScore) { bestScore = score; best = i; }
  });
  return best;
}

// Returns problems with a slot grid: out of bounds, overlaps, no app slot, unreachable slots.
// Reachability is direction-symmetric, so the mirrored Arabic layout needs no second pass.
export function checkLayout(layout) {
  const problems = [];
  const slots = layout.slots.map((s, i) => ({ ...s, i, c0: s.colStart, c1: s.colEnd, r0: s.rowStart, r1: s.rowEnd }));
  for (const s of slots) {
    if (s.c1 <= s.c0 || s.r1 <= s.r0) problems.push({ code: 'layout.empty-area', slot: s.i, message: `slot ${s.i} (${s.component}) ends before it starts` });
    if (s.c1 > layout.columns + 1 || s.r1 > layout.rows + 1) problems.push({ code: 'layout.out-of-grid', slot: s.i, message: `slot ${s.i} (${s.component}) extends past the grid` });
  }
  for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) {
    const a = slots[i], b = slots[j];
    if (a.c0 < b.c1 && b.c0 < a.c1 && a.r0 < b.r1 && b.r0 < a.r1) problems.push({ code: 'layout.overlap', slot: j, message: `slots ${i} (${a.component}) and ${j} (${b.component}) overlap` });
  }
  if (!slots.some(s => APP_SLOTS.has(s.component))) problems.push({ code: 'layout.no-apps', message: 'the layout has no slot that lists apps' });

  const focusable = slots.filter(s => FOCUSABLE.has(s.component));
  if (focusable.length > 1) {
    const order = [...focusable].sort((a, b) => a.r0 - b.r0 || a.c0 - b.c0);
    const rects = order.map(s => ({ c0: s.c0, c1: s.c1, r0: s.r0, r1: s.r1 }));
    const seen = new Set([0]), queue = [0];
    while (queue.length) {
      const cur = queue.shift();
      for (const d of ['up', 'down', 'left', 'right']) {
        const n = nextSlot(rects, cur, d);
        if (n >= 0 && !seen.has(n)) { seen.add(n); queue.push(n); }
      }
    }
    order.forEach((s, k) => {
      if (!seen.has(k)) problems.push({ code: 'layout.unreachable', slot: s.i, message: `slot ${s.i} (${s.component}) cannot be reached with the arrow keys` });
    });
  }
  return problems;
}

/* ---------- text ---------- */

// Bidirectional embedding and override controls can make text display differently from
// what it contains. Arabic needs only the marks (U+200E, U+200F, U+061C), which stay allowed.
export const BIDI_CONTROLS = /[‪-‮⁦-⁩]/;
export const URL_SCHEME = /\b(?:javascript|data|vbscript|file|https?):/i;
export const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿ]/;
