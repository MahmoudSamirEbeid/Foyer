/* Reality labels: every element with data-cap carries its status from the register; with S.real on, a badge layer marks them. */
import { tv, $, $$, esc } from '../core/dom.js';
import { S, V } from '../core/state.js';
import { ar, L } from '../core/i18n.js';
import { rTV, scope } from '../core/focus.js';
import { CAP, REAL } from '../services/capabilities.js';

export function caps(root = tv) { for (const el of $$('[data-cap]', root)) { const c = CAP[el.dataset.cap]; if (!c) continue; el.dataset.caps = c[0]; el.dataset.capl = L(REAL[c[0]]); el.title = ar() ? c[2] : c[1]; } }

/* Debounced: a dot on each labelled element in the active layer, the full label on the focused one */
let rlT = 0;
export function realLayer() {
  clearTimeout(rlT); rlT = setTimeout(() => {
    const rl = $('#rl'); if (!rl) return; if (!S.real || V.ambient) { rl.innerHTML = ''; return; }
    const sc = scope(), out = [];
    for (const e of $$('[data-caps]')) {
      if (sc ? !sc.contains(e) : e.closest('#ov,#md,#amb,#toast')) continue;
      const r = rTV(e); if (r.r - r.l < 4 || r.r < 0 || r.l > 1920 || r.b < 0 || r.t > 1080) continue;
      const f = e === V.focus || e.contains(V.focus), x = ar() ? r.l + 14 : r.r - 14;
      out.push(f ? `<span class="rb-b rb-${e.dataset.caps}" style="left:${x.toFixed(0)}px;top:${r.t.toFixed(0)}px">${esc(e.dataset.capl)}</span>` : `<span class="rb-b rb-d rb-${e.dataset.caps}" style="left:${x.toFixed(0)}px;top:${r.t.toFixed(0)}px"></span>`);
    }
    rl.innerHTML = out.join('');
  }, 360);
}
