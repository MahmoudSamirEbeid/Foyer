/* The TV's own apps and inputs, read through the platform adapter.
   Measured on the reference TV (webOS 25, Developer Mode): the installed-app list is refused to developer apps,
   but `getAppLoadStatus` answers "installed or not" for a given ID, launching by ID is allowed, and the input list
   (with the owner's labels, such as "PS5 Game Console") is readable. So each app in the content pack carries
   candidate webOS IDs; at start Foyer asks which one is installed, remembers the answer, and hides the rest. */
import { onTV, luna, launchApp } from '../platform/webos.js';

/* Known webOS app IDs per catalogue app. First installed one wins. Packs may add `webos: [ids]` to an app. */
export const WEBOS_IDS = {
  netflix: ['netflix'],
  youtube: ['youtube.leanback.v4'],
  prime: ['amazon'],
  appletv: ['com.apple.appletv'],
  disney: ['com.disney.disneyplus-prod'],
  osn: ['com.osn.go', 'com.osn.osnplus'],
  anghami: ['anghami'],
  spotify: ['spotify-beehive'],
  shahid: ['com.mbc.shahid', 'shahid'],
  watchit: ['watchit', 'com.watchit'],
  tod: ['com.beinsports.tod', 'tod'],
  nova: ['com.israa.novatv'],
  lingo: [],
  browser: ['com.webos.app.browser'],
  livetv: ['com.webos.app.livetv'],
  settings: ['com.palm.app.settings'],
  lghome: ['com.webos.app.home']
};

const KEY = 'foyer.tv.apps';
/* A Home-button helper, if the owner installed one. Foyer never installs it. */
export const HELPER_IDS = ['io.github.theogal.homehelper'];
const exists = id => luna('luna://com.webos.applicationManager/getAppLoadStatus', { appId: id }, 3000).then(r => !!r.exist, () => null);

/* { packId: webosId | null } from the last check, or {} */
export function cachedApps() { try { return JSON.parse(localStorage.getItem(KEY) || '{}').map || {}; } catch { return {}; } }

/* Ask the TV which candidate is installed for each app. null = none installed; undefined = could not ask. */
export async function resolveApps(apps) {
  if (!onTV()) return null;
  const map = {};
  for (const a of apps) {
    if (a.kind === 'input') continue;
    const ids = [...new Set([...(a.webos || []), ...(WEBOS_IDS[a.id] || [])])];
    map[a.id] = null;
    for (const id of ids) { const e = await exists(id); if (e) { map[a.id] = id; break; } if (e === null) { map[a.id] = undefined; break; } }
  }
  map.$helper = false;
  for (const id of HELPER_IDS) { const e = await exists(id); if (e !== false) { map.$helper = e && id; break; } }
  try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), map })); } catch { /* storage full: ask again next time */ }
  return map;
}

/* Is a Home-button helper installed? true off the TV (the preview shows every tile), false until the TV says so. */
export const hasHelper = () => !onTV() || !!cachedApps().$helper;

/* The TV's inputs: [{ port: 'HDMI 1', id: 'HDMI_1', label, connected, appId }] */
export async function tvInputs() {
  if (!onTV()) return null;
  const r = await luna('luna://com.webos.service.eim/getAllInputStatus', {}, 3000).catch(() => null);
  return (r?.devices || []).map(d => ({ id: d.id, port: `HDMI ${d.port}`, label: d.label, connected: !!d.connected, appId: d.appId }));
}

/* Open a catalogue app on the TV. Resolves true when the TV accepted the request. */
export async function openOnTV(packId, map = cachedApps()) {
  const id = map[packId] || (WEBOS_IDS[packId] || [])[0];
  if (!onTV() || !id) return false;
  await launchApp(id);
  return true;
}
export const openSystem = key => openOnTV(key, {});
