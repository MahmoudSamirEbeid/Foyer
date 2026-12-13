/* What an input does, in a sentence: consoles start their games themselves; other inputs just switch. */
import { L, tf } from '../core/i18n.js';
import { PRESETS, portOf, inferPreset } from '../services/apps.js';

export const presetOf = a => a && a.kind === 'input' ? (a.preset || inferPreset(a)) : null;
export const isConsole = a => !!PRESETS.find(p => p.id === presetOf(a))?.console;
/* "HDMI 1 · PS5" */
export const inputLabel = a => a ? `${portOf(a)}${presetOf(a) && presetOf(a) !== 'port' ? ` · ${L(a.short || PRESETS.find(p => p.id === presetOf(a))?.short || a.n)}` : ''}` : '';
export function howText(a) {
  if (!a || a.kind !== 'input') return '';
  return isConsole(a) ? tf('consoleHow', { port: portOf(a), name: L(a.n) }) : tf('inputHow', { port: portOf(a) });
}
