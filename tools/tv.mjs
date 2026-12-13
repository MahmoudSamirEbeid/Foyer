#!/usr/bin/env node
/* Drive and measure Foyer on a real TV through the webOS web inspector (Developer Mode only).

     node tools/tv.mjs <device> <command> [args]

   Commands
     shot FILE.png          capture what Foyer is drawing (the app's own surface, at its 1920x1080 size)
     keys k1,k2,...         press remote keys: up down left right ok back red green yellow blue, or a number (key code)
     eval 'expression'      evaluate in the app and print the JSON result
     frames MS              sample frame times for MS milliseconds (after a key press, e.g. "frames 2000 right")
     timing                 navigation and paint timings, JS heap
     trace MS keys          record the renderer timeline while pressing keys; time per activity and thread
   It starts `ares-inspect` for the app, which forwards the TV's inspector port over the Developer Mode SSH
   link, and talks the Chrome DevTools Protocol to the page. Nothing is installed or changed on the TV. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { aresCommand } from './ares.mjs';

const APP = process.env.FOYER_APP_ID || 'io.github.mahmoudsamirebeid.foyer';
const [device, cmd, ...rest] = process.argv.slice(2);
if (!device || !cmd) { console.error('usage: node tools/tv.mjs <device> shot|keys|eval|frames|timing [args]'); process.exit(2); }
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ares-inspect prints a localhost URL once the forward is up */
function inspector() {
  return new Promise((resolve, reject) => {
    const [bin, pre] = aresCommand('ares-inspect');
    const p = spawn(bin, [...pre, '-d', device, '-a', APP]);
    let buf = '';
    const t = setTimeout(() => { p.kill(); reject(new Error(`ares-inspect gave no URL: ${buf.trim().slice(0, 300)}`)); }, 30000);
    const on = d => { buf += d; const m = buf.match(/https?:\/\/(?:localhost|127\.0\.0\.1):(\d+)/); if (m) { clearTimeout(t); resolve({ port: +m[1], proc: p }); } };
    p.stdout.on('data', on); p.stderr.on('data', on);
    p.on('exit', c => { clearTimeout(t); reject(new Error(`ares-inspect exited ${c}: ${buf.trim().slice(0, 300)}`)); });
  });
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.seq = 0; this.pending = new Map(); this.listeners = new Set();
    ws.addEventListener('message', e => {
      const m = JSON.parse(e.data);
      const p = m.id && this.pending.get(m.id);
      if (p) { this.pending.delete(m.id); m.error ? p.reject(new Error(`${p.method}: ${m.error.message}`)) : p.resolve(m.result); }
      else if (m.method) for (const l of this.listeners) l(m);
    });
  }
  send(method, params = {}) {
    const id = ++this.seq; this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject, method }));
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
}

const KEYS = { up: 38, down: 40, left: 37, right: 39, ok: 13, back: 461, red: 403, green: 404, yellow: 405, blue: 406 };
const NAMES = { 38: 'ArrowUp', 40: 'ArrowDown', 37: 'ArrowLeft', 39: 'ArrowRight', 13: 'Enter' };
async function press(c, k) {
  const code = KEYS[k] ?? +k;
  if (!code) throw new Error(`unknown key ${k}`);
  const key = NAMES[code] || '';
  for (const type of ['rawKeyDown', 'keyUp']) await c.send('Input.dispatchKeyEvent', { type, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, key, code: key });
}

/* frame sampler, installed in the page */
const SAMPLE = ms => `new Promise(res => { const f = []; let last = performance.now(); const end = last + ${ms};
  const tick = t => { f.push(t - last); last = t; if (t < end) requestAnimationFrame(tick); else res(f); }; requestAnimationFrame(tick); })
  .then(f => { const s = [...f].sort((a, b) => a - b); const q = p => +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1);
    return { frames: f.length, fps: +(1000 * f.length / f.reduce((a, b) => a + b, 0)).toFixed(1), p50: q(.5), p95: q(.95), max: +s[s.length - 1].toFixed(1),
      over33: f.filter(x => x > 33.4).length, over50: f.filter(x => x > 50).length }; })`;

const { port, proc } = await inspector();
let ok = false;
try {
  let targets = [];
  for (let i = 0; i < 20 && !targets.length; i++) {
    targets = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json()).catch(() => []);
    targets = targets.filter(t => t.webSocketDebuggerUrl && /index\.html|foyer/i.test(t.url + t.title));
    if (!targets.length) await wait(500);
  }
  if (!targets.length) throw new Error('Foyer page not found in the inspector (is the app open on the TV?)');
  const wsURL = targets[0].webSocketDebuggerUrl.replace(/ws:\/\/[^/]+/, `ws://127.0.0.1:${port}`);
  const ws = new WebSocket(wsURL);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('inspector socket failed')); });
  const c = new CDP(ws);

  if (cmd === 'shot') {
    const r = await c.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(rest[0] || 'tv.png', Buffer.from(r.data, 'base64'));
    console.log(`saved ${rest[0] || 'tv.png'}`);
  } else if (cmd === 'keys') {
    for (const k of (rest[0] || '').split(',').filter(Boolean)) { await press(c, k); await wait(+(rest[1] || 350)); }
    console.log(JSON.stringify(await c.eval(`({ focus: document.activeElement?.id || window.__foyer?.V?.focus?.id || null, screen: window.__foyer?.V?.screen, overlay: window.__foyer?.V?.overlay })`)));
  } else if (cmd === 'eval') {
    console.log(JSON.stringify(await c.eval(rest.join(' ')), null, 1));
  } else if (cmd === 'frames') {
    const ms = +(rest[0] || 2000);
    const sampling = c.eval(SAMPLE(ms));
    for (const k of (rest[1] || '').split(',').filter(Boolean)) { await press(c, k); await wait(250); }
    console.log(JSON.stringify(await sampling));
  } else if (cmd === 'timing') {
    console.log(JSON.stringify(await c.eval(`(() => { const n = performance.getEntriesByType('navigation')[0] || {}; const p = Object.fromEntries(performance.getEntriesByType('paint').map(e => [e.name, Math.round(e.startTime)]));
      const m = performance.memory || {}; return { domContentLoaded: Math.round(n.domContentLoadedEventEnd || 0), load: Math.round(n.loadEventEnd || 0), ...p,
      foyerReady: window.__foyerReady ? Math.round(window.__foyerReady) : null, heapUsedMB: m.usedJSHeapSize ? +(m.usedJSHeapSize / 1048576).toFixed(1) : null,
      heapTotalMB: m.totalJSHeapSize ? +(m.totalJSHeapSize / 1048576).toFixed(1) : null, images: document.images.length, ua: navigator.userAgent }; })()`), null, 1));
  } else if (cmd === 'trace') {
    const ms = +(rest[0] || 2500), events = [];
    const done = new Promise(res => c.listeners.add(m => { if (m.method === 'Tracing.dataCollected') events.push(...m.params.value); if (m.method === 'Tracing.tracingComplete') res(); }));
    await c.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink,cc,gpu,v8', options: 'record-as-much-as-possible', transferMode: 'ReportEvents' });
    const t0 = Date.now();
    for (const k of (rest[1] || '').split(',').filter(Boolean)) { await press(c, k); await wait(+(rest[2] || 400)); }
    await wait(Math.max(0, ms - (Date.now() - t0)));
    await c.send('Tracing.end'); await done;
    const threads = new Map(events.filter(e => e.name === 'thread_name').map(e => [`${e.pid}:${e.tid}`, e.args.name]));
    const groups = new Map();
    for (const e of events) {
      if (e.ph !== 'X' || !e.dur) continue;
      const th = threads.get(`${e.pid}:${e.tid}`) || 'other';
      if (!/CrRendererMain|Compositor|Raster|ImageDecode|VizCompositor|CrGpuMain|DrmThread/i.test(th)) continue;
      const key = `${th.replace(/Thread.*$/, '')} | ${e.name}`;
      const g = groups.get(key) || { n: 0, total: 0, max: 0 }; g.n++; g.total += e.dur / 1000; g.max = Math.max(g.max, e.dur / 1000); groups.set(key, g);
    }
    const top = [...groups].filter(([k]) => !/ThreadControllerImpl::RunTask|RunTask|MessageLoop|TaskGraphRunner|ThreadPool_RunTask|SequenceManager/.test(k)).sort((a, b) => b[1].max - a[1].max).slice(0, +(rest[3] || 22));
    for (const [k, g] of top) console.log(`${k.padEnd(62)} n=${String(g.n).padStart(4)} total=${g.total.toFixed(0).padStart(5)}ms max=${g.max.toFixed(1).padStart(6)}ms`);
  } else throw new Error(`unknown command ${cmd}`);
  ok = true;
  ws.close();
} catch (e) { console.error(`tv: ${e.message}`); }
finally { proc.kill(); if (process.platform === 'win32' && proc.pid) spawn('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); }
process.exit(ok ? 0 : 1);
