/* Interface text and language helpers. Every string is an [English, Arabic] pair. */
import { S } from './state.js';

export const T = {
  home: ['Home', 'الرئيسية'], ambient: ['Ambient', 'الوضع الهادئ'],
  /* the rooms ("شاهد" would read as the Shahid app, so Watch is المشاهدة) */
  room_watch: ['Watch', 'المشاهدة'], room_play: ['Play', 'الألعاب'], room_today: ['Today', 'اليوم'],
  cc: ['Control Center', 'مركز التحكم'], studio: ['Theme Studio', 'استوديو المظاهر'],
  morning: ['Good morning', 'صباح الخير'], afternoon: ['Good afternoon', 'مساء الخير'], evening: ['Good evening', 'مساء النور'],
  welcome: ['Welcome home', 'حيّاكم الله'],
  watchOn: ['Watch on', 'شاهد على'], notStreaming: ['Not streaming in Egypt right now', 'غير متاح للبث في مصر حاليًا'],
  rentBuy: ['Rent or buy', 'إيجار أو شراء'], more: ['Details', 'التفاصيل'], play: ['Play', 'العب'], open: ['Open', 'فتح'],
  featured: ['Featured', 'مختارات'], apps: ['Apps', 'التطبيقات'], library: ['Play', 'العب'],
  screenshots: ['Screenshots', 'لقطات'], about: ['About this game', 'عن اللعبة'], onPs5: ['Plays on PlayStation 5', 'تعمل على بلايستيشن ٥'],
  consoleHow: ['Foyer switches the TV to {port}. You start the game on the {name} itself.', 'ينقل Foyer التلفاز إلى {port}، ثم تبدأ اللعبة من جهاز {name} نفسه.'],
  inputHow: ['Foyer switches the TV to {port}.', 'ينقل Foyer التلفاز إلى {port}.'],
  dev: ['Developer', 'المطوّر'], released: ['Released', 'تاريخ الإصدار'],
  nextPrayer: ['Next prayer', 'الصلاة القادمة'], in: ['in', 'بعد'], now: ['now', 'الآن'],
  prayers: [['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'], ['الفجر', 'الشروق', 'الظهر', 'العصر', 'المغرب', 'العشاء']],
  season: ['season', 'موسم'], seasons: ['seasons', 'مواسم'], min: ['min', 'دقيقة'],
  spotOn: ['On', 'على'], spotOpen: ['Open', 'افتح'], spotNothing: ['Opens on its home screen', 'يفتح على شاشته الرئيسية'],
  volume: ['Volume', 'الصوت'], mute: ['Mute', 'كتم'], inputs: ['Inputs', 'المداخل'], output: ['Sound output', 'مخرج الصوت'], speakers: ['TV speakers', 'سماعات التلفاز'],
  picture: ['Picture settings', 'إعدادات الصورة'], pictureSub: ['Opens LG\'s own menu', 'يفتح قائمة LG'], sleep: ['Sleep timer', 'مؤقت النوم'], off: ['Off', 'إيقاف'],
  screenOff: ['Screen off', 'إطفاء الشاشة'], restore: ['Use LG Home', 'استخدم واجهة LG'], restoreSub: ['Home button opens LG Home again', 'زر الرئيسية يفتح واجهة LG'],
  picOnly: ['Show only the picture', 'الصورة فقط'], picOnlyT: ['Picture only', 'الصورة فقط'], picOnlyHint: ['Any key returns', 'أي زر يعيدها'], picOnlySub: ['Any key brings Foyer back', 'أي زر يعيد الواجهة'],
  sounds: ['Interface sounds', 'أصوات الواجهة'], settings: ['Settings', 'الإعدادات'],
  themes: ['Themes', 'المظاهر'], material: ['Glass', 'الزجاج'], motion: ['Motion', 'الحركة'], language: ['Language', 'اللغة'], digits: ['Digits', 'الأرقام'], distance: ['Seat distance', 'مسافة الجلوس'], labels: ['Reality labels', 'حالة كل ميزة'],
  baked: ['Baked', 'مُعدّ مسبقًا'], live: ['Live blur', 'تمويه حي'], solid: ['Solid', 'مصمت'], full: ['Full', 'كاملة'], gentle: ['Gentle', 'هادئة'], none: ['Off', 'بلا حركة'], on: ['On', 'تشغيل'],
  exportT: ['Export theme', 'تصدير المظهر'], importT: ['Import theme', 'استيراد مظهر'], cost: ['Cost estimate', 'تقدير التكلفة'],
  estimate: ['Theoretical estimate, not measured on your TV', 'تقدير نظري، لم يُقَس على تلفازك'],
  imgMem: ['Decoded images', 'الصور المفكوكة'], layers: ['Full-screen layers', 'طبقات بملء الشاشة'], anims: ['Running animations', 'حركات تعمل الآن'], tier: ['Likely load', 'الحِمل المتوقع'],
  low: ['Light', 'خفيف'], med: ['Moderate', 'متوسط'], high: ['Heavy', 'ثقيل'],
  close: ['Close', 'إغلاق'], ok: ['OK', 'حسنًا'], cancel: ['Cancel', 'إلغاء'],
  tmdb: ['Film and series data and artwork from TMDB. This prototype uses the TMDB API but is not endorsed or certified by TMDB. Where to watch: JustWatch via TMDB, Egypt, checked 13 Dec 2026.', 'بيانات وصور الأفلام والمسلسلات من TMDB. يستخدم هذا النموذج واجهة TMDB دون اعتماد منها. أماكن المشاهدة: JustWatch عبر TMDB، مصر، بتاريخ ١٣ ديسمبر ٢٠٢٦.'],
  photo: ['Photo', 'صورة'], back: ['Back', 'رجوع'], launching: ['Opening', 'جارٍ فتح'], openFailed: ['The TV did not open it', 'لم يفتحه التلفاز'], openTimeout: ['The TV did not answer in time. Try again.', 'لم يستجب التلفاز في الوقت المناسب. حاول مرة أخرى.'],
  notOnTV: ['Not on this TV', 'غير موجود على هذا التلفاز'], notOnTVSub: ['Install it from the LG Content Store, then open it from here.', 'ثبّته من متجر LG، ثم افتحه من هنا.'], switching: ['Switching to', 'التحويل إلى'],
  /* the native app's Home when the TV gives no app list */
  appsRefused: ['The TV did not let Foyer read its list of apps.', 'لم يسمح التلفاز لـ Foyer بقراءة قائمة التطبيقات.'], appsNone: ['No apps to show yet.', 'لا توجد تطبيقات لعرضها بعد.'],
  sample: ['sample', 'نموذج'], sampleBadge: ['Sample', 'عيّنة'],

  /* weather */
  wxIn: ['Weather in', 'الطقس في'], feels: ['Feels like', 'المحسوسة'], highT: ['High', 'العظمى'], lowT: ['Low', 'الصغرى'],
  wxBy: ['Weather data by Open-Meteo.com', 'بيانات الطقس من Open-Meteo.com'], wxNone: ['Weather unavailable', 'الطقس غير متاح الآن'],
  wxUpdated: ['Updated', 'آخر تحديث'], wxLoading: ['Checking the weather', 'جارٍ جلب الطقس'],

  /* Today */
  headlines: ['Headlines', 'العناوين'], topStories: ['Top stories', 'أهم الأخبار'], gamingNews: ['Gaming', 'الألعاب'],
  noNews: ['No headlines in this content pack yet. They come from the news feeds the content tools fetch.', 'لا عناوين في حزمة المحتوى بعد. تأتي من خلاصات الأخبار التي تجلبها أدوات المحتوى.'],
  agenda: ['Agenda', 'مواعيد اليوم'], noAgenda: ['No calendar connected', 'لا يوجد تقويم متصل'], connectCal: ['Connect a calendar', 'اربط تقويمًا'],
  prayerTimes: ['Prayer times', 'مواقيت الصلاة'], nextMatch: ['Next match', 'المباراة القادمة'], vs: ['vs', 'ضد'],
  noMatch: ['No fixtures in this content pack', 'لا مباريات في حزمة المحتوى'],
  upNext: ['Up next', 'التالي'], lastPlayed: ['Last played', 'آخر لعب'], today: ['Today', 'اليوم'], tomorrow: ['Tomorrow', 'غدًا'],
  readerNote: ['Foyer shows the summary only and never opens web pages.', 'يعرض Foyer الملخص فقط ولا يفتح صفحات الويب.'],
  noSummary: ['This feed has no summary for this story.', 'لا يتضمن المصدر ملخصًا لهذا الخبر.'], nextStory: ['Next headline', 'العنوان التالي'],

  /* Settings */
  pApps: ['Apps & Inputs', 'التطبيقات والمداخل'], pLang: ['Language & region', 'اللغة والمنطقة'], pCredits: ['Credits', 'المصادر والحقوق'], pBackup: ['Backup', 'النسخ الاحتياطي'], pAbout: ['About', 'حول Foyer'],
  dStudio: ['Themes, glass, motion, text size and reality labels. Import and export themes.', 'المظاهر والزجاج والحركة وحجم الخط وعلامات الحالة، واستيراد المظاهر وتصديرها.'],
  dApps: ['Choose what appears on Home and in which order, and name your inputs.', 'اختر ما يظهر في الرئيسية وترتيبه، وسمِّ مداخلك.'],
  dLang: ['Interface language, digits, and the city used for weather and prayer times.', 'لغة الواجهة والأرقام والمدينة المستخدمة للطقس ومواقيت الصلاة.'],
  dCredits: ['Where Foyer\'s data, artwork and fonts come from.', 'مصادر بيانات Foyer وصوره وخطوطه.'],
  dBackup: ['Save your settings to a file, or bring them back from one.', 'احفظ إعداداتك في ملف أو استعدها منه.'],
  openStudio: ['Open Theme Studio', 'افتح استوديو المظاهر'], current: ['Current theme', 'المظهر الحالي'], effects: ['Effects', 'المؤثرات'],
  onHome: ['On Home', 'في الرئيسية'], hiddenApp: ['Hidden', 'مخفي'], rename: ['Rename', 'إعادة تسمية'],
  consoleFor: ['Console for Play', 'جهاز الألعاب'], useConsole: ['Use for Play', 'اجعله جهاز الألعاب'],
  moveHint: ['OK picks an item up, arrows move it, OK puts it down, Back cancels.', 'زر موافق يلتقط العنصر، والأسهم تحرّكه، وموافق يضعه، ورجوع يلغي.'],
  moving: ['Moving', 'جارٍ نقل'], exampleInput: ['Example input', 'مدخل للتوضيح'], renameTitle: ['Name this input', 'اختر اسمًا لهذا المدخل'],
  city: ['City', 'المدينة'], cityNote: ['Used for weather and prayer times. Foyer never uses GPS or your IP address.', 'تُستخدم للطقس ومواقيت الصلاة. لا يستخدم Foyer نظام GPS ولا عنوان IP.'],
  method: ['Prayer times method', 'طريقة حساب المواقيت'],
  cData: ['Data', 'البيانات'], cArt: ['Artwork and photographs', 'الصور والأعمال الفنية'], cFonts: ['Fonts', 'الخطوط'],
  noCredits: ['This content pack lists no artwork credits.', 'لا تذكر حزمة المحتوى هذه مصادر للصور.'],
  exportSet: ['Download settings file', 'تنزيل ملف الإعدادات'], importSet: ['Choose a settings file', 'اختر ملف إعدادات'],
  tvPlannedQR: ['On the TV: planned (QR code)', 'على التلفاز: مخطط له (رمز QR)'],
  exportSetD: ['Theme, language, city, apps and inputs, sounds and effects, as a small JSON file. Imported themes are not included: export them from Theme Studio.', 'المظهر واللغة والمدينة والتطبيقات والمداخل والأصوات والمؤثرات، في ملف JSON صغير. المظاهر المستوردة غير مشمولة: صدّرها من استوديو المظاهر.'],
  importSetD: ['Foyer checks the file and shows what would change before anything does.', 'يفحص Foyer الملف ويعرض ما سيتغير قبل أي تغيير.'],
  setImpTitle: ['Settings file', 'ملف الإعدادات'], applySet: ['Apply these settings', 'طبّق هذه الإعدادات'],
  sameSet: ['This file matches your current settings.', 'هذا الملف يطابق إعداداتك الحالية.'], setApplied: ['Settings applied', 'طُبّقت الإعدادات'],
  willChange: ['What will change', 'ما سيتغير'], ignored: ['Ignored', 'تم تجاهله'], cantUse: ['This file cannot be used', 'لا يمكن استخدام هذا الملف'],
  version: ['Version', 'الإصدار'], pack: ['Content pack', 'حزمة المحتوى'], legend: ['What the labels mean', 'معنى العلامات'],
  notAffiliated: ['Foyer is an independent project, not affiliated with or endorsed by LG Electronics or Sony Interactive Entertainment. LG, webOS, PlayStation and PS5 are trademarks of their owners.', 'Foyer مشروع مستقل لا يتبع LG Electronics ولا Sony Interactive Entertainment ولا يحظى باعتمادهما. LG وwebOS وPlayStation وPS5 علامات تجارية لأصحابها.'],
  labelsHow: ['Turn the labels on in Theme Studio, or with the I key in the preview.', 'شغّل العلامات من استوديو المظاهر، أو بزر I في المعاينة.'],

  /* Theme Studio, import and export */
  lowered: ['Foyer lowered effects on this TV', 'خفّض Foyer المؤثرات على هذا التلفاز'], undo: ['Undo', 'تراجع'], autoLower: ['Lower effects when slow', 'خفض المؤثرات عند البطء'],
  imported: ['Imported', 'مستورد'], over: ['over', 'فوق'],
  chooseTheme: ['Choose theme.json', 'اختر ملف theme.json'], tryExample: ['Check the example theme', 'افحص المظهر النموذجي'],
  importIntro: ['Choose a theme.json file. Foyer checks it with the same validator its tools use before anything changes.', 'اختر ملف theme.json. يفحصه Foyer بالمدقق نفسه الذي تستخدمه أدواته قبل أي تغيير.'],
  passes: ['Passes the theme check', 'اجتاز فحص المظهر'], refused: ['This theme cannot be used', 'لا يمكن استخدام هذا المظهر'],
  tryIt: ['Try for 30 seconds', 'جرّبه ٣٠ ثانية'], another: ['Choose another file', 'اختر ملفًا آخر'], download: ['Download theme.json', 'تنزيل theme.json'],
  checking: ['Checking', 'جارٍ الفحص'], errorsN: ['Problems', 'مشكلات'], warningsN: ['Notes', 'ملاحظات'], andMore: ['and {n} more', 'و {n} غيرها'],
  costMB: ['About {mb} MB of decoded images at the worst moment ({tier}). Theoretical, not measured on your TV.', 'نحو {mb} ميجابايت من الصور المفكوكة في أسوأ لحظة ({tier}). تقدير نظري لم يُقَس على تلفازك.'],
  customPlanned: ['Custom layouts: planned. This theme uses its own grid layout, which this version cannot show yet.', 'التخطيطات المخصصة: مخطط لها. يستخدم هذا المظهر تخطيطًا شبكيًا خاصًا لا يعرضه هذا الإصدار بعد.'],
  presetMissing: ['This theme is built on the {p} layout, which is not in this version yet.', 'هذا المظهر مبني على تخطيط {p} غير الموجود في هذا الإصدار بعد.'],
  previewAssets: ['Images and fonts inside a theme package are not loaded in this preview: the layout\'s own are used.', 'الصور والخطوط داخل حزمة المظهر لا تُحمَّل في هذه المعاينة؛ تُستخدم صور التخطيط وخطوطه.'],
  exportCheck: ['Checked with the foyer-theme/2 validator, public channel', 'فُحص بمدقق foyer-theme/2، قناة النشر العامة'],
  exportLicence: ['Licence CC BY 4.0 and author "Foyer user" are filled in for you: edit them in the file before sharing.', 'الترخيص CC BY 4.0 والمؤلف "Foyer user" مملوءان تلقائيًا؛ عدّلهما في الملف قبل المشاركة.'],
  trying: ['Trying', 'تجربة'], keepTheme: ['Keep this theme', 'احتفظ بهذا المظهر'], goBackNow: ['Go back now', 'ارجع الآن'], returnsIn: ['Your theme returns in', 'يعود مظهرك بعد'], sec: ['s', 'ث'],
  themeBack: ['Your theme is back', 'عاد مظهرك'], themeBackSub: ['Imported themes fall back on their own unless you keep them.', 'المظاهر المستوردة تعود تلقائيًا ما لم تحتفظ بها.'],
  themeKept: ['{name} kept', 'تم الاحتفاظ بـ {name}'], themeKeptSub: ['You can switch back any time in Theme Studio.', 'يمكنك الرجوع في أي وقت من استوديو المظاهر.'],

  noConsole: ['No console input chosen', 'لم يُحدَّد مدخل لجهاز الألعاب'], noConsoleSub: ['Choose one in Settings, Apps & Inputs.', 'اختره من الإعدادات، التطبيقات والمداخل.'],
  ownerFx: ['Glass and motion stay as you set them in Theme Studio.', 'يبقى الزجاج والحركة كما ضبطتهما في استوديو المظاهر.'],
  fontsMissing: ['Fonts not in this build, shown with Foyer\'s own: {f}.', 'خطوط غير موجودة في هذا الإصدار، تُعرض بخطوط Foyer: {f}.'],
  exampleNote: ['An example theme that ships with Foyer.', 'مظهر نموذجي مرفق مع Foyer.'],
  digest: ['Fingerprint', 'البصمة'],
  lg_v: ['Does this today, with nothing else needed.', 'يعمل اليوم دون أي شيء إضافي.'],
  lg_x: ['Works in the browser; the TV part is documented but not yet tried on a TV.', 'يعمل في المتصفح؛ جزء التلفاز موثق لكنه لم يُجرَّب على تلفاز بعد.'],
  lg_c: ['Works once something is set up, such as a content tool or an account.', 'يعمل بعد إعداد شيء ما، مثل أداة محتوى أو حساب.'],
  lg_n: ['webOS does not allow it. Shown so you know.', 'لا يسمح به webOS، ويُعرض لتعرف ذلك.'],
  lg_s: ['Simulated, or shown with sample data, in this prototype.', 'محاكاة أو بيانات للتوضيح في هذا النموذج.'],
  se_not_json: ['This file is not valid JSON.', 'هذا الملف ليس JSON صالحًا.'], se_not_object: ['This file does not contain settings.', 'هذا الملف لا يحتوي على إعدادات.'],
  se_wrong_format: ['This is not a Foyer settings file (a theme file goes in Theme Studio).', 'هذا ليس ملف إعدادات Foyer (ملف المظهر يُستورد من استوديو المظاهر).'],
  se_no_settings: ['The file has no settings section.', 'لا يحتوي الملف على قسم للإعدادات.'], se_too_large: ['The file is larger than 64 KB.', 'حجم الملف أكبر من ٦٤ كيلوبايت.'], se_not_text: ['The file could not be read.', 'تعذّرت قراءة الملف.'],
  se_bad: ['not a value Foyer accepts', 'قيمة لا يقبلها Foyer'], se_unknown: ['not a Foyer setting', 'ليس من إعدادات Foyer'], se_unknown_apps: ['apps not on this TV', 'تطبيقات غير موجودة على هذا التلفاز'],
  k_order: ['Order of apps and inputs', 'ترتيب التطبيقات والمداخل'], k_hidden: ['Hidden apps', 'التطبيقات المخفية'], k_names: ['Input names', 'أسماء المداخل'], k_perfAuto: ['Lower effects when slow', 'خفض المؤثرات عند البطء'],
  newOrder: ['new order', 'ترتيب جديد'], exportedOn: ['Exported', 'تاريخ التصدير'],

  /* Recovery */
  recTitle: ['Foyer went back to Premiere', 'عاد Foyer إلى العرض الأول'],
  recBody: ['Foyer went back to Premiere because the last theme did not start cleanly.', 'عاد Foyer إلى مظهر العرض الأول لأن المظهر الأخير لم يبدأ بشكل سليم.'],
  escTitle: ['Premiere restored', 'استُعيد العرض الأول'],
  escBody: ['Back pressed five times: Foyer restored Premiere with its default glass and motion.', 'ضغطت رجوع خمس مرات، فأعاد Foyer مظهر العرض الأول بالزجاج والحركة الافتراضيين.']
};

export const ar = () => S.lang === 'ar';
/* Arabic text with Latin digits: turn Arabic-Indic digits back into 0-9 */
export const fixD = s => (ar() && S.digits === 'latn') ? String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)) : s;
/* [English, Arabic] pairs and { en, ar } objects (content packs) pick the interface language; a pair of lists stays a list */
export const L = a => {
  const v = Array.isArray(a) ? (ar() ? a[1] : a[0]) : a && typeof a === 'object' ? (ar() ? (a.ar ?? a.en) : (a.en ?? a.ar)) : a;
  return Array.isArray(v) ? v.map(fixD) : fixD(v ?? '');
};
export const t = k => L(T[k]);
/* t() with {placeholders} */
export const tf = (k, vars) => String(t(k)).replace(/\{(\w+)\}/g, (m, n) => vars[n] ?? m);

export const GENRE = { 'Science Fiction': 'خيال علمي', 'Adventure': 'مغامرة', 'Drama': 'دراما', 'Action': 'أكشن', 'Comedy': 'كوميديا', 'Crime': 'جريمة', 'Mystery': 'غموض', 'Thriller': 'إثارة', 'Fantasy': 'فانتازيا', 'History': 'تاريخ', 'Animation': 'رسوم متحركة', 'Sci-Fi & Fantasy': 'خيال علمي', 'Action & Adventure': 'أكشن ومغامرة', 'War & Politics': 'حرب وسياسة', 'Family': 'عائلي', 'Horror': 'رعب', 'Romance': 'رومانسي', 'RPG': 'تقمص أدوار', 'Racing': 'سباق', 'Simulation': 'محاكاة', 'Sports': 'رياضة', 'Platformer': 'منصات' };
export const gen = g => ar() ? (GENRE[g] || g) : g;
export const ttl = x => ar() ? (x.titleAr || x.title) : x.title;
