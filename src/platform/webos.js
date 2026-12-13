/* webOS platform adapter. Talks to LG's system services through PalmServiceBridge, the bridge every webOS
   web app has (no library needed). Outside a TV every call rejects with 'no-bridge', so the browser preview
   keeps its simulated behaviour. Nothing here runs in the background: each call is one request, answered once. */

export const onTV = () => typeof window !== 'undefined' && typeof window.PalmServiceBridge === 'function';

const live = new Set();   /* keeps bridges referenced until they answer */

/* One Luna request, first answer only. Rejects on returnValue:false, on timeout and off-TV. */
export function luna(uri, params = {}, timeout = 5000) {
  return new Promise((resolve, reject) => {
    if (!onTV()) return reject(Object.assign(new Error('no-bridge'), { code: 'no-bridge' }));
    const bridge = new window.PalmServiceBridge();
    live.add(bridge);
    let settled = false;
    const finish = (fn, v) => { if (settled) return; settled = true; clearTimeout(timer); live.delete(bridge); try { bridge.cancel?.(); } catch { /* already closed */ } fn(v); };
    const timer = setTimeout(() => finish(reject, Object.assign(new Error('timeout'), { code: 'timeout' })), timeout);
    bridge.onservicecallback = msg => {
      let r; try { r = JSON.parse(msg); } catch { return finish(reject, Object.assign(new Error('bad-response'), { code: 'bad-response' })); }
      if (r.returnValue === false) return finish(reject, Object.assign(new Error(r.errorText || 'refused'), { code: r.errorCode ?? 'refused', response: r }));
      finish(resolve, r);
    };
    bridge.call(uri, JSON.stringify(params));
  });
}

const AM = 'luna://com.webos.applicationManager';

/* Documented: open an installed app by its ID, optionally with launch parameters */
export const launchApp = (id, params) => luna(`${AM}/launch`, params ? { id, params } : { id });

/* HDMI inputs are apps on webOS: com.webos.app.hdmi1 … hdmi4 */
export const launchInput = n => launchApp(`com.webos.app.hdmi${n}`);

/* Installed apps with their own icons, as LG Home shows them. May be refused to developer apps on some firmware. */
export async function listLaunchPoints() {
  const r = await luna(`${AM}/listLaunchPoints`, {});
  return (r.launchPoints || []).map(p => ({
    id: p.id, title: p.title, icon: p.largeIcon || p.icon || '', bgColor: p.bgColor || '', removable: !!p.removable, systemApp: !!p.systemApp
  }));
}

/* Which app is in front (Foyer itself, an input, Netflix…) */
export const foregroundApp = () => luna(`${AM}/getForegroundAppInfo`, {}).then(r => r.appId || '');

/* System facts for the About page and diagnostics, read from the web engine (no request needed) */
export function deviceInfo() {
  try { return JSON.parse(window.PalmSystem?.deviceInfo || '{}'); } catch { return {}; }
}

/* Leave Foyer: the TV returns to whatever was in front before (usually LG Home) */
/* Volume and mute. Measured on the reference TV: a developer app may read and set both. */
const AU = 'luna://com.webos.audio';
export const getVolume = () => luna(`${AU}/getVolume`, {}, 3000).then(r => { const v = r.volumeStatus || r; return { volume: +v.volume || 0, muted: !!(v.muteStatus ?? v.muted) }; });
export const setVolume = volume => luna(`${AU}/setVolume`, { volume }, 3000);
export const setMuted = muted => luna(`${AU}/setMuted`, { muted: !!muted }, 3000);

export function exitApp() { try { window.close(); } catch { /* nothing to close in a browser */ } }

/* Relaunch while running (Foyer's tile pressed again, or the Home helper later): no reload, just this event */
export function onRelaunch(fn) { document.addEventListener('webOSRelaunch', e => fn(e.detail || {})); }
