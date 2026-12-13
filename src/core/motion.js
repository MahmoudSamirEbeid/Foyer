/* Toast and the launch transition (the focused card grows to fill the screen). */
import { tv, $, esc } from './dom.js';
import { S, V } from './state.js';
import { ar, L } from './i18n.js';
import { glass } from './glass.js';
import { CAP, REAL } from '../services/capabilities.js';

let toastT = 0;
/* With a capability key, the toast also says what really happens on the TV, and stays longer */
export function toast(title, body, cap) {
  const c = cap && CAP[cap], el = $('#toast');
  el.innerHTML = `<div class="ts glass"><b>${title}</b>${body ? `<span>${body}</span>` : ''}${c ? `<em class="st st-${c[0]}">${L(REAL[c[0]])}: ${esc(ar() ? c[2] : c[1])}</em>` : ''}</div>`;
  el.classList.add('show'); requestAnimationFrame(glass); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), c ? 6500 : 3200);
}

export function launchFx(from, bgCss, then) {
  if (S.motion === 'off' || !from) return then();
  const T = tv.getBoundingClientRect(), r = from.getBoundingClientRect(), s = V.scale, fx = $('#fx');
  const x = (r.left - T.left) / s, y = (r.top - T.top) / s, w = r.width / s, h = r.height / s;
  fx.innerHTML = `<div class="fx-c" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${bgCss}"></div><div class="fx-v"></div>`;
  const c = $('.fx-c', fx), v = $('.fx-v', fx), sx = 1920 / w, sy = 1080 / h, dur = S.motion === 'gentle' ? 380 : 620;
  c.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${960 - x - w / 2}px,${540 - y - h / 2}px) scale(${Math.max(sx, sy) * 1.05})`, opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
  v.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: dur, fill: 'forwards' }).onfinish = () => { then(); fx.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' }).onfinish = () => { fx.innerHTML = ''; fx.getAnimations().forEach(a => a.cancel()); }; };
}
