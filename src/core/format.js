/* Numbers, dates and times in the interface language. Arabic uses Arabic-Indic digits unless S.digits is 'latn'. */
import { S } from './state.js';
import { ar, t } from './i18n.js';
import { esc } from './dom.js';

export const loc = (cal) => (ar() ? 'ar-EG' : 'en-GB') + (cal || ar() && S.digits === 'latn' ? '-u' : '') + (cal ? '-ca-' + cal : '') + (ar() && S.digits === 'latn' ? '-nu-latn' : '');
export const N = n => new Intl.NumberFormat(loc()).format(n);
export const Y = n => new Intl.NumberFormat(loc(), { useGrouping: false }).format(n);
/* 0-9 as Arabic-Indic digits, whatever S.digits says (callers pass the result through fixD) */
export const arabicDigits = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

/* Intl with an optional IANA time zone (a city's own clock); an unknown zone falls back to the TV's */
const dtf = (o, tz, cal) => { try { return new Intl.DateTimeFormat(loc(cal), tz ? { ...o, timeZone: tz } : o); } catch (e) { return new Intl.DateTimeFormat(loc(cal), o); } };

/* 12-hour time split into the digits and the day period, which is set smaller */
export const fmtTime = (d, tz) => { const p = dtf({ hour: 'numeric', minute: '2-digit', hour12: true }, tz).formatToParts(d); const h = p.filter(x => x.type !== 'dayPeriod').map(x => x.value).join('').trim(), dp = p.find(x => x.type === 'dayPeriod')?.value || ''; return { h, dp }; };
export const clockHTML = (d, tz) => { const x = fmtTime(d, tz); return `${esc(x.h)}<small>${esc(x.dp)}</small>`; };
/* "5 pm" for the hourly weather strip */
export const hourHTML = (d, tz) => { const p = dtf({ hour: 'numeric', hour12: true }, tz).formatToParts(d); const h = p.filter(x => x.type === 'hour').map(x => x.value).join(''), dp = p.find(x => x.type === 'dayPeriod')?.value || ''; return `${esc(h)}<small>${esc(dp)}</small>`; };
export const relDate = r => { const d = r && new Date(r); return d && !isNaN(d) ? new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'long', year: 'numeric' }).format(d) : (r || ''); };
export const dateLong = d => new Intl.DateTimeFormat(loc(), { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
export const weekday = (d, tz) => dtf({ weekday: 'long' }, tz).format(d);
export const hijri = d => { try { return new Intl.DateTimeFormat(loc('islamic-umalqura'), { day: 'numeric', month: 'long', year: 'numeric' }).format(d); } catch (e) { return ''; } };
export const hm = m => ar() ? `${N(Math.floor(m / 60))} س ${N(m % 60)} د` : `${Math.floor(m / 60)} h ${m % 60} min`;
export const inMins = m => m <= 0 ? t('now') : ar() ? `${t('in')} ${m >= 60 ? `${N(Math.floor(m / 60))} س ` : ''}${N(m % 60)} د` : `${t('in')} ${m >= 60 ? `${Math.floor(m / 60)} h ` : ''}${m % 60} min`;

/* Whole minutes from `now` until `then`, rounded up so "in 0 min" never shows while time remains; never negative */
export const minsUntil = (now, then) => Math.max(0, Math.ceil((+then - +now) / 60000));
export const remaining = (now, then) => { const m = minsUntil(now, then); return { mins: m, h: Math.floor(m / 60), m: m % 60 }; };

/* How long ago, in the interface language ("2 hr ago", "قبل ساعتين"); a date in the future reads as "now" */
export function ago(then, now = new Date()) {
  const s = Math.max(0, (+now - +new Date(then)) / 1000);
  const rtf = new Intl.RelativeTimeFormat(loc(), { numeric: 'auto', style: 'short' });
  if (s < 60) return t('now');
  if (s < 3600) return rtf.format(-Math.floor(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), 'hour');
  return rtf.format(-Math.floor(s / 86400), 'day');
}
