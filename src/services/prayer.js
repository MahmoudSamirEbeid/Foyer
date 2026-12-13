/* Prayer times from the sun's position. Pure: no DOM, no network.
   The method sets the Fajr and Isha angles, or Isha as minutes after Maghrib; Asr is Shafi'i (shadow ratio 1). */
export const METHODS = {
  egypt: { fajr: 19.5, isha: 17.5 },          /* Egyptian General Authority of Survey */
  ummalqura: { fajr: 18.5, ishaMin: 90 },     /* Umm al-Qura, Makkah (outside Ramadan) */
  dubai: { fajr: 18.2, isha: 18.2 },          /* UAE, as published by Aladhan (method 16) */
  qatar: { fajr: 18, ishaMin: 90 },
  kuwait: { fajr: 18, isha: 17.5 }
};
export const CAIRO = { lat: 30.0444, lon: 31.2357, method: 'egypt' };

/* Six instants for the calendar day of `day` (local date): Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha. */
export function prayers(day, { lat, lon, method = 'egypt' } = CAIRO) {
  const M = METHODS[method] || METHODS.egypt;
  const r = Math.PI / 180, sin = d => Math.sin(d * r), cos = d => Math.cos(d * r), tan = d => Math.tan(d * r);
  const asin = x => Math.asin(x) / r, acos = x => Math.acos(x) / r, atan2 = (y, x) => Math.atan2(y, x) / r, fa = a => ((a % 360) + 360) % 360, fh = h => ((h % 24) + 24) % 24;
  const jd = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 864e5 + 2440587.5 - lon / 360;
  const sun = j => { const d = j - 2451545, g = fa(357.529 + .98560028 * d), q = fa(280.459 + .98564736 * d), Lm = fa(q + 1.915 * sin(g) + .02 * sin(2 * g)), e = 23.439 - .00000036 * d; return { dec: asin(sin(e) * sin(Lm)), eqt: q / 15 - fh(atan2(cos(e) * sin(Lm), cos(Lm)) / 15) }; };
  const noon = f => fh(12 - sun(jd + f).eqt);
  const ang = (a, f, ccw) => { const s = sun(jd + f), tt = acos((-sin(a) - sin(s.dec) * sin(lat)) / (cos(s.dec) * cos(lat))) / 15; return noon(f) + (ccw ? -tt : tt); };
  const asr = f => { const s = sun(jd + f); return ang(-Math.atan(1 / (1 + tan(Math.abs(lat - s.dec)))) / r, f); };
  const maghrib = ang(.833, 18 / 24);
  const h = [ang(M.fajr, 5 / 24, 1), ang(.833, 6 / 24, 1), noon(.5), asr(13 / 24), maghrib, M.ishaMin ? maghrib + M.ishaMin / 60 : ang(M.isha, 18 / 24)];
  const d0 = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());
  return h.map(x => new Date(d0 + (x - lon / 15) * 3600e3));
}

/* The next prayer after `now` (sunrise is not a prayer), rolling over to tomorrow's Fajr.
   mins is rounded up, so it reads "in 1 min" until the moment itself. */
export function nextPrayer(now = new Date(), names = [], place = CAIRO) {
  let ts = prayers(now, place), i = ts.findIndex((d, k) => k !== 1 && d > now);
  if (i < 0) { ts = prayers(new Date(now.getTime() + 864e5), place); i = 0; }
  const mins = Math.max(0, Math.ceil((ts[i] - now) / 6e4));
  return { i, name: names[i], time: ts[i], mins, all: ts };
}
