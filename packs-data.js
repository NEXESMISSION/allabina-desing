/* Al Labina — the partner packs (read by pro.js and packs.js).
   The facts are the live /ar/packs ones (2026-12): the same three prices for every trade, per month, before taxes,
   and 20% off for a whole year; what a pack gives depends on the trade. The wording is new.
   Links point at this site's own pages: directory, catalogue, «اختار معماريك», models, «موّل دارك». */
window.ALB_PACKS = (() => {
  const SIGNUP = 'https://www.allabina.site/ar/fournisseur/inscription'; // the live company sign-up (not rebuilt yet)

  const trades = [
    { k: 'fournisseur', n: 'مزوّد', long: 'مزوّد موادّ ولا قطع', ic: 'bricks' },
    { k: 'architecte', n: 'معماري', long: 'مكتب معماري', ic: 'blueprint' },
    { k: 'architecteinterieur', n: 'معماري داخلي', long: 'معماري داخلي', ic: 'palette' },
    { k: 'banque', n: 'بنك', long: 'بنك ولا مؤسّسة تمويل', ic: 'wallet' },
  ];

  /* m = dinars per month, before taxes · photos = work photos on the page · pieces = catalogue pieces (suppliers) */
  const packs = [
    { k: 'base', n: 'الأساسي', m: 59, photos: 6, pieces: 10 },
    { k: 'pro', n: 'المهني', m: 119, photos: 20, pieces: 60 },
    { k: 'top', n: 'المميّز', m: 199, photos: 60, pieces: Infinity, first: true },
  ];
  const YEAR_OFF = 0.2;

  /* what each trade gets: [icon, text, link] — {photos} and {pieces} are filled per pack, `top` only in المميّز */
  const shared = (what) => [
    ['phone', 'نمرة تليفونك ظاهرة في صفحتك'],
    ['megaphone', `${what} في واجهة الشركاء في الصفحة الأولى، وشعارك مع شركاء اللّبنة`, 'index.html'],
  ];
  const perks = {
    fournisseur: {
      rows: [
        ['palette', 'حتّى {photos} من خدمتك'],
        ['toolbox', '{pieces} في كتالوج الاختيارات', 'choix.html'],
        ['house', 'الحريف يزيد قطعك لـ«مشروعي» وتدخل في الديفي متاعو'],
        ['mail', 'طلبات الحرفاء توصل لفضاءك'],
        ...shared('قطعك تدور بتصاورها'),
      ],
      top: ['trophy', 'أوّل واحد في الدليل وفي الكتالوج'],
    },
    architecte: {
      rows: [
        ['addressbook', 'بلاصتك في «اختار معماريك» باختصاصاتك', 'architectes.html'],
        ['palette', 'حتّى {photos} من مشاريعك'],
        ['blueprint', 'تصاميمك في معرض النماذج، بإسمك وشعارك', 'modeles.html'],
        ['mail', 'طلبات الاستشارة توصل لفضاءك'],
        ...shared('تصاورك تدور'),
      ],
      top: ['trophy', 'أوّل واحد في قائمة المعماريين'],
    },
    architecteinterieur: {
      rows: [
        ['addressbook', 'بلاصتك في «اختار معماريك» مع المعماريين الداخليين', 'architectes.html'],
        ['palette', 'حتّى {photos} من مشاريعك'],
        ['mail', 'طلبات الاستشارة توصل لفضاءك'],
        ...shared('تصاورك تدور'),
      ],
      top: ['trophy', 'أوّل واحد في قائمة المعماريين الداخليين'],
    },
    banque: {
      rows: [
        ['addressbook', 'بلاصتك في صفحة «موّل دارك»', 'financement.html'],
        ['palette', 'حتّى {photos} لمؤسّستك'],
        ['wallet', 'طلبات التمويل توصل لفضاءك، بالمبلغ والمدّة'],
        ...shared('تصاورك تدور'),
      ],
      top: ['trophy', 'أوّل واحد في قائمة البنوك'],
    },
  };

  /* photos that show each trade's kind of work: sample pieces, designs and spaces (live file API) or this site's own */
  const API = 'https://www.allabina.site/api/files';
  const api = (kind, id, w = 640) => `${API}/${kind}/${id}?w=${w}`;
  const pics = {
    fournisseur: [
      ['partner', 'cefeae25-2c16-4b63-a79c-6f692d8cadb6', 'جليز أرضي أزرق وأبيض', '44,000', 'للمتر المربّع'],
      ['partner', 'e9773388-d9f6-4a0f-87b3-2a152ed6fa34', 'لمبة معلّقة سوداء', '95,000', 'للقطعة'],
      ['partner', '1c1db868-8a69-4098-96af-b46a90e5ec15', 'باب تونسي تقليدي أزرق', '3 200,000', 'للقطعة'],
      ['partner', '7d5af4a2-5585-4a73-ac7c-e236578b469e', 'خلّاط دوش ترموستاتي', '390,000', 'للقطعة'],
      ['partner', 'd5afee8e-1b60-43f7-bdd7-acb0d6138471', 'فانوس نحاس منقوش', '380,000', 'للقطعة'],
      ['partner', 'eb786361-f75c-4778-8702-c6fdefda7391', 'مطبخ رمادي بجزيرة', '13 800,000', 'جزافي'],
    ],
    architecte: [
      ['model', 'b4144279-ed69-4a68-b9fe-4bc9427e317b', 'دار بوسط الدار', '140 م²'],
      ['model', '1ce75380-6f3d-4d5b-ba0c-dc4867cba810', 'منزل بأربع غرف', '150 م²'],
      ['model', '81afb6fc-e1ee-4d59-b285-8f9e64840a29', 'منزل عائلي واسع', '170 م²'],
      ['model', '3e90e97a-19ea-45bd-84c4-b30e32807238', 'دار بطابق، أربع غرف', '180 م²'],
      ['partner', 'fbfc710b-f323-4d90-a6a7-a730ce6afb02', 'فيلا عصرية بطابق وبيسين'],
      ['partner', 'ff8d036d-a454-487c-8163-4f03fe546edd', 'دار بقباب وأقواس'],
    ],
    architecteinterieur: [
      ['partner', 'e9f6ccf9-fb8a-4b42-a97f-0d74f9b500e5', 'صالون بأقواس وإنارة دافئة'],
      ['partner', '6afbfbe3-ad55-402b-a063-aa4c78f21548', 'كوجينة مفتوحة'],
      ['partner', '1b57164d-8b42-4255-8c3d-582680ad1d5e', 'بيت نوم بحائط خشب'],
      ['partner', 'a61f8a10-5ac2-4745-8e11-4842e3dd2b17', 'بيت استحمام بالزلّيج الأخضر'],
      ['partner', '554bcbdd-0d6a-4ac1-ac77-7059aa838625', 'قهوة بكونتوار خشب'],
      ['partner', 'fd5808ca-9ba1-430f-9455-270977582fa9', 'استقبال مكتب عصري'],
    ],
    banque: [
      ['local', 'images/px/proj-house-480.webp', 'قرض بناء دار'],
      ['local', 'images/px/maison-900.webp', 'شراء أرض وبناء'],
      ['local', 'images/px/proj-extension-480.webp', 'قرض توسعة'],
      ['local', 'images/px/immeuble-480.webp', 'تمويل عمارة'],
      ['local', 'images/px/apropos-480.webp', 'مرافقة المشروع'],
      ['local', 'images/px/proj-building-480.webp', 'قرض تهيئة'],
    ],
  };
  const picUrl = (p, w = 640) => (p[0] === 'local' ? p[1] : api(p[0], p[1], w));

  /* 1142.4 → { d: '1 142', m: '400' } (Tunisian dinars, millimes after the comma) */
  const money = (v) => {
    const mill = Math.round(v * 1000);
    const d = Math.floor(mill / 1000);
    return { d: String(d).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), m: String(mill % 1000).padStart(3, '0') };
  };
  const price = (pack, yearly) => (yearly ? pack.m * 12 * (1 - YEAR_OFF) : pack.m);

  const tradeOf = (k) => trades.find((t) => t.k === k) || trades[0];
  const rowsFor = (trade, pack) => {
    const P = perks[tradeOf(trade).k];
    // Arabic counting: 3–10 take the plural (6 تصاور، 10 قطع), 11 and up the singular (20 تصويرة، 60 قطعة)
    const fill = (s) => s.replace('{photos}', `${pack.photos} ${pack.photos <= 10 ? 'تصاور' : 'تصويرة'}`)
      .replace('{pieces}', pack.pieces === Infinity ? 'قطعك بلا حدّ' : `حتّى ${pack.pieces} ${pack.pieces <= 10 ? 'قطع' : 'قطعة'}`);
    const rows = P.rows.map(([ic, t, href]) => ({ ic, t: fill(t), href }));
    if (pack.first) rows.push({ ic: P.top[0], t: P.top[1], top: true });
    return rows;
  };

  return { SIGNUP, trades, packs, YEAR_OFF, perks, pics, picUrl, money, price, tradeOf, rowsFor };
})();
