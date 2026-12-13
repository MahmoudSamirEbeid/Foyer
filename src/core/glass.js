/* Baked glass: line the pre-blurred plate up with the screen, and pick a veil from the luminance under each panel.
   V.grid is the background's 8x4 luminance grid from the content pack.
   Measured on the reference TV: reading each panel's position right after writing the previous one's forced a full
   layout per panel (368 forced layouts in 2.6 s of browsing). So all positions are read first, values are written only
   when they change, and calls within one frame run once. */
import { tv, $$ } from './dom.js';
import { V } from './state.js';

const set = (el, k, v) => { if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v); };

function run() {
  const els = $$('.glass'); if (!els.length) return;
  const T = tv.getBoundingClientRect(), s = V.scale || 1;
  const rects = els.map(g => g.getBoundingClientRect());   /* reads only: one layout at most */
  els.forEach((g, i) => {
    const r = rects[i]; if (!r.width) return;
    const x = (r.left - T.left) / s, y = (r.top - T.top) / s, w = r.width / s, h = r.height / s;
    set(g, '--plate', V.plate || 'none'); set(g, '--px', (-x).toFixed(1) + 'px'); set(g, '--py', (-y).toFixed(1) + 'px');
    if (V.grid) {
      let sum = 0, n = 0;
      for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 8; gx++) { const cx = (gx + .5) * 240, cy = (gy + .5) * 270; if (cx > x - 120 && cx < x + w + 120 && cy > y - 135 && cy < y + h + 135) { sum += V.grid[gy * 8 + gx]; n++; } }
      const l = n ? sum / n : .4; set(g, '--veil', Math.min(.5, Math.max(.08, (l - .2) * .8)).toFixed(2));
    }
  });
}

/* Coalesced: any number of calls in a frame do the work once, just before that frame paints */
let queued = false;
export function glass() {
  if (queued) return;
  if (typeof requestAnimationFrame !== 'function') return run();
  queued = true;
  requestAnimationFrame(() => { queued = false; run(); });
}
export const glassNow = run;
