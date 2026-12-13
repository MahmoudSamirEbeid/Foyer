/* Entry point: load the first content pack listed in <meta name="foyer-packs">, then start Foyer.
   Without a usable pack the stage says so instead of starting. */
import { wrap, $, esc } from './core/dom.js';
import { loadPack, usePack } from './services/catalogue.js';
import { loadBuiltins } from './services/theme-io.js';
import { boot, fit } from './app.js';

const packs = (document.querySelector('meta[name="foyer-packs"]')?.content || 'private/pack.js demo/pack.js').split(/\s+/).filter(Boolean);

function noPack(reason) {
  fit(); new ResizeObserver(fit).observe(wrap);
  $('#scr').innerHTML = `<div class="nopack" role="alert"><h1>No content pack</h1>
    <p>Foyer draws its apps, titles, games and photographs from a content pack. ${esc(reason)}</p>
    <p>Looked for: ${packs.map(p => `<code>${esc(p)}</code>`).join(', ')}</p>
    <p>To use a private pack: <code>python tools/serve.py 8771 --private PATH</code></p>
    <p dir="rtl" lang="ar">لم يُعثر على حزمة محتوى.</p></div>`;
}

loadPack(packs).then(found => {
  if (!found) return noPack('None was found.');
  try { usePack(found.pack, found.url); } catch (e) { return noPack(e.message); }
  /* the built-in themes' tokens and the theme schema (inlined by the build; fetched in development) */
  loadBuiltins().then(boot, boot);
});
