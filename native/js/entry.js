/* The web app's pure modules, as one library for QML (native/tools/jslib.mjs bundles this file).
   Nothing here may touch the DOM: QML has no window, document or localStorage. */
export { PACK_FORMAT, A, C, usePack, applyApps, spot, cleanNews } from '../../src/services/catalogue.js';
export { PRESETS, portOf, named, inferPreset, ordered, arrange, consoleOf, moveId, placeAt } from '../../src/services/apps.js';
export { METHODS, CAIRO, prayers, nextPrayer } from '../../src/services/prayer.js';
export { pickIndex } from '../../src/core/geometry.js';
export { WEBOS_IDS } from '../../src/services/tv-apps.js';
