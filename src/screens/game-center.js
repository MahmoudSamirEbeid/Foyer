import { setArt } from '../core/background.js';
/* Game center: Arena's home, and the Games screen in every theme. Square tiles on top, the game's own art
   behind them, activity cards and screenshots underneath. */
import { tv, $, esc } from '../core/dom.js';
import { V } from '../core/state.js';
import { L, t, ttl } from '../core/i18n.js';
import { N, relDate } from '../core/format.js';
import { C, G_, APP, spot } from '../services/catalogue.js';
import { I } from '../ui/icons.js';
import { img, appIcon } from '../ui/artwork.js';
import { appHero, gameHero } from '../ui/heroes.js';
import { howText } from '../ui/inputs.js';

function gameCards(g) {
  const sh = g.shots?.length ? `<button class="acard shots" data-f id="gc-shots" data-a="shots:${g.key}" data-cap="gameart">${img(g.shots[0], 'art')}<span class="lbl">${I.img}${t('screenshots')} <b>${N(g.shots.length)}</b></span></button>` : '';
  const about = `<button class="acard about glass" data-f id="gc-about" data-a="gabout:${g.key}"><span class="lbl">${t('about')}</span><p dir="auto">${esc(g.about || '')}</p><span class="sub">${t('released')}: ${esc(relDate(g.released))}</span></button>`;
  const con = C.CONSOLE;
  const ps = con ? `<button class="acard ps glass" data-f id="gc-ps" data-a="play:${g.key}" data-cap="input">${appIcon(con, 'kico')}<span class="lbl">${t('onPs5')}</span><p>${howText(con)}</p></button>` : '';
  return sh + about + ps;
}
function appCards(a) {
  const items = spot(a);
  if (!items.length) return `<button class="acard ps glass" data-f id="gc-open" data-a="app:${a.id}" data-cap="${a.cap}">${appIcon(a, 'kico')}<span class="lbl">${esc(L(a.n))}</span><p>${a.kind === 'input' ? howText(a) : t('spotNothing')}</p></button>`;
  return items.slice(0, 4).map(x => `<button class="acard still" data-f id="gc-${x.key}" data-a="title:${x.key}" data-cap="spot">${img(x.still, 'art')}<span class="lbl">${esc(ttl(x))}</span></button>`).join('');
}
const mediaHTML = g => (g.shots || []).map((src, i) => `<button class="mshot" data-f id="ms-${i}" data-a="shot:${g.key}:${i}" data-cap="gameart">${img(src, 'art')}</button>`).join('');
export const gameCredit = g => esc(g.credits?.hero ? `${L(['Hero art', 'فن الغلاف'])}: ${g.credits.hero} · SteamGridDB` : g.source || '');

/* mode 'home' (Arena) shows the featured games plus apps; 'play' (the Play room) shows the whole library */
export function gameCenter(mode) {
  const keys = mode === 'play' ? C.LIBRARY : C.GAMES;
  const tiles = keys.map(k => { const g = G_(k); return `<button class="tile${!V.app && k === V.game ? ' cur' : ''}" data-f id="g-${k}" data-onf="game:${k}" data-a="play:${k}" data-cap="gameart">${img(g.tile, 'art', g.name)}<span class="tname">${esc(g.name)}</span></button>`; }).join('');
  const apps = mode === 'home' ? `<i class="sep" aria-hidden="true"></i>` + C.APPS.filter(a => a.id !== C.CONSOLE?.id).map(a => `<button class="tile apptile${V.app === a.id ? ' cur' : ''}" data-f id="ga-${a.id}" data-onf="app:${a.id}" data-a="app:${a.id}" data-cap="${a.cap}">${appIcon(a, 'art')}<span class="tname">${esc(L(a.n))}</span></button>`).join('') : '';
  const lib = mode === 'play' ? '' : `<button class="tile libtile" data-f id="g-lib" data-a="lib">${I.grid}<span class="tname">${L(['Game library', 'مكتبة الألعاب'])}</span></button>`;
  const a = V.app && mode === 'home' ? APP(V.app) : null, g = G_(V.game);
  return `<section class="screen s-gc ar-${mode === 'play' ? 'games' : mode}">
    <div class="ar-tiles" data-row="tiles"><div class="track">${tiles}${lib}${apps}</div></div>
    <div class="hero" id="hero">${a ? appHero(a) : gameHero(g)}</div>
    <div class="ar-cards" data-row="cards" id="cards"><div class="track">${a ? appCards(a) : gameCards(g)}</div></div>
    <div class="ar-media" data-row="media" id="media"><div class="track">${a ? '' : mediaHTML(g)}</div></div>
    <div class="credit" id="gcredit">${a ? '' : gameCredit(g)}</div>
  </section>`;
}
export function homeArena() { return gameCenter('home'); }

export function swapGameCenter() {
  const h = $('#hero');
  const a = V.screen === 'home' && V.app ? APP(V.app) : null, g = G_(V.game);
  if (h) h.innerHTML = a ? appHero(a) : gameHero(g);
  const cards = $('#cards .track'); if (cards) cards.innerHTML = a ? appCards(a) : gameCards(g);
  const cr = $('#gcredit'); if (cr) cr.innerHTML = a ? '' : gameCredit(g);
  const md = $('#media .track'); if (md) { md.innerHTML = a ? '' : mediaHTML(g); md.dataset.x = 0; md.style.transform = ''; }
  setArt((a ? (spot(a)[0]?.accent) : g.accent) || '#3d7bff');
}
export function focusGameCenter() { return (V.app && $(`#ga-${V.app}`)) || $(`#g-${V.game}`) || $('#scr .tile'); }
