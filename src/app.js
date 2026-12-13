/* Foyer: render, layers (overlays and modals), the action dispatcher and the boot sequence.
   On a webOS TV, opening apps, inputs and providers is real (src/platform/webos.js); in a browser it is simulated. */
import { tv, wrap, $, esc } from './core/dom.js';
import { S, V, initState, applyUrlState, save, roomOf } from './core/state.js';
import { ar, L, t, ttl } from './core/i18n.js';
import { clockHTML } from './core/format.js';
import { glass } from './core/glass.js';
import { bgFor, bgDefault } from './core/background.js';
import { setFocus, focusDefault, puck, pick, cands } from './core/focus.js';
import { toast, launchFx } from './core/motion.js';
import { key, bindInput } from './core/input.js';
import { measure, onLowered } from './core/perf.js';
import { sound } from './core/sound.js';
import { A, C, T_, G_, APP, applyApps } from './services/catalogue.js';
import { fetchWeather, tickWeather } from './services/weather.js';
import { cost } from './services/cost.js';
import { BUILTIN, tokenVars, VAR_NAMES } from './services/theme-io.js';
import * as rec from './services/recovery.js';
import { THEMES } from './themes/registry.js';
import { topHTML } from './ui/topbar.js';
import { I } from './ui/icons.js';
import { caps, realLayer } from './ui/reality.js';
import { howText, inputLabel } from './ui/inputs.js';
import { cinemaHTML, swapCinema } from './screens/cinema.js';
import { gameCenter, swapGameCenter } from './screens/game-center.js';
import { todayHTML, readerModal, setFeed, prayerRows } from './screens/today.js';
import { prayerGlance } from './screens/mirage.js';
import { prayerStrip } from './screens/diwan.js';
import { ccHTML, ccAction, syncVolume } from './overlays/control-center.js';
import { studioHTML, costLoop, setOpt, pickTheme, exportModal, importModal, importThemeText, importExample, downloadTheme, trial, endTrial, undoLowered } from './overlays/studio.js';
import { settingsHTML, settingsBack, enterPage, moveStart, toggleVis, setConsole, renameModal, setName, setX, saveSettingsFile, importSettingsText, applySettingsFile } from './overlays/settings.js';
import { titleModal, aboutModal, galleryModal, galleryStep, libraryModal } from './overlays/modals.js';
import { enterAmb, exitAmb, stepAmb } from './overlays/ambient.js';
import { onTV, launchApp, onRelaunch } from './platform/webos.js';
import { resolveApps, cachedApps, WEBOS_IDS } from './services/tv-apps.js';
import { bindLifecycle, onSleep, onWake, asleep } from './core/lifecycle.js';

/* The TV entry (app/index.html) is always full-screen TV; the preview (app/preview.html) can leave TV mode. */
let TV_ONLY = false;
const OVL = { cc: ccHTML, studio: studioHTML, settings: settingsHTML };

/* ---------- render ---------- */
function screenHTML() {
  if (V.screen === 'watch') return cinemaHTML();
  if (V.screen === 'play') return gameCenter('play');
  if (V.screen === 'today') return todayHTML();
  return THEMES[S.theme].home();
}
/* The theme's tokens as CSS custom properties: a built-in theme's colours (the same values its CSS has),
   or an imported theme's colours, bundled fonts, corner radius and type scale over its built-in layout */
const setVar = (k, v) => { v = String(v); if (tv.style.getPropertyValue(k) !== v) tv.style.setProperty(k, v); };
const setData = (k, v) => { if (tv.dataset[k] !== v) tv.dataset[k] = v; };
function applyTokens() {
  const tok = V.trial ? V.trial.data : S.useCustom && S.custom ? S.custom : null;
  const vars = tok ? tokenVars(tok.tokens, tok.preset, true) : tokenVars(BUILTIN[S.theme]?.tokens, S.theme, false);
  if (!vars['--acc']) vars['--acc'] = THEMES[S.theme].accent;
  /* only real differences reach the style: on the reference TV any change on #tv restyles every element */
  for (const n of VAR_NAMES) if (!(n in vars) && tv.style.getPropertyValue(n)) tv.style.removeProperty(n);
  for (const [k, v] of Object.entries(vars)) setVar(k, v);
  if (tv.hasAttribute('data-custom') !== !!tok) tv.toggleAttribute('data-custom', !!tok);
}
export function applySettings() {
  setData('theme', S.theme); setData('material', S.material); setData('motion', S.motion); setData('screen', V.screen);
  const dir = ar() ? 'rtl' : 'ltr'; if (tv.dir !== dir) tv.dir = dir; if (tv.lang !== S.lang) tv.lang = S.lang; if (document.documentElement.lang !== S.lang) document.documentElement.lang = S.lang;
  /* type scale for the seating distance, and a little larger for Arabic */
  const K = Math.min(1.3, Math.max(1, S.dist * 100 * 0.003675));
  setVar('--K', K.toFixed(3)); setVar('--L', ar() ? '1.1' : '1'); setVar('--dir', ar() ? '-1' : '1');
  applyTokens();
  tv.classList.toggle('real', !!S.real);
  document.querySelectorAll('[data-theme-pick]').forEach(b => b.classList.toggle('cur', !S.useCustom && b.dataset.themePick === S.theme));
}
function drawOv() { $('#ov').innerHTML = OVL[V.overlay](); $('#ov').className = 'open ov-' + V.overlay; caps($('#ov')); }
export function render(keepFocusId) {
  applySettings();
  $('#top').innerHTML = topHTML();
  $('#scr').innerHTML = screenHTML();
  if (V.overlay) drawOv();
  caps(); bgFor(bgDefault());
  requestAnimationFrame(() => { glass(); puck(); const k = keepFocusId && document.getElementById(keepFocusId); k ? setFocus(k, { silent: 1, keep: 1 }) : focusDefault(); });
}
/* Refresh the hero (and Arena's cards) for the new selection without redrawing the screen */
export function swapHero() {
  if (V.screen === 'watch') swapCinema();
  else if (V.screen === 'play') swapGameCenter();
  else if (V.screen === 'today') return;
  else THEMES[S.theme].swap();
  caps(); bgFor(bgDefault()); requestAnimationFrame(glass);
}
let heroT = 0;
export function queueHero() { clearTimeout(heroT); heroT = setTimeout(swapHero, 260); }   /* after the remote pauses: focus moves at once, the hero follows */

/* ---------- layers ---------- */
export function goScreen(s) { closeLayers(); V.screen = roomOf(s) || 'home'; if (V.screen !== 'home') { V.app = null; V.pgame = null; } render(); measure('room'); }
export function closeLayers() { V.overlay = null; V.modal = null; V.ovStack = []; V.moving = null; $('#ov').innerHTML = ''; $('#ov').className = ''; $('#md').innerHTML = ''; }
/* Overlays stack: Settings opened from Control Center goes back to Control Center, and so on toward Home */
export function openOv(kind) {
  if (V.overlay === kind) return closeOv();
  V.modal = null; $('#md').innerHTML = '';
  if (V.overlay) V.ovStack.push({ kind: V.overlay, focus: V.focus?.id }); else V.ret = V.focus?.id;
  V.overlay = kind; drawOv(); requestAnimationFrame(glass); focusDefault(); if (kind === 'studio') costLoop(); if (kind === 'cc') syncVolume();
}
export function closeOv() {
  V.moving = null;
  const prev = V.ovStack.pop();
  if (prev) { V.overlay = prev.kind; drawOv(); requestAnimationFrame(glass); const el = prev.focus && document.getElementById(prev.focus); el ? setFocus(el, { silent: 1, keep: 1 }) : focusDefault(); if (prev.kind === 'studio') costLoop(); return; }
  V.overlay = null; $('#ov').innerHTML = ''; $('#ov').className = ''; const r = V.ret && document.getElementById(V.ret); V.ret = null; r ? setFocus(r, { silent: 1, keep: 1 }) : focusDefault();
}
export function openModal(kind, html) { if (!V.modal) V.mret = V.focus?.id; V.modal = kind; $('#md').innerHTML = html; caps($('#md')); requestAnimationFrame(glass); focusDefault(); }
export function closeModal() { V.modal = null; $('#md').innerHTML = ''; const r = V.mret && document.getElementById(V.mret); r ? setFocus(r, { silent: 1, keep: 1 }) : focusDefault(); }
/* Back walks toward Home and never leaves Foyer */
export function back() {
  if (V.picOnly) return picOff();
  if (V.ambient) return exitAmb();
  if (V.modal) return closeModal();
  if (V.overlay === 'settings' && settingsBack()) return;
  if (V.overlay) return closeOv();
  if (V.screen !== 'home') return goScreen('home');
  focusDefault();
}
export function home() { if (V.picOnly) picOff(); if (V.ambient) exitAmb(); closeLayers(); if (V.screen !== 'home') goScreen('home'); else { V.app = null; render(); } }

/* ---------- show only the picture: the interface fades away; any key brings it back ---------- */
export function picOn() {
  closeLayers(); V.picOnly = true; tv.classList.add('pic');
  let p = $('#pic'); if (!p) { p = document.createElement('div'); p.id = 'pic'; tv.appendChild(p); }
  p.innerHTML = `<span>${t('picOnlySub')}</span>`;
}
export function picOff() { V.picOnly = false; tv.classList.remove('pic'); $('#pic')?.remove(); V.last = Date.now(); focusDefault(); }

/* ---------- Back five times within two seconds: Premiere with default glass and motion, Control Center open ---------- */
export function escapeToPremiere() {
  if (V.trial) endTrial(false, true);
  if (V.picOnly) picOff();
  if (V.ambient) exitAmb();
  closeLayers();
  S.theme = 'premiere'; S.useCustom = false; S.material = 'baked';
  S.motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'gentle' : 'full';
  save(); rec.reset(); V.screen = 'home'; V.app = null; V.pgame = null;
  render(); openOv('cc'); toast(t('escTitle'), t('escBody'), 'escape');
}
const recModal = () => `<div class="modal pk rec glass" role="dialog"><div class="imp-st warn">${I.warn}<span>${t('recTitle')}</span></div><p class="imp-why">${t('recBody')}</p>
  <div class="acts"><button class="btn pri" data-f id="rec-ok" data-a="close">${t('ok')}</button><button class="btn" data-f id="rec-st" data-a="recstudio">${I.brush}<span>${t('openStudio')}</span></button></div></div>`;

/* ---------- files chosen in the browser preview (theme.json, settings) ---------- */
function pickFile(kind) {
  let el = document.getElementById('fi-' + kind);
  if (!el) {
    el = document.createElement('input'); el.type = 'file'; el.accept = '.json,application/json'; el.id = 'fi-' + kind; el.hidden = true; document.body.appendChild(el);
    el.addEventListener('change', () => {
      const f = el.files[0]; el.value = ''; if (!f) return;
      if (f.size > 1048576) return toast(t('se_too_large'), esc(f.name));
      f.text().then(tx => kind === 'theme' ? importThemeText(tx, f.name) : importSettingsText(tx));
    });
  }
  el.click();
}

/* ---------- actions: data-a="kind:value:extra" ---------- */
export function act(a) {
  const [k, v, w] = a.split(':');
  const el = V.focus;
  if (k === 'nav') return goScreen(v);
  if (k === 'amb') return enterAmb();
  if (k === 'cc') return v ? ccAction(v, el) : openOv('cc');
  if (k === 'studio') return openOv('studio');
  if (k === 'settings') return openOv('settings');
  if (k === 'pagein') return enterPage(v);
  if (k === 'theme') return pickTheme(v);
  if (k === 'set') return setOpt(v, w);
  if (k === 'setx') return setX(v, w);
  if (k === 'move') return moveStart(v);
  if (k === 'vis') return toggleVis(v);
  if (k === 'console') return setConsole(v);
  if (k === 'rename') return openModal('rename', renameModal(v));
  if (k === 'name') return setName(v, w);
  if (k === 'savefile') return saveSettingsFile();
  if (k === 'pickset') return pickFile('settings');
  if (k === 'applyset') return applySettingsFile();
  if (k === 'pickth') return pickFile('theme');
  if (k === 'exth') return importExample();
  if (k === 'dltheme') return downloadTheme();
  if (k === 'undolower') return undoLowered();
  if (k === 'recstudio') { closeModal(); return openOv('studio'); }
  if (k === 'news') { const h = readerModal(+v); return h && openModal('reader', h); }
  if (k === 'feed') { const id = setFeed(v); caps($('#tdnews')); return setFocus(document.getElementById(id), { silent: 1, keep: 1 }); }
  if (k === 'planned') return toast(t('connectCal'), '', 'calendar');
  if (k === 'title') return openModal('title', titleModal(T_(v)));
  if (k === 'gabout') return openModal('about', aboutModal(G_(v)));
  if (k === 'keep') return endTrial(true);
  if (k === 'unkeep') return endTrial(false);
  if (k === 'shot') { V.gal = +w; V.galGame = v; return openModal('gal', galleryModal(G_(v))); }
  if (k === 'shots') { V.gal = 0; V.galGame = v; return openModal('gal', galleryModal(G_(v))); }
  if (k === 'galn' || k === 'galp') return galleryStep(k === 'galn' ? 1 : -1);
  if (k === 'lib') return openModal('lib', libraryModal());
  if (k === 'gogame') { closeLayers(); V.game = v; V.app = null; V.screen = 'play'; render(); return measure('room'); }
  if (k === 'close') return closeModal();
  if (k === 'export') return openModal('export', exportModal());
  if (k === 'import') { V.imp = null; return openModal('import', importModal()); }
  if (k === 'trial') return trial();
  if (k === 'watch') { const x = T_(w); const pk = C.PROV_ICON[v]; return launchFx(el, pk ? `background:#000 url('${A.icons[pk].icon}') center/30% no-repeat` : 'background:#000', () => openReal(appIdOf(APP(pk) || (pk && { id: pk })), () => toast(`${t('launching')} ${esc(v)}`, esc(ttl(x)), 'deeplink'))); }
  if (k === 'app') { const ap = APP(v); if (!ap) return; const ic = ap.icon && A.icons[ap.icon]; return launchFx(el, ic ? `background:${ic.accent || '#111'} url('${ic.icon}') center/34% no-repeat` : 'background:#111', () => openReal(appIdOf(ap), () => toast(ap.kind === 'input' ? `${t('switching')} ${esc(inputLabel(ap))}` : `${t('launching')} ${esc(L(ap.n))}`, ap.kind === 'input' ? esc(howText(ap)) : '', ap.cap))); }
  if (k === 'play') {
    const g = G_(v), con = C.CONSOLE;
    if (!con) return toast(t('noConsole'), t('noConsoleSub'), 'input');
    return launchFx(el?.classList.contains('tile') ? el : ($(`#g-${v}`) || el), `background:#000 url('${g.hero}') center/cover`, () => openReal(appIdOf(con), () => toast(`${t('switching')} ${esc(inputLabel(con))}`, `${esc(g.name)}. ${esc(howText(con))}`, 'input')));
  }
}
/* The webOS app ID behind a catalogue app or input: inputs are the HDMI apps; apps use the ID the TV confirmed */
function appIdOf(a) {
  if (!a) return null;
  if (a.kind === 'input') { const n = /HDMI\s*(\d)/i.exec([a.port, a.sub].flat().join(' ')); return n ? `com.webos.app.hdmi${n[1]}` : null; }
  return cachedApps()[a.id] || a.webos?.[0] || WEBOS_IDS[a.id]?.[0] || null;
}
/* On the TV: really open it, and say so if the TV refuses. In a browser: the simulated feedback, as before. */
function openReal(id, simulated) {
  if (!onTV()) return simulated();
  if (!id) return toast(t('notOnTV'), t('notOnTVSub'), 'launch');
  launchApp(id).catch(e => toast(t('openFailed'), esc(e.code === 'timeout' ? t('openTimeout') : String(e.message || e.code)), 'launch'));
}
export function activate() { const el = V.focus; if (!el) return; if (el.dataset.a) { sound('ok'); el.animate?.([{ scale: '1' }, { scale: '.96' }, { scale: '1' }], { duration: 160, composite: 'add' }); act(el.dataset.a); } }

/* ---------- TV mode: chrome-free, full screen when the browser allows it ---------- */
const fullscreen = () => { if (onTV()) return; if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); };
export function tvMode(on) {
  if (TV_ONLY) return fullscreen();
  const want = typeof on === 'boolean' ? on : !document.body.classList.contains('tvmode');
  document.body.classList.toggle('tvmode', want);
  if (want) { if (location.hash !== '#tv') history.replaceState(null, '', '#tv'); document.documentElement.requestFullscreen?.().catch(() => {}); }
  else { if (location.hash) history.replaceState(null, '', location.pathname + location.search); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
  setTimeout(fit, 60);
}

/* ---------- boot ---------- */
/* Scale the 1920x1080 plane to fit its frame, centred */
export function fit() { const W = wrap.clientWidth, H = wrap.clientHeight; V.scale = Math.min(W / 1920, H / 1080); tv.style.transform = `translate(${((W - 1920 * V.scale) / 2).toFixed(1)}px,${((H - 1080 * V.scale) / 2).toFixed(1)}px) scale(${V.scale})`; requestAnimationFrame(() => { glass(); puck(); }); }

export function boot() {
  TV_ONLY = document.body.dataset.entry === 'tv';
  initState(C);
  /* the last theme did not start cleanly, or Foyer is restarting in a loop: back to Premiere, and say why */
  const recovered = rec.onBoot();
  if (recovered) { S.theme = 'premiere'; S.useCustom = false; save(); }
  applyApps(S.apps);
  bindInput();
  document.getElementById('tvbtn')?.addEventListener('click', () => tvMode(true));
  if (TV_ONLY) { addEventListener('keydown', fullscreen, { once: true }); addEventListener('click', fullscreen, { once: true }); }
  new ResizeObserver(fit).observe(wrap);
  let glT = 0; tv.addEventListener('transitionend', e => { if (e.propertyName !== 'transform' && e.propertyName !== 'translate') return; clearTimeout(glT); glT = setTimeout(() => { glass(); realLayer(); }, 40); });
  if (location.hash === '#tv') document.body.classList.add('tvmode');
  const qp = new URLSearchParams(location.search);
  applyUrlState(qp, THEMES);
  fetchWeather();
  /* Hidden (PS5, Netflix…): stop Ambient and any theme trial; shown again: the idle clock restarts */
  bindLifecycle();
  onSleep(() => { if (V.ambient) exitAmb(); if (V.trial) endTrial(false); });
  onWake(() => { V.last = Date.now(); tickWeather(); });
  if (onTV()) {
    onRelaunch(() => { V.last = Date.now(); home(); });
    /* apps the TV does not have leave Home: the last answer now, a fresh one in the background */
    const hide = map => { C.MISSING = new Set(Object.entries(map || {}).filter(([, v]) => v === null).map(([k]) => k)); applyApps(S.apps); };
    hide(cachedApps());
    setTimeout(() => resolveApps(C.PACK_APPS).then(map => {
      const before = [...(C.MISSING || [])].join();
      hide(map);
      if ([...C.MISSING].join() !== before && V.screen === 'home' && !V.overlay && !V.modal && !V.ambient) render(V.focus?.id);
    }).catch(() => {}), 2500);
  }
  onLowered(() => { applySettings(); if (V.overlay) render(V.focus?.id); });
  fit(); render();
  if (recovered) setTimeout(() => openModal('recovery', recModal()), 350);
  else setTimeout(() => measure('start'), 1200);
  /* test hooks: ?ov=cc|studio|settings&page=apps&modal=<action>&focus=<id>&keys=down,down&amb=1 */
  setTimeout(() => {
    if (qp.get('ov')) openOv(qp.get('ov'));
    if (qp.get('modal')) act(qp.get('modal'));
    if (qp.get('focus')) { const el = document.getElementById(qp.get('focus')); if (el) setFocus(el, { silent: 1, keep: 1 }); }
    for (const d of (qp.get('keys') || '').split(',').filter(Boolean)) key(d);
    if (qp.get('amb')) enterAmb();
  }, 300);
  /* the clocks, prayer times and weather ages tick; two idle minutes on Home start Ambient */
  setInterval(() => {
    if (asleep()) return;   /* another app or input is in front: do nothing at all */
    const bgEl = document.getElementById('bg'), calm = Date.now() - V.last > 4000; if (bgEl && bgEl.classList.contains('drift') !== calm) bgEl.classList.toggle('drift', calm);
    const d = new Date(), minute = Math.floor(d.getTime() / 60000);
    /* text changes once a minute; rewriting it every tick cost a style and layout pass for nothing */
    if (minute !== V.minute || V.screen !== V.tickScreen) {
      V.minute = minute; V.tickScreen = V.screen;
      for (const id of ['clk', 'mclk', 'tdclk']) { const c = document.getElementById(id); if (c) c.innerHTML = clockHTML(d); }
      const mp = $('#mpr'); if (mp) mp.innerHTML = prayerStrip();
      const tp = $('#tdpr'); if (tp) tp.innerHTML = prayerRows();
      const pr = $('.glance.pr'); if (pr) pr.innerHTML = prayerGlance();
      if (V.ambient) { const c = $('#amb .amb-clk'); if (c) c.innerHTML = clockHTML(d); }
      tickWeather();
    }
    /* Ambient changes photo every 90 s; each photo drifts once (24 s) and then rests */
    if (V.ambient && Date.now() - (V.ambAt || 0) > 90000) { if (V.ambAt) stepAmb(1); V.ambAt = Date.now(); }
    if (!V.ambient) V.ambAt = 0;
    if (!V.ambient && !V.picOnly && !V.overlay && !V.modal && V.screen === 'home' && Date.now() - V.last > 120000) enterAmb();
  }, 5000);
  const loaded = () => { document.getElementById('stage').focus({ preventScroll: true }); glass(); };
  if (document.readyState === 'complete') loaded(); else addEventListener('load', loaded);
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__foyerReady = performance.now(); }));
  window.__foyer = { pick, setFocus, cands, V, S, render, cost, key, act, back, importThemeText, importSettingsText, escapeToPremiere };
}
