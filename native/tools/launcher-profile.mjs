// Compare effective profiles, never write a service configuration. The response contains
// service metadata and is not a deployable override or a backup of the underlying files.
import { isDeepStrictEqual } from 'node:util';
import { readFileSync } from 'node:fs';

const app = JSON.parse(readFileSync(new URL('../appinfo.json', import.meta.url), 'utf8'));
const stock = 'com.webos.app.home';
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function profileReply(lines) {
  const replies = lines.filter(line => line.includes('probe call ok com.webos.service.systemprofile/getProfiles '));
  if (replies.length !== 1) throw new Error('Expected one successful launcher profile read');
  try { return JSON.parse(replies[0].split(' => ')[1]); }
  catch { throw new Error('Incomplete launcher profile response'); }
}

export function launcherPlan(reply) {
  const defaults = reply?.profiles?.defaultApps, idle = reply?.profiles?.idleApp;
  if (reply?.returnValue !== true || defaults?.support !== true || idle?.support !== true ||
      !object(defaults.categories) || !Object.hasOwn(defaults.categories, 'home') ||
      !Object.values(defaults.categories).every(id => typeof id === 'string' && id.length) ||
      typeof idle.appId !== 'string' || !idle.appId)
    throw new Error('Incomplete or unsupported launcher profiles');
  if (app.type !== 'native' || !app.appCategory.includes('home') || app.id === stock)
    throw new Error('Target must be a distinct native Home app');
  const before = structuredClone({ defaultApps: defaults, idleApp: idle });
  const expected = structuredClone(before);
  expected.defaultApps.categories.home = app.id;
  expected.idleApp.appId = app.id;
  const roles = [defaults.categories.home, idle.appId];
  const state = roles.every(id => id === stock) ? 'stock'
    : roles.every(id => id === app.id) ? 'foyer' : 'mixed-or-other';
  return {
    state, before, expected,
    otherCategories: Object.keys(defaults.categories).length - 1,
    matches(candidate) {
      return candidate?.returnValue === true && isDeepStrictEqual(candidate.profiles?.defaultApps, expected.defaultApps)
        && isDeepStrictEqual(candidate.profiles?.idleApp, expected.idleApp);
    }
  };
}
