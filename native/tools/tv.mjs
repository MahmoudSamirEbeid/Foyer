#!/usr/bin/env node
/* Drive native Foyer on a TV in Developer Mode, for testing and measurement.

     node native/tools/tv.mjs <device> <command> [args]

   Commands
     install               install the last built package (.cache/native/ipk)
     launch [json]         launch, or relaunch with parameters
     close                 close native Foyer
     dev "steps"           relaunch a development package (built with --dev) with test steps, e.g.
                           "down,right,wait:500,shot:apps,fstart,right,right,fstop,usage"; waits, then prints the log
     log [lines]           the end of run.log, without Qt's start-up noise
     mem                   resident and swapped memory, threads and CPU time of the running process
     pull NAME FILE        copy a file from the app's data folder (shot-apps.jpg, state.json) to FILE
     home off              recover an old trial assignment
     roles                 inspect compositor and idle assignments through development Foyer
     remove                give the Home key back first (if Foyer has it), then remove native Foyer
   Nothing outside native Foyer's own app is launched, closed or changed. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { aresCommand } from '../../tools/ares.mjs';
import { launcherPlan, profileReply } from './launcher-profile.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const info = JSON.parse(fs.readFileSync(path.join(root, 'native/appinfo.json'), 'utf8'));
const APP = info.id, DIR = `/media/developer/apps/usr/palm/applications/${APP}`;
const [device, cmd, ...rest] = process.argv.slice(2);
if (!device || !cmd) { console.error('usage: node native/tools/tv.mjs <device> install|launch|close|dev|log|mem|pull [args]'); process.exit(2); }

const ares = (name, args, timeout = 120000) => {
  const [bin, pre] = aresCommand(name);
  return execFileSync(bin, [...pre, '-d', device, ...args], { encoding: 'utf8', maxBuffer: 64 << 20, timeout, stdio: ['ignore', 'pipe', 'pipe'] });
};
const sh = (script, timeout) => ares('ares-novacom', ['--run', script], timeout).split('\n').filter(l => !l.startsWith('[Info] Set target')).join('\n');
const NOISE = /XKB|keymap|WebOS(Foreign|Platform|Surface|Input)|Window not ready|pending propert|customcontext|shell integration|Deprecated: the property/;
// Output through the developer shell loses data above about 100 KB, so lines are cut and the count is capped
const log = n => sh(`grep -v -E '${NOISE.source.replace(/'/g, '')}' ${DIR}/data/run.log | tail -n ${Math.min(n, 400)} | cut -c1-240`).split('\n').filter(Boolean).join('\n');
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  if (cmd === 'install') {
    const ipk = path.join(root, '.cache/native/ipk', `${APP}_${info.version}_arm.ipk`);
    console.log(ares('ares-install', [ipk], 600000).trim().split('\n').pop());
  } else if (cmd === 'launch') {
    console.log(ares('ares-launch', [APP, ...(rest[0] ? ['-p', rest[0]] : [])]).trim().split('\n').pop());
  } else if (cmd === 'close') {
    console.log(ares('ares-launch', ['--close', APP]).trim().split('\n').pop());
  } else if (cmd === 'dev' || cmd === 'roles') {
    const request = 'luna://com.webos.service.systemprofile/getProfiles {"names":["defaultApps","idleApp"]}';
    const steps = cmd === 'roles' ? 'luna:' + Buffer.from(request).toString('base64') + ',wait:5000' : rest[0] || 'shot:now';
    const tag = `r${Date.now().toString(36)}`;
    ares('ares-launch', [APP, '-p', JSON.stringify({ dev: steps, tag })]);
    /* each key step takes 350 ms by default, a shot about 600 ms, a wait its own time */
    const est = steps.split(',').reduce((n, s) => n + (s.startsWith('wait:') ? +s.slice(5) : s.startsWith('shot') ? 700 : 400), 1500);
    for (let waited = 0; waited < est + 30000; waited += 2000) {
      await sleep(waited ? 2000 : est);
      const l = sh(`grep -n . ${DIR}/data/run.log | sed -n '/dev start ${tag}/,$p'`).split('\n').map(x => x.replace(/^\d+:/, '')).filter(x => x && !NOISE.test(x)), a = l.findIndex(x => x.includes(`dev start ${tag}`)), b = l.findIndex(x => x.includes(`dev done ${tag}`));
      if (a >= 0 && b > a) {
        const lines = l.slice(a, b + 1).filter(x => !/qt-(debug|info)/.test(x));
        if (cmd === 'roles') {
          const reply = profileReply(lines), plan = launcherPlan(reply);
          console.log(JSON.stringify({ profile: plan.state, bothAssigned: plan.matches(reply), otherCategories: plan.otherCategories }));
        } else console.log(lines.join('\n'));
        return;
      }
    }
    throw new Error('no "dev done" for this run in the log; is this a --dev package, and in front?');
  } else if (cmd === 'home' || cmd === 'remove') {
    const want = cmd === 'remove' ? 'off' : rest[0];
    if (want !== 'off') { console.error('Only home off is supported. Scheduled trials are retired.'); process.exit(2); }
    if (cmd === 'remove') {
      // A cleared Home-key setting cannot undo an idle or compositor assignment.
      const result = execFileSync(process.execPath, [fileURLToPath(import.meta.url), device, 'roles'], { encoding: 'utf8' });
      if (JSON.parse(result).profile !== 'stock') throw new Error('Removal blocked: restore both system launcher roles first');
    }
    const before = sh(`grep -c . ${DIR}/data/run.log`).trim();
    ares('ares-launch', [APP, '-p', JSON.stringify({ foyerHome: 'off' })]);
    let answer = '';
    for (let waited = 0; waited < 30000 && !answer; waited += 2000) {
      await sleep(2000);
      answer = sh(`tail -n +${+before + 1} ${DIR}/data/run.log | grep -E 'home setting: (on \\(verified|on FAILED|off \\(|.*did not answer)' | tail -1 | cut -c1-300`).trim();
    }
    console.log(answer || 'no answer from Foyer in 30 s: check with "log"');
    const ok = /verified after/.test(answer) && !/NOT VERIFIED/.test(answer);
    if (!ok) { console.error(cmd === 'remove' ? 'not removed: the Home key was not verified back with LG Home' : 'not verified'); process.exit(1); }
    if (cmd === 'remove') console.log(ares('ares-install', ['--remove', APP], 600000).trim().split('\n').pop());
  } else if (cmd === 'log') {
    console.log(log(+rest[0] || 40));
  } else if (cmd === 'mem') {
    console.log(sh(`for p in $(pidof foyer); do echo "pid $p $(tr '\\0' ' ' < /proc/$p/cmdline | sed 's|.*/bin/||' | cut -c1-60)"; grep -E 'VmRSS|RssAnon|RssFile|VmSwap|VmHWM|Threads' /proc/$p/status | tr -s ' \\t' ' '; awk '{print "cpu ticks user " $14 " system " $15}' /proc/$p/stat; done; grep -E 'MemAvailable|SwapFree' /proc/meminfo | tr -s ' '`));
  } else if (cmd === 'pull') {
    const [name, out] = rest;
    if (!name || !out || /[^\w.-]/.test(name)) throw new Error('pull NAME FILE, NAME a plain file name in the data folder');
    const f = `${DIR}/data/${name}`;
    const [sum, lines] = sh(`md5sum ${f} | cut -d' ' -f1; base64 ${f} | wc -l`).trim().split('\n');
    /* the Developer Mode link loses data in large transfers: 400 lines of base64 per call */
    let b64 = '';
    for (let a = 1; a <= +lines; a += 400) b64 += sh(`base64 ${f} | sed -n '${a},${a + 399}p'`).replace(/\s+/g, '');
    const buf = Buffer.from(b64, 'base64');
    if (crypto.createHash('md5').update(buf).digest('hex') !== sum.trim()) throw new Error(`${name}: checksum mismatch, try again`);
    fs.writeFileSync(out, buf);
    console.log(`${name}: ${buf.length} bytes`);
  } else throw new Error(`unknown command ${cmd}`);
}
main().catch(e => { console.error(String(e.stderr || e.message || e).trim()); process.exit(1); });
