/* Settings, opened from Control Center: a rail of pages on the start side, the page beside it.
   Focusing a rail item shows its page at once; Back from a page returns to the rail, Back on the rail closes.
   Pages: Theme Studio, Apps & Inputs (show, hide, move, rename, console), Language & region, Backup,
   Credits, About. */
import { $, esc } from '../core/dom.js';
import { S, V, save } from '../core/state.js';
import { L, t } from '../core/i18n.js';
import { N, dateLong } from '../core/format.js';
import { glass } from '../core/glass.js';
import { setFocus, focusDefault } from '../core/focus.js';
import { toast } from '../core/motion.js';
import { photoKey } from '../core/background.js';
import { A, C, applyApps } from '../services/catalogue.js';
import { PRESETS, portOf, moveId, placeAt } from '../services/apps.js';
import { CITIES, COUNTRIES, city, methodName } from '../services/location.js';
import { exportSettings, checkSettings } from '../services/settings-io.js';
import { buildCredits, domain } from '../services/credits.js';
import { fetchWeather } from '../services/weather.js';
import { CAP, REAL } from '../services/capabilities.js';
import { markPending, markApplied, whenHealthy } from '../services/recovery.js';
import { VERSION } from '../core/version.js';
import { THEMES } from '../themes/registry.js';
import { I } from '../ui/icons.js';
import { img, appIcon } from '../ui/artwork.js';
import { caps } from '../ui/reality.js';
import { presetOf } from '../ui/inputs.js';
import { render, openModal, closeModal } from '../app.js';
import { loweredHTML, themeName } from './studio.js';

export const PAGES = [['studio', 'brush', 'studio', 'dStudio'], ['apps', 'apps', 'pApps', 'dApps'], ['lang', 'globe', 'pLang', 'dLang'], ['backup', 'save', 'pBackup', 'dBackup'], ['credits', 'heart', 'pCredits', 'dCredits'], ['about', 'info', 'pAbout', null]];
const pageOk = p => PAGES.some(x => x[0] === p) ? p : 'studio';

export function settingsHTML() {
  V.page = pageOk(V.page);
  const rail = PAGES.map(([id, ic, k]) => `<button class="se-p${V.page === id ? ' cur' : ''}" data-f id="sp-${id}" data-onf="page:${id}" data-a="pagein:${id}">${I[ic]}<span>${t(k)}</span></button>`).join('');
  return `<div class="settings glass" role="dialog" aria-label="${t('settings')}">
    <nav class="se-rail" data-entry="cur"><h2>${t('settings')}</h2>${rail}</nav>
    <section class="se-body" id="sebody">${pageHTML(V.page)}</section>
  </div>`;
}
function head(id) { const p = PAGES.find(x => x[0] === id); return `<header class="se-h"><h3>${t(p[2])}</h3>${p[3] ? `<p>${t(p[3])}</p>` : ''}</header>`; }
function pageHTML(id) { return head(id) + ({ studio: studioPage, apps: appsPage, lang: langPage, backup: backupPage, credits: creditsPage, about: aboutPage })[id](); }

/* Show a page without moving focus (a rail item was focused) */
export function showPage(p) {
  p = pageOk(p); if (V.page === p && $('#sebody')) return;
  V.page = p; const b = $('#sebody'); if (!b) return;
  b.innerHTML = pageHTML(p);
  document.querySelectorAll('#ov .se-p').forEach(x => x.classList.toggle('cur', x.id === `sp-${p}`));
  caps(b); requestAnimationFrame(glass);
}
/* Redraw the overlay and put focus back on the same element */
function redraw(id) { render(id); }

/* ---------- Theme Studio ---------- */
function studioPage() {
  const th = THEMES[S.theme], pv = th.preview, src = (A[pv.from] || {})[pv.key ?? photoKey()]?.[pv.field];
  return `<div class="se-cur">${img(src, 'art')}<div><small>${t('current')}</small><b class="th-${S.useCustom ? 'custom' : S.theme}">${esc(themeName())}</b><span>${S.useCustom && S.custom ? `${t('imported')} · ${t('over')} ${L(th.name)}` : L(th.description)}</span>
      <span class="se-fx">${t('material')}: ${t(S.material === 'live' ? 'live' : S.material)} · ${t('motion')}: ${t(S.motion === 'off' ? 'none' : S.motion)}</span></div></div>
    ${loweredHTML()}
    <div class="acts"><button class="btn pri" data-f id="se-openst" data-a="studio">${I.brush}<span>${t('openStudio')}</span></button><button class="btn" data-f id="se-imp" data-a="import" data-cap="export">${I.down}<span>${t('importT')}</span></button><button class="btn" data-f id="se-exp" data-a="export" data-cap="export">${I.out}<span>${t('exportT')}</span></button></div>`;
}

/* ---------- Apps & Inputs ---------- */
function appsPage() {
  const hidden = new Set(S.apps.hidden), con = C.CONSOLE?.id;
  const rows = C.ALL.map(a => {
    const on = !hidden.has(a.id), mv = V.moving?.id === a.id, input = a.kind === 'input';
    const sub = a.example ? `${portOf(a)} · ${t('exampleInput')}` : input ? (presetOf(a) && presetOf(a) !== 'port' ? portOf(a) : '') : '';
    return `<div class="ap-r${on ? '' : ' off'}${mv ? ' moving' : ''}" data-row="ap-${a.id}"><div class="track">
      <button class="ap-m" data-f id="ap-${a.id}" data-a="move:${a.id}" data-cap="${a.example ? 'inputlist' : 'appsettings'}" aria-label="${esc(L(a.n))}"><i class="ap-dr">${I.drag}</i>${appIcon(a, 'ap-ico')}<span><b>${esc(L(a.n))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${mv ? `<em>${t('moving')}</em>` : ''}</button>
      <button class="chip ap-v${on ? ' cur' : ''}" data-f id="apv-${a.id}" data-a="vis:${a.id}">${on ? I.eye : I.eyeoff}<span>${on ? t('onHome') : t('hiddenApp')}</span></button>
      ${input ? `<button class="chip" data-f id="apn-${a.id}" data-a="rename:${a.id}">${I.edit}<span>${t('rename')}</span></button>
      <button class="chip${a.id === con ? ' cur' : ''}" data-f id="apc-${a.id}" data-a="console:${a.id}">${a.id === con ? `${I.check}<span>${t('consoleFor')}</span>` : `${I.pad}<span>${t('useConsole')}</span>`}</button>` : ''}
    </div></div>`;
  }).join('');
  return `<p class="se-hint">${I.drag}<span>${t('moveHint')}</span></p><div class="se-vp ap-vp"><div class="ap-list" data-vs data-top="0">${rows}</div></div>`;
}
/* Move mode: OK picks the item up, arrows move it, OK puts it down, Back cancels */
export function moveStart(id) { V.moving = { id, orig: C.ALL.map(a => a.id) }; redraw(`ap-${id}`); }
export function moveStep(d) {
  const m = V.moving; if (!m) return;
  const order = C.ALL.map(a => a.id), next = moveId(order, m.id, d);
  if (next.join() === order.join()) return false;
  S.apps.order = next; applyApps(S.apps); redraw(`ap-${m.id}`); return true;
}
export function moveEnd(keep, at) {
  const m = V.moving; if (!m) return;
  if (at && at !== m.id) S.apps.order = placeAt(C.ALL.map(a => a.id), m.id, at);
  if (!keep) S.apps.order = m.orig;
  V.moving = null; applyApps(S.apps); save(); redraw(`ap-${m.id}`);
}
export function toggleVis(id) {
  const h = new Set(S.apps.hidden); h.has(id) ? h.delete(id) : h.add(id);
  S.apps.hidden = [...h]; applyApps(S.apps); save(); redraw(`apv-${id}`);
}
export function setConsole(id) { S.apps.console = id; applyApps(S.apps); save(); redraw(`apc-${id}`); }
export function renameModal(id) {
  const a = C.ALL.find(x => x.id === id); if (!a) return '';
  const cur = S.apps.names[id] || presetOf(a) || 'port', port = portOf(a);
  const chips = PRESETS.map(p => `<button class="chip${p.id === cur ? ' cur' : ''}" data-f${p.id === cur ? ' data-first' : ''} id="rn-${p.id}" data-a="name:${id}:${p.id}">${esc(p.id === 'port' ? port : L(p.n))}</button>`).join('');
  return `<div class="modal pk rn glass" role="dialog"><h2>${t('renameTitle')} <small dir="ltr">${esc(port)}</small></h2>
    <div class="rn-g" data-row="rn">${chips}</div>
    <p class="rn-note" data-cap="appsettings">${L(CAP.appsettings.slice(1))}</p>
    <div class="acts"><button class="btn ghost" data-f id="md-close" data-a="close">${t('cancel')}</button></div></div>`;
}
export function setName(id, p) { if (p) S.apps.names[id] = p; applyApps(S.apps); save(); closeModal(); redraw(`apn-${id}`); }

/* ---------- Language & region ---------- */
function langPage() {
  const chip = (k, v, n, cur) => `<button class="chip${cur ? ' cur' : ''}" data-f id="sx-${k}-${v}" data-a="setx:${k}:${v}">${n}</button>`;
  const row = (n, chips, cap) => `<div class="opt"${cap ? ` data-cap="${cap}"` : ''}><span>${n}</span><div class="track">${chips}</div></div>`;
  const cities = Object.entries(COUNTRIES).map(([cc, c]) => row(L(c.n), CITIES.filter(x => x.cc === cc).map(x => chip('loc', x.id, esc(L(x.n)), S.loc === x.id)).join(''), 'location')).join('');
  return `${row(t('language'), chip('lang', 'en', 'English', S.lang === 'en') + chip('lang', 'ar', 'العربية', S.lang === 'ar'))}
    ${row(t('digits'), chip('digits', 'arab', '٠١٢٣', S.digits === 'arab') + chip('digits', 'latn', '0123', S.digits === 'latn'))}
    <h4 class="se-sub">${I.globe}<span>${t('city')}: ${esc(L(city().n))}</span></h4>${cities}
    <p class="se-note">${t('method')}: ${esc(L(methodName()))}. ${t('cityNote')}</p>`;
}
export function setX(k, v) {
  const id = V.focus?.id;
  if (k === 'real') S.real = !S.real;
  else S[k] = v;
  save();
  if (k === 'loc') fetchWeather();
  redraw(id);
}

/* ---------- Backup ---------- */
function backupPage() {
  return `<div class="se-block"><h4>${I.save}<span>${t('exportSet')}</span></h4><p>${t('exportSetD')}</p>
      <div class="acts"><button class="btn pri" data-f id="se-dl" data-a="savefile" data-cap="backup">${I.save}<span>${t('exportSet')}</span></button><span class="se-tv">${t('tvPlannedQR')}</span></div></div>
    <div class="se-block"><h4>${I.file}<span>${t('importSet')}</span></h4><p>${t('importSetD')}</p>
      <div class="acts"><button class="btn" data-f id="se-ul" data-a="pickset" data-cap="backup">${I.file}<span>${t('importSet')}</span></button></div></div>`;
}
export function download(name, text) {
  const u = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
export function saveSettingsFile() { download('foyer-settings.json', JSON.stringify(exportSettings(S, { version: VERSION }), null, 2) + '\n'); toast(t('exportSet'), 'foyer-settings.json', 'backup'); }
const ctx = () => ({ themes: Object.keys(THEMES), cities: CITIES.map(c => c.id), apps: C.ALL.map(a => a.id), inputs: C.ALL.filter(a => a.kind === 'input').map(a => a.id), presets: PRESETS.map(p => p.id) });
/* A settings file was chosen (or handed over by a test): check it and show what would change */
export function importSettingsText(text) { V.setImp = { r: checkSettings(text, S, ctx()), doc: (() => { try { return JSON.parse(text); } catch (e) { return null; } })() }; openModal('setimp', setImpModal()); }

const keyName = k => ({ theme: t('themes'), lang: t('language'), digits: t('digits'), material: t('material'), motion: t('motion'), dist: t('distance'), real: t('labels'), sounds: t('sounds'), loc: t('city'),
  'apps.order': t('k_order'), 'apps.hidden': t('k_hidden'), 'apps.names': t('k_names'), 'apps.console': t('consoleFor'), apps: t('pApps'), 'apps.names.x': t('k_names'), perfAuto: t('k_perfAuto') })[k] || k;
function valName(k, v) {
  if (v === null || v === undefined) return '–';
  if (k === 'theme') return L(THEMES[v]?.name) || v;
  if (k === 'lang') return v === 'ar' ? 'العربية' : 'English';
  if (k === 'digits') return v === 'arab' ? '٠١٢٣' : '0123';
  if (k === 'material') return t(v === 'live' ? 'live' : v);
  if (k === 'motion') return t(v === 'off' ? 'none' : v);
  if (k === 'dist') return `${N(v)} ${L(['m', 'م'])}`;
  if (typeof v === 'boolean') return v ? t('on') : t('off');
  if (k === 'loc') return L(CITIES.find(c => c.id === v)?.n) || v;
  if (k === 'apps.console') return L(C.ALL.find(a => a.id === v)?.n) || v;
  if (k === 'apps.hidden') return N(v);
  return String(v);
}
function setImpModal() {
  const { r, doc } = V.setImp;
  if (!r.ok) {
    const e = r.errors[0];
    return `<div class="modal pk sim glass" role="dialog"><h2>${t('setImpTitle')}</h2><div class="imp-st bad">${I.cross}<span>${t('cantUse')}</span></div>
      <p class="imp-why">${t('se_' + e.code.replace(/-/g, '_'))}</p>
      <div class="acts"><button class="btn pri" data-f id="si-again" data-a="pickset">${I.file}<span>${t('another')}</span></button><button class="btn ghost" data-f id="md-close" data-a="close">${t('close')}</button></div></div>`;
  }
  const ch = r.changes.map(c => {
    const v = c.key === 'apps.order' ? t('newOrder') : c.key === 'apps.names' ? Object.entries(c.to || {}).map(([id, p]) => `${portOf(C.ALL.find(a => a.id === id) || { id })} → ${p === 'port' ? portOf(C.ALL.find(a => a.id === id) || { id }) : L(PRESETS.find(x => x.id === p)?.n)}`).join(', ') || '–'
      : `${esc(valName(c.key, c.from))} → <b>${esc(valName(c.key, c.to))}</b>`;
    return `<li>${I.check}<span><em>${esc(keyName(c.key))}</em>${v}</span></li>`;
  }).join('');
  const ig = r.ignored.map(i => `<li>${I.warn}<span><em>${esc(keyName(i.key))}</em>${t(i.code === 'unknown-key' ? 'se_unknown' : i.code === 'unknown-apps' ? 'se_unknown_apps' : 'se_bad')}${i.detail ? ` <code dir="ltr">${esc(i.detail)}</code>` : ''}</span></li>`).join('');
  const when = doc?.exported && !isNaN(new Date(doc.exported)) ? `${t('exportedOn')} ${esc(dateLong(new Date(doc.exported)))}${doc.version ? ` · Foyer ${esc(String(doc.version).slice(0, 20))}` : ''}` : '';
  return `<div class="modal pk sim glass" role="dialog"><h2>${t('setImpTitle')} ${when ? `<small>${when}</small>` : ''}</h2>
    ${r.changes.length ? `<h4 class="imp-h">${t('willChange')}</h4><ul class="checks imp-l">${ch}</ul>` : `<p class="imp-why">${t('sameSet')}</p>`}
    ${r.ignored.length ? `<h4 class="imp-h">${t('ignored')}</h4><ul class="checks imp-l">${ig}</ul>` : ''}
    <div class="acts">${r.changes.length ? `<button class="btn pri" data-f id="si-apply" data-a="applyset">${I.check}<span>${t('applySet')}</span></button>` : ''}<button class="btn ghost" data-f id="md-close" data-a="close">${t('cancel')}</button></div></div>`;
}
export function applySettingsFile() {
  const r = V.setImp?.r; if (!r?.ok) return;
  const n = { ...r.next }, themeChanged = 'theme' in n && n.theme !== S.theme, locChanged = 'loc' in n && n.loc !== S.loc;
  if (n.apps) { S.apps = n.apps; delete n.apps; }
  if ('perfAuto' in n) { S.perf = { ...S.perf, auto: n.perfAuto }; delete n.perfAuto; }
  Object.assign(S, n);
  if (themeChanged) { S.useCustom = false; markPending(S.theme); }
  applyApps(S.apps); save(); V.setImp = null; closeModal();
  if (locChanged) fetchWeather();
  render('se-ul'); if (themeChanged) whenHealthy(markApplied);
  toast(t('setApplied'), '', 'backup');
}

/* ---------- Credits ---------- */
function creditsPage() {
  const c = buildCredits({ credits: C.CREDITS, photos: A.photos, titles: A.titles, headlines: C.HEADLINES, gamingNews: C.GAMING_NEWS });
  const item = (i, title, detail, src, lic) => `<button class="cr-i" data-f id="cr-${i}"><b dir="auto">${esc(title)}</b><span dir="auto">${esc(detail)}</span>${lic || src ? `<small dir="ltr">${[lic, domain(src)].filter(Boolean).map(esc).join(' · ')}</small>` : ''}</button>`;
  let i = 0;
  const data = c.data.map(d => item(i++, L(d.t), L(d.d), d.src, '')).join('');
  const art = c.art.length ? c.art.map(a => item(i++, a.title, a.author, a.source, a.license)).join('') : `<p class="se-note">${t('noCredits')}</p>`;
  const fonts = c.fonts.map(f => item(i++, f.title, f.author, '', f.license)).join('');
  return `<div class="se-vp cr-vp"><div class="cr-list" data-vs data-top="56">
    <h4 class="se-sub">${t('cData')}</h4>${data}<h4 class="se-sub">${t('cArt')}</h4>${art}<h4 class="se-sub">${t('cFonts')}</h4>${fonts}</div></div>`;
}

/* ---------- About ---------- */
function aboutPage() {
  const leg = Object.keys(REAL).map(k => `<li><i class="rb-b rb-d rb-${k}"></i><b>${L(REAL[k])}</b><span>${t('lg_' + k)}</span></li>`).join('');
  return `<dl class="ab-f"><dt>${t('version')}</dt><dd dir="ltr">Foyer ${esc(VERSION)}</dd><dt>${t('pack')}</dt><dd dir="auto">${esc(C.name || '–')}</dd></dl>
    <h4 class="se-sub">${t('legend')}</h4><ul class="ab-leg">${leg}</ul>
    <div class="acts"><button class="btn" data-f id="ab-real" data-a="setx:real:toggle">${I.info}<span>${t('labels')}: ${S.real ? t('on') : t('off')}</span></button></div>
    <p class="se-note ab-legal">${t('notAffiliated')}</p>`;
}

/* Back inside Settings: from a page to the rail; from the rail, close */
export function settingsBack() {
  if (V.moving) { moveEnd(false); return true; }
  const f = V.focus;
  if (f && f.closest('#sebody')) { const r = $(`#sp-${V.page}`); if (r) { setFocus(r, { silent: 1, keep: 1 }); return true; } }
  return false;
}
/* OK on a rail item: into the page, on its first control */
export function enterPage(p) { showPage(p); const el = $('#sebody [data-f]'); el ? setFocus(el) : focusDefault(); }

export const pageNames = () => PAGES.map(p => p[0]);
