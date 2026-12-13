/* Focus engine: geometric 5-way navigation with row memory.
   The choice itself is pure geometry (./geometry.js); this adapts it to the DOM: rects, scrolling, row memory, theme defaults. */
import { tv, $, $$ } from './dom.js';
import { pickIndex } from './geometry.js';
import { S, V } from './state.js';
import { ar } from './i18n.js';
import { queueHero } from '../app.js';
import { realLayer } from '../ui/reality.js';
import { THEMES } from '../themes/registry.js';
import { focusCinema } from '../screens/cinema.js';
import { focusGameCenter } from '../screens/game-center.js';
import { focusToday } from '../screens/today.js';
import { showPage } from '../overlays/settings.js';

export { pickIndex };

/* Element rect in unscaled TV pixels */
export function rTV(el) { const r = el.getBoundingClientRect(), T = tv.getBoundingClientRect(), s = V.scale; return { l: (r.left - T.left) / s, t: (r.top - T.top) / s, r: (r.right - T.left) / s, b: (r.bottom - T.top) / s, cx: ((r.left + r.right) / 2 - T.left) / s, cy: ((r.top + r.bottom) / 2 - T.top) / s }; }
/* The layer that owns focus: a modal, else an overlay, else the screen (null) */
export function scope() { return V.modal ? $('#md') : V.overlay ? $('#ov') : null; }
export function cands() { if (V.moving) { const m = document.getElementById('ap-' + V.moving.id); return m ? [m] : []; } const sc = scope(); return sc ? $$('[data-f]', sc) : [...$$('[data-f]', $('#top')), ...$$('[data-f]', $('#scr')), ...(V.trial ? $$('#trialbar [data-f]') : [])]; }

export function pick(dir) {
  const cur = V.focus, els = cands();
  const i = pickIndex(els.map(e => e === cur ? null : rTV(e)), rTV(cur), dir);
  let best = i < 0 ? null : els[i];
  /* entering another row vertically lands on its current item, else where you last were in it */
  if (best && (dir === 'up' || dir === 'down')) {
    const row = best.closest('[data-row]'), crow = cur.closest('[data-row]');
    if (row && row !== crow && !row.hasAttribute('data-vs')) {
      const box = row.querySelector('.track') || row, mem = V.rowMem[row.dataset.row];
      const m = box.querySelector(':scope > .cur[data-f]') || (mem != null ? box.children[mem] : null);
      if (m && m.hasAttribute('data-f')) best = m;
    }
  }
  /* containers marked data-entry="cur" (the Settings rail) are entered on their current item, from any side */
  const ent = best?.closest('[data-entry]');
  if (ent && !ent.contains(cur)) { const c = ent.querySelector('[data-f].cur'); if (c) best = c; }
  return best;
}
export function nudge(dir) { const el = V.focus; if (!el || S.motion !== 'full') return; const d = { left: [-10, 0], right: [10, 0], up: [0, -10], down: [0, 10] }[dir]; el.animate?.([{ translate: '0 0' }, { translate: `${d[0]}px ${d[1]}px` }, { translate: '0 0' }], { duration: 220, easing: 'ease-out', composite: 'add' }); }

/* o.pointer: moved by the pointer (no scrolling); o.keep: do not change the selection behind the focus */
export function setFocus(el, o = {}) {
  if (!el) return; const p = V.focus;
  if (p && p !== el) { p.classList.remove('on'); p.closest('[data-row]')?.classList.remove('hot'); }
  el.classList.add('on'); V.focus = el;
  const row = el.closest('[data-row]');
  if (row) { row.classList.add('hot'); const tr = row.querySelector('.track') || row, i = [...tr.children].indexOf(el); if (i >= 0) V.rowMem[row.dataset.row] = i; }
  try { el.focus({ preventScroll: true }); } catch (e) {}
  const sc = $('#scr .screen'); if (sc && !scope()) { sc.classList.toggle('deep', !!el.closest('.ar-cards,.ar-media')); sc.classList.toggle('deeper', !!el.closest('.ar-media')); sc.classList.toggle('intop', !!el.closest('.top')); }
  if (!o.pointer) { ensH(el); ensV(el); }
  if (el.dataset.onf && !o.keep) onFocus(el.dataset.onf);
  if (el.closest('.dock')) puck();
  if (el.closest('.ar-tiles')) { $$('.ar-tiles .tile.cur').forEach(x => x !== el && x.classList.remove('cur')); el.classList.add('cur'); }
  realLayer();
}
/* Scroll a horizontal track so the element stays 96px inside the safe area (tiles need room to grow) */
function ensH(el) {
  const tr = el.parentElement; if (!tr || !tr.classList.contains('track') || tr.closest('.top,.opt,.acts,.cc-g,.settings,.s-today')) return;
  const r = rTV(el), cur = new DOMMatrix(getComputedStyle(tr).transform).m41 || 0, extra = el.classList.contains('tile') ? 80 : 0;
  let x = +(tr.dataset.x || 0); const l = r.l - cur + x, rr = r.r - cur + x + (ar() ? 0 : extra), ll = l - (ar() ? extra : 0), lo = 96, hi = 1920 - 96;
  if (rr > hi) x -= rr - hi; else if (ll < lo) x += lo - ll;
  if ((ar() ? -x : x) > 0) x = 0;
  if (x !== +(tr.dataset.x || 0)) { tr.dataset.x = x; tr.style.transform = `translateX(${x}px)`; }
}
/* Vertical scrollers: data-snap puts the focused row's heading at a fixed line; otherwise keep the element in view */
function ensV(el) {
  const sc = el.closest('[data-vs]'); if (!sc) return;
  if (sc.dataset.snap) {
    const row = el.closest('.row'); if (!row) return;
    const head = row.previousElementSibling?.classList.contains('rowh') ? row.previousElementSibling : row;
    const y = Math.min(0, +sc.dataset.snap - head.offsetTop);
    sc.dataset.y = y; sc.style.transform = `translateY(${y}px)`;
    let past = true; for (const c of sc.children) { if (c === head) past = false; c.classList.toggle('gone', past); }
    return;
  }
  const mg = sc.dataset.m != null ? +sc.dataset.m : null, vp = rTV(sc.parentElement), top = vp.t + (+sc.dataset.top || 0) + (mg ?? 24), bot = vp.b - (mg ?? 40), r = rTV(el), cur = new DOMMatrix(getComputedStyle(sc).transform).m42 || 0;
  let y = +(sc.dataset.y || 0); const t0 = r.t - cur + y, b0 = r.b - cur + y;
  if (b0 > bot) y -= b0 - bot; else if (t0 < top) y += top - t0;
  y = Math.min(0, y); sc.dataset.y = y; sc.style.transform = `translateY(${y}px)`;
}
/* data-onf="kind:key": focusing an item changes what the hero and background show */
function onFocus(s) {
  const [k, v] = s.split(':');
  if (k === 'feat' && (V.feat !== v || V.app || V.pgame)) { V.feat = v; V.app = null; V.pgame = null; queueHero(); }
  else if (k === 'app' && V.app !== v) { V.app = v; V.pgame = null; queueHero(); }
  else if (k === 'game' && (V.game !== v || V.app)) { V.game = v; V.app = null; queueHero(); }
  else if (k === 'title' && V.title !== v) { V.title = v; queueHero(); }
  else if (k === 'pgame' && V.pgame !== v) { V.pgame = v; V.app = null; queueHero(); }
  else if (k === 'page') showPage(v);
}
export function focusDefault() {
  let el = null;
  if (V.modal) el = $('#md [data-first]') || $('#md .btn.pri') || $('#md [data-f]');
  else if (V.trial && Date.now() < V.trialFocus && !V.overlay && $('#tb-back')) el = $('#tb-back');  /* a reflexive OK must be the safe choice */
  else if (V.overlay) el = V.overlay === 'cc' ? $('#cc-vol') : V.overlay === 'settings' ? ($(`#sp-${V.page}`) || $('#ov [data-f]')) : ($('#ov .th-c.cur') || $('#ov [data-f]'));
  else if (V.screen === 'watch') el = focusCinema();
  else if (V.screen === 'play') el = focusGameCenter();
  else if (V.screen === 'today') el = focusToday();
  else el = THEMES[S.theme].homeFocus();
  setFocus(el || $('#tab-home'), { silent: 1, keep: 1 });
}
/* Mirage's dock: the light under the focused app */
export function puck() { const p = $('.dock .puck'), f = V.focus; if (!p || !f || !f.closest('.dock')) return; const d = rTV(f.closest('.dock')), r = rTV(f); p.style.transform = `translateX(${(r.cx - d.l - 70).toFixed(1)}px)`; }
