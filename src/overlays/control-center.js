/* Control Center: volume, sound output, inputs, the LG settings Foyer can reach, "show only the picture",
   interface sounds, Theme Studio and Settings. Actions are simulated. */
import { $ } from '../core/dom.js';
import { S, V, save } from '../core/state.js';
import { L, t } from '../core/i18n.js';
import { N } from '../core/format.js';
import { glass } from '../core/glass.js';
import { setFocus } from '../core/focus.js';
import { toast } from '../core/motion.js';
import { sound } from '../core/sound.js';
import { C } from '../services/catalogue.js';
import { I } from '../ui/icons.js';
import { caps } from '../ui/reality.js';
import { inputLabel } from '../ui/inputs.js';
import { picOn } from '../app.js';

export function ccHTML() {
  const ic = (id, icon, n, s, a, cap, cls = '') => `<button class="cc-t ${cls}" data-f id="${id}" data-a="${a}"${cap ? ` data-cap="${cap}"` : ''}><i>${icon}</i><span><b>${n}</b>${s ? `<small>${s}</small>` : ''}</span></button>`;
  const con = C.CONSOLE;
  return `<div class="sheet cc glass" role="dialog" aria-label="${t('cc')}">
    <h2>${t('cc')}</h2>
    <div class="cc-vol" data-f id="cc-vol" data-slider="1" data-cap="volume"><i>${V.mute ? I.mute : I.speaker}</i><span class="lab">${t('volume')}</span><span class="bar"><i style="width:${V.vol}%"></i></span><b>${N(V.vol)}</b></div>
    <div class="cc-g">
      ${ic('cc-mute', I.mute, t('mute'), V.mute ? t('on') : t('off'), 'cc:mute', 'volume')}
      ${ic('cc-out', I.speaker, t('output'), t('speakers'), 'cc:output', 'output')}
      ${ic('cc-in', I.hdmi, t('inputs'), con ? inputLabel(con) : '–', con ? `app:${con.id}` : 'settings', 'input')}
      ${ic('cc-pic', I.picture, t('picture'), t('pictureSub'), 'cc:picture', 'picture')}
      ${ic('cc-off', I.screen, t('screenOff'), '', 'cc:screenoff', 'screenoff')}
      ${ic('cc-amb', I.moon, t('ambient'), '', 'amb', 'ambient')}
      ${ic('cc-only', I.frame, t('picOnlyT'), t('picOnlyHint'), 'cc:piconly', 'pictureonly')}
      ${ic('cc-snd', I.note, t('sounds'), S.sounds ? t('on') : t('off'), 'cc:sounds', 'sounds')}
      ${ic('cc-st', I.brush, t('studio'), '', 'studio', 'theme')}
      ${ic('cc-set', I.gear, t('settings'), '', 'settings', 'appsettings')}
      ${ic('cc-lg', I.home, t('restore'), t('restoreSub'), 'cc:restore', 'restore', 'wide')}
    </div>
  </div>`;
}

/* The volume slider takes left/right while focused */
export function slide(d) { V.vol = Math.max(0, Math.min(100, V.vol + d * 2)); V.mute = false; const s = $('#cc-vol'); if (s) { $('.bar i', s).style.width = V.vol + '%'; $('b', s).textContent = N(V.vol); } }

/* Redraw the sheet in place, focus on the same tile */
function redraw(id) { $('#ov').innerHTML = ccHTML(); caps($('#ov')); glass(); setFocus(document.getElementById(id), { silent: 1, keep: 1 }); }

/* cc:<v> actions; mute and sounds redraw the sheet in place, the rest explain what would happen on the TV */
export function ccAction(v, el) {
  if (v === 'mute') { V.mute = !V.mute; return redraw(el?.id); }
  if (v === 'sounds') { S.sounds = !S.sounds; save(); redraw(el?.id); return sound('ok'); }
  if (v === 'piconly') return picOn();
  const M = { output: ['Sound output', 'مخرج الصوت', 'output'], picture: ['Opening LG picture settings', 'فتح إعدادات الصورة في LG', 'picture'], sleep: ['Sleep timer', 'مؤقت النوم', 'sleep'], screenoff: ['Screen off, sound stays on', 'إطفاء الشاشة مع بقاء الصوت', 'screenoff'], restore: ['Home now opens LG Home', 'زر الرئيسية يفتح واجهة LG الآن', 'restore'] }[v];
  return M && toast(L([M[0], M[1]]), '', M[2]);
}
