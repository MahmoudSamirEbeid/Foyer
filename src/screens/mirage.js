/* Mirage home: liquid glass over a photograph. Glances (next prayer, weather, spotlight) and a floating dock. */
import { $, esc } from '../core/dom.js';
import { V } from '../core/state.js';
import { L, t, T, ttl } from '../core/i18n.js';
import { clockHTML, inMins } from '../core/format.js';
import { photoKey } from '../core/background.js';
import { A, C, T_, APP, spot } from '../services/catalogue.js';
import { nextPrayer } from '../services/prayer.js';
import { wxHTML } from '../services/weather.js';
import { city, place } from '../services/location.js';
import { howText } from '../ui/inputs.js';
import { img, appIcon } from '../ui/artwork.js';
import { titleMeta } from '../ui/heroes.js';

function lumenSpot() {
  const a = V.app ? APP(V.app) : null, items = a ? spot(a) : [], x = items[0] || T_(V.feat);
  const head = a ? `<span class="kapp">${appIcon(a, 'kico')}${t('spotOn')} ${esc(L(a.n))}</span>` : `<span class="kapp">${t('featured')}</span>`;
  if (a && !items.length) return `<div class="gl-k">${head}</div><div class="gl-t">${esc(L(a.n))}</div><p class="gl-p">${a.kind === 'input' ? howText(a) : t('spotNothing')}</p>`;
  return `<div class="gl-k" data-cap="${a ? 'spot' : 'tmdb'}">${head}</div><div class="gl-row">${img(x.still, 'gl-img')}<div><div class="gl-t" dir="auto">${esc(ttl(x))}</div><div class="meta">${titleMeta(x)}</div></div></div>`;
}
/* A ring that fills over the six hours before the next prayer */
export function prayerGlance() {
  const p = nextPrayer(new Date(), L(T.prayers), place()), c = 2 * Math.PI * 30, frac = Math.max(.04, 1 - Math.min(1, p.mins / 360));
  return `<svg class="pring" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="5"/><circle cx="36" cy="36" r="30" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(c * frac).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 36 36)"/></svg>
    <div><div class="gl-k">${t('nextPrayer')}</div><div class="gl-t">${esc(p.name)} <b>${clockHTML(p.time, city().tz)}</b></div><div class="gl-s">${esc(inMins(p.mins))}</div></div>`;
}
export function homeMirage() {
  const dock = C.APPS.map(a => `<button class="dk" data-f id="d-${a.id}" data-onf="app:${a.id}" data-a="app:${a.id}" data-cap="${a.cap}">${appIcon(a)}<span class="cap">${esc(L(a.n))}</span></button>`).join('');
  const p = A.photos[photoKey()];
  return `<section class="screen s-home lu">
    <div class="glances">
      <div class="glance glass pr" data-cap="prayer">${prayerGlance()}</div>
      <div class="glance glass wx" data-wx="full" data-cap="weather">${wxHTML('full')}</div>
      <div class="glance glass sp" id="lspot">${lumenSpot()}</div>
    </div>
    <div class="dock glass" data-row="dock" data-cap="glass"><i class="puck" aria-hidden="true"></i><div class="track">${dock}</div></div>
    <div class="credit">${esc(p.title)} · ${esc(p.credit)} · ${esc(p.licence)}</div>
  </section>`;
}
export function swapMirage() { const s = $('#lspot'); if (s) s.innerHTML = lumenSpot(); }
export function focusMirage() { return $(`#d-${V.app || 'netflix'}`) || $('#scr .dk'); }
