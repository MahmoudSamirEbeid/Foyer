/* Foyer sleeps whenever it is not in front (the PS5's input, Netflix, LG Home…): the periodic tick does nothing,
   Ambient and theme trials stop, sound is released, and nothing is fetched. It wakes when it is shown again.
   This is what keeps Foyer out of the way of games: no timers doing work, no animation, no network while hidden. */

const sleepers = [], wakers = [];
export const asleep = () => typeof document !== 'undefined' && document.hidden;
export const onSleep = fn => sleepers.push(fn);
export const onWake = fn => wakers.push(fn);

export function bindLifecycle() {
  if (typeof document === 'undefined') return;
  document.addEventListener('visibilitychange', () => {
    for (const fn of document.hidden ? sleepers : wakers) { try { fn(); } catch (e) { console.error('lifecycle', e); } }
  });
}
