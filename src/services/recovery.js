/* Theme recovery. Before a theme is tried or applied Foyer writes pendingTheme; it is cleared once the theme has
   drawn and run for a moment, or when a trial ends. On start:
     - a pendingTheme still set means the last theme did not start cleanly (or Foyer restarted during a trial);
     - two starts within 60 s of a theme change mean a restart loop.
   Either way Foyer goes back to Premiere and says why. decide() is pure; the rest reads and writes localStorage. */
export const RKEY = 'foyer-recovery';
export const LOOP_MS = 60e3;

/* rec = { pending: { id, at, trial } | null, changedAt: ms | null, boots: [ms] } */
export function decide(rec, now) {
  const r = rec && typeof rec === 'object' ? rec : {};
  const boots = (Array.isArray(r.boots) ? r.boots : []).filter(x => typeof x === 'number' && now - x < LOOP_MS && x <= now).concat(now);
  const recent = typeof r.changedAt === 'number' && now - r.changedAt >= 0 && now - r.changedAt < LOOP_MS;
  const since = recent ? boots.filter(x => x >= r.changedAt).length : 0;
  const reason = r.pending ? 'pending' : since >= 2 ? 'loop' : null;
  return { reason, next: reason ? { pending: null, changedAt: null, boots: [] } : { pending: null, changedAt: recent ? r.changedAt : null, boots } };
}

const read = () => { try { return JSON.parse(localStorage.getItem(RKEY)) || {}; } catch (e) { return {}; } };
const write = r => { try { localStorage.setItem(RKEY, JSON.stringify(r)); } catch (e) {} };

/* Called once at start, before the first render. Returns the reason to revert, or null. Keeps the pending
   flag out of the record it writes back, so a revert happens once. */
export function onBoot(now = Date.now()) { const { reason, next } = decide(read(), now); write(next); return reason; }

export function markPending(id, trial = false) { const r = read(); r.pending = { id, at: Date.now(), trial }; write(r); }
/* The theme drew and ran: forget pending and remember when the theme changed (for the restart-loop rule) */
export function markApplied() { const r = read(); r.pending = null; r.changedAt = Date.now(); r.boots = []; write(r); }
export function clearPending() { const r = read(); r.pending = null; write(r); }
export function reset() { write({ pending: null, changedAt: null, boots: [] }); }
export const pending = () => read().pending || null;

/* After a render, wait for two frames and a second of running before calling the theme healthy */
let healthyT = 0;
export function whenHealthy(fn, ms = 1000) {
  clearTimeout(healthyT);
  const go = () => { healthyT = setTimeout(fn, ms); };
  typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => requestAnimationFrame(go)) : go();
}
export function cancelHealthy() { clearTimeout(healthyT); }
