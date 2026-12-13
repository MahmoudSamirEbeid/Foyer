/* Cinema: the focused title as hero, curated rows of posters below. */
import { $, esc } from '../core/dom.js';
import { V } from '../core/state.js';
import { L, t, ttl } from '../core/i18n.js';
import { C, T_ } from '../services/catalogue.js';
import { img } from '../ui/artwork.js';
import { titleHero } from '../ui/heroes.js';

export function cinemaHTML() {
  const x = T_(V.title);
  const rows = C.ROWS.map(r => `<h3 class="rowh">${L(r.n)}</h3><div class="row" data-row="c-${r.id}"><div class="track">${r.items.map(k => { const y = T_(k); return `<button class="card poster${k === V.title ? ' cur' : ''}" data-f id="p-${r.id}-${k}" data-onf="title:${k}" data-a="title:${k}">${img(y.poster, 'art', ttl(y))}<span class="cap">${esc(ttl(y))}</span></button>`; }).join('')}</div></div>`).join('');
  return `<section class="screen s-cin">
    <div class="hero" id="hero">${titleHero(x)}</div>
    <div class="vs" data-vs data-snap="668">${rows}<p class="attrib" data-cap="tmdb">${t('tmdb')}</p></div>
  </section>`;
}
export function swapCinema() { const h = $('#hero'); if (h) h.innerHTML = titleHero(T_(V.title)); }
export function focusCinema() { return $('#scr .poster.cur') || $('#scr .poster'); }
