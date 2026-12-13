#!/usr/bin/env node
/* System memory and CPU snapshot of a webOS TV in Developer Mode, for comparing launcher set-ups fairly.
   Usage: node tools/tv-mem.mjs <device> [--secs 10] [--label text] [--json out.json] [--top 20]
   Reads /proc from the Developer Mode shell (read-only): MemAvailable (not MemFree), swap, and per process the resident
   memory (VmRSS), swapped-out memory (VmSwap) and CPU time used during the window. Swap on these TVs is a flash partition,
   so VmSwap costs storage and wake-up time, not RAM. Proportional memory (PSS) of other users' processes is not readable
   without root, so shared pages (libraries, GPU buffers) are counted in full for every process: compare like with like. */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { aresCommand } from './ares.mjs';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : dflt; };
const secs = +opt('--secs', 10), label = opt('--label', ''), jsonOut = opt('--json', ''), top = +opt('--top', 20);
const [device] = args;
if (!device) { console.error('usage: node tools/tv-mem.mjs <device> [--secs 10] [--label text] [--json out.json] [--top 20]'); process.exit(2); }

const script = `
pt() { for d in /proc/[0-9]*; do s=$(cat $d/stat 2>/dev/null) || continue; echo "\${d#/proc/} \${s##*) }"; done; }
echo =MEM; cat /proc/meminfo
echo =CPU0; head -1 /proc/stat; echo =PT0; pt
sleep ${secs}
echo =CPU1; head -1 /proc/stat; echo =PT1; pt
echo =PROC
for d in /proc/[0-9]*; do
  r=$(awk '/^VmRSS/{print $2}' $d/status 2>/dev/null); [ -n "$r" ] || continue
  w=$(awk '/^VmSwap/{print $2}' $d/status 2>/dev/null)
  c=$(tr '\\0\\n' '  ' < $d/cmdline 2>/dev/null | cut -c1-400)   # one line per process, even for this script's own shell
  echo "\${d#/proc/}|$r|\${w:-0}|$(cat $d/comm 2>/dev/null)|$c"
done
echo =END`;

const [cmd, pre] = aresCommand('ares-novacom');
const out = execFileSync(cmd, [...pre, '-d', device, '--run', script], { encoding: 'utf8', maxBuffer: 64 << 20, timeout: (secs + 120) * 1000 });
const sec = name => { const m = out.split(`=${name}\n`)[1]; return m ? m.split(/\n=[A-Z0-9]+\n/)[0].trim().split('\n') : []; };

const mem = Object.fromEntries(sec('MEM').map(l => l.match(/^(\w+):\s+(\d+)/)).filter(Boolean).map(m => [m[1], +m[2]]));
const cpuLine = l => l.trim().split(/\s+/).slice(1).map(Number);
const [c0, c1] = [cpuLine(sec('CPU0')[0]), cpuLine(sec('CPU1')[0])];
const d = c1.map((v, i) => v - c0[i]); const total = d.reduce((a, b) => a + b, 0);
const busy = total - d[3] - (d[4] || 0);
const ticks = lines => Object.fromEntries(lines.map(l => l.split(' ')).filter(f => f.length > 14).map(f => [f[0], +f[12] + +f[13]]));
const [t0, t1] = [ticks(sec('PT0')), ticks(sec('PT1'))];
const hz = 100, cores = 4;

/* Name each process by the app it serves where the command line says so */
const appOf = (comm, cmdline) => {
  const i = cmdline.match(/ -i (\S+)/); if (i) return i[1];
  const p = cmdline.match(/applications\/([^/]+)\//); if (p) return p[1];
  const a = cmdline.match(/"appId":"([^"]+)"/); if (a) return a[1];
  if (comm === 'WebAppMgr') return cmdline.includes('--type=renderer') ? 'web renderer' : cmdline.includes('--type=') ? 'web ' + (cmdline.match(/--type=(\w+)/) || [])[1] : 'web browser process';
  return '';
};
const procs = sec('PROC').map(l => l.split('|')).filter(f => f.length >= 4 && /^\d+$/.test(f[0])).map(([pid, rss, swap, comm = '', ...rest]) => { const cmdline = rest.join('|'); return { pid: +pid, rss: +rss, swap: +swap, comm, app: appOf(comm, cmdline), cpu: t1[pid] != null && t0[pid] != null ? (t1[pid] - t0[pid]) / hz / secs * 100 : 0 }; })
  .sort((a, b) => b.rss - a.rss);

const MB = kb => (kb / 1024).toFixed(1);
const sum = (f, k) => procs.filter(f).reduce((a, p) => a + p[k], 0);
const groups = {
  'LG Home (flutter)': p => p.app === 'com.webos.app.home',
  'Screensaver (flutter)': p => p.app === 'com.webos.app.screensaver',
  'Web engine (all WebAppMgr)': p => p.comm === 'WebAppMgr',
  'YouTube (cobalt)': p => p.comm === 'cobalt',
  'surface-manager': p => p.comm.startsWith('surface-manag')
};
const result = {
  label, at: new Date().toISOString(), secs,
  mem: { totalMB: +MB(mem.MemTotal), availableMB: +MB(mem.MemAvailable), freeMB: +MB(mem.MemFree), cachedMB: +MB(mem.Cached), swapUsedMB: +MB(mem.SwapTotal - mem.SwapFree), cmaFreeMB: +MB(mem.CmaFree || 0) },
  cpu: { busyPct: +(busy / total * 100).toFixed(1), iowaitPct: +((d[4] || 0) / total * 100).toFixed(1) },
  groups: Object.fromEntries(Object.entries(groups).map(([n, f]) => [n, { n: procs.filter(f).length, rssMB: +MB(sum(f, 'rss')), swapMB: +MB(sum(f, 'swap')), cpuPctOfOneCore: +sum(f, 'cpu').toFixed(1) }])),
  rssTotalMB: +MB(sum(() => true, 'rss')), processes: procs.length,
  top: procs.slice(0, top).map(p => ({ pid: p.pid, comm: p.comm, app: p.app, rssMB: +MB(p.rss), swapMB: +MB(p.swap), cpuPct: +p.cpu.toFixed(1) })),
  busiest: [...procs].sort((a, b) => b.cpu - a.cpu).slice(0, 8).map(p => ({ comm: p.comm, app: p.app, cpuPct: +p.cpu.toFixed(1) }))
};

console.log(`${label ? label + '  ' : ''}available ${result.mem.availableMB} MB (free ${result.mem.freeMB}), swap used ${result.mem.swapUsedMB} MB, CPU busy ${result.cpu.busyPct}% of ${cores} cores (iowait ${result.cpu.iowaitPct}%) over ${secs} s, ${procs.length} processes`);
for (const [n, g] of Object.entries(result.groups)) console.log(`  ${n.padEnd(28)} ${String(g.n).padStart(2)} proc  RSS ${String(g.rssMB).padStart(6)} MB  swap ${String(g.swapMB).padStart(6)} MB  CPU ${g.cpuPctOfOneCore}%`);
console.log('  busiest: ' + result.busiest.map(p => `${p.app || p.comm} ${p.cpuPct}%`).join(', '));
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(result, null, 2) + '\n');
