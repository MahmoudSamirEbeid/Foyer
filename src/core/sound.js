/* Optional interface sounds, synthesized with Web Audio (no audio files): a soft tick when focus moves,
   a lower bump at the end of a row, a two-note chime on OK. Off by default; the AudioContext is created
   on first use only, after a key press, so nothing runs while sounds are off. */
import { S } from './state.js';

let ctx = null;
const ac = () => { if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return null; ctx = new A(); } if (ctx.state === 'suspended') ctx.resume(); return ctx; };

function tone(freq, start, dur, vol, type = 'sine') {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + start, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}

export function sound(kind) {
  if (!S.sounds) return;
  try {
    if (kind === 'tick') tone(1850, 0, 0.045, 0.035, 'triangle');
    else if (kind === 'bump') tone(170, 0, 0.11, 0.07, 'sine');
    else if (kind === 'ok') { tone(880, 0, 0.12, 0.05); tone(1320, 0.06, 0.16, 0.04); }
  } catch (e) { /* audio is optional */ }
}
