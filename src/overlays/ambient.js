/* Ambient: full-screen artwork with the time, after two idle minutes on Home or on demand. Left/right step through. */
import { $, esc } from '../core/dom.js';
import { S, V } from '../core/state.js';
import { L, t, T, ttl } from '../core/i18n.js';
import { clockHTML, dateLong, hijri } from '../core/format.js';
import { glass } from '../core/glass.js';
import { daypart } from '../core/background.js';
import { A, C, T_, G_ } from '../services/catalogue.js';
import { nextPrayer } from '../services/prayer.js';
import { city, place } from '../services/location.js';
import { logo } from '../ui/artwork.js';
import { closeLayers } from '../app.js';

/* Premiere shows featured titles, Arena games, Diwan its own photographs, Mirage photos of this part of the day first */
function ambItems() {
  if (S.theme === 'premiere') return C.FEATURED.map(k => ({ kind: 't', x: T_(k) }));
  if (S.theme === 'arena') return C.GAMES.map(k => ({ kind: 'g', x: G_(k) }));
  if (S.theme === 'diwan') return ['felucca', 'luxor', 'cairodawn', 'zamalek', 'siwa', 'sinai', 'deltanight', 'cairospace'].filter(k => A.photos[k]).map(k => ({ kind: 'p', x: A.photos[k] }));
  const first = C.PHOTOS[daypart()], rest = Object.keys(A.photos).filter(k => !first.includes(k));
  return [...first, ...rest].map(k => ({ kind: 'p', x: A.photos[k] }));
}
function ambHTML() {
  const items = ambItems(), it = items[V.amb % items.length], x = it.x, d = new Date(), p = nextPrayer(new Date(), L(T.prayers), place());
  const src = it.kind === 'p' ? x.full : it.kind === 't' ? x.backdrop : x.hero;
  const cap = it.kind === 'p' ? `${esc(x.title)} · ${esc(x.credit)} · ${esc(x.licence)}` : it.kind === 't' ? `${esc(ttl(x))}${x.providersEG?.flatrate?.[0] ? ` · ${t('spotOn')} ${esc(x.providersEG.flatrate[0])}` : ''}` : esc(x.name);
  return `<div class="amb-l on" style="background-image:url('${src}')"></div><div class="amb-s"></div>
    <div class="amb-c ${S.theme === 'mirage' ? 'glass' : ''}"><div class="amb-clk">${clockHTML(d)}</div><div class="amb-d">${esc(dateLong(d))}<span>${esc(hijri(d))}</span></div><div class="amb-p">${esc(p.name)} ${clockHTML(p.time, city().tz)}</div></div>
    ${it.kind !== 'p' ? `<div class="amb-logo">${logo(x)}</div>` : ''}
    <div class="amb-cap">${cap}</div>`;
}
export function enterAmb() { if (V.trial) return; closeLayers(); V.ambient = true; const el = $('#amb'); el.innerHTML = ambHTML(); el.className = 'show'; requestAnimationFrame(glass); }
/* The old picture fades out over the new one */
export function stepAmb(dir) { V.amb = (V.amb + dir + 999) % ambItems().length; const el = $('#amb'); const old = $('.amb-l', el); el.innerHTML = ambHTML(); if (old && S.motion !== 'off') { old.classList.remove('on'); el.prepend(old); setTimeout(() => old.remove(), 1400); } requestAnimationFrame(glass); }
export function exitAmb() { V.ambient = false; const el = $('#amb'); el.classList.remove('show'); setTimeout(() => { if (!V.ambient) el.innerHTML = ''; }, 900); V.last = Date.now(); }
