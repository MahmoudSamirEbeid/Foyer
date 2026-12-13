/* The four built-in themes. Each is a room with its own layout, type, focus grammar and atmosphere
   (styles/themes/<id>.css). Text is [English, Arabic].
   preview: the Theme Studio card image, { from: assets collection, key (null: Mirage's current photo), field }.
   home / homeFocus / swap draw the home screen, choose its default focus and refresh its hero in place. */
import { homePremiere, focusPremiere, swapPremiere } from '../screens/premiere.js';
import { homeArena, focusGameCenter, swapGameCenter } from '../screens/game-center.js';
import { homeMirage, focusMirage, swapMirage } from '../screens/mirage.js';
import { homeDiwan, focusDiwan, swapDiwan } from '../screens/diwan.js';

export const THEMES = {
  premiere: {
    id: 'premiere',
    name: ['Premiere', 'العرض الأول'],
    description: ['The screening room. Your next film fills the wall; everything else waits below it.', 'قاعة العرض: العمل التالي يملأ الشاشة وكل ما عداه ينتظر أسفله.'],
    accent: '#e8c27a', surface: '#000', background: 'title',
    preview: { from: 'titles', key: 'movie-693134', field: 'still' },
    focus: 'lift-sheen', areas: ['hero', 'rows'],
    home: homePremiere, homeFocus: focusPremiere, swap: swapPremiere
  },
  arena: {
    id: 'arena',
    name: ['Arena', 'الساحة'],
    description: ['A game center. Square tiles along the top, the game\'s own art behind them, activity underneath.', 'مركز ألعاب: مربعات في الأعلى وفن اللعبة خلفها والنشاط أسفلها.'],
    accent: '#3d7bff', surface: '#05070c', background: 'game',
    preview: { from: 'games', key: 'yotei', field: 'tile' },
    focus: 'ring-expand', areas: ['tiles', 'hero', 'cards'],
    home: homeArena, homeFocus: focusGameCenter, swap: swapGameCenter
  },
  mirage: {
    id: 'mirage',
    name: ['Mirage', 'سراب'],
    description: ['Liquid glass over a living photograph. A floating dock that magnifies as you move.', 'زجاج سائل فوق صورة حية، ورصيف عائم يكبّر ما تقف عليه.'],
    accent: '#ffffff', surface: '#0a1018', background: 'photo',
    preview: { from: 'photos', key: null, field: 'thumb' },
    focus: 'magnify-puck', areas: ['clock', 'glances', 'dock'],
    home: homeMirage, homeFocus: focusMirage, swap: swapMirage
  },
  diwan: {
    id: 'diwan',
    name: ['Diwan', 'الديوان'],
    description: ['Arabic first. A framed, quiet room: the time, the Hijri date, the next prayer, your apps as a written list.', 'العربية أولًا. مجلس هادئ مؤطر: الوقت والتاريخ الهجري والصلاة القادمة وتطبيقاتك قائمةً مكتوبة.'],
    accent: '#d6b06a', surface: '#0d1326', background: 'photo',
    preview: { from: 'photos', key: 'luxor', field: 'thumb' },
    focus: 'underline-gold', areas: ['frame', 'list', 'clock', 'prayers'],
    home: homeDiwan, homeFocus: focusDiwan, swap: swapDiwan
  }
};
