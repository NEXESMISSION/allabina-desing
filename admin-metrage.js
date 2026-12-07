/* =========================================================
   Al Labina — admin «ورشة الحسبة» (estimating workshop), design mockup.
   For V4 agent 3, who ports it into the admin's métrés / devis with the new admin kit.

   One request on one screen, four steps: القياسات → الكميات → الأسعار → الديفي.
   The logic is the team's study file («AL_LABINA_Atelier_Simulateurs»), simplified:
     measurements per floor (+ rooms, + basement, + the surface calculator)
       → a quantity per line (14 lots folded into 3 blocks)
       → materials grouped and rounded to packs → prices (library by default, per-line overrides)
       → HT · TVA · TTC, with the amount in words.
   Every change re-computes everything; inputs keep their focus (only [data-live] parts are repainted).
   Amounts are held in millimes (integers). All numbers are the study's example figures («مثال»).
   Side trips (paste from the plan, surface calculator, rooms, price library, purchase list, send)
   open in the in-page sheet: window.ALB_SHEET.open({ kicker, title, node }).
   ========================================================= */
(() => {
  'use strict';

  /* ---------- 1. reference data (example figures from the internal study, «مثال») ---------- */
  const TEMP = { 100: [10, 10], 120: [12, 10], 150: [15, 10], 200: [16, 12.5] }; // reference plan: length × width
  const BLOCKS = {
    GO: { name: 'الأشغال الكبرى', hint: 'أساسات، هيكل وسقف', photo: 'phase-structure' },
    SO: { name: 'التجهيز', hint: 'عزل، ليقة، ماء وكهرباء', photo: 'phase-equip' },
    F: { name: 'التشطيب', hint: 'جليز، دهين، أبواب وشبابيك', photo: 'phase-finish' },
    SS: { name: 'السوسول', hint: 'حفر، عزل وخرسانة', photo: 'concrete-pour' },
  };
  const LOTS = {
    prep: ['01', 'تحضير الحضيرة'], earth: ['02', 'الحفر والردم'], found: ['03', 'الأساسات'], slab: ['04', 'الأرضية الخرسانية'],
    frame: ['05', 'الأعمدة والجسور'], walls: ['06', 'البناء والقواطع'], roof: ['07', 'السقف'], insul: ['08', 'عزل السقف'],
    plaster: ['09', 'الليقة والتسوية'], water: ['10', 'الماء والصرف'], power: ['11', 'الكهرباء'], fin: ['12', 'التشطيب والنجارة'],
    base: ['13', 'السوسول'], extra: ['14', 'أشغال أخرى'],
  };
  // materials: id, name, unit, price (د.ت HT / unit), pack size, pack name
  const MAT = [
    ['install', 'مواد تحضير الحضيرة', 'حزمة', 350], ['axes', 'لوازم تخطيط المحاور', 'حزمة', 30], ['backfill', 'مواد الردم', 'م³', 17],
    ['lean', 'خرسانة نظافة', 'م³', 180], ['fond', 'خرسانة أساسات', 'م³', 190], ['rebar', 'حديد تسليح', 'كغ', 2.38],
    ['form-f', 'لوازم قوالب الأساسات', 'م²', 18], ['aggregate', 'طبقة حصى', 'م³', 41], ['ground-kit', 'حزمة مواد البلاطة الأرضية', 'م²', 46],
    ['frame', 'خرسانة أعمدة وجسور', 'م³', 195], ['form-p', 'لوازم قوالب الأعمدة والجسور', 'م²', 22], ['block-e', 'حزمة مواد حيط خارجي', 'م²', 23],
    ['block-i', 'حزمة مواد قواطع داخلية', 'م²', 14], ['roof-kit', 'حزمة مواد بلاطة السقف', 'م²', 87], ['roof-ins', 'مواد عزل السقف', 'م²', 20],
    ['enduit-i', 'مواد ليقة داخلية', 'م²', 7], ['enduit-e', 'مواد ليقة خارجية', 'م²', 9], ['screed', 'مواد تسوية الأرضية', 'م²', 11],
    ['pipes', 'لوازم شبكة الماء', 'م ط', 13], ['san', 'لوازم شبكة التصريف', 'م ط', 15], ['conduit', 'غلاف وصندوق للنقطة', 'قطعة', 14],
    ['tile', 'جليز عادي', 'م²', 40, 1.6, 'كرتونة'], ['tile-2', 'جليز اختيار بديل', 'م²', 58, 1.44, 'كرتونة'], ['paint', 'دهين داخلي', 'لتر', 12, 5, 'سطل'],
    ['faience', 'فايونس حيط', 'م²', 45, 1.44, 'كرتونة'], ['door', 'باب داخلي', 'قطعة', 240], ['window', 'شبّاك', 'قطعة', 320],
    ['electro-final', 'تجهيز نهائي للنقطة', 'قطعة', 24], ['skirt', 'بلانت', 'م ط', 7], ['ss-membrane', 'مواد عزل السوسول', 'م²', 25],
    ['ss-drain', 'لوازم الصرف المحيطي', 'م ط', 28], ['ss-concrete', 'خرسانة السوسول', 'م³', 190], ['ss-form', 'قوالب السوسول', 'م²', 22],
  ].map(([id, name, unit, price, pack = 0, packName = 'عبوة']) => ({ id, name, unit, price, pack, packName }));
  const MAT_BY = new Map(MAT.map((x) => [x.id, x]));

  // lines: id, block, lot, name, unit, kind, key, material, labour / plant / fees per unit, material factor, waste %
  // kind: G = from the measurements · R = reference quantity per 100 m² · U = once · B = basement geometry
  //       M = measured by the engineer · F = finish choice · X = line added by hand
  const POST = [
    ['GO-01', 'GO', 'prep', 'تركيز الحضيرة ورفع التجهيزات', 'حزمة', 'U', 1, 'install', 850, 300, 200],
    ['GO-02', 'GO', 'prep', 'تحديد محاور البناء', 'حزمة', 'U', 1, 'axes', 280, 70, 70],
    ['GO-03', 'GO', 'earth', 'حفر للأساسات', 'م³', 'R', 42, '', 8, 27, 5],
    ['GO-04', 'GO', 'earth', 'تحميل ونقل الأتربة', 'م³', 'R', 26, '', 5, 27, 4],
    ['GO-05', 'GO', 'earth', 'ردم ودكّ', 'م³', 'R', 22, 'backfill', 9, 13, 6],
    ['GO-06', 'GO', 'found', 'خرسانة نظافة', 'م³', 'R', 3, 'lean', 45, 22, 23],
    ['GO-07', 'GO', 'found', 'خرسانة القواعد والجسور الأرضية', 'م³', 'R', 12, 'fond', 53, 42, 35],
    ['GO-08', 'GO', 'found', 'تسليح الأساسات', 'كغ', 'R', 850, 'rebar', 0.7, 0.1, 0.42],
    ['GO-09', 'GO', 'found', 'قوالب الأساسات', 'م²', 'R', 54, 'form-f', 28, 4, 7],
    ['GO-10', 'GO', 'slab', 'طبقة حصى تحت الأرضية', 'م³', 'R', 13, 'aggregate', 14, 9, 6],
    ['GO-11', 'GO', 'slab', 'بلاطة أرضية كاملة', 'م²', 'G', 'ground', 'ground-kit', 22, 7, 10],
    ['GO-12', 'GO', 'frame', 'خرسانة الأعمدة والجسور', 'م³', 'R', 9, 'frame', 65, 35, 35],
    ['GO-13', 'GO', 'frame', 'تسليح الأعمدة والجسور', 'كغ', 'R', 950, 'rebar', 0.79, 0.11, 0.42],
    ['GO-14', 'GO', 'frame', 'قوالب الأعمدة والجسور', 'م²', 'R', 84, 'form-p', 33, 6, 9],
    ['GO-15', 'GO', 'walls', 'الحيطان الخارجية', 'م²', 'G', 'exterior', 'block-e', 18, 2, 7],
    ['GO-16', 'GO', 'walls', 'القواطع الداخلية', 'م²', 'G', 'partitions', 'block-i', 14, 2, 5],
    ['GO-17', 'GO', 'roof', 'بلاطة السقف كاملة', 'م²', 'G', 'deck', 'roof-kit', 41, 15, 20],
    ['SO-01', 'SO', 'insul', 'عزل السقف', 'م²', 'G', 'roof', 'roof-ins', 12, 3, 5],
    ['SO-02', 'SO', 'plaster', 'ليقة داخلية', 'م²', 'G', 'plaster', 'enduit-i', 9, 1, 3],
    ['SO-03', 'SO', 'plaster', 'ليقة خارجية', 'م²', 'G', 'facade', 'enduit-e', 12, 2, 4],
    ['SO-04', 'SO', 'plaster', 'تسوية الأرضية قبل الجليز', 'م²', 'G', 'ground', 'screed', 9, 2, 3],
    ['SO-05', 'SO', 'water', 'مدّ شبكة الماء', 'م ط', 'G', 'pipes', 'pipes', 10, 2, 4],
    ['SO-06', 'SO', 'water', 'مدّ شبكة التصريف', 'م ط', 'G', 'san', 'san', 12, 2, 4],
    ['SO-07', 'SO', 'power', 'غلاف وصندوق نقطة كهرباء', 'نقطة', 'G', 'power', 'conduit', 14, 2, 5],
    ['F-01', 'F', 'fin', 'تركيب جليز عادي', 'م²', 'F', 'tile', 'tile', 15, 0, 0, 1, 8],
    ['F-02', 'F', 'fin', 'تركيب جليز بديل', 'م²', 'F', 'tile-2', 'tile-2', 18, 0, 0, 1, 8],
    ['F-03', 'F', 'fin', 'دهين داخلي · طبقتين', 'م²', 'F', 'paint', 'paint', 7, 0, 0, 0.2, 5],
    ['F-04', 'F', 'fin', 'تركيب فايونس', 'م²', 'F', 'faience', 'faience', 18, 0, 0, 1, 10],
    ['F-05', 'F', 'fin', 'باب داخلي وتركيبه', 'قطعة', 'G', 'doors', 'door', 65, 0, 0],
    ['F-06', 'F', 'fin', 'شبّاك وتركيبه', 'قطعة', 'G', 'windows', 'window', 70, 0, 0],
    ['F-07', 'F', 'power', 'تجهيز نقطة كهرباء نهائية', 'نقطة', 'G', 'power', 'electro-final', 12, 0, 0],
    ['F-08', 'F', 'fin', 'تركيب البلانت', 'م ط', 'G', 'skirt', 'skirt', 5, 0, 0, 1, 5],
    ['SS-01', 'SS', 'base', 'حفر السوسول', 'م³', 'B', 'exc', '', 8, 27, 5],
    ['SS-02', 'SS', 'base', 'نقل أتربة السوسول', 'م³', 'M', 'ssHaul', '', 5, 27, 4],
    ['SS-03', 'SS', 'base', 'عزل الحيطان المردومة', 'م²', 'B', 'wall', 'ss-membrane', 15, 3, 5],
    ['SS-04', 'SS', 'base', 'صرف محيطي', 'م ط', 'M', 'ssDrain', 'ss-drain', 12, 3, 5],
    ['SS-05', 'SS', 'base', 'خرسانة السوسول والأساسات', 'م³', 'M', 'ssConcrete', 'ss-concrete', 53, 42, 35],
    ['SS-06', 'SS', 'base', 'تسليح السوسول', 'كغ', 'M', 'ssSteel', 'rebar', 0.79, 0.11, 0.42],
    ['SS-07', 'SS', 'base', 'قوالب السوسول', 'م²', 'M', 'ssForm', 'ss-form', 33, 6, 9],
  ].map(([id, phase, lot, name, unit, kind, key, mat, labor, plant, fees, factor = 1, loss = 0]) =>
    ({ id, phase, lot, name, unit, kind, key, labor, plant, fees, recipe: mat ? [{ mat, factor, loss }] : [] }));
  const POST_BY = new Map(POST.map((x) => [x.id, x]));

  // measurements per floor: key, label, unit, whole number, shown on the card (the rest sit behind «بقية القياسات»)
  const LEV = [
    ['area', 'المساحة البانية', 'م²', false, true], ['perim', 'محيط الحيط الخارجي', 'م', false, true],
    ['h', 'علوّ الحيط', 'م', false, true], ['openExt', 'فتحات الخارج', 'م²', false, true],
    ['intLen', 'طول القواطع', 'م', false, true], ['openInt', 'فتحات القواطع', 'م²', false, true],
    ['deck', 'بلاطة السقف', 'م²', false, true], ['floor', 'أرضيات صافية', 'م²', false, true],
    ['ground', 'بلاطة الأرضية', 'م²'], ['roof', 'عزل السقف', 'م²'], ['plaster', 'الليقة الداخلية', 'م²'],
    ['facade', 'الليقة الخارجية', 'م²'], ['paint', 'سطح الدهين', 'م²'], ['wet', 'فايونس', 'م²'],
    ['pipes', 'شبكة الماء', 'م ط'], ['san', 'شبكة التصريف', 'م ط'], ['power', 'نقاط الكهرباء', 'عدد', true],
    ['doors', 'أبواب', 'عدد', true], ['windows', 'شبابيك', 'عدد', true], ['skirt', 'بلانت', 'م ط'],
  ];
  const BASE = [['area', 'مساحة السوسول', 'م²'], ['l', 'طول الحفر', 'م'], ['w', 'عرض الحفر', 'م'], ['d', 'عمق الحفر', 'م'], ['len', 'طول الحيط المردوم', 'م'], ['h', 'علوّ الجزء المردوم', 'م']];
  const ORIGIN = { exterior: 'محيط × علوّ − فتحات', partitions: 'قواطع × علوّ − فتحات', ground: 'بلاطة الأرضية', deck: 'بلاطة السقف', roof: 'عزل السقف', plaster: 'الليقة المقاسة', facade: 'الليقة المقاسة', pipes: 'طول الشبكة', san: 'طول الشبكة', power: 'عدد النقاط', doors: 'عدد الأبواب', windows: 'عدد الشبابيك', skirt: 'البلانت الصافي' };
  const ROOM_FIN = { tile: 'F-01', 'tile-2': 'F-02', paint: 'F-03', faience: 'F-04' };
  const FLOOR_OPTS = [['', 'بلا'], ['tile', 'جليز عادي'], ['tile-2', 'جليز بديل']];
  const WALL_OPTS = [['', 'بلا'], ['paint', 'دهين'], ['faience', 'فايونس']];
  const NO_FOUND = new Set(['GO-03', 'GO-04', 'GO-05', 'GO-06', 'GO-07', 'GO-08', 'GO-09', 'GO-10', 'GO-11']); // with a basement: from the study
  const STEPS = [['القياسات', 'blueprint'], ['الكميات', 'bricks'], ['الأسعار', 'pricetag'], ['الديفي', 'coins']];

  /* ---------- 2. small helpers ---------- */
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const valid = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1e9;
  const positive = (x) => valid(x) && x > 0;
  const round = (x, n = 3) => Math.round((x + Number.EPSILON) * 10 ** n) / 10 ** n;
  const mills = (x) => Math.round((x + Number.EPSILON) * 1000);
  const sum = (xs, f = (x) => x) => xs.reduce((a, b) => a + (f(b) ?? 0), 0);
  const aggregate = (xs) => (xs.every(valid) ? round(sum(xs), 6) : null);
  const scaled = (x, y) => (valid(x) && valid(y) ? round(x * y, 6) : null);
  const net = (x, y) => (valid(x) && valid(y ?? 0) && x >= (y ?? 0) ? round(x - (y ?? 0), 6) : null);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clean = (s, n = 70) => String(s ?? '').trim().slice(0, n);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const NF3 = new Intl.NumberFormat('fr-TN', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const NFQ = new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 2 });
  const NF0 = new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 0 });
  const N = (s) => `<bdi dir="ltr" class="am-n">${s}</bdi>`;
  const qty = (x, u) => (x == null ? '—' : `${N(NFQ.format(x))}${u ? ` <small>${esc(u)}</small>` : ''}`);
  const money = (mil) => (mil == null ? '—' : `${N(NF3.format(mil / 1000))} <small>د.ت</small>`);
  const moneyK = (mil) => (mil == null ? '—' : `${N(NF0.format(mil / 1000))} <small>د.ت</small>`);
  const months = (n) => (valid(n) ? `${N(n)} ${n >= 3 && n <= 10 ? 'أشهر' : 'شهر'}` : '—');
  const pct = (x) => (x == null ? '—' : `${N(NFQ.format(x))}٪`);

  /* the amount in words («بلسان القلم»), same wording as the app's lib/amount-words.ts */
  const AR_ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستّة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة'];
  const AR_TEENS = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستّة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  const AR_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستّون', 'سبعون', 'ثمانون', 'تسعون'];
  const AR_HUNDREDS = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستّمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  const noun = (one, two, plural, acc, single) => ({ one, two, plural, acc, single });
  const DINAR = noun('دينار واحد', 'ديناران', 'دنانير', 'ديناراً', 'دينار');
  const MILLIME = noun('ملّيم واحد', 'ملّيمان', 'ملّيمات', 'ملّيماً', 'ملّيم');
  const THOUSAND = noun('ألف', 'ألفان', 'آلاف', 'ألفاً', 'ألف');
  const MILLION = noun('مليون', 'مليونان', 'ملايين', 'مليوناً', 'مليون');
  const below100 = (n) => (n <= 10 ? AR_ONES[n] : n < 20 ? AR_TEENS[n - 10] : n % 10 ? `${AR_ONES[n % 10]} و${AR_TENS[Math.floor(n / 10)]}` : AR_TENS[n / 10]);
  const below1000 = (n) => [AR_HUNDREDS[Math.floor(n / 100)], n % 100 ? below100(n % 100) : ''].filter(Boolean).join(' و');
  const construct = (w) => w.replace(/(ألف|مليون)اً$/, '$1').replace(/(مائت|ألف|مليون)ان$/, '$1ا');
  function counted(n, nn, spell) {
    if (n === 1) return nn.one;
    if (n === 2) return nn.two;
    const r = n % 100;
    if (r === 0) return `${construct(spell(n))} ${nn.single}`;
    if (r === 1) return `${spell(n - 1)} و${nn.one}`;
    if (r === 2) return `${spell(n - 2)} و${nn.two}`;
    return `${spell(n)} ${r <= 10 ? nn.plural : nn.acc}`;
  }
  const arNumber = (n) => [[Math.floor(n / 1e6) % 1000, MILLION], [Math.floor(n / 1000) % 1000, THOUSAND], [n % 1000, null]]
    .filter(([v]) => v > 0).map(([v, s]) => (s ? counted(v, s, below1000) : below1000(v))).join(' و');
  function words(mil) {
    if (mil == null || !Number.isFinite(mil) || Math.abs(mil) >= 1e12) return '';
    const t = Math.round(Math.abs(mil)), d = Math.floor(t / 1000), m = t % 1000;
    if (!d && !m) return 'صفر دينار';
    return [d ? counted(d, DINAR, arNumber) : '', m ? counted(m, MILLIME, arNumber) : ''].filter(Boolean).join(' و');
  }

  /* AI 3D icons (icons/ai) and photos (images/px): lazy, with their real sizes */
  const ic = (name, px) => `<img class="ic3d" src="icons/ai/${name}.webp" alt="" width="256" height="256" loading="lazy" decoding="async" srcset="icons/ai/${name}-64.webp 64w, icons/ai/${name}-128.webp 128w, icons/ai/${name}-192.webp 192w, icons/ai/${name}.webp 256w" sizes="auto, ${px}px">`;
  const PHOTOS = {
    'proj-house': [[240, 160], [480, 320]], maison: [[240, 103], [900, 386]], 'chantier-1': [[240, 180], [480, 360]],
    'proj-extension': [[240, 200], [480, 399]], 'proj-building': [[240, 160], [480, 320]], 'phase-structure': [[240, 160], [480, 320]],
    'phase-equip': [[240, 160], [480, 320]], 'phase-finish': [[240, 180], [480, 360]], 'concrete-pour': [[240, 360], [480, 720]],
    'tiles-trad': [[240, 160], [480, 320]], 'chantier-2': [[240, 320], [480, 640]],
  };
  const photo = (name, px) => {
    const s = PHOTOS[name] || PHOTOS['proj-house'], [w, h] = s[s.length - 1];
    return `<img src="images/px/${name}-${w}.webp" srcset="${s.map(([x]) => `images/px/${name}-${x}.webp ${x}w`).join(', ')}" sizes="auto, ${px}px" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`;
  };
  const svg = (id, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;

  /* ---------- 3. requests (example data) ---------- */
  function template(a) {
    const [l, w] = TEMP[a] ?? [Math.sqrt(a), Math.sqrt(a)];
    return {
      area: a, perim: round(2 * (l + w)), h: 3, openExt: round(a * 0.15), intLen: round(a * 0.3), openInt: round(a * 0.08),
      ground: a, deck: a, roof: round(a * 1.05), plaster: round(a * 2.65), facade: round(a * 1.04), floor: round(a * 0.85),
      paint: round(a * 2.3), wet: round(a * 0.2), pipes: round(a * 0.38), san: round(a * 0.32), power: Math.round(a * 0.34),
      doors: Math.max(1, Math.round(a * 0.07)), windows: Math.max(1, Math.round(a * 0.06)), skirt: round(a * 0.42),
    };
  }
  const level = (id, name, area) => ({ id, name, v: template(area), tile: 'tile' });
  const monthsFor = (a) => Math.max(4, Math.round((a || 0) / 15));
  const dossier = (id, client, city, area, photoName, step = 0) => ({
    id, client, city, photo: photoName, step, sent: false, mode: 'ref', ref: area, plan: '',
    levels: [level('l0', 'الطابق الأرضي', area)], ss: { on: false, area: 40, l: 9, w: 6, d: 3, len: 26, h: 2.6 },
    rooms: [], extras: [], custom: [], qty: {}, rates: {}, matRates: {}, refQty: {}, vat: 19, months: monthsFor(area), scope: 'all', seq: 0,
  });
  const db = {
    active: 'DEM-0120',
    projects: [
      dossier('DEM-0120', 'سامي ب.', 'صفاقس', 120, 'proj-house', 2),
      dossier('DEM-0100', 'ليلى م.', 'ساقية الزيت', 100, 'maison', 3),
      dossier('DEM-0150', 'كريم ع.', 'قرمدة', 150, 'chantier-1', 0),
      dossier('DEM-0200', 'هالة ت.', 'سوسة', 200, 'proj-extension', 1),
    ],
  };
  // «مثال»: two prices changed from the library, so the yellow highlight has something to show
  db.projects[0].rates['GO-15'] = { labor: 20 };
  db.projects[0].matRates.rebar = { price: 2.45 };
  db.projects[1].sent = true;
  const P = () => db.projects.find((x) => x.id === db.active) || db.projects[0];

  /* ---------- 4. the calculation (ported from the study file, simplified) ---------- */
  const useVal = (l, k) => (valid(l.v[k]) ? l.v[k] : null);
  const zones = (p) => [
    ...p.levels.map((l) => ({ id: l.id, name: l.name, h: useVal(l, 'h'), floor: useVal(l, 'floor') })),
    ...(p.ss.on ? [{ id: 'ss', name: 'السوسول', h: null, floor: valid(p.ss.area) ? p.ss.area : null }] : []),
  ];
  function roomMetrics(p, r) {
    const z = zones(p).find((x) => x.id === r.level);
    const a = positive(r.l) && positive(r.w) ? round(r.l * r.w, 6) : null;
    const h = positive(r.h) ? r.h : z?.h;
    const walls = positive(h) && a !== null ? net(round(2 * (r.l + r.w) * h, 6), valid(r.open) ? r.open : 0) : null;
    return { a, walls, z };
  }

  function measure(p) {
    const issues = new Set(), missing = new Set();
    for (const l of p.levels) {
      for (const [k, label, , whole] of LEV) {
        const v = l.v[k];
        if (v !== null && v !== undefined && (!valid(v) || (whole && !Number.isInteger(v)))) issues.add(`${l.name}: راجع «${label}».`);
      }
      const g = (k) => useVal(l, k), gross = g('area');
      if (!positive(gross)) missing.add(`${l.name}: المساحة البانية ناقصة.`);
      if (valid(g('floor')) && positive(gross) && g('floor') > gross) issues.add(`${l.name}: الأرضيات الصافية أكبر من المساحة البانية.`);
      for (const [a, k] of [[scaled(g('perim'), g('h')), 'openExt'], [scaled(g('intLen'), g('h')), 'openInt']]) {
        if (valid(a) && valid(g(k)) && g(k) > a) issues.add(`${l.name}: الفتحات أكبر من سطح الحيط.`);
      }
    }
    const fin = {}, addFin = (id, q) => { if (id) (fin[id] ??= []).push(q); };
    const zs = zones(p);
    const rooms = p.rooms.filter((r) => zs.some((z) => z.id === r.level)).map((r) => ({ r, ...roomMetrics(p, r) }));
    for (const z of zs) {
      const rs = rooms.filter((o) => o.z.id === z.id);
      if (rs.length) {
        const a = aggregate(rs.map((o) => o.a));
        if (a === null) missing.add(`${z.name}: أبعاد بعض الغرف ناقصة.`);
        if (valid(a) && valid(z.floor) && a > z.floor + 0.005) issues.add(`${z.name}: الغرف أكبر من الأرضيات الصافية.`);
        for (const o of rs) { addFin(ROOM_FIN[o.r.tile], o.a); addFin(ROOM_FIN[o.r.wall], o.walls); }
      } else if (z.id !== 'ss') {
        const l = p.levels.find((y) => y.id === z.id);
        addFin(ROOM_FIN[l.tile], useVal(l, 'floor'));
        addFin('F-03', useVal(l, 'paint'));
        addFin('F-04', useVal(l, 'wet'));
      }
    }
    const g = {};
    for (const [k] of LEV) g[k] = aggregate(p.levels.map((l) => useVal(l, k)));
    g.exterior = aggregate(p.levels.map((l) => net(scaled(useVal(l, 'perim'), useVal(l, 'h')), useVal(l, 'openExt'))));
    g.partitions = aggregate(p.levels.map((l) => net(scaled(useVal(l, 'intLen'), useVal(l, 'h')), useVal(l, 'openInt'))));
    const b = p.ss;
    const ss = { exc: [b.l, b.w, b.d].every(positive) ? round(b.l * b.w * b.d, 6) : null, wall: [b.len, b.h].every(valid) ? round(b.len * b.h, 6) : null };
    if (b.on) {
      if (!positive(b.area)) missing.add('السوسول: المساحة ناقصة.');
      if (valid(b.area) && positive(b.l) && positive(b.w) && b.area > b.l * b.w) issues.add('السوسول: المساحة أكبر من مسطّح الحفر.');
      if (valid(b.h) && valid(b.d) && b.h > b.d) issues.add('السوسول: الجزء المردوم أعلى من عمق الحفر.');
    }
    return { area: g.area, g, ss, issues, missing, rooms, finish: fin };
  }

  function sourceQty(p, d, m) {
    if (d.kind === 'X') return { auto: 0, origin: 'بند مضاف' };
    if (p.ss.on && NO_FOUND.has(d.id)) return { auto: null, origin: 'مع السوسول: من الدراسة' };
    if (d.kind === 'U') return { auto: 1, origin: 'مرّة للمشروع' };
    if (d.kind === 'R') {
      const q = own(p.refQty, d.id) ? p.refQty[d.id] : d.key;
      return p.mode === 'ref'
        ? { auto: positive(m.area) && valid(q) ? round((m.area * q) / 100, 6) : null, origin: `${NFQ.format(q ?? 0)} لكلّ 100 م² · مرجع` }
        : { auto: null, origin: 'من الدراسة الفنّية' };
    }
    if (d.kind === 'B') return { auto: m.ss[d.key], origin: d.key === 'exc' ? 'طول × عرض × عمق' : 'طول × علوّ' };
    if (d.kind === 'M') return { auto: null, origin: 'من الدراسة' };
    if (d.kind === 'F') {
      const xs = m.finish[d.id] ?? [];
      return { auto: xs.length ? aggregate(xs) : 0, origin: xs.length ? (p.rooms.length ? 'من الغرف' : 'من قياس الطابق') : 'موش مختار' };
    }
    return { auto: m.g[d.key], origin: ORIGIN[d.key] ?? 'من القياسات' };
  }

  const ratesFor = (p, d) => ({ ...d, ...(p.rates[d.id] ?? {}) });
  const matsFor = (p) => MAT.map((x) => ({ ...x, ...(p.matRates[x.id] ?? {}) }));
  const matChanged = (p, id) => {
    const r = p.matRates[id], b = MAT_BY.get(id);
    return !!r && !!b && ((own(r, 'price') && r.price !== b.price) || (own(r, 'pack') && r.pack !== b.pack));
  };
  const rateChanged = (p, d) => { const r = p.rates[d.id]; return !!r && ['labor', 'plant', 'fees'].some((k) => own(r, k) && r[k] !== d[k]); };
  const rowChanged = (p, row) => row.kind !== 'X' && (rateChanged(p, POST_BY.get(row.id)) || row.recipe.some((x) => matChanged(p, x.mat)));

  function compute(p) {
    const m = measure(p), mats = matsFor(p), matBy = new Map(mats.map((x) => [x.id, x])), demand = new Map();
    const scope = POST.concat(p.custom).filter((x) => x.phase !== 'SS' || p.ss.on);
    const rows = scope.map((d) => {
      const r = ratesFor(p, d), t = sourceQty(p, d, m), manual = p.qty[d.id], has = manual !== undefined && manual !== null;
      if (has && (!valid(manual) || (['قطعة', 'نقطة'].includes(r.unit) && !Number.isInteger(manual)))) m.issues.add(`${d.id}: راجع الكمية المصحّحة.`);
      const base = has ? (valid(manual) ? manual : null) : t.auto;
      const extra = sum(p.extras.filter((x) => x.post === d.id), (e) => e.qty);
      const q = base === null && !extra ? null : round((base ?? 0) + extra, 6);
      const row = { ...r, ...t, q, manual: has ? manual : null, extra, mats: [], errs: [], c: { mat: 0, labor: 0, plant: 0, fees: 0 } };
      if (base === null) m.missing.add(`${d.id} · ${d.name}: الكمية ناقصة.`);
      if (positive(q)) {
        for (const k of ['labor', 'plant', 'fees']) { if (!valid(r[k])) row.errs.push(k); else row.c[k] = mills(q * r[k]); }
        for (const re of r.recipe) {
          const mat = matBy.get(re.mat);
          if (!mat) { row.errs.push('mat'); continue; }
          const need = round(q * re.factor * (1 + re.loss / 100), 9);
          if (!demand.has(mat.id)) demand.set(mat.id, { ...mat, parts: [] });
          demand.get(mat.id).parts.push({ q: need, row });
        }
      }
      return row;
    });
    // materials: grouped per reference, rounded up to whole packs, then the purchase shared back to the lines
    const materials = [...demand.values()].map((mat) => {
      const need = round(sum(mat.parts, (x) => x.q), 9);
      const packs = valid(mat.pack) && mat.pack > 0 ? Math.max(1, Math.ceil((need - 1e-8) / mat.pack)) : null;
      const order = packs === null ? need : round(packs * mat.pack, 9);
      const cost = valid(mat.price) ? mills(order * mat.price) : null;
      let used = 0;
      mat.parts.forEach((x, i) => {
        const share = cost === null ? null : i === mat.parts.length - 1 ? cost - used : Math.floor((cost * x.q) / need + 1e-8);
        if (share === null) x.row.errs.push('price'); else { x.row.c.mat += share; used += share; }
        x.row.mats.push(mat.id);
      });
      return { ...mat, parts: undefined, users: mat.parts.length, need, packs, order, cost };
    });
    for (const row of rows) {
      row.amount = sum(Object.values(row.c));
      row.changed = rowChanged(p, row);
      if (row.errs.length) m.missing.add(`${row.id} · ${row.name}: سعر ناقص.`);
    }
    if (!valid(p.vat) || p.vat > 100) m.issues.add('راجع نسبة الأداء.');
    const summary = (rs) => {
      const c = { mat: sum(rs, (r) => r.c.mat), labor: sum(rs, (r) => r.c.labor), plant: sum(rs, (r) => r.c.plant), fees: sum(rs, (r) => r.c.fees) };
      const ht = c.mat + c.labor + c.plant + c.fees, vat = valid(p.vat) ? Math.round((ht * p.vat) / 100) : null;
      return { ...c, direct: c.mat + c.labor + c.plant, ht, vat, ttc: vat === null ? null : ht + vat, n: rs.filter((r) => positive(r.q)).length };
    };
    const blocks = Object.fromEntries(Object.keys(BLOCKS).map((k) => [k, summary(rows.filter((r) => r.phase === k))]));
    const quoteRows = rows.filter((r) => p.scope === 'all' || r.phase === p.scope);
    return { ...m, rows, materials, totals: summary(rows), quote: summary(quoteRows), blocks, summary, blocked: m.issues.size > 0 };
  }

  /* importing measurements pasted from the plan (JSON, as in the study file) */
  function acceptPlan(p, raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.levels) || raw.levels.length < 1 || raw.levels.length > 20) throw Error('يلزم «levels»: من طابق إلى 20.');
    const levels = raw.levels.map((r, i) => {
      if (!r || !positive(r.area)) throw Error(`الطابق ${i + 1}: المساحة البانية يلزمها رقم موجب.`);
      const l = { id: 'l' + i, name: clean(r.name, 30) || `طابق ${i + 1}`, v: {}, tile: 'tile' };
      for (const [k, label, , whole] of LEV) {
        if (own(r, k) && r[k] !== null && (!valid(r[k]) || (whole && !Number.isInteger(r[k])))) throw Error(`الطابق ${i + 1}: قيمة موش صالحة في «${label}».`);
        l.v[k] = valid(r[k]) ? r[k] : null;
      }
      return l;
    });
    const over = {};
    if (own(raw, 'quantities')) {
      if (!raw.quantities || typeof raw.quantities !== 'object' || Array.isArray(raw.quantities)) throw Error('«quantities» يلزمها جدول: مرجع البند ← الكمية.');
      for (const [k, v] of Object.entries(raw.quantities)) {
        const d = POST_BY.get(k);
        if (!d || !valid(v) || (['نقطة', 'قطعة'].includes(d.unit) && !Number.isInteger(v))) throw Error(`كمية أو مرجع موش صالح: ${clean(k, 16)}`);
        over[k] = v;
      }
    }
    const ss = { ...p.ss };
    if (raw.basement && typeof raw.basement === 'object') {
      ss.on = true;
      for (const [k, label] of BASE) {
        if (own(raw.basement, k) && raw.basement[k] !== null && !valid(raw.basement[k])) throw Error(`السوسول: راجع «${label}».`);
        ss[k] = valid(raw.basement[k]) ? raw.basement[k] : null;
      }
    }
    p.levels = levels; p.mode = 'plan'; p.ss = ss; p.plan = clean(raw.plan, 85) || 'قياسات البلان'; p.rooms = [];
    Object.assign(p.qty, over);
  }
  const SAMPLE_PLAN = {
    plan: 'بلان دار R+1 · مثال',
    levels: [
      { name: 'الطابق الأرضي', area: 120, perim: 44, h: 3, openExt: 18, intLen: 36, openInt: 9.6, deck: 120, floor: 102, ground: 120, roof: 0, plaster: 318, facade: 124.8, paint: 276, wet: 24, pipes: 45.6, san: 38.4, power: 41, doors: 8, windows: 7, skirt: 50.4 },
      { name: 'الطابق الأوّل', area: 95, perim: 39, h: 3, openExt: 14, intLen: 28, openInt: 7.6, deck: 95, floor: 81, ground: 0, roof: 99.75, plaster: 251.75, facade: 98.8, paint: 218.5, wet: 19, pipes: 36.1, san: 30.4, power: 32, doors: 7, windows: 6, skirt: 39.9 },
    ],
    quantities: { 'GO-03': 50, 'GO-04': 31, 'GO-05': 26, 'GO-06': 3.6, 'GO-07': 14.4, 'GO-08': 1020, 'GO-09': 65, 'GO-10': 15.6, 'GO-12': 19.4, 'GO-13': 2040, 'GO-14': 181 },
  };

  /* ---------- 5. UI state ---------- */
  const ui = { step: 0, block: 'GO', open: new Set(['lot-found']), price: 'all', edit: null };
  const forms = {
    req: { client: '', city: 'صفاقس', area: 120 },
    paste: { text: '', error: '' },
    calc: { shape: 'rect', a: 5, b: 3, ded: 0, times: 1, label: 'تراس', post: 'F-01' },
    cust: { name: '', phase: 'F', unit: 'م²', q: 1, price: 0 },
    send: { note: '' },
  };
  const SHAPES = [['rect', 'مستطيل', 'م²'], ['tri', 'مثلّث', 'م²'], ['circle', 'دائرة', 'م²'], ['m2', 'سطح مقاس', 'م²'], ['ml', 'طول مقاس', 'م ط'], ['m3', 'حجم مقاس', 'م³'], ['pcs', 'قطع', 'قطعة'], ['pts', 'نقاط', 'نقطة']];
  const shapeUnit = (k) => (SHAPES.find((s) => s[0] === k) || SHAPES[0])[2];

  /* ---------- 6. painting ---------- */
  const field = (label, unit, bind, value, opt = {}) => `
    <label class="am-f${opt.cls ? ' ' + opt.cls : ''}"><span class="am-f-l">${esc(label)}</span>
      <span class="am-f-in"><input type="${opt.text ? 'text' : 'number'}" ${opt.text ? 'maxlength="60"' : `inputmode="decimal" min="0" step="${opt.whole ? 1 : 'any'}"`} data-b="${bind}"${opt.text ? ' data-t="text"' : ''}${opt.ph ? ` placeholder="${esc(opt.ph)}"` : ''} value="${esc(value ?? '')}"${opt.full ? ' data-full' : ''}>${unit ? `<i>${esc(unit)}</i>` : ''}</span>
      ${opt.hint ? `<small class="am-f-h"${opt.live ? ` data-live="${opt.live}"` : ''}>${opt.hint}</small>` : ''}
    </label>`;
  const select = (label, bind, opts, value, full) => `
    <label class="am-f"><span class="am-f-l">${esc(label)}</span>
      <span class="am-f-in am-f-sel"><select data-b="${bind}" data-t="text"${full ? ' data-full' : ''}>${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(value ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${svg('chev')}</span>
    </label>`;
  const tool = (a, icon, text, x = '') => `<button class="am-tool" type="button" data-a="${a}"${x ? ` data-x="${esc(x)}"` : ''}>${ic(icon, 26)}<span>${text}</span></button>`;
  const secHead = (n, title, lead, tools = '') => `
    <div class="am-sec-head">
      <div><p class="am-kick">المرحلة ${n} من 4</p><h2>${title}</h2><p class="am-lead">${lead}</p></div>
      ${tools ? `<div class="am-tools">${tools}</div>` : ''}
    </div>`;
  const stepName = (p) => (p.sent ? 'الديفي تبعث' : STEPS[p.step][0]);
  const areaOf = (p) => aggregate(p.levels.map((l) => useVal(l, 'area')));

  function reqsHTML() {
    return db.projects.map((p) => `
      <button class="am-rq${p.id === db.active ? ' is-on' : ''}" type="button" data-a="openReq" data-x="${esc(p.id)}"${p.id === db.active ? ' aria-current="true"' : ''}>
        <span class="am-rq-ph">${photo(p.photo, 58)}</span>
        <span class="am-rq-t"><b>${esc(p.client)}</b><small>${esc(p.city)} · ${qty(areaOf(p), 'م²')}</small></span>
        <span class="am-rq-st${p.sent ? ' is-sent' : ''}"><span class="am-dots" aria-hidden="true">${STEPS.map((_, i) => `<i${i <= p.step ? ' class="on"' : ''}></i>`).join('')}</span><small>${p.sent ? svg('check') : ''}${stepName(p)}</small></span>
        <span class="am-rq-id">${N(esc(p.id))}</span>
      </button>`).join('');
  }

  function headHTML(p, m) {
    const n = p.levels.length, B = m.blocks, show = (x) => (m.blocked ? '—' : moneyK(x));
    return `
      <div class="am-h-ph">${photo(p.photo, 150)}</div>
      <div class="am-h-main">
        <p class="am-h-k">${N(esc(p.id))}<span class="am-chip am-chip--demo">مثال</span><span class="am-chip">${p.mode === 'ref' ? 'نموذج مرجعي' : 'قياسات البلان'}</span>${p.sent ? `<span class="am-chip am-chip--ok">${svg('check')}تبعث</span>` : ''}</p>
        <h1>${esc(p.client)} <span>· ${esc(p.city)}</span></h1>
        <p class="am-h-sub">دار ${n > 1 ? `R+${n - 1}` : 'R+0'} · <span data-live="h-area">${qty(m.area, 'م²')}</span>${p.ss.on ? ' · بسوسول' : ''}${p.plan ? ` · ${esc(p.plan)}` : ''}</p>
      </div>
      <div class="am-h-sum">
        <small>الجملة TTC</small>
        <b data-live="h-ttc">${m.blocked ? '—' : moneyK(m.totals.ttc)}</b>
        <ul class="am-h-blocks">${['GO', 'SO', 'F'].concat(p.ss.on ? ['SS'] : []).map((k) => `<li><span>${BLOCKS[k].name}</span><b data-live="h-${k}">${show(B[k].ht)}</b></li>`).join('')}</ul>
      </div>`;
  }

  function stepsHTML(p, m) {
    const changed = m.rows.filter((r) => r.changed && positive(r.q)).length;
    const val = [
      `${qty(m.area, 'م²')} · ${p.levels.length > 1 ? `${p.levels.length} طوابق` : 'طابق'}`,
      `${m.totals.n} بند · ${p.ss.on ? 4 : 3} أبواب`,
      changed ? `${changed} ${changed > 1 ? 'أسعار مبدّلة' : 'سعر مبدّل'}` : 'سعر المكتبة',
      p.sent ? 'تبعث للحريف' : m.blocked ? 'راجع القياسات' : moneyK(m.quote.ttc),
    ];
    return `<ol class="am-st-list">${STEPS.map(([t, icon], i) => {
      const done = i < p.step || (i === 3 && p.sent), on = i === ui.step;
      return `<li><button class="am-st${on ? ' is-on' : ''}${done ? ' is-done' : ''}" type="button" data-a="step" data-x="${i}"${on ? ' aria-current="step"' : ''}>
        <span class="am-st-ic">${ic(icon, 34)}<span class="am-st-ok">${svg('check')}</span></span>
        <span class="am-st-t"><small>${i + 1} · ${t}</small><b data-live="st-${i}">${val[i]}</b></span>
      </button></li>`;
    }).join('')}</ol>`;
  }

  function flagsHTML(p, m) {
    const bad = m.issues.size, miss = m.missing.size;
    if (!bad && !miss) return '';
    return `<button class="am-flag${bad ? ' is-bad' : ''}" type="button" data-a="notesSheet" data-cls="flag">${ic('magnifier', 24)}
      <span data-live="flag-t">${bad ? `${bad} ${bad > 1 ? 'أرقام لازم تتراجع' : 'رقم لازم يتراجع'} · الجملة موقوفة` : `${miss} ${miss > 1 ? 'ملاحظات' : 'ملاحظة'}: كميات أو أسعار ناقصة`}</span>
      <em>شوف ${svg('arrow')}</em></button>`;
  }

  /* step 1 · measurements */
  function floorCard(p, m, l) {
    const fields = (vis) => LEV.filter((x) => !!x[4] === vis).map(([k, label, unit, whole]) => field(label, unit, `lev|${l.id}|${k}`, l.v[k], { whole })).join('');
    const rooms = p.rooms.filter((r) => r.level === l.id).length;
    const walls = net(scaled(useVal(l, 'perim'), useVal(l, 'h')), useVal(l, 'openExt'));
    const more = `more-${l.id}`;
    return `
      <article class="am-floor">
        <header class="am-floor-h">
          ${ic('house', 40)}
          <div class="am-floor-t">
            <input class="am-floor-name" type="text" maxlength="30" data-b="levname|${l.id}|" data-t="text" value="${esc(l.name)}" aria-label="اسم الطابق">
            <small data-live="fl-${l.id}">${qty(useVal(l, 'area'), 'م²')} · حيط خارجي ${qty(walls, 'م²')}</small>
          </div>
          <button class="am-chipbtn" type="button" data-a="roomsSheet" data-x="${l.id}">${ic('sofa', 22)}<span>الغرف${rooms ? ` (${rooms})` : ''}</span></button>
          ${p.levels.length > 1 ? `<button class="am-x" type="button" data-a="dropLevel" data-x="${l.id}" aria-label="نحّي ${esc(l.name)}">${svg('close')}</button>` : ''}
        </header>
        <div class="am-fields">${fields(true)}</div>
        <details class="am-more" data-keep="${more}"${ui.open.has(more) ? ' open' : ''}>
          <summary><span>بقية القياسات</span><small>عزل، ليقة، شبكات، أبواب وشبابيك · 12</small>${svg('chev')}</summary>
          <div class="am-fields">${fields(false)}${select('جليز الطابق', `levtile|${l.id}|`, FLOOR_OPTS, l.tile)}</div>
        </details>
      </article>`;
  }
  function metrePanel(p, m) {
    const presets = Object.keys(TEMP).map((a) => `<button class="am-pill${p.mode === 'ref' && Number(a) === p.ref ? ' is-on' : ''}" type="button" data-a="preset" data-x="${a}">${N(a)} م²</button>`).join('');
    const ss = p.ss.on ? `
      <article class="am-floor am-floor--ss">
        <header class="am-floor-h">${ic('wall', 40)}<div class="am-floor-t"><b>السوسول</b><small data-live="fl-ss">حفر ${qty(m.ss.exc, 'م³')} · حيط مردوم ${qty(m.ss.wall, 'م²')}</small></div>
          <button class="am-x" type="button" data-a="ssOff" aria-label="نحّي السوسول">${svg('close')}</button></header>
        <div class="am-fields">${BASE.map(([k, label, unit]) => field(label, unit, `ss|${k}|`, p.ss[k])).join('')}</div>
        <p class="am-note">النقل، التسليح والخرسانة متاع السوسول تدخل من الدراسة في «الكميات».</p>
      </article>` : '';
    const tiles = [
      ['house', 'المساحة فوق الأرض', 't-area', qty(m.area, 'م²')],
      ['wall', 'الحيطان الخارجية صافي', 't-ext', qty(m.g.exterior, 'م²')],
      ['bricks', 'القواطع صافي', 't-int', qty(m.g.partitions, 'م²')],
      ['trowel', 'الليقة الداخلية', 't-pl', qty(m.g.plaster, 'م²')],
    ];
    return secHead(1, 'القياسات', 'من البلان، طابق بطابق. أيّ رقم تبدّلو يبدّل الكميات والأسعار والديفي في الحين.',
      tool('pasteSheet', 'upload', 'الصق من البلان') + tool('calcSheet', 'calculator', 'حاسبة سطح')) + `
      <div class="am-presets"><span>نموذج مرجعي <small>· مثال</small></span>${presets}${p.mode === 'plan' ? `<span class="am-chip">${esc(p.plan)}</span>` : ''}</div>
      <div class="am-tiles">${tiles.map(([i, t, k, v]) => `<div class="am-tile">${ic(i, 30)}<small>${t}</small><b data-live="${k}">${v}</b></div>`).join('')}</div>
      <div class="am-floors">${p.levels.map((l) => floorCard(p, m, l)).join('')}${ss}</div>
      <div class="am-adds">
        <button class="am-add" type="button" data-a="addLevel">${ic('extension', 30)}<span><b>زيد طابق</b><small>بنفس قياسات الطابق اللي قبلو</small></span></button>
        ${p.ss.on ? '' : `<button class="am-add" type="button" data-a="ssOn">${ic('wall', 30)}<span><b>زيد سوسول</b><small>حفر، عزل وخرسانة في باب وحدو</small></span></button>`}
      </div>`;
  }

  /* step 2 · quantities */
  function lineRow(r) {
    return `
      <div class="am-line${r.manual !== null ? ' is-manual' : ''}${r.q === null ? ' is-missing' : ''}" data-cls="ln-${r.id}">
        <div class="am-line-t"><b>${esc(r.name)}</b><small data-live="lo-${r.id}">${esc(r.origin)}${r.extra ? ` · + ${NFQ.format(r.extra)} من الحاسبة` : ''}</small></div>
        <div class="am-line-q" data-live="lq-${r.id}">${qty(r.q, r.unit)}</div>
        <label class="am-line-in"><span class="sr-only">صحّح كمية ${esc(r.name)}</span>
          <input type="number" inputmode="decimal" min="0" step="any" data-b="qty|${r.id}|" placeholder="${r.auto == null ? 'كمية' : 'آلي'}" value="${r.manual ?? ''}"></label>
      </div>`;
  }
  function qtyPanel(p, m) {
    const keys = ['GO', 'SO', 'F'].concat(p.ss.on ? ['SS'] : []);
    if (!keys.includes(ui.block)) ui.block = 'GO';
    const blocks = keys.map((k) => {
      const B = BLOCKS[k], lots = new Set(m.rows.filter((r) => r.phase === k).map((r) => r.lot));
      return `<button class="am-blk${k === ui.block ? ' is-on' : ''}" type="button" data-a="block" data-x="${k}" aria-pressed="${k === ui.block}">
        <span class="am-blk-ph">${photo(B.photo, 320)}</span>
        <span class="am-blk-t"><b>${B.name}</b><small>${lots.size} فصول · <span data-live="bn-${k}">${m.blocks[k].n}</span> بند</small></span>
        <span class="am-blk-v" data-live="bv-${k}">${m.blocked ? '—' : moneyK(m.blocks[k].ht)}</span>
      </button>`;
    }).join('');
    const rows = m.rows.filter((r) => r.phase === ui.block);
    const lots = [...new Set(rows.map((r) => r.lot))].map((lot) => {
      const rs = rows.filter((r) => r.lot === lot), key = `lot-${lot}`, s = m.summary(rs);
      return `<details class="am-lot" data-keep="${key}"${ui.open.has(key) ? ' open' : ''}>
        <summary><span class="am-lot-n">${N(LOTS[lot][0])}</span><b>${LOTS[lot][1]}</b><small>${rs.length} ${rs.length > 2 ? 'بنود' : 'بند'}</small>
          <span class="am-lot-v" data-live="lv-${ui.block}-${lot}">${m.blocked ? '—' : money(s.ht)}</span>${svg('chev')}</summary>
        <div class="am-lines">${rs.map(lineRow).join('')}</div>
      </details>`;
    }).join('');
    return secHead(2, 'الكميات', 'تتحسب وحدها من القياسات. اختار باب، حلّ فصل، وصحّح كمية كان لزم: الخانة الفارغة تعني آلي.',
      tool('buySheet', 'shop', 'قائمة الشراء')) + `
      <div class="am-blocks" style="--n:${keys.length}">${blocks}</div>
      <div class="am-lots" aria-label="${BLOCKS[ui.block].name}">
        <p class="am-lots-h"><b>${BLOCKS[ui.block].name}</b> · ${BLOCKS[ui.block].hint}</p>
        ${lots}
      </div>`;
  }

  /* step 3 · prices */
  function priceRow(p, m, r) {
    const d = POST_BY.get(r.id), open = ui.edit === r.id, unitPrice = positive(r.q) ? r.amount / r.q : null;
    const edit = !open ? '' : `
      <div class="am-pr-edit">
        <div class="am-f am-f--ro"><span class="am-f-l">السلعة للوحدة</span><b data-live="pm-${r.id}">${unitPrice === null ? '—' : money(r.c.mat / r.q)}</b>
          <small class="am-f-h">${r.mats.length ? r.mats.map((id) => `${esc(MAT_BY.get(id)?.name ?? id)}${matChanged(p, id) ? ' <em>مبدّل</em>' : ''}`).join('، ') + ` · <button class="am-link" type="button" data-a="libSheet">بدّل في المكتبة</button>` : 'خدمة بلا سلعة'}</small></div>
        ${[['labor', 'اليد العاملة'], ['plant', 'المعدّات والنقل'], ['fees', 'المصاريف والهامش']].map(([k, t]) => field(`${t} / ${r.unit}`, 'د.ت', `rate|${r.id}|${k}`, r[k], {
          hint: d ? (r[k] !== d[k] ? `المكتبة: ${N(NFQ.format(d[k]))} · <em>مبدّل</em>` : 'سعر المكتبة') : 'بند مضاف',
          live: `ph-${r.id}-${k}`,
        })).join('')}
        ${d && r.changed ? `<button class="am-btn am-btn--mini" type="button" data-a="resetRow" data-x="${r.id}">رجّع سعر المكتبة</button>` : ''}
      </div>`;
    return `
      <div class="am-pr${r.changed ? ' is-changed' : ''}${open ? ' is-open' : ''}" data-cls="pr-${r.id}">
        <button class="am-pr-row" type="button" data-a="editRow" data-x="${r.id}" aria-expanded="${open}">
          <span class="am-pr-t"><b>${esc(r.name)}</b><small>${LOTS[r.lot][1]}<em class="am-pr-tag">مبدّل</em></small></span>
          <span class="am-pr-q" data-live="pq-${r.id}">${qty(r.q, r.unit)}</span>
          <span class="am-pr-u" data-live="pu-${r.id}">${unitPrice === null ? '—' : money(unitPrice)}</span>
          <span class="am-pr-a" data-live="pa-${r.id}">${money(r.amount)}</span>
          ${svg('chev')}
        </button>${edit}
      </div>`;
  }
  function pricePanel(p, m) {
    const live = m.rows.filter((r) => positive(r.q)), changed = live.filter((r) => r.changed), hidden = m.rows.length - live.length;
    const keys = ['GO', 'SO', 'F'].concat(p.ss.on ? ['SS'] : []);
    const chips = [['all', `الكلّ · ${live.length}`], ['changed', `المبدّلة · ${changed.length}`], ...keys.map((k) => [k, BLOCKS[k].name])];
    const pick = ui.price === 'changed' ? changed : ui.price === 'all' ? live : live.filter((r) => r.phase === ui.price);
    const groups = keys.map((k) => {
      const rs = pick.filter((r) => r.phase === k);
      if (!rs.length) return '';
      return `<section class="am-pg"><h3><span>${BLOCKS[k].name}</span><b data-live="pg-${k}">${m.blocked ? '—' : money(m.blocks[k].ht)}</b></h3>
        <div class="am-pr-head" aria-hidden="true"><span>البند</span><span>الكمية</span><span>سعر الوحدة</span><span>الجملة HT</span></div>
        ${rs.map((r) => priceRow(p, m, r)).join('')}</section>`;
    }).join('');
    return secHead(3, 'الأسعار', 'كلّ بند ياخو سعر المكتبة وحدو. اضغط على بند باش تبدّل سعرو: البنود اللي تبدّلت وحدها تبان بالأصفر.',
      tool('libSheet', 'pricetag', 'مكتبة الأسعار')) + `
      <div class="am-filter" role="group" aria-label="شنوّة نعرض">${chips.map(([k, t]) => `<button class="am-pill${ui.price === k ? ' is-on' : ''}${k === 'changed' && changed.length ? ' is-warm' : ''}" type="button" data-a="priceFilter" data-x="${k}">${t}</button>`).join('')}</div>
      <div class="am-prices">${groups || '<p class="am-empty">حتى سعر ما تبدّل: الكلّ بسعر المكتبة.</p>'}</div>
      ${hidden ? `<p class="am-note">${hidden} ${hidden > 2 ? 'بنود' : 'بند'} بلا كمية ما يبانوش هوني (اختيارات موش مستعملة ولا كميات ناقصة).</p>` : ''}`;
  }

  /* step 4 · quote */
  function devisPanel(p, m) {
    const s = m.quote, b = m.blocked, keys = ['all', 'GO', 'SO', 'F'].concat(p.ss.on ? ['SS'] : []);
    const marginPct = !b && s.ht ? (s.fees / s.ht) * 100 : null;
    const tot = (k, t, cls = '') => `<div class="am-tot${cls}"><small>${t}</small><b data-live="d-${k}">${b ? '—' : money(s[k])}</b>
      <p class="am-words"><span>بلسان القلم:</span> <span data-live="w-${k}">${b ? '—' : esc(words(s[k]))}</span></p></div>`;
    const parts = [['السلعة', 'mat', 'bricks'], ['اليد العاملة', 'labor', 'hardhat'], ['المعدّات والنقل', 'plant', 'crane'], ['المصاريف والهامش', 'fees', 'coins']];
    return secHead(4, 'الديفي', 'الأرقام الثلاثة اللي يشوفهم الحريف، بالحروف تحت كلّ واحد. راجع الهامش والمدّة، وابعث.') + `
      <div class="am-filter" role="group" aria-label="شنوّة يدخل في الديفي">${keys.map((k) => `<button class="am-pill${p.scope === k ? ' is-on' : ''}" type="button" data-a="scope" data-x="${k}">${k === 'all' ? 'الأشغال الكلّ' : BLOCKS[k].name}</button>`).join('')}</div>
      <div class="am-totals">${tot('ht', 'الجملة HT · بلا أداءات')}${tot('vat', `الأداء TVA · <span data-live="d-vatp">${pct(p.vat)}</span>`)}${tot('ttc', 'الجملة TTC', ' am-tot--main')}</div>
      <div class="am-dv">
        <div class="am-parts">${parts.map(([t, k, i]) => `<div class="am-part">${ic(i, 28)}<small>${t}</small><b data-live="dp-${k}">${b ? '—' : moneyK(s[k])}</b></div>`).join('')}</div>
        <div class="am-dv-set">
          <div class="am-f am-f--ro"><span class="am-f-l">الهامش في الأسعار</span><b data-live="d-margin">${pct(marginPct)} <small>من HT</small></b><small class="am-f-h">المصاريف والهامش متاع البنود</small></div>
          ${field('الأداء', '٪', 'p|vat|', p.vat)}
          ${field('مدّة الأشغال · مثال', 'شهر', 'p|months|', p.months, { whole: true })}
        </div>
      </div>
      <div class="am-send">
        <figure class="am-send-ph">${photo('chantier-2', 120)}</figure>
        <div class="am-send-t"><b>${p.sent ? 'الديفي تبعث للحريف' : 'الديفي واجد'}</b><small data-live="d-send">${b ? 'راجع الأرقام قبل ما تبعث.' : `${esc(p.client)} · TTC ${moneyK(s.ttc)} · ${months(p.months)}`}</small></div>
        <div class="am-send-a">
          <button class="btn btn-primary am-send-btn" type="button" data-a="sendSheet"${b ? ' disabled' : ''}>${ic('mail', 30)}<span>${p.sent ? 'عاود ابعث الديفي' : 'ابعث الديفي'}</span></button>
          <button class="am-btn" type="button" data-a="csv">نزّل الشيت</button>
          <button class="am-btn" type="button" data-a="print">اطبع</button>
        </div>
      </div>`;
  }

  const PANELS = [metrePanel, qtyPanel, pricePanel, devisPanel];
  function nextHTML(p) {
    const s = ui.step;
    return `${s > 0 ? `<button class="am-btn" type="button" data-a="step" data-x="${s - 1}">${svg('arrow', 'i am-back')}${STEPS[s - 1][0]}</button>` : '<span></span>'}
      ${s < 3 ? `<button class="btn btn-dark am-go" type="button" data-a="step" data-x="${s + 1}"><span>التالي: ${STEPS[s + 1][0]}</span>${svg('arrow')}</button>` : `<span class="am-next-n">${p.sent ? 'تبعث · تنجم تعاود تبعث بعد أيّ تبديل' : 'آخر مرحلة'}</span>`}`;
  }
  function dockHTML(p, m) {
    const s = ui.step;
    return `<div class="am-dock-t"><small>TTC</small><b data-live="k-ttc">${m.blocked ? '—' : moneyK(m.quote.ttc)}</b></div>
      ${s < 3 ? `<button class="btn btn-dark" type="button" data-a="step" data-x="${s + 1}">التالي: ${STEPS[s + 1][0]}</button>`
        : `<button class="btn btn-primary" type="button" data-a="sendSheet"${m.blocked ? ' disabled' : ''}>ابعث الديفي</button>`}`;
  }

  // copy only the changing numbers into the page, so the input being typed in keeps its focus
  function patch(host, html) {
    const t = document.createElement('template');
    t.innerHTML = html;
    const fresh = (attr) => new Map([...t.content.querySelectorAll(`[${attr}]`)].map((e) => [e.getAttribute(attr), e]));
    const lv = fresh('data-live'), cl = fresh('data-cls');
    host.querySelectorAll('[data-live]').forEach((e) => {
      const n = lv.get(e.dataset.live);
      if (!n) return;
      if (e.innerHTML !== n.innerHTML) e.innerHTML = n.innerHTML;
      if (e.className !== n.className) e.className = n.className;
    });
    host.querySelectorAll('[data-cls]').forEach((e) => { const n = cl.get(e.dataset.cls); if (n && e.className !== n.className) e.className = n.className; });
  }

  const hosts = {};
  function paint(full = true) {
    const p = P(), m = compute(p);
    const parts = {
      reqs: reqsHTML(), head: headHTML(p, m), steps: stepsHTML(p, m), flags: flagsHTML(p, m),
      panel: PANELS[ui.step](p, m), next: nextHTML(p), dock: dockHTML(p, m),
    };
    for (const [k, html] of Object.entries(parts)) {
      for (const host of hosts[k]) {
        // the flag bar appears / disappears as a whole; everything else is patched while typing
        if (full || k === 'reqs' || (k === 'flags' && !!host.firstElementChild !== !!html.trim())) host.innerHTML = html;
        else patch(host, html);
      }
    }
    $$('[data-reqs-count]').forEach((e) => { e.textContent = db.projects.length; });
    document.body.classList.toggle('am-last', ui.step === 3);
    sheetRefresh(full);
    return m;
  }

  /* ---------- 7. the sheet (window.ALB_SHEET, from main.js) ---------- */
  let SH = null;
  function openSheet(kicker, title, render, from) {
    const node = document.createElement('div');
    node.className = 'am-sheet';
    SH = { node, render };
    node.innerHTML = render(P(), compute(P()));
    if (window.ALB_SHEET) window.ALB_SHEET.open({ kicker, title, node }, from);
  }
  function sheetRefresh(full) {
    if (!SH || !window.ALB_SHEET || !window.ALB_SHEET.isOpen || !SH.node.isConnected) return;
    const html = SH.render(P(), compute(P()));
    if (full) SH.node.innerHTML = html; else patch(SH.node, html);
  }
  const closeSheet = () => { if (window.ALB_SHEET && window.ALB_SHEET.isOpen) window.ALB_SHEET.close(); SH = null; };

  const sheetReqs = () => `
    <div class="am-sh-reqs">${reqsHTML()}</div>
    <button class="btn btn-dark am-sh-cta" type="button" data-a="newReq">${svg('plus')}<span>زيد مطلب</span></button>`;

  const sheetNewReq = () => `
    <p class="am-sh-lead">مطلب جديد يبدا بنموذج مرجعي على قدّ المساحة. بعد تبدّلو القياسات من البلان.</p>
    <div class="am-fields am-fields--2">
      ${field('الحريف', '', 'req|client|', forms.req.client, { text: true, ph: 'الاسم' })}
      ${field('المدينة', '', 'req|city|', forms.req.city, { text: true })}
      ${field('المساحة البانية', 'م²', 'req|area|', forms.req.area)}
    </div>
    <p class="am-sh-err" data-live="req-err"></p>
    <button class="btn btn-primary am-sh-cta" type="button" data-a="createReq">${svg('plus')}<span>سجّل وافتح الحسبة</span></button>`;

  const sheetPaste = () => `
    <figure class="am-sh-ph">${photo('proj-building', 560)}</figure>
    <p class="am-sh-lead">الصق القياسات اللي خرجت من البلان (JSON). تعوّض طوابق المطلب المفتوح، والكميات المعطاة تدخل كما هي.</p>
    <label class="am-f"><span class="am-f-l">قياسات البلان</span>
      <textarea class="am-code" dir="ltr" spellcheck="false" maxlength="100000" data-b="paste|text|" data-t="text" placeholder='{ "levels": [{ "name": "RDC", "area": 120 }] }'>${esc(forms.paste.text)}</textarea></label>
    <p class="am-sh-err" role="alert">${esc(forms.paste.error)}</p>
    <div class="am-sh-row">
      <button class="btn btn-primary" type="button" data-a="importPlan">${ic('upload', 26)}<span>دخّل القياسات</span></button>
      <button class="am-btn" type="button" data-a="samplePlan">عبّي مثال R+1</button>
    </div>
    <p class="am-note">ملف الرسم وحدو ما يعطيش قياسات: يلزم الأرقام. بعد الاستيراد، كميات الهيكل والأساسات تجي من الدراسة (ولا من «quantities»).</p>`;

  function calcMath(p) {
    const c = forms.calc, u = shapeUnit(c.shape), geo = ['rect', 'tri', 'circle'].includes(c.shape);
    const base = c.shape === 'rect' ? c.a * c.b : c.shape === 'tri' ? (c.a * c.b) / 2 : c.shape === 'circle' ? Math.PI * c.a * c.a : c.a;
    const ded = geo ? c.ded || 0 : 0;
    const ok = positive(c.a) && (!['rect', 'tri'].includes(c.shape) || positive(c.b)) && valid(ded) && ded < base && Number.isInteger(c.times) && c.times > 0;
    const result = ok ? round((base - ded) * c.times, 6) : null;
    const choices = POST.concat(p.custom).filter((x) => x.unit === u && (x.phase !== 'SS' || p.ss.on));
    if (!choices.some((x) => x.id === c.post)) c.post = choices[0]?.id ?? '';
    let diff = null;
    if (result !== null && c.post) {
      const before = compute(p).totals.ht;
      diff = compute({ ...p, extras: [...p.extras, { post: c.post, qty: result }] }).totals.ht - before;
    }
    return { u, geo, result, diff, choices };
  }
  function sheetCalc(p) {
    const c = forms.calc, z = calcMath(p);
    const aLabel = { rect: 'الطول', tri: 'القاعدة', circle: 'نصف القطر' }[c.shape] ?? 'القياس';
    return `
      <p class="am-sh-lead">قياس ما جاش في البلان (تراس، درج، حيط زايد…): احسبو وزيدو للبند متاعو. الكميات والأسعار يتبدّلو وحدهم.</p>
      <div class="am-fields am-fields--2">
        ${select('الشكل', 'calc|shape|', SHAPES.map(([k, t]) => [k, t]), c.shape, true)}
        ${field(aLabel, z.geo ? 'م' : z.u, 'calc|a|', c.a)}
        ${['rect', 'tri'].includes(c.shape) ? field(c.shape === 'rect' ? 'العرض' : 'العلوّ', 'م', 'calc|b|', c.b) : ''}
        ${z.geo ? field('خصم من كلّ وحدة', 'م²', 'calc|ded|', c.ded) : ''}
        ${field('كم مرّة', '', 'calc|times|', c.times, { whole: true })}
        ${field('وين', '', 'calc|label|', c.label, { text: true })}
        ${select('يزيد في البند', 'calc|post|', z.choices.map((x) => [x.id, `${x.id} · ${x.name}`]), c.post)}
      </div>
      <div class="am-tiles am-tiles--2">
        <div class="am-tile">${ic('calculator', 30)}<small>القياس الصافي</small><b data-live="c-res">${qty(z.result, z.u)}</b></div>
        <div class="am-tile">${ic('coins', 30)}<small>يزيد في HT</small><b data-live="c-diff">${money(z.diff)}</b></div>
      </div>
      <button class="btn btn-primary am-sh-cta" type="button" data-a="addExtra">${svg('plus')}<span>زيدو للبند</span></button>
      ${p.extras.length ? `<h3 class="am-sh-h">الزيادات في المطلب هذا</h3><ul class="am-sh-list">${p.extras.map((e) => `<li><span><b>${esc(e.label || 'قياس')}</b><small>${esc(e.post)} · ${esc(POST_BY.get(e.post)?.name ?? '')}</small></span>${qty(e.qty, POST_BY.get(e.post)?.unit ?? '')}<button class="am-x" type="button" data-a="dropExtra" data-x="${e.id}" aria-label="نحّي">${svg('close')}</button></li>`).join('')}</ul>` : ''}`;
  }

  function sheetRooms(p, m, lid) {
    const l = p.levels.find((x) => x.id === lid) || p.levels[0];
    const rs = m.rooms.filter((o) => o.r.level === l.id);
    const total = aggregate(rs.map((o) => o.a));
    return `
      <p class="am-sh-lead">كي تقسم الطابق على غرف، الجليز والدهين والفايونس يتحسبو من الغرف وحدها. الهيكل يبقى من القياسات.</p>
      <div class="am-tiles am-tiles--2">
        <div class="am-tile">${ic('floor', 30)}<small>الغرف</small><b data-live="r-sum">${qty(total, 'م²')}</b></div>
        <div class="am-tile">${ic('house', 30)}<small>الأرضيات الصافية</small><b>${qty(useVal(l, 'floor'), 'م²')}</b></div>
      </div>
      <div class="am-rooms">${rs.map(({ r, a, walls }) => `
        <article class="am-room">
          <header><input class="am-floor-name" type="text" maxlength="30" data-b="room|${r.id}|name" data-t="text" value="${esc(r.name)}" aria-label="اسم الغرفة">
            <small data-live="rm-${r.id}">${qty(a, 'م²')} · حيط ${qty(walls, 'م²')}</small>
            <button class="am-x" type="button" data-a="dropRoom" data-x="${r.id}" aria-label="نحّي ${esc(r.name)}">${svg('close')}</button></header>
          <div class="am-fields am-fields--room">
            ${field('طول', 'م', `room|${r.id}|l`, r.l)}${field('عرض', 'م', `room|${r.id}|w`, r.w)}
            ${field('علوّ', 'م', `room|${r.id}|h`, r.h, { ph: 'الطابق' })}${field('فتحات', 'م²', `room|${r.id}|open`, r.open)}
            ${select('الأرضية', `room|${r.id}|tile`, FLOOR_OPTS, r.tile)}${select('الحيط', `room|${r.id}|wall`, WALL_OPTS, r.wall)}
          </div>
        </article>`).join('') || '<p class="am-empty">حتى غرفة: التشطيب يتحسب من قياس الطابق.</p>'}</div>
      <button class="btn btn-dark am-sh-cta" type="button" data-a="addRoom" data-x="${l.id}">${svg('plus')}<span>زيد غرفة</span></button>`;
  }

  function sheetBuy(p, m) {
    const rows = m.materials.slice().sort((a, b) => (b.cost ?? 0) - (a.cost ?? 0));
    return `
      <p class="am-sh-lead">السلعة مجمّعة حسب المرجع، مدوّرة للعبوة الكاملة. السعر يجي من المكتبة.</p>
      <div class="am-tiles am-tiles--2">
        <div class="am-tile">${ic('shop', 30)}<small>مراجع شراء</small><b>${N(rows.length)}</b></div>
        <div class="am-tile">${ic('coins', 30)}<small>السلعة HT</small><b data-live="b-tot">${money(m.totals.mat)}</b></div>
      </div>
      <ul class="am-buy">${rows.map((x) => `
        <li${matChanged(p, x.id) ? ' class="is-changed"' : ''}><span class="am-buy-t"><b>${esc(x.name)}</b><small>${x.users} ${x.users > 2 ? 'بنود' : 'بند'} · يلزم ${qty(x.need, x.unit)}</small></span>
          <span class="am-buy-q">${x.packs === null ? qty(x.order, x.unit) : `${N(x.packs)} ${esc(x.packName)}<small>${qty(x.order, x.unit)}</small>`}</span>
          <span class="am-buy-a" data-live="b-${x.id}">${money(x.cost)}</span></li>`).join('')}</ul>`;
  }

  function sheetLib(p, m) {
    const used = new Set(m.materials.map((x) => x.id));
    const mats = matsFor(p).sort((a, b) => used.has(b.id) - used.has(a.id));
    const c = forms.cust;
    return `
      <p class="am-sh-lead">أسعار السلعة HT اللي تخدم بيها الحسبة. تبديل هوني يمسّ المطلب هذا برك، والبنود اللي تستعمل السلعة تبان «مبدّلة».</p>
      <ul class="am-lib">${mats.map((x) => {
        const b = MAT_BY.get(x.id), ch = matChanged(p, x.id);
        return `<li class="${ch ? 'is-changed' : ''}${used.has(x.id) ? '' : ' is-idle'}" data-cls="lib-${x.id}">
          <span class="am-lib-t"><b>${esc(x.name)}</b><small data-live="lb-${x.id}">${[ch ? `المكتبة: ${N(NFQ.format(b.price))} · <em>مبدّل</em>` : used.has(x.id) ? '' : 'موش مستعملة هوني', x.pack ? `${esc(x.packName)} ${N(NFQ.format(x.pack))} ${esc(x.unit)}` : ''].filter(Boolean).join(' · ')}</small></span>
          <label class="am-f-in"><span class="sr-only">سعر ${esc(x.name)}</span><input type="number" inputmode="decimal" min="0" step="any" data-b="mat|${x.id}|price" value="${x.price}"><i>د.ت/${esc(x.unit)}</i></label>
        </li>`;
      }).join('')}</ul>
      <details class="am-more" data-keep="lib-ref"${ui.open.has('lib-ref') ? ' open' : ''}>
        <summary><span>كميات المرجع</span><small>لكلّ 100 م² · تخدم في النموذج المرجعي برك</small>${svg('chev')}</summary>
        <div class="am-fields am-fields--2">${POST.filter((d) => d.kind === 'R').map((d) => field(`${d.id} · ${d.name}`, d.unit, `ref|${d.id}|`, own(p.refQty, d.id) ? p.refQty[d.id] : d.key)).join('')}</div>
      </details>
      <details class="am-more" data-keep="lib-add"${ui.open.has('lib-add') ? ' open' : ''}>
        <summary><span>زيد بند</span><small>بند موش في المكتبة، بسعرو وكميّتو</small>${svg('chev')}</summary>
        <div class="am-fields am-fields--2">
          ${field('اسم البند', '', 'cust|name|', c.name, { text: true, ph: 'مثلاً: درج خارجي' })}
          ${select('الباب', 'cust|phase|', Object.keys(BLOCKS).filter((k) => k !== 'SS' || p.ss.on).map((k) => [k, BLOCKS[k].name]), c.phase)}
          ${select('الوحدة', 'cust|unit|', ['م²', 'م³', 'م ط', 'كغ', 'قطعة', 'نقطة', 'حزمة'].map((u) => [u, u]), c.unit)}
          ${field('الكمية', '', 'cust|q|', c.q)}
          ${field('سعر الوحدة HT', 'د.ت', 'cust|price|', c.price)}
        </div>
        <button class="btn btn-dark am-sh-cta" type="button" data-a="addPost">${svg('plus')}<span>زيد البند</span></button>
      </details>`;
  }

  const sheetNotes = (p, m) => `
    ${m.issues.size ? `<h3 class="am-sh-h">لازم تتراجع · الجملة موقوفة</h3><ul class="am-sh-notes is-bad">${[...m.issues].map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${m.missing.size ? `<h3 class="am-sh-h">ناقص · الجملة تحسب بلاهم</h3><ul class="am-sh-notes">${[...m.missing].map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${!m.issues.size && !m.missing.size ? '<p class="am-empty">كلّ شيء كامل.</p>' : ''}`;

  const sheetSend = (p, m) => `
    <figure class="am-sh-ph">${photo(p.photo, 560)}</figure>
    <div class="am-sh-quote">
      <p class="am-h-k">${N(esc(p.id))}<span class="am-chip am-chip--demo">مثال</span></p>
      <h3>${esc(p.client)} · ${esc(p.city)}</h3>
      <dl>
        <div><dt>الأشغال</dt><dd>${p.scope === 'all' ? 'الأشغال الكلّ' : BLOCKS[p.scope].name}</dd></div>
        <div><dt>الجملة HT</dt><dd>${money(m.quote.ht)}</dd></div>
        <div><dt>الأداء</dt><dd>${money(m.quote.vat)}</dd></div>
        <div class="is-main"><dt>الجملة TTC</dt><dd>${money(m.quote.ttc)}<small>${esc(words(m.quote.ttc))}</small></dd></div>
        <div><dt>المدّة</dt><dd>${months(p.months)}</dd></div>
      </dl>
    </div>
    <label class="am-f"><span class="am-f-l">كلمة للحريف (اختيارية)</span><textarea class="am-msg" maxlength="600" data-b="send|note|" data-t="text" placeholder="مثلاً: السوم صالح 30 يوم.">${esc(forms.send.note)}</textarea></label>
    <button class="btn btn-primary am-sh-cta" type="button" data-a="confirmSend">${ic('mail', 26)}<span>أكّد وابعث للحريف</span></button>
    <p class="am-note">الحريف يلقاه في فضاءه ويجيه إشعار. هذي ماكيت: ما يتبعث شيء.</p>`;

  /* ---------- 8. events ---------- */
  const num = (s) => { const t = String(s).trim().replace(',', '.'); if (t === '') return null; const n = Number(t); return Number.isFinite(n) ? n : NaN; };
  const toast = (msg) => {
    const t = $('[data-toast]');
    t.textContent = msg; t.hidden = false;
    requestAnimationFrame(() => t.classList.add('is-on'));
    clearTimeout(toast.k);
    toast.k = setTimeout(() => { t.classList.remove('is-on'); setTimeout(() => { t.hidden = true; }, 300); }, 3200);
  };
  const goTo = (i) => {
    const p = P();
    ui.step = Math.max(0, Math.min(3, i));
    p.step = Math.max(p.step, ui.step);
    ui.edit = null;
    paint(true);
    const strip = $('[data-steps]');
    const top = strip.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(strip).top) || 0) - 8;
    if (scrollY > top) window.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  function setValue(el) {
    const [k, id, prop] = el.dataset.b.split('|');
    const raw = el.type === 'checkbox' ? el.checked : el.dataset.t === 'text' ? el.value : num(el.value);
    const p = P();
    const keep = (obj, key, v, base) => { if (v === null || Number.isNaN(v) || v === base) delete obj[key]; else obj[key] = v; };
    switch (k) {
      case 'lev': { const l = p.levels.find((x) => x.id === id); if (l) l.v[prop] = Number.isNaN(raw) ? -1 : raw; break; }
      case 'levname': { const l = p.levels.find((x) => x.id === id); if (l) l.name = clean(raw, 30) || l.name; break; }
      case 'levtile': { const l = p.levels.find((x) => x.id === id); if (l) l.tile = raw; break; }
      case 'ss': p.ss[id] = Number.isNaN(raw) ? -1 : raw; break;
      case 'qty': if (raw === null) delete p.qty[id]; else p.qty[id] = Number.isNaN(raw) ? -1 : raw; break;
      case 'rate': { const d = POST_BY.get(id); if (d) { p.rates[id] ??= {}; keep(p.rates[id], prop, raw, d[prop]); if (!Object.keys(p.rates[id]).length) delete p.rates[id]; } else { const c = p.custom.find((x) => x.id === id); if (c && valid(raw)) c[prop] = raw; } break; }
      case 'mat': { const b = MAT_BY.get(id); p.matRates[id] ??= {}; keep(p.matRates[id], prop, raw, b?.[prop]); if (!Object.keys(p.matRates[id]).length) delete p.matRates[id]; break; }
      case 'ref': keep(p.refQty, id, raw, POST_BY.get(id)?.key); break;
      case 'p': p[id] = Number.isNaN(raw) ? -1 : raw; break;
      case 'room': { const r = p.rooms.find((x) => x.id === id); if (r) r[prop] = ['name', 'tile', 'wall'].includes(prop) ? raw : Number.isNaN(raw) ? -1 : raw; break; }
      case 'calc': forms.calc[id] = ['shape', 'label', 'post'].includes(id) ? raw : raw ?? 0; break;
      case 'req': forms.req[id] = raw; break;
      case 'cust': forms.cust[id] = raw; break;
      case 'paste': forms.paste.text = raw; break;
      case 'send': forms.send.note = raw; break;
      default:
    }
    return el.hasAttribute('data-full');
  }

  const actions = {
    step: (x) => goTo(Number(x)),
    openReq: (x) => { db.active = x; ui.step = P().sent ? 3 : P().step; ui.edit = null; ui.block = 'GO'; closeSheet(); paint(true); window.scrollTo({ top: 0 }); },
    reqsSheet: (x, el) => openSheet('ورشة الحسبة', 'المطالب', sheetReqs, el),
    newReq: (x, el) => { forms.req = { client: '', city: 'صفاقس', area: 120 }; openSheet('المطالب', 'مطلب جديد', sheetNewReq, el); },
    createReq: () => {
      const f = forms.req, area = num(f.area);
      const err = !clean(f.client) ? 'اكتب اسم الحريف.' : !positive(area) || area > 5000 ? 'المساحة يلزمها رقم بين 1 و5000 م².' : '';
      if (err) { const e = $('[data-live="req-err"]', SH?.node); if (e) e.textContent = err; return; }
      const id = `DEM-${String(1000 + db.projects.length * 7).padStart(4, '0')}`;
      const pics = ['proj-house', 'maison', 'chantier-1', 'proj-extension', 'proj-building'];
      db.projects.unshift(dossier(id, clean(f.client, 40), clean(f.city, 40) || 'صفاقس', area, pics[db.projects.length % pics.length], 0));
      actions.openReq(id);
      toast(`تسجّل المطلب ${id}`);
    },
    preset: (x) => {
      const p = P(), a = Number(x);
      p.mode = 'ref'; p.ref = a; p.plan = ''; p.levels = [level('l0', 'الطابق الأرضي', a)]; p.rooms = []; p.months = monthsFor(a);
      paint(true);
    },
    addLevel: () => {
      const p = P(), last = p.levels[p.levels.length - 1];
      const id = 'l' + (Math.max(...p.levels.map((l) => Number(l.id.slice(1)) || 0)) + 1);
      const names = ['الطابق الأرضي', 'الطابق الأوّل', 'الطابق الثاني', 'الطابق الثالث', 'الطابق الرابع'];
      p.levels.push({ id, name: names[p.levels.length] || `طابق ${p.levels.length + 1}`, v: { ...last.v, ground: 0 }, tile: last.tile });
      paint(true);
    },
    dropLevel: (x) => { const p = P(); if (p.levels.length > 1) { p.levels = p.levels.filter((l) => l.id !== x); p.rooms = p.rooms.filter((r) => r.level !== x); } paint(true); },
    ssOn: () => { P().ss.on = true; paint(true); },
    ssOff: () => { const p = P(); p.ss.on = false; p.rooms = p.rooms.filter((r) => r.level !== 'ss'); if (p.scope === 'SS') p.scope = 'all'; paint(true); },
    block: (x) => { ui.block = x; const first = P() && compute(P()).rows.find((r) => r.phase === x); if (first) ui.open.add(`lot-${first.lot}`); paint(true); },
    priceFilter: (x) => { ui.price = x; ui.edit = null; paint(true); },
    editRow: (x) => { ui.edit = ui.edit === x ? null : x; paint(true); },
    resetRow: (x) => { const p = P(); delete p.rates[x]; const d = POST_BY.get(x); d?.recipe.forEach((r) => delete p.matRates[r.mat]); paint(true); toast('رجع لسعر المكتبة'); },
    scope: (x) => { P().scope = x; paint(true); },
    pasteSheet: (x, el) => { forms.paste.error = ''; openSheet('القياسات', 'الصق من البلان', sheetPaste, el); },
    samplePlan: () => { forms.paste.text = JSON.stringify(SAMPLE_PLAN, null, 1); forms.paste.error = ''; sheetRefresh(true); },
    importPlan: () => {
      try {
        const p = P(), raw = JSON.parse(forms.paste.text || 'null');
        const before = JSON.stringify([p.levels, p.ss, p.qty, p.mode, p.plan, p.rooms]);
        try { acceptPlan(p, raw); } catch (e) { const [lv, ss, q, mode, plan, rooms] = JSON.parse(before); Object.assign(p, { levels: lv, ss, qty: q, mode, plan, rooms }); throw e; }
        p.months = monthsFor(compute(p).area);
        closeSheet(); ui.step = 0; paint(true); toast('دخلت قياسات البلان');
      } catch (e) {
        forms.paste.error = e instanceof SyntaxError ? 'النصّ موش JSON صحيح.' : e.message;
        sheetRefresh(true);
      }
    },
    calcSheet: (x, el) => openSheet('القياسات', 'حاسبة سطح', sheetCalc, el),
    addExtra: () => {
      const p = P(), z = calcMath(p);
      if (z.result === null || !forms.calc.post) { toast('كمّل القياس وأختار البند'); return; }
      p.extras.push({ id: 'e' + ++p.seq, post: forms.calc.post, qty: z.result, label: clean(forms.calc.label, 40) });
      paint(true); toast(`تزاد ${NFQ.format(z.result)} ${z.u} في ${forms.calc.post}`);
    },
    dropExtra: (x) => { const p = P(); p.extras = p.extras.filter((e) => e.id !== x); paint(true); },
    roomsSheet: (x, el) => { const name = P().levels.find((l) => l.id === x)?.name ?? ''; openSheet(name, 'الغرف والتشطيب', (p, m) => sheetRooms(p, m, x), el); },
    addRoom: (x) => {
      const p = P(), n = p.rooms.filter((r) => r.level === x).length;
      const types = ['صالون', 'بيت نوم', 'بيت نوم', 'كوجينة', 'بيت ماء', 'ممرّ'];
      p.rooms.push({ id: 'r' + ++p.seq, level: x, name: types[n] || `غرفة ${n + 1}`, l: 4, w: 3.5, h: null, open: 2, tile: 'tile', wall: n === 3 || n === 4 ? 'faience' : 'paint' });
      paint(true);
    },
    dropRoom: (x) => { const p = P(); p.rooms = p.rooms.filter((r) => r.id !== x); paint(true); },
    buySheet: (x, el) => openSheet('الكميات', 'قائمة الشراء', sheetBuy, el),
    libSheet: (x, el) => openSheet('الأسعار', 'مكتبة الأسعار', sheetLib, el),
    addPost: () => {
      const p = P(), c = forms.cust, q = num(c.q), price = num(c.price);
      if (!clean(c.name) || !positive(q) || !valid(price)) { toast('كمّل الاسم والكمية والسعر'); return; }
      const id = `X-${String(p.custom.length + 1).padStart(2, '0')}`;
      p.custom.push({ id, phase: c.phase, lot: 'extra', name: clean(c.name, 60), unit: c.unit, kind: 'X', key: null, labor: price, plant: 0, fees: 0, recipe: [] });
      p.qty[id] = q;
      forms.cust = { name: '', phase: 'F', unit: 'م²', q: 1, price: 0 };
      paint(true); toast(`تزاد البند ${id}`);
    },
    notesSheet: (x, el) => openSheet('ورشة الحسبة', 'الملاحظات', sheetNotes, el),
    sendSheet: (x, el) => { if (compute(P()).blocked) return; openSheet('الديفي', 'قبل ما تبعث', sheetSend, el); },
    confirmSend: () => { const p = P(); p.sent = true; p.step = 3; closeSheet(); paint(true); toast(`تبعث الديفي ${p.id} لـ${p.client} (مثال)`); },
    print: () => window.print(),
    csv: () => {
      const p = P(), m = compute(p), cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [['البند', 'الباب', 'الفصل', 'الوصف', 'الوحدة', 'الكمية', 'السلعة', 'اليد العاملة', 'المعدّات', 'المصاريف والهامش', 'الجملة HT'].map(cell).join(',')];
      for (const r of m.rows.filter((x) => positive(x.q))) lines.push([r.id, BLOCKS[r.phase].name, LOTS[r.lot][1], r.name, r.unit, r.q, r.c.mat / 1000, r.c.labor / 1000, r.c.plant / 1000, r.c.fees / 1000, r.amount / 1000].map(cell).join(','));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = `${p.id}-hisba.csv`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
  };

  /* ---------- 9. start ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    hosts.reqs = $$('[data-reqs]'); hosts.head = $$('[data-head]'); hosts.steps = $$('[data-steps]'); hosts.flags = $$('[data-flags]');
    hosts.panel = $$('[data-panel]'); hosts.next = $$('[data-next]'); hosts.dock = $$('[data-dock]');
    paint(true);

    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-a]');
      if (!el || el.disabled) return;
      const fn = actions[el.dataset.a];
      if (!fn) return;
      e.preventDefault();
      fn(el.dataset.x, el);
    });
    document.addEventListener('input', (e) => {
      const el = e.target.closest('[data-b]');
      if (!el) return;
      const full = setValue(el);
      if (full) { paint(false); sheetRefresh(true); } else paint(false);
    });
    document.addEventListener('toggle', (e) => {
      const d = e.target;
      if (!(d instanceof HTMLDetailsElement) || !d.dataset.keep) return;
      if (d.open) ui.open.add(d.dataset.keep); else ui.open.delete(d.dataset.keep);
    }, true);
    // the sheet closed: forget its content
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setTimeout(() => { if (!window.ALB_SHEET?.isOpen) SH = null; }, 0); });
  });
})();
