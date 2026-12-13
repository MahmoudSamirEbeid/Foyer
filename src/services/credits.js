/* The Credits page: data sources (only those in use), artwork credits from the content pack, and fonts. Pure.
   Text is [English, Arabic]; names, licences and links stay as the source gives them. */
import { isBBC, newsSources } from './news.js';

export const FONTS = [
  { title: 'Readex Pro', author: 'The Readex Pro Project Authors' }, { title: 'Alexandria', author: 'The Alexandria Project Authors' },
  { title: 'Amiri', author: 'The Amiri Project Authors' }, { title: 'Aref Ruqaa', author: 'The Aref Ruqaa Project Authors' },
  { title: 'Bodoni Moda', author: 'The Bodoni Moda Project Authors' }, { title: 'Saira', author: 'The Saira Project Authors' }
].map(f => ({ ...f, license: 'SIL Open Font License 1.1' }));

/* pack: { credits (catalogue.credits, or null), photos (A.photos), titles (A.titles), headlines, gamingNews, hasGames } */
export function buildCredits(pack) {
  const data = [];
  data.push({ t: ['Weather', 'الطقس'], d: ['Weather data by Open-Meteo.com, under CC BY 4.0.', 'بيانات الطقس من Open-Meteo.com بترخيص CC BY 4.0.'], src: 'https://open-meteo.com/' });
  if (Object.keys(pack.titles || {}).length) data.push({ t: ['Films and series', 'الأفلام والمسلسلات'], d: ['This product uses the TMDB API but is not endorsed or certified by TMDB. Where to watch: JustWatch, via TMDB.', 'يستخدم هذا المنتج واجهة TMDB دون أن تعتمده TMDB أو تصادق عليه. أماكن المشاهدة: JustWatch عبر TMDB.'], src: 'https://www.themoviedb.org/' });
  const news = [...(pack.headlines || []), ...(pack.gamingNews || [])];
  if (news.some(h => isBBC(h.source))) data.push({ t: ['Headlines', 'العناوين'], d: ['BBC News: headlines and summaries from its public RSS feeds, shown with their source and time.', 'BBC News: عناوين وملخصات من خلاصات RSS العامة، تُعرض مع مصدرها ووقتها.'], src: 'https://www.bbc.co.uk/news' });
  const others = newsSources(news).filter(s => !isBBC(s));
  if (others.length) data.push({ t: ['Other news sources', 'مصادر أخبار أخرى'], d: [others.join(', '), others.join('، ')], src: '' });
  data.push({ t: ['Prayer times', 'مواقيت الصلاة'], d: ['Calculated on the TV from the date and your city, with the method used in your country. No network.', 'تُحسب على التلفاز من التاريخ ومدينتك بالطريقة المعتمدة في بلدك، بلا إنترنت.'], src: '' });
  data.push({ t: ['Hijri date', 'التاريخ الهجري'], d: ['The browser engine\'s Umm al-Qura calendar.', 'تقويم أم القرى في محرك المتصفح.'], src: '' });

  let art = Array.isArray(pack.credits) ? pack.credits : null;
  if (!art) art = Object.values(pack.photos || {}).filter(p => p.title).map(p => ({ title: p.title, author: p.credit || '', license: p.licence || '', source: p.page || '' }));
  return { data, art, fonts: FONTS, artFromPack: Array.isArray(pack.credits) };
}

/* "commons.wikimedia.org" from a link, for showing where something came from without a long URL */
export const domain = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
