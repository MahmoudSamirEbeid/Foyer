/* Pure focus geometry: no DOM, no state. */
const gap = (a1, a2, b1, b2) => Math.max(0, Math.max(a1, b1) - Math.min(a2, b2));

/* Rects are { l, t, r, b, cx, cy } in TV pixels; a null rect is skipped (the current element).
   Directions are physical, so a right-to-left layout needs no flipping: it is already mirrored on screen.
   A candidate must lie beyond the current element in that direction; the nearest wins, weighing distance
   along the move, misalignment across it and centre offset. Ties go to the earlier candidate. Returns -1 if none. */
export function pickIndex(rects, a, dir) {
  let best = -1, bs = 1e9;
  for (let i = 0; i < rects.length; i++) {
    const b = rects[i]; if (!b) continue; let s;
    if (dir === 'right') { if (b.cx <= a.cx + 2 || b.l < a.r - 16) continue; s = Math.max(0, b.l - a.r) + gap(a.t, a.b, b.t, b.b) * 5 + Math.abs(b.cy - a.cy) * .3; }
    else if (dir === 'left') { if (b.cx >= a.cx - 2 || b.r > a.l + 16) continue; s = Math.max(0, a.l - b.r) + gap(a.t, a.b, b.t, b.b) * 5 + Math.abs(b.cy - a.cy) * .3; }
    else if (dir === 'down') { if (b.cy <= a.cy + 2 || b.t < a.b - 16) continue; s = Math.max(0, b.t - a.b) * 3 + gap(a.l, a.r, b.l, b.r) * .8 + Math.abs(b.cx - a.cx) * .1; }
    else { if (b.cy >= a.cy - 2 || b.b > a.t + 16) continue; s = Math.max(0, a.t - b.b) * 3 + gap(a.l, a.r, b.l, b.r) * .8 + Math.abs(b.cx - a.cx) * .1; }
    if (s < bs) { bs = s; best = i; }
  }
  return best;
}
