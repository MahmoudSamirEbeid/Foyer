/* Hero blocks shared by several screens: a title, an app's spotlight, a game. */
import { esc } from '../core/dom.js';
import { ar, L, t, gen } from '../core/i18n.js';
import { N, Y, hm } from '../core/format.js';
import { spot } from '../services/catalogue.js';
import { I } from './icons.js';
import { howText } from './inputs.js';
import { appIcon, provIcon, logo } from './artwork.js';

export function titleMeta(x) {
  const bits = [x.year && Y(+x.year), ...(x.genres || []).slice(0, 2).map(gen)];
  if (x.kind === 'tv' && x.seasons) bits.push(`${N(x.seasons)} ${x.seasons === 1 ? t('season') : t('seasons')}`);
  else if (x.runtime) bits.push(hm(x.runtime));
  return bits.filter(Boolean).map(b => `<span>${esc(b)}</span>`).join('') + (x.vote ? `<span class="tm">TMDB ${N(Math.round(x.vote * 10) / 10)}</span>` : '');
}

/* "Watch on" buttons for up to three streaming providers */
export function provBtns(x, first) {
  const f = x.providersEG?.flatrate || [];
  if (!f.length) return `<span class="nostream">${t('notStreaming')}</span>`;
  return f.slice(0, 3).map((p, i) => `<button class="btn${i === 0 && first ? ' pri' : ''}" data-f id="w-${i}-${x.key}" data-a="watch:${p}:${x.key}" data-cap="deeplink">${provIcon(p)}<span>${t('watchOn')} ${esc(p.replace(' VIP', ''))}</span></button>`).join('');
}
export const overview = x => { const o = ar() && x.overviewAr ? x.overviewAr : x.overview; return o ? `<p class="ovw" dir="auto">${esc(o)}</p>` : ''; };

export function titleHero(x, opts = {}) {
  return `<div class="hero-in swap">
    ${opts.kicker ? `<div class="kicker">${opts.kicker}</div>` : ''}
    ${logo(x)}
    <div class="meta">${titleMeta(x)}</div>
    ${overview(x)}
    <div class="acts">${provBtns(x, true)}<button class="btn ghost" data-f id="det-${x.key}" data-a="title:${x.key}" data-cap="tmdb">${I.info}<span>${t('more')}</span></button></div>
  </div>`;
}
export function appHero(a) {
  const items = spot(a), s = items[0];
  const kick = `<span class="kapp">${appIcon(a, 'kico')}${t('spotOn')} ${esc(L(a.n))}</span>`;
  if (s) return `<div class="hero-in swap">${`<div class="kicker" data-cap="spot">${kick}</div>`}${logo(s)}<div class="meta">${titleMeta(s)}</div>${overview(s)}<div class="acts"><button class="btn pri" data-f id="ah-open" data-a="app:${a.id}" data-cap="${a.cap}">${appIcon(a, 'pico')}<span>${t('spotOpen')} ${esc(L(a.n))}</span></button><button class="btn ghost" data-f id="ah-det" data-a="title:${s.key}">${I.info}<span>${t('more')}</span></button></div></div>`;
  return `<div class="hero-in swap"><div class="kicker">${kick}</div><h1 class="txtlogo">${esc(L(a.n))}</h1><p class="ovw">${a.kind === 'input' ? howText(a) : t('spotNothing')}</p><div class="acts"><button class="btn pri" data-f id="ah-open" data-a="app:${a.id}" data-cap="${a.cap}">${appIcon(a, 'pico')}<span>${t('spotOpen')} ${esc(L(a.n))}</span></button></div></div>`;
}
export function gameHero(g) {
  const meta = [...(g.genres || []).slice(0, 2).map(gen), g.dev].filter(Boolean).map(b => `<span>${esc(b)}</span>`).join('');
  return `<div class="hero-in swap">${logo(g, 'logo glogo')}<div class="meta">${meta}</div>
    <div class="acts"><button class="btn pri play" data-f id="gp-${g.key}" data-a="play:${g.key}" data-cap="input">${I.play}<span>${t('play')}</span></button><button class="btn round" data-f id="gm-${g.key}" data-a="gabout:${g.key}" aria-label="${t('about')}">${I.more}</button></div></div>`;
}
