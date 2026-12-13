/* Weather from Open-Meteo for the owner's city: no key, works directly from the TV, credit required
   ("Weather data by Open-Meteo.com" next to every reading). The last good reading is kept in localStorage,
   so a failed request (an HTTP 503, no network) shows it with its age instead of nothing. */
import { $$ } from '../core/dom.js';
import { V } from '../core/state.js';
import { L, t } from '../core/i18n.js';
import { N, ago, hourHTML } from '../core/format.js';
import { I } from '../ui/icons.js';
import { city } from './location.js';

const CACHE = 'foyer-wx';
export const STALE_MS = 15 * 60e3;      /* a cached reading older than this says when it was taken */
const KEEP_MS = 24 * 3600e3;            /* older than a day: not worth showing */
const REFRESH_MS = 30 * 60e3, RETRY_MS = 5 * 60e3;

export const wxURL = c => `https://api.open-meteo.com/v1/forecast?latitude=${c.lat.toFixed(2)}&longitude=${c.lon.toFixed(2)}` +
  '&current=temperature_2m,apparent_temperature,weather_code,is_day&hourly=temperature_2m,weather_code,is_day' +
  '&daily=temperature_2m_max,temperature_2m_min&timezone=auto&timeformat=unixtime&forecast_days=2';

/* WMO weather code to [English, Arabic, glyph]; clear skies at night show the moon */
export const WX = (c, day = 1) => c === 0 ? ['Clear', 'صحو', day ? 'sun' : 'moon'] : c <= 3 ? ['Partly cloudy', 'غائم جزئيًا', 'cloud'] : c <= 48 ? ['Fog', 'ضباب', 'cloud'] : c <= 67 || (c >= 80 && c <= 82) ? ['Rain', 'مطر', 'rain'] : c >= 95 ? ['Thunder', 'رعد', 'rain'] : ['Cloudy', 'غائم', 'cloud'];

/* The next n whole hours after `now` from an hourly series of unix seconds (indices into the series) */
export function nextHours(times, now, n = 6) {
  const out = [];
  for (let i = 0; i < times.length && out.length < n; i++) if (times[i] * 1000 > now) out.push(i);
  return out;
}

/* Open-Meteo's answer to the reading Foyer keeps; null when the answer is not usable */
export function parse(j, at = Date.now(), loc = '') {
  if (!j || !j.current || typeof j.current.temperature_2m !== 'number') return null;
  const h = j.hourly || {}, d = j.daily || {};
  const hours = (h.time || []).map((ts, i) => ({ at: ts, t: Math.round(h.temperature_2m?.[i]), c: h.weather_code?.[i], day: h.is_day?.[i] ?? 1 })).filter(x => Number.isFinite(x.t));
  return { t: Math.round(j.current.temperature_2m), feels: Number.isFinite(j.current.apparent_temperature) ? Math.round(j.current.apparent_temperature) : null,
    c: j.current.weather_code, day: j.current.is_day ?? 1, hi: Number.isFinite(d.temperature_2m_max?.[0]) ? Math.round(d.temperature_2m_max[0]) : null,
    lo: Number.isFinite(d.temperature_2m_min?.[0]) ? Math.round(d.temperature_2m_min[0]) : null, hours, at, loc };
}

/* What to show: a fresh reading, a cached one with its age, or nothing (loading) or the quiet "unavailable" */
export function wxState(reading, failed, now = Date.now(), loc = '') {
  const usable = reading && reading.loc === loc && now - reading.at < KEEP_MS ? reading : null;
  if (usable) return { state: failed || now - usable.at > STALE_MS ? 'stale' : 'ok', w: usable };
  return { state: failed ? 'none' : 'loading', w: null };
}

const readCache = () => { try { return JSON.parse(localStorage.getItem(CACHE)); } catch (e) { return null; } };
const writeCache = w => { try { localStorage.setItem(CACHE, JSON.stringify(w)); } catch (e) {} };

let failed = false, timer = 0, inflight = 0;
function refresh() { const s = wxState(V.wx, failed, Date.now(), city().id); V.wxState = s.state; V.wxShow = s.w; $$('[data-wx]').forEach(e => { e.innerHTML = wxHTML(e.dataset.wx); e.dataset.state = s.state; }); }

/* Start-up and every 30 minutes (5 after a failure). Skipped while Foyer is hidden behind an app or input. */
export function fetchWeather() {
  clearTimeout(timer);
  const c = city();
  if (!V.wx || V.wx.loc !== c.id) { const cached = readCache(); V.wx = cached && cached.loc === c.id ? cached : null; failed = false; }
  refresh();
  if (typeof document !== 'undefined' && document.hidden) { timer = setTimeout(fetchWeather, RETRY_MS); return; }
  const id = ++inflight;
  fetch(wxURL(c)).then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))
    .then(j => { if (id !== inflight) return; const w = parse(j, Date.now(), c.id); if (!w) throw new Error('unusable answer'); V.wx = w; failed = false; writeCache(w); refresh(); timer = setTimeout(fetchWeather, REFRESH_MS); })
    .catch(() => { if (id !== inflight) return; failed = true; refresh(); timer = setTimeout(fetchWeather, RETRY_MS); });
}
/* Re-check the age labels without a request (the clock tick calls this) */
export function tickWeather() { if (V.wx) refresh(); }

const credit = (s, w) => s === 'stale' ? `${t('wxUpdated')} ${ago(w.at)} · Open-Meteo.com` : t('wxBy');

/* kind: 'mini' (top bar chip), 'full' (Mirage glance), 'today' (the Today room's answer card) */
export function wxHTML(kind) {
  const { state, w } = wxState(V.wx, failed, Date.now(), city().id);
  if (state === 'loading') return kind === 'today' ? `<div class="wx-q">${t('wxIn')} ${L(city().n)}</div><div class="wx-wait">${t('wxLoading')}</div>` : '';
  if (state === 'none') {
    if (kind === 'mini') return `<span class="wx-r wx-off">${I.nowx}<span>–</span></span><small class="wx-att">${t('wxNone')}</small>`;
    if (kind === 'full') return `<div class="wx-ico wx-off">${I.nowx}</div><div><span>${t('wxNone')}</span><small>${L(city().n)}</small></div>`;
    return `<div class="wx-q">${t('wxIn')} ${L(city().n)}</div><div class="wx-none">${I.nowx}<span>${t('wxNone')}</span></div>`;
  }
  const d = WX(w.c, w.day), cls = state === 'stale' ? ' wx-stale' : '';
  if (kind === 'mini') return `<span class="wx-r${cls}">${I[d[2]]}<span>${N(w.t)}°</span></span><small class="wx-att">${credit(state, w)}</small>`;
  if (kind === 'full') return `<div class="wx-ico">${I[d[2]]}</div><div><b class="${cls}">${N(w.t)}°</b><span>${L([d[0], d[1]])} · ${L(city().n)}</span>${w.hi != null ? `<small>${N(w.hi)}° / ${N(w.lo)}°</small>` : ''}<em class="wx-att">${credit(state, w)}</em></div>`;
  const tz = city().tz, hrs = nextHours(w.hours.map(x => x.at), Date.now(), 6).map(i => w.hours[i]);
  const strip = hrs.length ? `<ol class="wx-hours">${hrs.map(x => `<li><span>${hourHTML(new Date(x.at * 1000), tz)}</span>${I[WX(x.c, x.day)[2]]}<b>${N(x.t)}°</b></li>`).join('')}</ol>` : '';
  return `<div class="wx-q">${t('wxIn')} ${L(city().n)}</div>
    <div class="wx-a${cls}"><div class="wx-big">${N(w.t)}°</div><div class="wx-cond"><b>${I[d[2]]}${L([d[0], d[1]])}</b>${w.feels != null ? `<span>${t('feels')} ${N(w.feels)}°</span>` : ''}${w.hi != null ? `<span>${t('highT')} ${N(w.hi)}° · ${t('lowT')} ${N(w.lo)}°</span>` : ''}</div></div>
    ${strip}<div class="wx-att">${credit(state, w)}</div>`;
}
