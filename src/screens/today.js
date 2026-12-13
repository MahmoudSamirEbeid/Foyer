/* Today: the day at a glance, readable from the sofa. Time and both calendars, the weather now and over the next
   six hours, headlines three at a time (OK opens the summary), the agenda, all five prayers with the next one
   marked, the next match, and what to watch or play next. Every theme dresses it in its own tokens and type.
   Anything the content pack does not have says so and what would fill it. */
import { $, esc } from '../core/dom.js';
import { S, V } from '../core/state.js';
import { L, t, tf, T, ttl } from '../core/i18n.js';
import { clockHTML, dateLong, hijri, inMins, ago, weekday, N } from '../core/format.js';
import { C, T_, G_ } from '../services/catalogue.js';
import { nextPrayer } from '../services/prayer.js';
import { wxHTML } from '../services/weather.js';
import { city, place } from '../services/location.js';
import { pickNews } from '../services/news.js';
import { I } from '../ui/icons.js';
import { img } from '../ui/artwork.js';

export const sampleBadge = () => `<span class="smp">${t('sampleBadge')}</span>`;
const glassy = () => S.theme === 'mirage' ? ' glass' : '';

/* The headlines on show: the chosen feed (Top stories or Gaming), interface language first */
export function newsList() {
  const feed = V.feed === 'gaming' && C.GAMING_NEWS.length ? C.GAMING_NEWS : C.HEADLINES;
  return pickNews(feed, S.lang);
}

/* ---------- prayers: all five, the next one marked with the time left ---------- */
export function prayerRows() {
  const names = L(T.prayers), p = nextPrayer(new Date(), names, place()), tz = city().tz;
  return p.all.map((d, i) => i === 1 ? '' : `<li class="${i === p.i ? 'nx' : ''}"><span>${esc(names[i])}</span><b>${clockHTML(d, tz)}</b>${i === p.i ? `<em>${esc(inMins(p.mins))}</em>` : ''}</li>`).join('');
}

/* ---------- headlines ---------- */
function newsItems() {
  const list = newsList();
  if (!list.length) return `<p class="td-empty">${t('noNews')}</p>`;
  return list.map((h, i) => `<button class="td-n" data-f id="tn-${i}" data-a="news:${i}" data-cap="${h.sample ? 'newssample' : 'headlines'}">
      <span class="td-nm"><b dir="auto">${esc(h.source)}</b>${h.published ? `<span>${esc(ago(h.published))}</span>` : ''}</span>
      <span class="td-nt" dir="auto" lang="${h.lang}">${esc(h.title)}</span></button>`).join('');
}
function newsHead() {
  const list = newsList(), sample = list.some(h => h.sample);
  const chips = C.GAMING_NEWS.length && C.HEADLINES.length ? `<div class="td-feeds track" data-row="feeds">${[['news', 'topStories'], ['gaming', 'gamingNews']].map(([f, k]) => `<button class="chip${(V.feed === f) ? ' cur' : ''}" data-f id="tf-${f}" data-a="feed:${f}">${t(k)}</button>`).join('')}</div>` : '';
  return `<div class="td-h"><span class="td-k">${I.news}${t('headlines')}</span>${sample ? sampleBadge() : ''}${chips}</div>`;
}
export function newsHTML() {
  return `${newsHead()}<div class="td-nvp"><div class="td-news" data-vs data-top="0" data-m="0" data-row="news">${newsItems()}</div></div>`;
}

/* ---------- agenda ---------- */
function agendaHTML() {
  const ev = C.AGENDA;
  if (!ev.length) return `<div class="td-h"><span class="td-k">${I.cal}${t('agenda')}</span></div><p class="td-empty">${t('noAgenda')}</p>
    <button class="btn td-cal" data-f id="td-cal" data-a="planned:calendar" data-cap="calendar">${I.cal}<span>${t('connectCal')}</span></button>`;
  const now = new Date(), at = s => { const [h, m] = s.split(':').map(Number); const d = new Date(now); d.setHours(h, m, 0, 0); return d; };
  const shown = ev.slice(0, S.lang === 'ar' ? 2 : 3), more = ev.length - shown.length;
  return `<div class="td-h"><span class="td-k">${I.cal}${t('agenda')}</span>${ev.some(e => e.sample) ? sampleBadge() : ''}</div>
    <ol class="td-ag">${shown.map(e => `<li class="${at(e.time) < now ? 'past' : ''}"><b>${clockHTML(at(e.time))}</b><span dir="auto">${esc(L(e.title))}</span></li>`).join('')}</ol>
    ${more > 0 ? `<p class="td-more">${esc(tf('andMore', { n: N(more) }))}</p>` : ''}`;
}

/* ---------- sports: the next fixture as an answer card ---------- */
function dayWord(d) {
  const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(d); b.setHours(0, 0, 0, 0);
  const n = Math.round((b - a) / 864e5);
  return n === 0 ? t('today') : n === 1 ? t('tomorrow') : weekday(d);
}
function sportsHTML() {
  const now = Date.now(), m = C.SPORTS.find(x => +new Date(x.time) > now - 2 * 3600e3);
  if (!m) return `<div class="td-h"><span class="td-k">${I.ball}${t('nextMatch')}</span></div><p class="td-empty">${t('noMatch')}</p>`;
  const d = new Date(m.time);
  return `<div class="td-h"><span class="td-k">${I.ball}${t('nextMatch')}</span>${m.sample ? sampleBadge() : ''}</div>
    <div class="td-match"><b dir="auto">${esc(L(m.home))}</b><i>${t('vs')}</i><b dir="auto">${esc(L(m.away))}</b></div>
    <div class="td-when">${esc(dayWord(d))} · ${clockHTML(d)}${m.competition ? ` · <span dir="auto">${esc(L(m.competition))}</span>` : ''}</div>`;
}

/* ---------- up next: two to watch, one to play ---------- */
export function upNext() {
  const watch = C.FEATURED.slice(0, 2).map(k => T_(k)).filter(Boolean);
  const played = Object.entries(C.STATS).filter(([, s]) => s.lastPlayed && !isNaN(new Date(s.lastPlayed))).sort((a, b) => new Date(b[1].lastPlayed) - new Date(a[1].lastPlayed));
  const gk = played[0]?.[0] || C.GAMES[0], g = gk && G_(gk);
  return { watch, game: g || null, stats: played[0]?.[1] || null };
}
function upHTML() {
  const u = upNext();
  const w = u.watch.map(x => { const p = x.providersEG?.flatrate?.[0]; return `<button class="td-up" data-f id="tu-${x.key}" data-a="title:${x.key}" data-cap="upnext">${img(x.still || x.backdrop, 'art', ttl(x))}<span class="td-ul"><small>${I.play}${t('room_watch')}${p ? ` · ${t('spotOn')} ${esc(p)}` : ''}</small><b dir="auto">${esc(ttl(x))}</b></span></button>`; }).join('');
  const g = u.game ? `<button class="td-up" data-f id="tu-g-${u.game.key}" data-a="gogame:${u.game.key}" data-cap="upnext">${img(u.game.hero || u.game.tile, 'art', u.game.name)}<span class="td-ul"><small>${I.pad}${t('room_play')}${u.stats ? ` · ${t('lastPlayed')} ${esc(ago(u.stats.lastPlayed))}` : ''}</small><b dir="auto">${esc(u.game.name)}</b></span>${u.stats?.sample ? sampleBadge() : ''}</button>` : '';
  return `<div class="td-h"><span class="td-k">${t('upNext')}</span></div><div class="td-ups track">${w}${g}</div>`;
}

export function todayHTML() {
  const d = new Date(), gl = glassy();
  return `<section class="screen s-today">
    <div class="td-col td-start">
      <div class="td-clock"><div class="td-clk" id="tdclk">${clockHTML(d)}</div><div class="td-date">${esc(dateLong(d))}</div><div class="td-hj" data-cap="hijri">${esc(hijri(d))}</div></div>
      <div class="td-card td-wx${gl}" data-wx="today" data-cap="weather">${wxHTML('today')}</div>
    </div>
    <div class="td-card td-col td-mid${gl}" id="tdnews">${newsHTML()}</div>
    <div class="td-col td-end">
      <div class="td-card td-prc${gl}" data-cap="prayer"><div class="td-h"><span class="td-k">${I.moon}${t('prayerTimes')}</span><small class="td-city">${esc(L(city().n))}</small></div><ol class="td-pr" id="tdpr">${prayerRows()}</ol></div>
      <div class="td-card td-agc${gl}" data-cap="agenda">${agendaHTML()}</div>
    </div>
    <div class="td-row td-upc" data-row="up">${upHTML()}</div>
    <div class="td-card td-spc${gl}" data-cap="sports">${sportsHTML()}</div>
  </section>`;
}

/* The focused headline, or the first one; else the first thing to watch */
export function focusToday() { return $('#scr .td-n.on') || $('#scr .td-n') || $('#scr .td-up') || $('#scr [data-f]'); }

/* The reader card: the summary only, never the web page */
export function readerModal(i) {
  const list = newsList(), h = list[i]; if (!h) return '';
  const next = list.length > 1 ? (i + 1) % list.length : -1;
  return `<div class="modal rd${glassy()}${S.theme === 'mirage' ? '' : ' solid'}" role="dialog" aria-label="${esc(h.title)}">
    <div class="rd-m"><b dir="auto">${esc(h.source)}</b>${h.published ? `<span>${esc(ago(h.published))}</span>` : ''}${h.sample ? sampleBadge() : ''}</div>
    <h2 dir="auto" lang="${h.lang}">${esc(h.title)}</h2>
    <p class="rd-s" dir="auto" lang="${h.lang}">${h.summary ? esc(h.summary) : t('noSummary')}</p>
    <p class="rd-note" data-cap="headlines">${t('readerNote')}</p>
    <div class="acts">${next >= 0 ? `<button class="btn pri" data-f id="rd-next" data-a="news:${next}">${t('nextStory')}</button>` : ''}<button class="btn ghost${next < 0 ? ' pri' : ''}" data-f id="md-close" data-a="close">${t('back')}</button></div>
  </div>`;
}

/* Switch feeds in place, keeping focus on the chip */
export function setFeed(f) { V.feed = f; const n = $('#tdnews'); if (n) n.innerHTML = newsHTML(); return `tf-${f}`; }
