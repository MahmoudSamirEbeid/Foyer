/* Self-measured performance fallback. After each room change and theme change Foyer times its own frames
   for 3 s; if more than 20 % of them are slow it lowers glass (live, baked, solid), then motion (full, gentle, off),
   remembers that, and Theme Studio offers to undo it. Thresholds are not yet calibrated on a TV.
   The decision is pure (decideStep); measure() is the browser part. */
import { S, V, save } from './state.js';

export const MATERIAL_STEPS = ['live', 'baked', 'solid'];
export const MOTION_STEPS = ['full', 'gentle', 'off'];

/* A frame is slow when it takes more than 33 ms, or 1.5 times the display's own median frame on a
   panel that refreshes at 30 Hz (where every frame takes 33 ms and none of them is a stutter). */
export function slowShare(intervals, slowMs = 33) {
  const xs = intervals.filter(x => x > 0 && Number.isFinite(x));
  if (!xs.length) return 0;
  const med = [...xs].sort((a, b) => a - b)[xs.length >> 1];
  const limit = Math.max(slowMs, med * 1.5);
  return xs.filter(x => x > limit).length / xs.length;
}

/* The next, cheaper setting, or null when nothing is left to lower */
export function stepDown({ material, motion }) {
  const mi = MATERIAL_STEPS.indexOf(material);
  if (mi >= 0 && mi < MATERIAL_STEPS.length - 1) return { material: MATERIAL_STEPS[mi + 1], motion };
  const vi = MOTION_STEPS.indexOf(motion);
  if (vi >= 0 && vi < MOTION_STEPS.length - 1) return { material, motion: MOTION_STEPS[vi + 1] };
  return null;
}

/* intervals: frame-to-frame times in ms. Fewer than `minFrames` frames says nothing (the page was hidden). */
export function decideStep(intervals, cur, { share = 0.2, minFrames = 30, slowMs = 33 } = {}) {
  if (intervals.length < minFrames) return null;
  return slowShare(intervals, slowMs) > share ? stepDown(cur) : null;
}

let run = 0;
export function measure(reason, ms = 3000) {
  if (V.noPerf || S.perf?.auto === false || typeof requestAnimationFrame !== 'function' || document.hidden) return;
  const id = ++run, xs = []; let last = 0;
  const end = performance.now() + ms;
  const tick = t => {
    if (id !== run) return;
    if (last) xs.push(t - last); last = t;
    if (t < end && !document.hidden) return requestAnimationFrame(tick);
    if (document.hidden) return;
    const cur = { material: S.material, motion: S.motion }, next = decideStep(xs, cur);
    V.perfLast = { reason, frames: xs.length, slow: Math.round(slowShare(xs) * 100), at: Date.now(), stepped: !!next };
    if (!next) return;
    const first = S.perf?.lowered?.from || cur;
    S.material = next.material; S.motion = next.motion;
    S.perf = { auto: true, lowered: { from: first, to: next, at: Date.now() } };
    save(); onLower?.(next);
  };
  requestAnimationFrame(tick);
}
export function stopMeasure() { run++; }

/* The app registers what to redraw after lowering (avoids importing app.js here) */
let onLower = null;
export function onLowered(fn) { onLower = fn; }

/* Undo puts the owner's settings back and stops lowering them automatically */
export function undoLower() {
  const lw = S.perf?.lowered; if (!lw) return false;
  S.material = lw.from.material; S.motion = lw.from.motion;
  S.perf = { auto: false, lowered: null }; save();
  return true;
}
