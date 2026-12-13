/* Every focusable element can be reached with the arrow keys alone.
   Serves the app with tools/serve.py (the private pack when FOYER_PRIVATE is set, otherwise demo/pack.js), then for each
   configuration walks focus breadth-first from the default focus with the app's own pick() in all four directions.
   Run: npm run test:e2e   (FOYER_PRIVATE=<folder of your own pack> npm run test:e2e to use it) */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, unavailable, wait } from '../../tools/cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PRIVATE = process.env.FOYER_PRIVATE ? path.resolve(process.env.FOYER_PRIVATE) : null;
const packFile = PRIVATE ? path.join(PRIVATE, 'pack.js') : path.join(root, 'demo/pack.js');
const skip = !fs.existsSync(packFile)
  ? `no content pack to test with: ${PRIVATE ? `${packFile} does not exist` : 'demo/pack.js does not exist yet and FOYER_PRIVATE is not set'}`
  : unavailable() || false;

const THEMES = ['premiere', 'arena', 'mirage', 'diwan'], LANGS = ['en', 'ar'];
const PAGES = ['studio', 'apps', 'lang', 'backup', 'credits', 'about'];
const CONFIGS = [
  ...THEMES.flatMap(th => LANGS.flatMap(l => ['home', 'watch', 'play', 'today'].map(s => [`${th} ${l} ${s}`, `theme=${th}&lang=${l}&screen=${s}`]))),
  ...THEMES.flatMap(th => LANGS.flatMap(l => [[`Control Center ${th} ${l}`, `theme=${th}&lang=${l}&ov=cc`], [`Theme Studio ${th} ${l}`, `theme=${th}&lang=${l}&ov=studio`]])),
  ...LANGS.flatMap(l => PAGES.map(p => [`Settings ${p} ${l}`, `theme=premiere&lang=${l}&ov=settings&page=${p}`])),
  ...LANGS.map(l => [`theme trial ${l}`, `theme=diwan&lang=${l}&modal=trial`]),
  ...LANGS.map(l => [`headline reader ${l}`, `theme=mirage&lang=${l}&screen=today&modal=news:0`]),
  ...LANGS.map(l => [`theme import report ${l}`, `theme=arena&lang=${l}&modal=exth`])
];

const freePort = () => new Promise((res, rej) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); s.on('error', rej); });

/* Runs in the page: breadth-first over pick() from the default focus (or the first candidate) */
function walk() {
  const f = window.__foyer, all = f.cands(), name = el => el.id || `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`;
  const start = f.V.focus && f.V.focus.isConnected && all.includes(f.V.focus) ? f.V.focus : all[0];
  if (!start) return { total: 0, reached: 0, unreached: [] };
  const seen = new Set([start]), queue = [start];
  while (queue.length) {
    f.setFocus(queue.shift(), { silent: 1, keep: 1 });
    for (const dir of ['up', 'down', 'left', 'right']) { const n = f.pick(dir); if (n && !seen.has(n)) { seen.add(n); queue.push(n); } }
  }
  return { start: name(start), total: all.length, reached: seen.size, unreached: all.filter(e => !seen.has(e)).map(name) };
}

test('every focusable element is reachable with the arrow keys', { skip }, async t => {
  const port = await freePort();
  const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  const server = spawn(python, ['-E', '-P', path.join(root, 'tools/serve.py'), String(port), ...(PRIVATE ? ['--private', PRIVATE] : [])], { stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}`;
  let browser;
  try {
    for (let i = 0; ; i++) { try { if ((await fetch(base + '/')).ok) break; } catch {} if (i > 100) throw new Error('serve.py did not start'); await wait(100); }
    browser = await launch();
    for (const [name, query] of CONFIGS) {
      await t.test(name, async st => {
        const page = await browser.newPage();
        try {
          await page.goto(`${base}/?motion=off&perf=0&${query}#tv`);
          await page.waitFor(() => !!window.__foyer);
          await wait(900);   /* the URL hooks (overlay, modal) apply 300 ms after start */
          const r = await page.evaluate(walk);
          assert.ok(r.total > 0, 'no focusable elements');
          assert.deepEqual(r.unreached, [], `${r.unreached.length} of ${r.total} not reachable from ${r.start}`);
          st.diagnostic(`${r.reached} of ${r.total} reached from ${r.start}`);
        } finally { await page.close(); }
      });
    }
    /* Back walks toward Home from every room and every Settings page, and never past it */
    await t.test('Back returns Home from every room and page', async () => {
      const page = await browser.newPage();
      try {
        for (const q of ['screen=watch', 'screen=play', 'screen=today', 'ov=cc', 'ov=studio', ...PAGES.map(p => `ov=settings&page=${p}`), 'screen=today&modal=news:0', 'ov=settings&page=apps&modal=rename:ps5']) {
          await page.goto(`${base}/?motion=off&perf=0&${q}#tv`);
          await page.waitFor(() => !!window.__foyer); await wait(700);
          /* step into the page's content first, so Back has to walk out of it */
          await page.evaluate(() => { const f = window.__foyer; if (f.V.overlay === 'settings' && !f.V.modal) f.key('ok'); });
          const r = await page.evaluate(() => { const f = window.__foyer; for (let i = 0; i < 4; i++) f.key('back'); return { screen: f.V.screen, ov: f.V.overlay, modal: f.V.modal }; });
          assert.deepEqual(r, { screen: 'home', ov: null, modal: null }, q);
        }
      } finally { await page.close(); }
    });
    /* Apps & Inputs move mode: OK picks up, down moves, OK drops; Back cancels */
    await t.test('Apps & Inputs move mode', async () => {
      const page = await browser.newPage();
      try {
        await page.goto(`${base}/?motion=off&perf=0&ov=settings&page=apps#tv`);
        await page.waitFor(() => !!window.__foyer); await wait(700);
        const r = await page.evaluate(async () => {
          const f = window.__foyer, ids = () => [...document.querySelectorAll('#ov .ap-m')].map(e => e.id), sleep = ms => new Promise(r => setTimeout(r, ms));
          f.key('ok'); await sleep(80);                       /* into the page: the first app */
          const first = f.V.focus.id, before = ids();
          f.key('ok'); await sleep(80);                       /* pick up */
          const moving = !!f.V.moving, onlyOne = f.cands().length === 1;
          f.key('down'); await sleep(80); f.key('down'); await sleep(80);
          f.key('ok'); await sleep(80);                       /* drop */
          const after = ids();
          f.key('ok'); await sleep(80); f.key('down'); await sleep(80); f.key('back'); await sleep(80);   /* pick up, move, cancel */
          const cancelled = ids();
          return { first, moving, onlyOne, pos: after.indexOf(first), before: before.indexOf(first), same: cancelled.join() === after.join(), saved: (JSON.parse(localStorage.getItem('foyer-v2')).apps.order || [])[2] };
        });
        assert.ok(r.moving && r.onlyOne, 'OK picks the item up and focus stays on it');
        assert.equal(r.pos, r.before + 2, 'two steps down');
        assert.ok(r.same, 'Back cancels the move');
        assert.equal(r.saved, r.first.slice(3), 'the new order is saved');
      } finally { await page.close(); }
    });
  } finally {
    await browser?.close();
    server.kill();
  }
});
