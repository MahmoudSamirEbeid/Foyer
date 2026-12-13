/* Premiere home: the screening room. The hero fills the wall; featured titles, apps and games wait below it. */
import { $, esc } from '../core/dom.js';
import { V } from '../core/state.js';
import { L, t, ttl } from '../core/i18n.js';
import { C, T_, G_, APP } from '../services/catalogue.js';
import { img, appIcon } from '../ui/artwork.js';
import { titleHero, appHero, gameHero } from '../ui/heroes.js';

const heroHTML = () => V.pgame ? gameHero(G_(V.pgame)) : V.app ? appHero(APP(V.app)) : titleHero(T_(V.feat), { kicker: `<span data-cap="tmdb">${t('featured')}</span>` });

export function homePremiere() {
  const stills = C.FEATURED.map(k => { const x = T_(k); return `<button class="card still${k === V.feat ? ' cur' : ''}" data-f id="f-${k}" data-onf="feat:${k}" data-a="title:${k}">${img(x.still, 'art', ttl(x))}<span class="cap">${esc(ttl(x))}</span></button>`; }).join('');
  const apps = C.APPS.map(a => `<button class="card app" data-f id="a-${a.id}" data-onf="app:${a.id}" data-a="app:${a.id}" data-cap="${a.cap}">${appIcon(a)}<span class="cap">${esc(L(a.n))}</span></button>`).join('');
  const covers = C.GAMES.map(k => { const g = G_(k); return `<button class="card cover" data-f id="c-${k}" data-onf="pgame:${k}" data-a="gogame:${k}" data-cap="gameart">${img(g.cover, 'art', g.name)}<span class="cap">${esc(g.name)}</span></button>`; }).join('');
  return `<section class="screen s-home pm">
    <div class="hero" id="hero">${heroHTML()}</div>
    <div class="vs" data-vs data-snap="700">
      <h3 class="rowh">${t('featured')}</h3><div class="row" data-row="feat"><div class="track">${stills}</div></div>
      <h3 class="rowh" data-cap="applist">${t('apps')}</h3><div class="row" data-row="apps"><div class="track">${apps}</div></div>
      <h3 class="rowh">${t('library')}</h3><div class="row" data-row="pgames"><div class="track">${covers}</div></div>
    </div>
  </section>`;
}
export function swapPremiere() { const h = $('#hero'); if (h) h.innerHTML = heroHTML(); }
export function focusPremiere() { return (V.pgame ? $(`#c-${V.pgame}`) : V.app ? $(`#a-${V.app}`) : $(`#f-${V.feat}`)) || $('#scr .card'); }
