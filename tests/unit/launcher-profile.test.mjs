import test from 'node:test';
import assert from 'node:assert/strict';
import { launcherPlan, profileReply } from '../../native/tools/launcher-profile.mjs';

const stock = 'com.webos.app.home';
const response = () => ({
  returnValue: true,
  profiles: {
    defaultApps: { support: true, categories: { home: stock, other: 'example.other' }, flags: { enabled: true } },
    idleApp: { support: true, appId: stock, priority: 3 }
  }
});

test('a profile plan changes only compositor Home and idle and preserves the baseline', () => {
  const reply = response(), plan = launcherPlan(reply);
  assert.equal(plan.state, 'stock');
  assert.equal(plan.otherCategories, 1);
  assert.equal(plan.matches(reply), false);
  const candidate = { returnValue: true, profiles: plan.expected };
  assert.equal(launcherPlan(candidate).state, 'foyer');
  assert.equal(plan.matches(candidate), true);
  const restored = structuredClone(plan.expected);
  restored.defaultApps.categories.home = restored.idleApp.appId = stock;
  assert.deepEqual(restored, reply.profiles);
  assert.deepEqual(plan.before, response().profiles);
  assert.deepEqual(reply, response());
});

test('one assigned role, changed metadata or a lost category fails verification', () => {
  const plan = launcherPlan(response());
  const candidate = { returnValue: true, profiles: structuredClone(plan.expected) };
  candidate.profiles.idleApp.appId = stock;
  assert.equal(launcherPlan(candidate).state, 'mixed-or-other');
  assert.equal(plan.matches(candidate), false);
  candidate.profiles.idleApp.appId = plan.expected.idleApp.appId;
  candidate.profiles.idleApp.priority++;
  assert.equal(plan.matches(candidate), false);
  candidate.profiles.idleApp.priority--;
  delete candidate.profiles.defaultApps.categories.other;
  assert.equal(plan.matches(candidate), false);
});

test('missing, denied, unsupported or ambiguous responses cannot pass a role check', () => {
  for (const invalid of [null, {}, { ...response(), returnValue: false }, { profiles: {} }])
    assert.throws(() => launcherPlan(invalid));
  const disabled = response();
  disabled.profiles.idleApp.support = false;
  assert.throws(() => launcherPlan(disabled));
  const prefix = 'probe call ok com.webos.service.systemprofile/getProfiles {} => ';
  const line = prefix + JSON.stringify(response());
  assert.deepEqual(profileReply(['start', line, 'done']), response());
  for (const lines of [[], [prefix + '{'], [line, line]]) assert.throws(() => profileReply(lines));
});
