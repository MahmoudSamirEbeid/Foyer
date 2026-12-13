/* Theme Studio: themes and options, the cost estimate, the effects Foyer lowered by itself (with Undo),
   theme export (a real foyer-theme/2 manifest, checked before it is offered) and import (checked with the
   engine's validator; only a passing theme on a built-in layout can be tried), and the 30-second trial. */
import { tv, $, esc } from '../core/dom.js';
import { S, V, save } from '../core/state.js';
import { L, t, tf } from '../core/i18n.js';
import { N } from '../core/format.js';
import { glass } from '../core/glass.js';
import { photoKey } from '../core/background.js';
import { setFocus, focusDefault } from '../core/focus.js';
import { toast } from '../core/motion.js';
import { undoLower, measure } from '../core/perf.js';
import { A } from '../services/catalogue.js';
import { cost } from '../services/cost.js';
import { BUILTIN, checkTheme, exportManifest, applicability, explain, keepable, usesPackageFiles, missingFonts, EXAMPLE_THEME } from '../services/theme-io.js';
import { markPending, markApplied, clearPending, whenHealthy, cancelHealthy } from '../services/recovery.js';
import { THEMES } from '../themes/registry.js';
import { I } from '../ui/icons.js';
import { img } from '../ui/artwork.js';
import { caps } from '../ui/reality.js';
import { render, closeModal, closeLayers, openModal } from '../app.js';
import { download } from './settings.js';

const preview = th => { const p = th.preview, x = (A[p.from] || {})[p.key ?? photoKey()]; return x && x[p.field]; };
/* The current theme's name: an imported theme's own, else the built-in's */
export const themeName = () => S.useCustom && S.custom ? L(S.custom.name) : L(THEMES[S.theme].name);

/* "Foyer lowered effects on this TV" with Undo, shown in Studio and in Settings */
export function loweredHTML() {
  const lw = S.perf?.lowered; if (!lw) return '';
  const what = `${t('material')}: ${t(lw.to.material === 'live' ? 'live' : lw.to.material)} · ${t('motion')}: ${t(lw.to.motion === 'off' ? 'none' : lw.to.motion)}`;
  return `<div class="lowered" data-cap="perffallback">${I.warn}<span><b>${t('lowered')}</b><small>${what}</small></span><button class="chip" data-f id="pf-undo" data-a="undolower">${t('undo')}</button></div>`;
}

export function studioHTML() {
  const cards = Object.entries(THEMES).map(([k, x]) => `<button class="th-c${!S.useCustom && S.theme === k ? ' cur' : ''}" data-f id="th-${k}" data-a="theme:${k}">${img(preview(x), 'art')}<span class="th-n th-${k}">${L(x.name)}</span><small>${L(x.description)}</small></button>`);
  if (S.custom) { const base = THEMES[S.custom.preset]; cards.push(`<button class="th-c th-cu${S.useCustom ? ' cur' : ''}" data-f id="th-custom" data-a="theme:custom" data-cap="themecheck" style="--cu-acc:${esc(S.custom.tokens.color.accent)};--cu-bg:${esc(S.custom.tokens.color.background)}">${img(preview(base), 'art')}<span class="th-n th-custom">${esc(L(S.custom.name))}</span><small>${t('imported')} · ${t('over')} ${L(base.name)}</small></button>`); }
  const chip = (g, v, n) => `<button class="chip${S[g] === v ? ' cur' : ''}" data-f id="o-${g}-${v}" data-a="set:${g}:${v}">${n}</button>`;
  const row = (n, chips, cap) => `<div class="opt"${cap ? ` data-cap="${cap}"` : ''}><span>${n}</span><div class="track">${chips}</div></div>`;
  return `<div class="studio glass" role="dialog" aria-label="${t('studio')}">
    <div class="st-h"><h2>${t('studio')}</h2>${loweredHTML()}</div>
    <div class="th-grid${cards.length > 4 ? ' five' : ''}" data-row="themes"><div class="track">${cards.join('')}</div></div>
    <div class="st-cols">
      <div class="opts">
        ${row(t('material'), chip('material', 'baked', t('baked')) + chip('material', 'live', t('live')) + chip('material', 'solid', t('solid')), S.material === 'live' ? 'liveblur' : 'glass')}
        ${row(t('motion'), chip('motion', 'full', t('full')) + chip('motion', 'gentle', t('gentle')) + chip('motion', 'off', t('none')))}
        ${row(t('language'), chip('lang', 'en', 'English') + chip('lang', 'ar', 'العربية'))}
        ${row(t('digits'), chip('digits', 'arab', '٠١٢٣') + chip('digits', 'latn', '0123'))}
        ${row(t('distance'), ['2', '2.5', '3'].map(m => `<button class="chip${String(S.dist) === m ? ' cur' : ''}" data-f id="o-dist-${m}" data-a="set:dist:${m}">${N(+m)} ${L(['m', 'م'])}</button>`).join(''), 'comfort')}
        ${row(t('labels'), chip('real', false, t('off')) + chip('real', true, t('on')))}
      </div>
      <div class="pkg">
        <div class="cost" id="cost" data-cap="cost">${costHTML()}</div>
        <div class="pk-b"><button class="btn" data-f id="st-exp" data-a="export" data-cap="export">${I.out}<span>${t('exportT')}</span></button><button class="btn" data-f id="st-imp" data-a="import" data-cap="export">${I.down}<span>${t('importT')}</span></button></div>
      </div>
    </div>
  </div>`;
}
function costHTML() {
  const c = cost();
  return `<div class="ck">${t('cost')}</div><div class="cg"><span>${t('imgMem')}</span><b>≈ ${N(Math.round(c.mb))} MB</b><span>${t('layers')}</span><b>${N(c.layers)}</b><span>${t('anims')}</span><b>${N(c.anims)}</b><span>${t('tier')}</span><b class="tier ${c.tier}">${t(c.tier)}</b></div><small>${t('estimate')}</small>`;
}
/* Refresh the estimate every second while the studio is open */
let costT = 0;
export function costLoop() { clearInterval(costT); costT = setInterval(() => { const c = $('#cost'); if (!c || V.overlay !== 'studio') return clearInterval(costT); c.innerHTML = costHTML(); }, 1000); }

/* set:<group>:<value> from a chip; redraws everything and keeps the studio open on the same chip */
export function setOpt(g, v) {
  if (g === 'real') v = v === 'true'; if (g === 'dist') v = +v;
  S[g] = v;
  if ((g === 'material' || g === 'motion') && S.perf?.lowered) S.perf = { ...S.perf, lowered: null };  /* the owner chose: nothing left to undo */
  save(); render(V.focus?.id);
}
export function openOvKeep(id) { render(id); }
export function undoLowered() { undoLower(); render(V.focus?.id === 'pf-undo' ? (V.overlay === 'studio' ? 'o-material-baked' : 'se-openst') : V.focus?.id); toast(t('undo'), `${t('material')}: ${t(S.material === 'live' ? 'live' : S.material)} · ${t('motion')}: ${t(S.motion === 'off' ? 'none' : S.motion)}`, 'perffallback'); }

/* Choosing a theme writes pendingTheme first; once it has drawn and run cleanly the change is recorded */
export function pickTheme(k) {
  if (k === 'custom' && !S.custom) return;
  S.useCustom = k === 'custom'; S.theme = k === 'custom' ? S.custom.preset : k;
  markPending(k === 'custom' ? S.custom.id : k);
  save(); V.app = null; V.screen = 'home'; render(`th-${k}`);
  whenHealthy(markApplied); measure('theme');
}

/* ---------- export ---------- */
let exportRaw = '', exportName = '';
export function exportModal() {
  const base = S.useCustom && S.custom ? S.custom : BUILTIN[S.theme];
  const m = base && exportManifest(S.useCustom ? 'custom' : S.theme, { material: S.material, motion: S.motion }, base);
  if (m && S.useCustom) m.id = `home.my-${S.custom.id.split('.').pop().replace(/[^a-z0-9-]/g, '') || 'theme'}`;
  exportRaw = m ? JSON.stringify(m, null, 2) + '\n' : ''; exportName = m ? `${m.id}.theme.json` : '';
  if (m) checkTheme(exportRaw).then(r => { if (V.modal !== 'export') return; const el = $('#ex-res'); if (!el) return; el.innerHTML = reportHTML(r, { exporting: true }); caps(el);
    if (r.ok) { $('#ex-acts').insertAdjacentHTML('afterbegin', `<button class="btn pri" data-f id="ex-dl" data-a="dltheme">${I.save}<span>${t('download')}</span></button>`); setFocus($('#ex-dl'), { silent: 1, keep: 1 }); } });
  return `<div class="modal pk ex glass" role="dialog"><h2>${t('exportT')} <small dir="auto">${m ? esc(L(m.name)) : ''}</small></h2><div class="pk-cols"><pre dir="ltr">${esc(exportRaw || 'This theme has no manifest loaded.')}</pre>
    <div class="pk-side"><div id="ex-res" class="imp-res"><p class="imp-why">${t('checking')}…</p></div>
      <p class="sub">${t('exportCheck')}. ${t('exportLicence')}</p>
      <p class="sub" data-cap="export">${t('tvPlannedQR')}</p>
      <div class="acts" id="ex-acts"><button class="btn ghost" data-f id="md-close" data-a="close">${t('close')}</button></div></div></div></div>`;
}
export function downloadTheme() { if (exportRaw) { download(exportName, exportRaw); toast(t('download'), exportName, 'export'); } }

/* ---------- import ---------- */
export function importModal() {
  if (V.imp?.report) return importReportModal();
  return `<div class="modal pk imp glass" role="dialog"><h2>${t('importT')}</h2>
    <p class="imp-why">${t('importIntro')}</p>
    <div class="acts"><button class="btn pri" data-f id="im-pick" data-a="pickth" data-cap="export">${I.file}<span>${t('chooseTheme')}</span></button><button class="btn" data-f id="im-ex" data-a="exth">${I.check}<span>${t('tryExample')}</span></button><button class="btn ghost" data-f id="md-close" data-a="close">${t('close')}</button></div></div>`;
}
/* A theme file was chosen (or the example, or a test handed text over): check it, then show the report */
export function importThemeText(raw, name = '') {
  V.imp = { raw, name, report: null };
  openModal('import', `<div class="modal pk imp glass" role="dialog"><h2>${t('importT')} <small dir="ltr">${esc(name)}</small></h2><p class="imp-why">${t('checking')}…</p></div>`);
  return checkTheme(raw).then(r => { if (V.imp?.raw !== raw) return; V.imp.report = r; openModal('import', importReportModal()); return r; });
}
export const importExample = () => importThemeText(JSON.stringify(EXAMPLE_THEME, null, 2), 'nile-night.theme.json');

function issues(list, cls, icon, max = 5) {
  const shown = list.slice(0, max).map(e => `<li class="${cls}">${icon}<span>${esc(L(explain(e)))}</span></li>`).join('');
  return shown + (list.length > max ? `<li class="${cls} more"><span>${esc(tf('andMore', { n: N(list.length - max) }))}</span></li>` : '');
}
function reportHTML(r, { exporting = false } = {}) {
  const info = r.info || {}, mb = info.estimatedDecodedMB;
  const cost = typeof mb === 'number' ? `<p class="imp-cost" data-cap="cost">${esc(tf('costMB', { mb: N(mb), tier: t(info.tier === 'high' ? 'high' : info.tier === 'medium' || info.tier === 'med' ? 'med' : 'low') }))}</p>` : '';
  return `<div class="imp-st ${r.ok ? 'ok' : 'bad'}" data-cap="themecheck">${r.ok ? I.check : I.cross}<span>${r.ok ? t('passes') : t('refused')}</span></div>
    ${r.errors.length || r.warnings.length ? `<ul class="checks imp-l">${issues(r.errors, 'bad', I.cross)}${issues(r.warnings, 'warn', I.warn, 3)}</ul>` : ''}
    ${cost}${info.digest && exporting ? `<p class="sub" dir="ltr">${t('digest')}: ${esc(info.digest.slice(0, 23))}…</p>` : ''}`;
}
function importReportModal() {
  const { report: r, name } = V.imp, m = r.manifest, ap = m && r.ok ? applicability(m) : null;
  const notes = [];
  if (m && r.ok) {
    if (ap.why === 'grid') notes.push(t('customPlanned'));
    else if (ap.why === 'preset') notes.push(tf('presetMissing', { p: m.preset }));
    if (usesPackageFiles(m)) notes.push(t('previewAssets'));
    const mf = missingFonts(m.tokens); if (mf.length) notes.push(tf('fontsMissing', { f: mf.join(', ') }));
    if (ap.ok) notes.push(t('ownerFx'));
    if (m.id === EXAMPLE_THEME.id) notes.unshift(t('exampleNote'));
  }
  const title = m?.name && typeof m.name === 'object' ? L(m.name) : name;
  const canTry = r.ok && ap?.ok;
  return `<div class="modal pk imp glass" role="dialog"><h2>${t('importT')}: <span dir="auto">${esc(title || '')}</span>${m?.preset && r.ok ? ` <small>${t('over')} ${esc(THEMES[m.preset] ? L(THEMES[m.preset].name) : m.preset)}</small>` : ''}</h2>
    <div class="imp-res">${reportHTML(r)}</div>
    ${notes.length ? `<ul class="imp-notes">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <div class="acts">${canTry ? `<button class="btn pri" data-f id="md-trial" data-a="trial" data-cap="themecheck">${I.play}<span>${t('tryIt')}</span></button>` : ''}<button class="btn${canTry ? '' : ' pri'}" data-f id="im-again" data-a="pickth">${I.file}<span>${t('another')}</span></button><button class="btn ghost" data-f id="md-close" data-a="close">${t('close')}</button></div></div>`;
}

/* ---------- trial: an imported theme's tokens over its built-in layout, for 30 seconds ---------- */
export function trial() {
  const m = V.imp?.report?.ok && applicability(V.imp.report.manifest).ok ? V.imp.report.manifest : EXAMPLE_THEME;
  const data = keepable(m);
  closeLayers(); if (V.trial) { clearInterval(V.trialT); }
  V.trial = { prev: { theme: S.theme, custom: S.custom, useCustom: S.useCustom }, data };
  V.trialN = 30; V.trialFocus = Date.now() + 1500;
  markPending(data.id, true);
  S.theme = data.preset; S.useCustom = false; V.screen = 'home'; V.app = null; tv.classList.add('trial');
  render(); trialBar(); measure('trial');
  clearInterval(V.trialT); V.trialT = setInterval(() => { if (--V.trialN <= 0) return endTrial(false); const c = $('#tb-n'); if (c) c.textContent = N(V.trialN); }, 1000);
}
function trialBar() {
  let b = $('#trialbar'); if (!V.trial) { b?.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'trialbar'; tv.appendChild(b); }
  b.innerHTML = `<div class="tb glass"><span class="tb-t">${t('trying')} <span dir="auto">${esc(L(V.trial.data.name))}</span></span><span class="tb-c">${t('returnsIn')} <b id="tb-n">${N(V.trialN)}</b> ${t('sec')}</span>
    <button class="btn pri" data-f id="tb-keep" data-a="keep">${t('keepTheme')}</button><button class="btn" data-f id="tb-back" data-a="unkeep">${t('goBackNow')}</button></div>`;
  requestAnimationFrame(() => { glass(); focusDefault(); });
}
/* quiet: Back x5 ends a trial on its way to Premiere, without a toast */
export function endTrial(keep, quiet = false) {
  if (!V.trial) return;
  clearInterval(V.trialT); const { prev, data } = V.trial; V.trial = null; tv.classList.remove('trial');
  if (keep) { S.custom = data; S.useCustom = true; S.theme = data.preset; }
  else Object.assign(S, prev);
  save(); trialBar();
  if (quiet) { clearPending(); return; }
  render();
  if (keep) whenHealthy(markApplied); else { cancelHealthy(); clearPending(); }
  toast(keep ? tf('themeKept', { name: L(data.name) }) : t('themeBack'), keep ? t('themeKeptSub') : t('themeBackSub'), 'themecheck');
}
export const sample = EXAMPLE_THEME;
