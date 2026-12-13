/* Content packs. A pack is a folder whose pack.js sets
     window.FOYER_PACK = { format: 'foyer-pack/1', name, base, assets: { games, titles, photos, icons },
       catalogue: { apps, featured, rows, games, library, photosByDaypart, arTitles, gameFacts, provIcons,
         headlines, gamingNews, agenda, sports, gameStats, artworks, credits } }
   Asset paths are relative to the pack folder (or to `base`, itself relative to pack.js).
   Every field after provIcons is optional: a pack without them still works, and the screens say what is missing. */
import { arrange, exampleInputs, consoleOf } from './apps.js';
export const PACK_FORMAT = 'foyer-pack/1';

/* Fields that hold asset paths (a string, or an array of strings for screenshots). */
const PATH_FIELDS = ['hero', 'wide', 'plate', 'tile', 'cover', 'logo', 'logoAr', 'shots', 'full', 'thumb', 'icon', 'backdrop', 'still', 'still2', 'poster'];

/* A: artwork and metadata by key. C: curation (what is shown, in which order). Filled by usePack. */
export const A = { games: {}, titles: {}, photos: {}, icons: {} };
export const C = { name: '', APPS: [], ALL: [], PACK_APPS: [], PROV_ICON: {}, GAMES: [], LIBRARY: [], FEATURED: [], ROWS: [], PHOTOS: { dawn: [], day: [], dusk: [], night: [] },
  HEADLINES: [], GAMING_NEWS: [], AGENDA: [], SPORTS: [], STATS: {}, ARTWORKS: [], CREDITS: null };

/* Optional catalogue fields: keep only well-formed entries */
const str = x => typeof x === 'string' && x.trim() !== '';
const bi = x => x && typeof x === 'object' && (str(x.en) || str(x.ar));
const when = x => str(x) && !isNaN(new Date(x));
export const cleanNews = list => (Array.isArray(list) ? list : []).filter(h => h && str(h.title) && str(h.source))
  .map(h => ({ source: h.source, title: h.title, summary: str(h.summary) ? h.summary : '', url: str(h.url) ? h.url : '', published: when(h.published) ? h.published : null, lang: h.lang === 'ar' ? 'ar' : 'en', sample: !!h.sample }));
export const cleanAgenda = list => (Array.isArray(list) ? list : []).filter(e => e && /^\d{1,2}:\d{2}$/.test(e.time || '') && bi(e.title)).map(e => ({ time: e.time.padStart(5, '0'), title: e.title, sample: !!e.sample })).sort((a, b) => a.time.localeCompare(b.time));
export const cleanSports = list => (Array.isArray(list) ? list : []).filter(m => m && bi(m.home) && bi(m.away) && when(m.time)).map(m => ({ home: m.home, away: m.away, time: m.time, competition: bi(m.competition) ? m.competition : null, sample: !!m.sample })).sort((a, b) => new Date(a.time) - new Date(b.time));
export const cleanCredits = list => Array.isArray(list) ? list.filter(c => c && str(c.title)).map(c => ({ title: c.title, author: str(c.author) ? c.author : '', license: str(c.license) ? c.license : '', source: str(c.source) ? c.source : '' })) : null;

/* Try each pack URL in turn with a classic script (works from file:// too). Resolves to { pack, url } or null. */
export function loadPack(urls) {
  return urls.reduce((p, url) => p.then(found => found || new Promise(res => {
    delete window.FOYER_PACK;
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => res(window.FOYER_PACK ? { pack: window.FOYER_PACK, url: s.src } : null);
    s.onerror = () => { s.remove(); res(null); };
    document.head.appendChild(s);
  })), Promise.resolve(null));
}

/* Validate a pack, resolve its asset paths against packURL and apply its curation patches. Throws on a malformed pack. */
export function usePack(pack, packURL) {
  if (!pack || pack.format !== PACK_FORMAT) throw new Error(`Unsupported content pack format: ${pack && pack.format}`);
  const assets = pack.assets || {}, cat = pack.catalogue || {};
  const base = new URL(pack.base || './', packURL);
  const abs = p => typeof p === 'string' && p ? new URL(p, base).href : p;
  for (const kind of ['games', 'titles', 'photos', 'icons']) {
    const coll = assets[kind] || {};
    for (const x of Object.values(coll)) for (const f of PATH_FIELDS) if (f in x) x[f] = Array.isArray(x[f]) ? x[f].map(abs) : abs(x[f]);
    A[kind] = coll;
  }
  /* Arabic titles TMDB lacks (for Egyptian productions, their original titles) */
  for (const [k, v] of Object.entries(cat.arTitles || {})) if (A.titles[k]) A.titles[k].titleAr = v;
  for (const [k, x] of Object.entries(A.titles)) x.key = k;
  /* Games: facts and display names the artwork sources lack; trademark signs are dropped from every name */
  for (const [k, f] of Object.entries(cat.gameFacts || {})) if (A.games[k]) Object.assign(A.games[k], f);
  for (const [k, g] of Object.entries(A.games)) { g.key = k; g.name = String(g.name || k).replace(/[™®]/g, ''); }

  C.name = pack.name || '';
  C.PACK_APPS = [...(cat.apps || [])];
  C.PACK_APPS.push(...exampleInputs(C.PACK_APPS));
  applyApps({});
  C.PROV_ICON = cat.provIcons || {};
  C.GAMES = (cat.games || []).filter(k => A.games[k]);
  C.LIBRARY = (cat.library || Object.keys(A.games)).filter(k => A.games[k]);
  C.FEATURED = (cat.featured || []).filter(k => A.titles[k]);
  C.ROWS = (cat.rows || []).map(r => ({ ...r, items: r.items.filter(k => A.titles[k]) }));
  C.PHOTOS = Object.assign({ dawn: [], day: [], dusk: [], night: [] }, cat.photosByDaypart);
  C.HEADLINES = cleanNews(cat.headlines);
  C.GAMING_NEWS = cleanNews(cat.gamingNews);
  C.AGENDA = cleanAgenda(cat.agenda);
  C.SPORTS = cleanSports(cat.sports);
  C.STATS = cat.gameStats && typeof cat.gameStats === 'object' && !Array.isArray(cat.gameStats) ? Object.fromEntries(Object.entries(cat.gameStats).filter(([k, v]) => A.games[k] && v && typeof v === 'object')) : {};
  C.ARTWORKS = Array.isArray(cat.artworks) ? cat.artworks : [];
  C.CREDITS = cleanCredits(cat.credits);
  return { A, C };
}

/* Apply the owner's Apps & Inputs choices: C.ALL is every app in their order with input names, C.APPS what Home shows */
/* C.MISSING: catalogue apps the TV reported as not installed (filled on the TV only); Home leaves them out */
export function applyApps(prefs) { const r = arrange(C.PACK_APPS, prefs, A.icons); C.ALL = r.all; C.APPS = r.visible.filter(a => !C.MISSING?.has(a.id)); C.CONSOLE = consoleOf(r.all, prefs); }

export const T_ = k => A.titles[k], G_ = k => A.games[k], APP = id => C.ALL.find(a => a.id === id);

/* App Spotlight: titles streaming on this app (Egypt), featured first, then Arabic originals */
export function spot(app) {
  if (!app || !app.prov) return [];
  const all = Object.values(A.titles).filter(x => x.providersEG?.flatrate?.includes(app.prov));
  const rank = x => { const i = C.FEATURED.indexOf(x.key); return i < 0 ? 99 : i; };
  return all.sort((a, b) => rank(a) - rank(b) || (a.original_language === 'ar' ? -1 : 1)).slice(0, 6);
}
