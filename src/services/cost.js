/* Theoretical rendering cost of what is on screen. An estimate only: real limits must be measured on the TV. */
import { $$ } from '../core/dom.js';
import { S, V } from '../core/state.js';

/* px: decoded image pixels; layers: full-screen layers; anims: running animations */
export function estimate({ px, layers, anims, material, motion }) {
  px += layers * 1920 * 1080 + (material === 'baked' ? 480 * 270 * 2 : 0);
  const mb = px * 4 / 1048576;
  const score = mb / 30 + (material === 'live' ? 2.2 : 0) + (motion === 'full' ? .6 : 0) + anims * .05;
  return { mb, layers, anims, tier: score < 2.2 ? 'low' : score < 3.6 ? 'med' : 'high' };
}

/* Measure the live document: each visible image once, at its decoded size (width × height × 4 bytes). */
export function cost() {
  let px = 0; const seen = new Set();
  for (const im of $$('img')) { if (!im.complete || !im.naturalWidth || seen.has(im.currentSrc)) continue; const r = im.getBoundingClientRect(); if (!r.width) continue; seen.add(im.currentSrc); px += im.naturalWidth * im.naturalHeight; }
  const layers = $$('#bg .bgl').filter(l => l.style.backgroundImage).length + (V.ambient ? 2 : 0);
  const anims = document.getAnimations ? document.getAnimations().filter(a => a.playState === 'running').length : 0;
  return estimate({ px, layers, anims, material: S.material, motion: S.motion });
}
