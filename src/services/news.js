/* Headlines for Today: the interface language first, newest first. Pure. */
export function pickNews(list, lang, max = 12) {
  const byDate = (a, b) => (b.published ? +new Date(b.published) : 0) - (a.published ? +new Date(a.published) : 0);
  const mine = list.filter(h => h.lang === lang).sort(byDate);
  return (mine.length ? mine : [...list].sort(byDate)).slice(0, max);
}
/* Source names to credit, in order of appearance, without duplicates */
export const newsSources = list => [...new Set(list.filter(h => !h.sample).map(h => h.source))];
export const isBBC = s => /\bBBC\b/i.test(s || '');
