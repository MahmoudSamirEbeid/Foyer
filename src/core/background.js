/* Backgrounds: two layers, the next one decoded before the crossfade. Each theme picks what sits behind it. */
import { tv, $$ } from './dom.js';
import { S, V } from './state.js';
import { glass } from './glass.js';
import { A, C, T_, G_, APP, spot } from '../services/catalogue.js';

let bgi = 0, bgT = 0;
export function bgFor(o) { if (!o) return; clearTimeout(bgT); bgT = setTimeout(() => showBg(o), V.bgSrc ? 260 : 0); }
function showBg(o) {
  if (V.bgSrc === o.src) return; V.bgSrc = o.src;
  const ls = $$('#bg .bgl'), next = ls[1 - bgi], im = new Image(); im.src = o.src;
  const go = () => {
    if (V.bgSrc !== o.src) return;
    next.style.backgroundImage = `url("${o.src}")`; next.classList.add('on'); ls[bgi].classList.remove('on'); bgi = 1 - bgi;
    /* Measured on the reference TV: a custom property set on #tv restyles every element (21-35 ms each time).
       The plate is only drawn by glass panels and the art colour only by the Control Center, so they go there. */
    V.plate = o.plate ? `url("${new URL(o.plate, document.baseURI).href}")` : 'none';
    if (o.acc) setArt(o.acc);
    V.grid = o.grid || null; glass();
  };
  (im.decode ? im.decode() : Promise.resolve()).then(go, go);
}
/* The artwork's accent colour, for the Control Center's glow (it lives in #ov) */
export function setArt(c) { const ov = document.getElementById('ov'); if (ov && ov.style.getPropertyValue('--art') !== c) ov.style.setProperty('--art', c); }
export const bgTitle = x => x && { src: x.backdrop, plate: x.plate, acc: x.accent, grid: x.grid };
export const bgGame = g => g && { src: g.hero, plate: g.plate, acc: g.accent, grid: g.grid };
export const bgPhoto = k => { const p = A.photos[k]; return p && { src: p.full, plate: p.plate, acc: p.accent, grid: p.grid }; };

const hr = () => new Date().getHours();
export function daypart() { const h = hr(); return h >= 5 && h < 8 ? 'dawn' : h < 16 ? 'day' : h < 19 ? 'dusk' : 'night'; }
/* Mirage's photograph: the first of this part of the day, or the theme on trial's own */
export function photoKey() { return V.trialPhoto && S.theme === 'mirage' ? V.trialPhoto : C.PHOTOS[daypart()][0] || Object.keys(A.photos)[0]; }

export function bgDefault() {
  if (V.screen === 'watch') return bgTitle(T_(V.title));
  if (V.screen === 'play') return bgGame(G_(V.game));
  if (V.screen === 'today') return bgPhoto(photoKey()) || bgTitle(T_(V.feat));
  const th = S.theme;
  if (th === 'premiere') return V.pgame ? bgGame(G_(V.pgame)) : V.app ? appBg(APP(V.app)) : bgTitle(T_(V.feat));
  if (th === 'arena') return V.app ? appBg(APP(V.app)) : bgGame(G_(V.game));
  return bgPhoto(th === 'diwan' ? (daypart() === 'night' ? 'zamalek' : daypart() === 'day' ? 'luxor' : C.PHOTOS[daypart()][0]) : photoKey());
}
const appBg = a => { const s = spot(a)[0]; return s ? bgTitle(s) : bgPhoto(photoKey()); };
