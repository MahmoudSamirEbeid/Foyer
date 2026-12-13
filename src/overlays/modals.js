/* Full-screen modals: title details, game details, screenshot gallery, game library. */
import { $, esc } from '../core/dom.js';
import { V } from '../core/state.js';
import { L, t, gen } from '../core/i18n.js';
import { N, relDate } from '../core/format.js';
import { C, G_ } from '../services/catalogue.js';
import { I } from '../ui/icons.js';
import { img, logo } from '../ui/artwork.js';
import { titleMeta, overview, provBtns } from '../ui/heroes.js';
import { gameCredit } from '../screens/game-center.js';

export function titleModal(x) {
  const rb = [...(x.providersEG?.rent || []), ...(x.providersEG?.buy || [])].filter((v, i, a) => a.indexOf(v) === i);
  return `<div class="modal det" role="dialog">${img(x.backdrop, 'det-bg')}<div class="det-scrim"></div>
    <div class="det-in">${logo(x)}<div class="meta">${titleMeta(x)}</div>${overview(x)}
      <div class="acts">${provBtns(x, true)}<button class="btn ghost" data-f id="md-close" data-a="close">${t('back')}</button></div>
      ${rb.length ? `<p class="rb">${t('rentBuy')}: ${esc(rb.join(', '))}</p>` : ''}
      <p class="attrib" data-cap="avail">${t('tmdb')}</p></div></div>`;
}
export function aboutModal(g) {
  return `<div class="modal det" role="dialog">${img(g.hero, 'det-bg')}<div class="det-scrim"></div>
    <div class="det-in">${logo(g, 'logo glogo')}<div class="meta">${(g.genres || []).map(x => `<span>${esc(gen(x))}</span>`).join('')}</div><p class="ovw" dir="auto">${esc(g.about || '')}</p>
      <dl class="facts"><dt>${t('dev')}</dt><dd>${esc(g.dev || '')}</dd><dt>${t('released')}</dt><dd>${esc(relDate(g.released))}</dd></dl>
      <div class="acts"><button class="btn pri" data-f id="md-play" data-a="play:${g.key}" data-cap="input">${I.play}<span>${t('play')}</span></button><button class="btn ghost" data-f id="md-close" data-a="close">${t('back')}</button></div>
      <p class="attrib" data-cap="gameart">${gameCredit(g)}</p></div></div>`;
}
export function galleryModal(g) {
  return `<div class="modal gal" role="dialog">${img(g.shots[V.gal], 'gal-img')}<div class="gal-bar"><span>${esc(g.name)}</span><span>${N(V.gal + 1)} / ${N(g.shots.length)}</span></div>
    <div class="gal-nav"><button class="btn round" data-f id="gal-prev" data-a="galp">${I.up}</button><button class="btn round" data-f id="gal-next" data-a="galn">${I.down}</button><button class="btn ghost" data-f id="md-close" data-a="close">${t('back')}</button></div></div>`;
}
/* Next or previous screenshot, in place */
export function galleryStep(d) {
  const g = G_(V.galGame); V.gal = (V.gal + d + g.shots.length) % g.shots.length;
  const im = $('#md .gal-img'); if (im) im.src = g.shots[V.gal];
  const b = $('#md .gal-bar span:last-child'); if (b) b.textContent = `${N(V.gal + 1)} / ${N(g.shots.length)}`;
}
export function libraryModal() {
  return `<div class="modal lib glass" role="dialog"><h2>${L(['Game library', 'مكتبة الألعاب'])}</h2><div class="lib-g">${C.LIBRARY.map(k => { const g = G_(k); return `<button class="card cover" data-f id="lb-${k}" data-a="gogame:${k}">${img(g.cover, 'art', g.name)}<span class="cap">${esc(g.name)}</span></button>`; }).join('')}</div></div>`;
}
