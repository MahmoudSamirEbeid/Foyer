/* Artwork helpers: images, app icons (with a lettered stand-in), provider marks and title logos. */
import { esc } from '../core/dom.js';
import { ar, L, ttl } from '../core/i18n.js';
import { A, C } from '../services/catalogue.js';

export const img = (src, cls = '', alt = '') => src ? `<img class="${cls}" src="${src}" alt="${esc(alt)}" decoding="async" draggable="false">` : '';
export const appIcon = (a, cls = 'ico') => a.icon && A.icons[a.icon] ? img(A.icons[a.icon].icon, cls, L(a.n)) : `<span class="${cls} mono" aria-hidden="true"><span>${esc(L(a.n))}</span></span>`;
export const provIcon = p => { const k = C.PROV_ICON[p]; return k && A.icons[k] ? img(A.icons[k].icon, 'pico', p) : ''; };

/* The title's logo (Arabic one when there is one), or its name set as type */
export function logo(x, cls = 'logo') {
  const useAr = ar() && x.logoAr, src = useAr ? x.logoAr : x.logo;
  if (!src) return `<h1 class="${cls} txtlogo" dir="auto">${esc(ttl(x) || x.name)}</h1>`;
  const sz = useAr ? x.logoArSize : x.logoSize, wide = sz && sz[0] / sz[1] > 3.2;
  return `<img class="${cls}${x.logoDark && !useAr ? ' ink' : ''}${wide ? ' wide' : ''}" src="${src}" alt="${esc(ttl(x) || x.name)}" decoding="async" draggable="false">`;
}
