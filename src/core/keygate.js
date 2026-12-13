/* Key queue: at most `max` focus moves per animation frame; further presses in the same frame are dropped,
   so a held arrow key on a slow TV can never run the focus away. Pure: the caller resets it from
   requestAnimationFrame (frame()), and a time window resets it too in case frames stop (a hidden page). */
export function keyGate(max = 2, windowMs = 50) {
  let n = 0, t0 = -Infinity;
  return {
    allow(now) {
      if (now - t0 > windowMs) { n = 0; t0 = now; }
      if (n >= max) return false;
      n++; return true;
    },
    frame() { n = 0; t0 = -Infinity; },
    get used() { return n; }
  };
}
