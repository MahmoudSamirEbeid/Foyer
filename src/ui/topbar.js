/* Top bar: clock and dates, the four rooms (always labelled), weather with its credit, and the tools (Ambient, Control Center, Theme Studio). */
import { esc } from '../core/dom.js';
import { S, V } from '../core/state.js';
import { t } from '../core/i18n.js';
import { clockHTML, dateLong, hijri } from '../core/format.js';
import { wxHTML } from '../services/weather.js';
import { I } from './icons.js';

export function topHTML() {
  const tab = (id, k) => `<button class="tab${V.screen === id ? ' cur' : ''}" data-f id="tab-${id}" data-a="nav:${id}"><span>${t(k)}</span></button>`;
  const tool = (id, ic, a, cap) => `<button class="tool" data-f id="${id}" data-a="${a}" aria-label="${t(a.split(':')[0] === 'amb' ? 'ambient' : a)}"${cap ? ` data-cap="${cap}"` : ''}>${ic}</button>`;
  const d = new Date();
  return `<div class="top">
    <div class="clockbox"><div class="clk" id="clk">${clockHTML(d)}</div><div class="dt"><span id="dt">${esc(dateLong(d))}</span><span class="hj" data-cap="hijri">${esc(hijri(d))}</span></div></div>
    <nav class="tabs${S.theme === 'mirage' ? ' glass' : ''}">${tab('home', 'home')}${tab('watch', 'room_watch')}${tab('play', 'room_play')}${tab('today', 'room_today')}</nav>
    <div class="tools"><span class="wxmini" data-wx="mini" data-cap="weather">${wxHTML('mini')}</span>${tool('t-amb', I.moon, 'amb', 'ambient')}${tool('t-cc', I.sliders, 'cc')}${tool('t-st', I.brush, 'studio', 'theme')}</div>
  </div>`;
}
