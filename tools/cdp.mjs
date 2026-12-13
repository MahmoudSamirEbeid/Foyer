/* A minimal Chrome DevTools Protocol client: launch headless Chrome with a throwaway profile, open isolated pages,
   navigate, evaluate JavaScript and take screenshots. Uses Node's built-in WebSocket (Node 22 or later).
   Chrome: $CHROME, else the usual install path for this platform (google-chrome on Linux). */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const wait = ms => new Promise(r => setTimeout(r, ms));

export function chromePath() {
  if (process.env.CHROME) return process.env.CHROME;
  if (process.platform === 'win32') {
    for (const base of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA, 'C:/Program Files'].filter(Boolean)) {
      const p = path.join(base, 'Google/Chrome/Application/chrome.exe'); if (fs.existsSync(p)) return p;
    }
    return 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  }
  if (process.platform === 'darwin') return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  return 'google-chrome';
}

/* Is Chrome there and is the WebSocket client available? Returns a reason string when not. */
export function unavailable() {
  if (typeof WebSocket !== 'function') return `Node ${process.version} has no built-in WebSocket (Node 22 or later needed)`;
  const c = chromePath();
  if (path.isAbsolute(c) && !fs.existsSync(c)) return `Chrome not found at ${c} (set CHROME)`;
  return null;
}

class Connection {
  constructor(ws) {
    this.ws = ws; this.seq = 0; this.pending = new Map(); this.listeners = new Set();
    ws.addEventListener('message', e => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const p = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? p.reject(new Error(`${p.method}: ${m.error.message}`)) : p.resolve(m.result);
      } else for (const l of this.listeners) l(m);
    });
    ws.addEventListener('close', () => { for (const p of this.pending.values()) p.reject(new Error('Chrome connection closed')); this.pending.clear(); });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.seq;
    this.ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject, method }));
  }
}

export class Page {
  constructor(conn, sessionId, targetId, contextId) {
    this.conn = conn; this.sessionId = sessionId; this.targetId = targetId; this.contextId = contextId; this.console = [];
    conn.listeners.add(this._on = m => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Runtime.consoleAPICalled') this.console.push({ type: m.params.type, text: m.params.args.map(a => a.value ?? a.description ?? '').join(' ') });
      else if (m.method === 'Runtime.exceptionThrown') this.console.push({ type: 'exception', text: m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text });
      else if (m.method === 'Log.entryAdded') this.console.push({ type: m.params.entry.level, text: `${m.params.entry.text} ${m.params.entry.url || ''}`.trim() });
    });
  }
  send(method, params) { return this.conn.send(method, params, this.sessionId); }
  waitForEvent(method, timeout = 30000) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { this.conn.listeners.delete(l); reject(new Error(`timed out waiting for ${method}`)); }, timeout);
      const l = m => { if (m.sessionId === this.sessionId && m.method === method) { clearTimeout(t); this.conn.listeners.delete(l); resolve(m.params); } };
      this.conn.listeners.add(l);
    });
  }
  async goto(url, { timeout = 30000 } = {}) {
    const loaded = this.waitForEvent('Page.loadEventFired', timeout);
    const r = await this.send('Page.navigate', { url });
    if (r.errorText) throw new Error(`navigate ${url}: ${r.errorText}`);
    await loaded;
  }
  /* evaluate(fn, ...args) runs fn in the page with JSON-serialisable args; evaluate('expression') also works. Promises are awaited. */
  async evaluate(fn, ...args) {
    const expression = typeof fn === 'function' ? `(${fn})(...${JSON.stringify(args)})` : fn;
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  /* Poll until fn returns a truthy value */
  async waitFor(fn, { timeout = 15000, interval = 100 } = {}, ...args) {
    const end = Date.now() + timeout;
    for (;;) {
      const v = await this.evaluate(fn, ...args).catch(() => null);
      if (v) return v;
      if (Date.now() > end) throw new Error('waitFor timed out');
      await wait(interval);
    }
  }
  async screenshot(file) {
    const r = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  }
  async close() {
    this.conn.listeners.delete(this._on);
    await this.conn.send('Target.closeTarget', { targetId: this.targetId }).catch(() => {});
    if (this.contextId) await this.conn.send('Target.disposeBrowserContext', { browserContextId: this.contextId }).catch(() => {});
  }
}

export class Browser {
  constructor(proc, conn, profile) { this.proc = proc; this.conn = conn; this.profile = profile; }
  /* A page in its own browser context, so storage never leaks between pages */
  async newPage({ width = 1920, height = 1080 } = {}) {
    const { browserContextId } = await this.conn.send('Target.createBrowserContext', { disposeOnDetach: true });
    const { targetId } = await this.conn.send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await this.conn.send('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this.conn, sessionId, targetId, browserContextId);
    await Promise.all([page.send('Page.enable'), page.send('Runtime.enable'), page.send('Log.enable')]);
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    return page;
  }
  async close() {
    await this.conn.send('Browser.close').catch(() => {});
    await Promise.race([new Promise(r => this.proc.once('exit', r)), wait(5000)]);
    if (this.proc.exitCode === null) this.proc.kill();
    for (let i = 0; i < 10; i++) { try { fs.rmSync(this.profile, { recursive: true, force: true }); break; } catch { await wait(300); } }
  }
}

export async function launch({ width = 1920, height = 1080, args = [] } = {}) {
  const reason = unavailable(); if (reason) throw new Error(reason);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'foyer-cdp-'));
  const proc = spawn(chromePath(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--mute-audio', '--hide-scrollbars',
    `--window-size=${width},${height}`, ...(process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []), ...args, 'about:blank'],
    { stdio: 'ignore' });
  let failed = null; proc.once('error', e => { failed = e; }); proc.once('exit', c => { failed ||= new Error(`Chrome exited with code ${c}`); });
  /* Chrome writes the chosen port and browser endpoint to DevToolsActivePort in the profile */
  const portFile = path.join(profile, 'DevToolsActivePort'), end = Date.now() + 30000;
  let ws = null;
  while (!ws) {
    if (failed) throw failed;
    if (Date.now() > end) { proc.kill(); throw new Error('Chrome did not start'); }
    const txt = fs.existsSync(portFile) ? fs.readFileSync(portFile, 'utf8').split('\n') : [];
    if (txt.length >= 2 && txt[1].trim()) ws = `ws://127.0.0.1:${txt[0].trim()}${txt[1].trim()}`; else await wait(100);
  }
  const sock = new WebSocket(ws);
  await new Promise((res, rej) => { sock.addEventListener('open', res, { once: true }); sock.addEventListener('error', () => rej(new Error('cannot connect to Chrome')), { once: true }); });
  return new Browser(proc, new Connection(sock), profile);
}
