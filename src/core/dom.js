/* The 1920x1080 TV plane and small DOM helpers. Safe to import without a document (unit tests). */
const doc = globalThis.document;
export const tv = doc ? doc.getElementById('tv') : null;
export const wrap = doc ? doc.getElementById('wrap') : null;

export const $ = (s, r = tv) => r.querySelector(s);
export const $$ = (s, r = tv) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
