/* Diwan home: Arabic first. A framed, quiet room: the time, the Hijri date, the next prayer, apps as a written list. */
import { $, esc } from '../core/dom.js';
import { V } from '../core/state.js';
import { L, t, T, ttl } from '../core/i18n.js';
import { clockHTML, dateLong, hijri, inMins } from '../core/format.js';
import { bgDefault } from '../core/background.js';
import { A, C, APP, spot } from '../services/catalogue.js';
import { nextPrayer } from '../services/prayer.js';
import { city, place } from '../services/location.js';
import { howText } from '../ui/inputs.js';
import { img, appIcon } from '../ui/artwork.js';

const orn = `<svg class="orn" viewBox="0 0 60 60" aria-hidden="true"><path d="M2 30V2h28M10 2v8H2M30 2l-6 6M2 30l6-6" fill="none" stroke="currentColor" stroke-width="1"/><path d="M14 14l4-4 4 4-4 4z" fill="currentColor"/></svg>`;
function majlisSpot() {
  const a = V.app ? APP(V.app) : null; if (!a) return '';
  const items = spot(a);
  if (!items.length) return `<div class="mj-spot swap"><div class="mj-sk">${esc(L(a.n))}</div><p>${a.kind === 'input' ? howText(a) : t('spotNothing')}</p></div>`;
  return `<div class="mj-spot swap" data-cap="spot">${items.slice(0, 3).map(x => `<figure>${img(x.poster, 'mj-p')}<figcaption dir="auto">${esc(ttl(x))}</figcaption></figure>`).join('')}<div class="mj-sk">${t('spotOn')} ${esc(L(a.n))}</div></div>`;
}
/* All five prayers (sunrise is left out), the next one marked */
export function prayerStrip() {
  const names = L(T.prayers), p = nextPrayer(new Date(), names, place()), tz = city().tz;
  return p.all.map((d, i) => i === 1 ? '' : `<div class="pp${i === p.i ? ' nx' : ''}"><span>${esc(names[i])}</span><b>${clockHTML(d, tz)}</b>${i === p.i ? `<em>${esc(inMins(p.mins))}</em>` : ''}</div>`).join('');
}
export function homeDiwan() {
  const list = C.APPS.map(a => `<button class="mj-i" data-f id="m-${a.id}" data-onf="app:${a.id}" data-a="app:${a.id}" data-cap="${a.cap}">${appIcon(a, 'mj-ico')}<span class="mj-n">${esc(L(a.n))}</span>${a.sub ? `<small>${esc(L(a.sub))}</small>` : ''}</button>`).join('');
  const d = new Date(), p = A.photos[bgDefault() && Object.keys(A.photos).find(k => A.photos[k].full === bgDefault().src) || 'luxor'];
  return `<section class="screen s-home mj">
    <div class="mj-frame" aria-hidden="true"><i class="c1">${orn}</i><i class="c2">${orn}</i><i class="c3">${orn}</i><i class="c4">${orn}</i></div>
    <div class="mj-word">${L(['Diwan', 'الديوان'])}<small>${L(['DIWAN', 'Diwan'])}</small></div>
    <div class="mj-vp"><div class="mj-list" data-vs data-top="0" data-row="mlist">${list}</div></div>
    <div class="mj-c">
      <div class="mj-clk" id="mclk">${clockHTML(d)}</div>
      <div class="mj-d">${esc(dateLong(d))}</div><div class="mj-h" data-cap="hijri">${esc(hijri(d))}</div>
      <div class="mj-g">${t('welcome')}</div>
      <div id="mspot">${majlisSpot()}</div>
    </div>
    <div class="mj-pr" id="mpr" data-cap="prayer">${prayerStrip()}</div>
    <div class="credit">${p ? `${esc(p.title)} · ${esc(p.credit)} · ${esc(p.licence)}` : ''}</div>
  </section>`;
}
export function swapDiwan() { const s = $('#mspot'); if (s) s.innerHTML = majlisSpot(); }
export function focusDiwan() { return $(`#m-${V.app || C.CONSOLE?.id}`) || $('#scr .mj-i'); }
