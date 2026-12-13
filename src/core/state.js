/* S: settings persisted in localStorage. V: view state for this session only. */
export const KEY = 'foyer-v2';
export const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
/* During a theme trial the theme being tried is never saved: a restart comes back to the owner's own theme */
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(V.trial ? { ...S, ...V.trial.prev } : S)); } catch (e) {} };

/* apps: the owner's order, hidden apps, input names (preset keys) and which input is the console.
   perf: whether Foyer may lower effects by itself, and what it lowered (for Undo).
   custom: an imported theme the owner kept ({ id, version, name, preset, tokens }); useCustom: it is the current theme. */
export const defaults = () => ({ theme: 'premiere', lang: 'en', digits: 'arab', material: 'baked', motion: 'full', dist: 2.5, real: false,
  sounds: false, loc: 'cairo', apps: { order: [], hidden: ['hdmi2', 'hdmi3'], names: {}, console: null }, custom: null, useCustom: false, perf: { auto: true, lowered: null } });
export const S = defaults();
export const V = { screen: 'home', focus: null, overlay: null, modal: null, rowMem: {}, last: 0, ambient: false, amb: 0, vol: 24, mute: false, scale: 1,
  feat: null, title: null, game: null, app: null, gal: 0, galGame: null, wx: null, wxState: 'loading', trial: null, bgSrc: null, grid: null, ret: null, mret: null,
  page: 'studio', moving: null, picOnly: false, feed: 'news', noPerf: false, ovStack: [], imp: null, setImp: null };

/* The rooms. Old names from earlier builds and links still work. */
export const ROOMS = ['home', 'watch', 'play', 'today'];
export const SCREEN_ALIAS = { cinema: 'watch', games: 'play', information: 'today', info: 'today' };
export const roomOf = s => { const x = SCREEN_ALIAS[s] || s; return ROOMS.includes(x) ? x : null; };

/* Saved settings over the defaults (nested objects are merged one level deep), then the first catalogue items as the starting selection. */
export function initState(C) {
  const saved = load(), d = defaults();
  Object.assign(S, d, saved);
  for (const k of ['apps', 'perf']) S[k] = Object.assign(d[k], saved[k] && typeof saved[k] === 'object' && !Array.isArray(saved[k]) ? saved[k] : {});
  for (const k of ['order', 'hidden']) if (!Array.isArray(S.apps[k])) S.apps[k] = d.apps[k];
  if (!S.apps.names || typeof S.apps.names !== 'object') S.apps.names = {};
  V.last = Date.now();
  V.feat = C.FEATURED[0]; V.title = C.ROWS[0]?.items[0]; V.game = C.GAMES[0];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && !saved.motion) S.motion = 'gentle';
}

/* URL parameters open any state directly (not saved): ?theme=arena&lang=ar&screen=today&app=netflix&ov=settings&page=apps&amb=1&real=1&perf=0 */
export function applyUrlState(qp, themes) {
  for (const k of ['theme', 'lang', 'motion', 'material', 'digits', 'loc']) if (qp.get(k)) S[k] = qp.get(k);
  if (qp.has('real')) S.real = qp.get('real') !== '0';
  if (qp.has('sounds')) S.sounds = qp.get('sounds') !== '0';
  if (qp.get('theme')) S.useCustom = false;
  if (!themes[S.theme]) S.theme = 'premiere';  /* saved state from an older build */
  for (const k of ['app', 'game', 'title', 'feat', 'pgame', 'page', 'feed']) if (qp.get(k)) V[k] = qp.get(k);
  if (qp.get('screen')) V.screen = roomOf(qp.get('screen')) || 'home';
  if (qp.get('perf') === '0') V.noPerf = true;
}
