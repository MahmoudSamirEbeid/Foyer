/* Locate a webOS CLI command (npm i -g @webos-tools/cli) and run its script with this Node, so arguments
   (paths with spaces included) are passed as they are, with no shell in between. */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

let globalRoot;
export function aresCommand(name) {
  try { globalRoot ??= execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { globalRoot = ''; }
  const js = globalRoot && path.join(globalRoot, '@webos-tools/cli/bin', `${name}.js`);
  return js && fs.existsSync(js) ? [process.execPath, [js]] : [name, []];
}
