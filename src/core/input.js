/* Input: keyboard, LG remote key codes, and the Magic Remote pointer (hover focuses, click selects, wheel scrolls).
   Arrow presses pass a key queue (at most two focus moves per frame); Back pressed five times within two
   seconds restores Premiere from anywhere. */
import { tv } from './dom.js';
import { S, V, save } from './state.js';
import { ar } from './i18n.js';
import { pick, nudge, setFocus, focusDefault, cands } from './focus.js';
import { keyGate } from './keygate.js';
import { sound } from './sound.js';
import { realLayer } from '../ui/reality.js';
import { slide } from '../overlays/control-center.js';
import { enterAmb, stepAmb, exitAmb } from '../overlays/ambient.js';
import { moveStep, moveEnd } from '../overlays/settings.js';
import { act, activate, back, home, goScreen, openOv, render, applySettings, tvMode, picOff, escapeToPremiere } from '../app.js';

/* Arrow keys move focus; the volume slider and the gallery take left/right themselves (mirrored in Arabic) */
export function move(dir) {
  if (!V.focus || !V.focus.isConnected) return focusDefault();
  if (V.moving) { if (dir === 'up' || dir === 'down') { if (moveStep(dir === 'down' ? 1 : -1)) sound('tick'); else { nudge(dir); sound('bump'); } } return; }
  if (V.focus.dataset.slider && (dir === 'left' || dir === 'right')) return slide((dir === 'right') !== ar() ? 1 : -1);
  if (V.modal === 'gal' && (dir === 'left' || dir === 'right')) return act((dir === 'right') !== ar() ? 'galn' : 'galp');
  const n = pick(dir);
  if (n) { setFocus(n); sound('tick'); } else { nudge(dir); sound('bump'); }
}

const ROOMS = ['watch', 'play', 'today'];
function room(r) { if (V.moving) moveEnd(false); goScreen(r); }

export function key(k) {
  V.last = Date.now();
  if (V.picOnly) return k === 'tvmode' ? tvMode() : picOff();   /* any key brings Foyer back, and does nothing else */
  if (V.ambient) {
    if (k === 'left' || k === 'right') return stepAmb((k === 'right') !== ar() ? 1 : -1);
    if (k === 'tvmode') return tvMode();
    exitAmb(); return ROOMS.includes(k) ? goScreen(k) : undefined;
  }
  if (V.moving) { if (k === 'ok') return moveEnd(true); if (k === 'back') return moveEnd(false); if (['up', 'down', 'left', 'right'].includes(k)) return move(k); return; }
  if (['up', 'down', 'left', 'right'].includes(k)) return move(k);
  if (ROOMS.includes(k)) return room(k);
  ({ ok: activate, back, home, cc: () => openOv('cc'), studio: () => openOv('studio'), settings: () => openOv('settings'), ambient: enterAmb,
    real: () => { S.real = !S.real; save(); applySettings(); realLayer(); if (V.overlay) render(V.focus?.id); },
    lang: () => { S.lang = ar() ? 'en' : 'ar'; save(); render(V.focus?.id); }, tvmode: tvMode })[k]?.();
}
/* Wheel: along a row when the focus is in one, otherwise up and down */
function wheel(d) { const el = V.focus; if (!el) return focusDefault(); if (el.dataset.slider) return slide(-d); const inRow = el.parentElement?.classList.contains('track') && !el.closest('.top'); move(inRow ? ((d > 0) !== ar() ? 'right' : 'left') : (d > 0 ? 'down' : 'up')); }

/* 1-4 in the preview are the four colour keys */
export const KM = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', h: 'home', c: 'cc', s: 'studio', g: 'settings', a: 'ambient', i: 'real', l: 'lang', t: 'tvmode', 1: 'watch', 2: 'play', 3: 'today', 4: 'ambient' };
/* LG remote: Back, and the red, green, yellow and blue buttons: Watch, Play, Today, Ambient */
export const CODES = { 461: 'back', 403: 'watch', 404: 'play', 405: 'today', 406: 'ambient' };

/* Key queue: arrow presses beyond two per animation frame are dropped, so a held key never runs away */
const gate = keyGate(2, 50); let framePending = false;
function gated() {
  const ok = gate.allow(performance.now());
  if (!framePending) { framePending = true; requestAnimationFrame(() => { framePending = false; gate.frame(); }); }
  return ok;
}
/* Five separate Back presses within two seconds (a held key does not count) */
let backs = [];
function backBurst(now) { backs = backs.filter(x => now - x < 2000); backs.push(now); if (backs.length >= 5) { backs = []; return true; } return false; }

export function bindInput() {
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = KM[e.key] || KM[e.key?.toLowerCase?.()] || CODES[e.keyCode]; if (!k) return;
    if (e.target.closest?.('.studio-bar') && (k === 'ok')) return;
    e.preventDefault(); if (tv.classList.contains('pointer')) tv.classList.remove('pointer');
    const bg = document.getElementById('bg'); if (bg?.classList.contains('drift')) bg.classList.remove('drift');
    if (k === 'back' && !e.repeat && backBurst(performance.now())) return escapeToPremiere();
    if (['up', 'down', 'left', 'right'].includes(k) && !gated()) return;
    key(k);
  });
  /* preview page: the studio bar's buttons */
  document.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => key(b.dataset.k)));
  document.querySelectorAll('[data-theme-pick]').forEach(b => b.addEventListener('click', () => { if (V.trial) return; S.theme = b.dataset.themePick; S.useCustom = false; save(); V.app = null; V.screen = 'home'; V.ovStack = []; V.overlay = null; V.modal = null; document.getElementById('ov').innerHTML = ''; document.getElementById('ov').className = ''; document.getElementById('md').innerHTML = ''; render(); document.getElementById('stage').focus({ preventScroll: true }); }));
  tv.addEventListener('mousemove', () => { V.last = Date.now(); if (!tv.classList.contains('pointer')) tv.classList.add('pointer'); });
  tv.addEventListener('mouseover', e => { if (V.moving || V.picOnly || V.ambient) return; const el = e.target.closest('[data-f]'); if (!el || el === V.focus || !cands().includes(el)) return; setFocus(el, { pointer: true }); });
  tv.addEventListener('click', e => {
    if (V.picOnly) return picOff();
    if (V.ambient) return exitAmb();
    if (V.moving) { const t = e.target.closest('.ap-m'); if (t) moveEnd(true, t.id.slice(3)); return; }
    const el = e.target.closest('[data-f]'); if (el && cands().includes(el)) { setFocus(el, { pointer: true, silent: 1 }); activate(); }
  });
  let wT = 0; tv.addEventListener('wheel', e => { e.preventDefault(); const n = Date.now(); if (n - wT < 110) return; wT = n; V.last = n; if (V.picOnly) return picOff(); if (V.ambient) return exitAmb(); wheel(e.deltaY > 0 ? 1 : -1); }, { passive: false });
}
export { home };
