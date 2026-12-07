/* Al Labina — request wizards: simulateur.html (cost simulator) and devis.html (quote on the plan).
   Plain JS, no backend. The answers live in localStorage ('alb-sim-<kind>', 'alb-devis-<type>'), so the back button,
   a trip to the partners page and closing the tab all keep them: the basket's «كمّل مشروعك» (choix.html,
   catalogue.html, via main.js) brings you back to the last step with your picks («مشروعي», 'alb-basket'). Prices: TTC per m² (or per metre of wall), calibrated so the default house
   (120 m², ground floor, Sfax) gives the live simulator's 179 294,118 د.ت HT. Tune the numbers in KINDS. */
(() => {
  const body = document.body;
  const MODE = body.dataset.wizard; // 'sim' | 'devis'
  if (!MODE) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const params = new URLSearchParams(location.search);
  const WIL = window.ALB_WILAYAS || [];
  const PARTNERS = window.ALB_PARTNERS || [];
  const METIERS = window.ALB_METIERS || [];
  const TVA = 0.19;

  /* ---------- formatting ---------- */
  const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const fmt = (v) => { const t = Math.round(Math.abs(v) * 1000); return `${v < 0 ? '-' : ''}${group(Math.floor(t / 1000))},${String(t % 1000).padStart(3, '0')}`; };
  const int = (v) => group(Math.round(v));
  const dt = (v) => `<bdi dir="ltr">${fmt(v)}</bdi> د.ت`;
  const icon = (id, cls = 'ico') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const ic3d = (name, cls = 'ic3d') => `<img class="${cls}" src="icons/ai/${name}.webp" srcset="icons/ai/${name}-64.webp 64w, icons/ai/${name}-128.webp 128w, icons/ai/${name}-192.webp 192w, icons/ai/${name}.webp 256w" sizes="auto, 48px" width="256" height="256" alt="" loading="lazy" decoding="async">`;
  const arrowSwap = '<span class="arrow-swap" aria-hidden="true"><svg class="i"><use href="#i-arrow"/></svg><svg class="i"><use href="#i-arrow"/></svg></span>';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* amount in Arabic words: "مائة وتسعة وسبعون ألفاً ومائتان وأربعة وتسعون ديناراً ومائة وثمانية عشر ملّيماً" */
  const W1 = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  const W11 = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  const W10 = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  const W100 = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  const under1000 = (n) => {
    const out = [];
    const h = Math.floor(n / 100);
    const r = n % 100;
    if (h) out.push(W100[h]);
    if (r) out.push(r < 10 ? W1[r] : r < 20 ? W11[r - 10] : r % 10 ? `${W1[r % 10]} و${W10[Math.floor(r / 10)]}` : W10[r / 10]);
    return out.join(' و');
  };
  const noun = (n, f) => { const r = n % 100; return r >= 3 && r <= 10 ? f[2] : r >= 11 ? f[3] : f[0]; };
  /* units that count things: 2–10 take the plural (8 شقق), the rest the singular (20 شقّة) */
  const unitOf = (f, v) => (f.plural && v % 100 >= 2 && v % 100 <= 10 ? f.plural : f.unit);
  const counted = (n, f) => (n === 1 ? f[0] : n === 2 ? f[1] : `${under1000(n)} ${noun(n, f)}`);
  const intWords = (n) => {
    const out = [];
    const m = Math.floor(n / 1e6);
    const t = Math.floor(n / 1000) % 1000;
    const u = n % 1000;
    if (m) out.push(counted(m, ['مليون', 'مليونان', 'ملايين', 'مليوناً']));
    if (t) out.push(counted(t, ['ألف', 'ألفان', 'آلاف', 'ألفاً']));
    if (u) out.push(under1000(u));
    return out.join(' و');
  };
  const moneyWords = (v) => {
    const total = Math.round(v * 1000);
    const part = (n, f) => (!n ? '' : n === 1 ? `${f[0]} واحد` : n === 2 ? f[1] : `${intWords(n)} ${noun(n, f)}`);
    return [part(Math.floor(total / 1000), ['دينار', 'ديناران', 'دنانير', 'ديناراً']), part(total % 1000, ['ملّيم', 'ملّيمان', 'ملّيمات', 'ملّيماً'])]
      .filter(Boolean).join(' و') || 'صفر';
  };

  const store = {
    get: (k) => {
      try {
        const old = sessionStorage.getItem(k); // before 7/12/2026 the answers lived in sessionStorage: take them over once
        if (old && !localStorage.getItem(k)) localStorage.setItem(k, old);
        if (old) sessionStorage.removeItem(k);
        return JSON.parse(localStorage.getItem(k));
      } catch (e) { return null; }
    },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: no memory, still works */ } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  const wil = (name) => WIL.find((w) => w[0] === name);
  const regionOf = (name) => { const w = wil(name); return w ? w[1] : 'صفاقس الكبرى'; };
  const factorOf = (name) => { const w = wil(name); return w ? w[2] : 1; };
  const partnersFor = (m) => PARTNERS.filter((p) => p.m === m).length;
  const metierName = (m) => (METIERS.find((x) => x.s === m) || {}).n || '';

  /* ---------- your picks «مشروعي»: localStorage 'alb-basket' = { artId: { p: partnerId, t } }, filled on choix.html,
     catalogue.html and the partner pages. Shown per trade on «التشطيبات» and in the summary of «ابعثلنا».
     The pieces' details (partners-catalog.js + choix-data.js, ~60 KB) load only when the basket has something. ---------- */
  const LIVE_FILES = 'https://www.allabina.site/api/files/partner/';
  const basket = () => { try { return JSON.parse(localStorage.getItem('alb-basket') || '{}') || {}; } catch (e) { return {}; } };
  const CAT_TRADE = { 'الأرضيات': 'revetement', 'الفايونس': 'revetement', 'الأبواب': 'menuiserie', 'الشبابيك': 'aluminium', 'الإنارة': 'eclairage', 'المطبخ': 'cuisine', 'الصحّي': 'sanitaire', 'الدهن': 'peinture', 'الأثاث': 'mobilier', 'الحديقة': 'jardin' };
  const TRADE_CAT = { revetement: 'revetement-sol', menuiserie: 'portes', aluminium: 'fenetres', eclairage: 'eclairage', cuisine: 'cuisine', sanitaire: 'sanitaire', peinture: 'peinture', mobilier: 'mobilier', jardin: 'jardin' };
  let ITEMS = null; // artId -> piece with its firm, once loaded
  let itemsLoading = null;
  const addScript = (src) => new Promise((res) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = res; document.head.appendChild(el); });
  const needItems = () => {
    if (ITEMS || !Object.keys(basket()).length) return Promise.resolve();
    itemsLoading = itemsLoading || Promise.all([
      window.ALB_CATALOG ? 0 : addScript('partners-catalog.js?v=1'),
      window.ALB_CHOIX ? 0 : addScript('choix-data.js?v=1'),
    ]).then(() => {
      const C = window.ALB_CATALOG || {};
      const X = (window.ALB_CHOIX && window.ALB_CHOIX.extra) || {};
      ITEMS = {};
      const add = (pid, firm, city, list) => (list || []).forEach((it) => { if (!ITEMS[it.a]) ITEMS[it.a] = { ...it, pid, firm, city }; });
      Object.keys(C).forEach((pid) => { const p = PARTNERS.find((x) => x.id === pid); if (p) add(pid, p.name, p.city, C[pid].items); });
      Object.entries(X).forEach(([pid, e]) => add(pid, e.name, e.city, e.items));
    });
    return itemsLoading;
  };
  const picks = () => {
    if (!ITEMS) return [];
    const b = basket();
    return Object.keys(b).filter((a) => ITEMS[a]).sort((x, y) => ((b[x] && b[x].t) || 0) - ((b[y] && b[y].t) || 0))
      .map((a) => ({ ...ITEMS[a], trade: CAT_TRADE[ITEMS[a].c] || (PARTNERS.find((p) => p.id === ITEMS[a].pid) || {}).m || '' }));
  };
  const pickLi = (it) => `<li class="pk">
      <img src="${LIVE_FILES}${it.img}?w=160" srcset="${LIVE_FILES}${it.img}?w=320 2x" width="160" height="120" alt="" loading="lazy" decoding="async">
      <span class="pk-t"><b>${esc(it.n)}</b><small>${esc(it.firm)}</small></span>
      <span class="pk-p"><span><bdi dir="ltr">${esc(it.p)}</bdi> د.ت</span><small>${esc(it.u)}</small></span></li>`;
  const pickList = (list) => (list.length ? `<ul class="pk-list">${list.map(pickLi).join('')}</ul>` : '');
  /* fill the picks into whatever the current view shows: per trade (التشطيبات), the rest, and the summary (ابعثلنا) */
  const paintPicks = () => {
    const all = picks();
    const shownTrades = $$('[data-fin-picks]').map((el) => el.dataset.finPicks);
    $$('[data-fin-picks]').forEach((el) => {
      const mine = all.filter((it) => it.trade === el.dataset.finPicks);
      el.innerHTML = mine.length ? `<p class="pk-h">اختياراتك <em>${mine.length}</em></p>${pickList(mine)}` : '';
    });
    $$('[data-fin-other]').forEach((el) => {
      const rest = all.filter((it) => !shownTrades.includes(it.trade));
      el.hidden = !rest.length;
      el.innerHTML = rest.length ? `<h3>اختيارات أخرى من مشروعك <em>${rest.length}</em></h3>${pickList(rest)}` : '';
    });
    $$('[data-sum-picks]').forEach((el) => {
      const loading = !ITEMS && Object.keys(basket()).length;
      if (loading) { el.innerHTML = '<p class="ss-empty">نحضّرو اختياراتك…</p>'; return; }
      if (!all.length) { el.innerHTML = '<p class="ss-empty">ما اخترت حتّى قطعة. تنجم تبعث هكّا، ولا <a href="choix.html">اختار من الكاتالوغ</a>.</p>'; return; }
      const groups = [...new Set(all.map((it) => it.trade))];
      el.innerHTML = groups.map((g) => `<div class="ss-group"><p class="pk-h">${esc(metierName(g) || 'أخرى')} <em>${all.filter((it) => it.trade === g).length}</em></p>${pickList(all.filter((it) => it.trade === g))}</div>`).join('');
    });
    $$('[data-picks-n]').forEach((el) => { el.textContent = all.length ? String(all.length) : ''; el.hidden = !all.length; });
    $$('[data-picks-only]').forEach((el) => { el.hidden = !Object.keys(basket()).length; });
  };
  const refreshPicks = () => { paintPicks(); needItems().then(paintPicks); };
  /* the basket changes in the sheet (choix.html or a partner page opened over the simulator) or in another tab */
  window.addEventListener('storage', (e) => { if (e.key === 'alb-basket' || e.key === null) refreshPicks(); });
  const today = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };

  /* =========================================================
     WHAT EACH PROJECT ASKS (fields) AND HOW IT IS PRICED (compute)
     field types: presets · cards (radio tiles, multi: checkboxes) · pills · toggles · range · wilaya · text · upload · note
     ========================================================= */
  const FLOORS = Array.from({ length: 10 }, (_, i) => ({ v: i, t: i ? `أرضي + ${i}` : 'طابق أرضي فقط' }));
  const LEVELS = [{ v: 'eco', t: 'اقتصادي متقن' }, { v: 'mid', t: 'عصري متوسّط' }, { v: 'lux', t: 'فاخر' }];
  const ltr = (s) => `<bdi dir="ltr">${s}</bdi>`;

  const KINDS = {
    /* ---------------- بناء دار ---------------- */
    construction: {
      name: 'بناء دار', ic: 'house', unit: 'م²', per: 'للمتر المربّع', key: 'area',
      defaults: { preset: 'mid', ptype: 'maison', wilaya: '', area: 120, floors: 0, walls: 'brique', found: 'semelles', bpe: true, method: 'trad', plumb: 'base', sp4: true, shutters: false, ac: true, solar: false, level: 'mid', floor: 'p60', windows: 'tpr40', doors: 'std', reach: 'full' },
      presets: [
        { id: 'eco', tag: 'اقتصادي', m: 80, n: 'مسكن أرضي اقتصادي', set: { ptype: 'maison', area: 80, floors: 0, walls: 'bloc', found: 'semelles', bpe: true, plumb: 'base', sp4: true, shutters: false, ac: false, solar: false, level: 'eco', floor: 'p60', windows: 'tpr40', doors: 'std', reach: 'full' } },
        { id: 'mid', tag: 'متوسّط', m: 120, n: 'دار عصرية متكاملة', set: { ptype: 'maison', area: 120, floors: 0, walls: 'brique', found: 'semelles', bpe: true, plumb: 'base', sp4: true, shutters: false, ac: true, solar: false, level: 'mid', floor: 'p60', windows: 'tpr40', doors: 'std', reach: 'full' } },
        { id: 'r1', tag: 'طابقين', m: 180, n: 'فيلا عائلية بطابقين', set: { ptype: 'villa', area: 180, floors: 1, walls: 'brique', found: 'semelles', bpe: true, plumb: 'multi', sp4: true, shutters: true, ac: true, solar: true, level: 'mid', floor: 'p120', windows: 'tpr67', doors: 'mid', reach: 'full' } },
        { id: 'lux', tag: 'فاخر', m: 260, n: 'فيلا فاخرة بالرخام', set: { ptype: 'villa', area: 260, floors: 1, walls: 'brique', found: 'radier', bpe: true, plumb: 'multi', sp4: true, shutters: true, ac: true, solar: true, level: 'lux', floor: 'marble', windows: 'prestige', doors: 'trad', reach: 'full' } },
      ],
      steps: [
        { t: 'المشروع', fields: [
          { type: 'presets' },
          { id: 'ptype', type: 'cards', label: 'نوع المشروع', cols: 3, options: [{ v: 'maison', t: 'منزل فردي' }, { v: 'villa', t: 'فيلا' }, { v: 'duplex', t: 'دوبلكس' }, { v: 'appart', t: 'شقّة' }, { v: 'autre', t: 'نوع آخر' }] },
          { id: 'wilaya', type: 'wilaya', label: 'الولاية (موقع الحضيرة)' },
          { id: 'area', type: 'range', label: 'المساحة المغطّاة الجمليّة', min: 40, max: 600, step: 5, unit: 'م²', exact: 'ولّا اكتب المساحة بالضبط' },
          { id: 'floors', type: 'pills', label: 'عدد الطوابق', num: true, options: FLOORS },
        ] },
        { t: 'الهيكل', lot: 0, fields: [
          { id: 'walls', type: 'cards', label: 'مادّة بناء الحيوط', cols: 2, options: [{ v: 'bloc', t: 'بلوك إسمنتي مضغوط' }, { v: 'brique', t: `آجر أحمر مزدوج (${ltr('12+8')})` }] },
          { id: 'found', type: 'cards', label: 'نوع الأساسات', cols: 2, options: [{ v: 'semelles', t: 'أساسات منعزلة', s: ltr('Semelles + HRS') }, { v: 'radier', t: 'فرش خرساني مسلّح', s: ltr('Radier') }] },
          { type: 'toggles', label: '', items: [{ id: 'bpe', t: `خرسانة جاهزة بالمضخّة (${ltr('BPE')})`, badge: 'موصى به', s: 'خرسانة متساوية ومراقبة، تتصبّ في نهار.', ico: 'structure' }] },
          { id: 'method', type: 'cards', label: 'طريقة البناء', cols: 2, options: [{ v: 'trad', t: 'البناء التقليدي' }, { v: 'bloc', t: 'البناء بالبلوك', s: 'نفس الكلفة · أسرع' }] },
        ] },
        { t: 'التجهيز', head: 'التجهيز والشبكات', lot: 1, fields: [
          { id: 'plumb', type: 'cards', label: 'السباكة والأطقم الصحّية', cols: 2, options: [{ v: 'base', t: 'باقة عملية مضمونة' }, { v: 'multi', t: `باقة ${ltr('Multicouche + SOPAL')}` }] },
          { type: 'toggles', label: 'زيد على مشروعك', items: [
            { id: 'sp4', t: `عزل مائي للسطح والبيوت المبلولة (${ltr('SP4')})`, ico: 'water' },
            { id: 'shutters', t: `ريدو كهربائي وإنارة ${ltr('LED')}`, ico: 'electric' },
            { id: 'ac', t: 'تحضير المكيّفات', ico: 'equipment' },
            { id: 'solar', t: `سخّان ماء شمسي (${ltr('PROSOL')})`, ico: 'bulb' },
          ] },
        ] },
        { t: 'التشطيب', head: 'التشطيب والنجارة', lot: 2, fields: [
          { id: 'level', type: 'cards', label: 'مستوى التشطيب العام', cols: 3, options: LEVELS, hint: 'يختار معاه الأرضيات، النوافذ والأبواب اللي تناسبو، وتنجم تبدّلهم تحت.' },
          { id: 'floor', type: 'cards', label: 'أرضيات الصالون والبيوت', cols: 3, options: [
            { v: 'p60', t: `جليز بورسلان ${ltr('60×60')}`, s: `${ltr('35 – 55')} د.ت/م²` },
            { v: 'p120', t: `بورسلان كبير ${ltr('60×120')}`, s: `${ltr('65 – 95')} د.ت/م²` },
            { v: 'marble', t: 'رخام تالة التونسي', s: `${ltr('80 – 115')} د.ت/م²` }] },
          { id: 'windows', type: 'cards', label: 'النوافذ والبلّار', cols: 3, options: [
            { v: 'tpr40', t: `ألمنيوم ${ltr('TPR')} سيري 40 مع ريدو` },
            { v: 'tpr67', t: `ألمنيوم ${ltr('TPR')} سيري 67 ولّا ${ltr('PVC')} ببلّار مزدوج` },
            { v: 'prestige', t: `ألمنيوم ${ltr('Prestige')} عازل وبلّار ${ltr('Sécurit')}` }] },
          { id: 'doors', type: 'cards', label: 'الباب الرئيسي وأبواب البيوت', cols: 3, options: [
            { v: 'std', t: 'باب خارجي مصفّح وأبواب داخلية جاهزة' },
            { v: 'mid', t: 'باب مصفّح رفيع، أبواب خشب ومطبخ عصري' },
            { v: 'trad', t: 'باب تونسي تقليدي مرصّع وأبواب خشب خالص' }] },
          { id: 'reach', type: 'cards', label: 'وين يوصل البناء؟', cols: 3, options: [{ v: 'gros', t: 'الأشغال الكبرى' }, { v: 'semi', t: 'نصف جاهز' }, { v: 'full', t: 'مع التشطيب' }] },
        ] },
      ],
      /* picking a finish level also picks the matching floors, windows and doors */
      link: { level: { eco: { floor: 'p60', windows: 'tpr40', doors: 'std' }, mid: { floor: 'p60', windows: 'tpr40', doors: 'std' }, lux: { floor: 'marble', windows: 'prestige', doors: 'trad' } } },
      compute(s) {
        const A = s.area;
        const k = factorOf(s.wilaya) * ({ maison: 1, villa: 1.08, duplex: 1.05, appart: 0.95, autre: 1 }[s.ptype] || 1) * clamp(Math.pow(120 / A, 0.05), 0.9, 1.1);
        const ff = 1 + 0.035 * s.floors; // more floors, more structure
        const m2 = (rate, f = 1) => rate * A * k * f;
        const reach = { gros: [1, 0.35, 0], semi: [1, 1, 0.35], full: [1, 1, 1] }[s.reach] || [1, 1, 1];
        const lvl = { eco: 0.85, mid: 1, lux: 1.3 }[s.level];
        const lots = [
          { n: 'الهيكل', sub: 'الأساسات، الخرسانة والحيوط', lines: [
            { k: 'found', t: s.found === 'radier' ? 'الحفر وفرش خرساني مسلّح (Radier)' : 'الحفر والأساسات المنعزلة', v: m2(s.found === 'radier' ? 165 : 120, ff) },
            { k: 'rc', t: s.bpe ? 'الخرسانة المسلّحة بالمضخّة: أعمدة، جسور وسقف' : 'الخرسانة المسلّحة: أعمدة، جسور وسقف', v: m2(s.bpe ? 380 : 360, ff) },
            { k: 'walls', t: s.walls === 'bloc' ? 'البناء بالبلوك الإسمنتي' : 'البناء بالآجر الأحمر المزدوج', v: m2(s.walls === 'bloc' ? 98 : 112, ff) },
            { k: 'render', t: 'التلبيس داخل وخارج', v: m2(75, ff) },
          ] },
          { n: 'التجهيز والشبكات', sub: 'الماء، الكهرباء والعزل', lines: [
            { k: 'plumb', t: s.plumb === 'multi' ? 'السباكة: Multicouche + SOPAL' : 'السباكة والأطقم الصحّية', v: m2(s.plumb === 'multi' ? 162 : 140) },
            { k: 'elec', t: 'الكهرباء والإنارة', v: m2(150) },
            { k: 'net', t: 'التطهير والشبكات الأخرى', v: m2(36) },
            s.sp4 && { k: 'sp4', t: 'عزل مائي للسطح والبيوت المبلولة (SP4)', v: m2(46) },
            s.shutters && { k: 'shut', t: 'ريدو كهربائي وإنارة LED', v: m2(38) },
            s.ac && { k: 'ac', t: 'تحضير المكيّفات', v: m2(24) },
            s.solar && { k: 'solar', t: 'سخّان ماء شمسي (PROSOL)', v: 2900 * factorOf(s.wilaya) },
          ] },
          { n: 'التشطيب والنجارة', sub: 'الأرضيات، النوافذ، الأبواب والدهن', lines: [
            { k: 'floor', t: { p60: 'جليز بورسلان 60×60', p120: 'بورسلان كبير 60×120', marble: 'رخام تالة التونسي' }[s.floor], v: m2({ p60: 150, p120: 195, marble: 230 }[s.floor]) },
            { k: 'windows', t: { tpr40: 'ألمنيوم TPR سيري 40 مع ريدو', tpr67: 'ألمنيوم TPR سيري 67 ولّا PVC', prestige: 'ألمنيوم Prestige وبلّار Sécurit' }[s.windows], v: m2({ tpr40: 130, tpr67: 175, prestige: 240 }[s.windows]) },
            { k: 'doors', t: { std: 'باب مصفّح وأبواب داخلية جاهزة', mid: 'باب مصفّح رفيع، أبواب خشب ومطبخ', trad: 'باب تونسي تقليدي وأبواب خشب خالص' }[s.doors], v: m2({ std: 120, mid: 175, trad: 250 }[s.doors]) },
            { k: 'paint', t: 'الدهن والجبس', v: m2({ eco: 95, mid: 125, lux: 170 }[s.level]) },
            { k: 'other', t: 'المطبخ، الأطقم وتشطيبات أخرى', v: m2(170 * lvl) },
          ] },
        ];
        lots.forEach((l, i) => { l.lines = l.lines.filter(Boolean); l.lines.forEach((ln) => { ln.v *= reach[i]; }); l.off = !reach[i]; });
        let lo = Math.round(3.5 + A / 55 + s.floors * 1.2);
        if (s.method === 'bloc') lo -= 1;
        if (s.reach === 'gros') lo = Math.max(2, Math.round(lo * 0.45));
        if (s.reach === 'semi') lo = Math.max(3, Math.round(lo * 0.7));
        const g = s.reach === 'gros';
        const bpe = s.bpe;
        return {
          lots, qty: A, dur: [lo, lo + 2, 'شهر'],
          quantities: [
            ['خرسانة', `${int(0.33 * A * ff)} م³`],
            ['حديد البناء', `${(0.038 * A * ff).toFixed(1).replace('.', ',')} طن`],
            ['إسمنت', `${int((bpe ? 2.4 : 6.8) * A)} كيس`],
            [s.walls === 'bloc' ? 'بلوك' : 'آجر', `${int((s.walls === 'bloc' ? 26 : 75) * A)} حبّة`],
            ['رمل', `${int((bpe ? 0.28 : 0.55) * A)} م³`],
            ['حصى', `${int((bpe ? 0.05 : 0.42) * A)} م³`],
          ].concat(g ? [] : [['جليز', `${int(A * (s.reach === 'full' ? 1.3 : 0.25))} م²`]]),
          plan: g ? [['الأساسات', 0, 0.35], ['الهيكل', 0.25, 1]]
            : s.reach === 'semi' ? [['الأساسات', 0, 0.22], ['الهيكل', 0.15, 0.7], ['الشبكات', 0.55, 1]]
              : [['الأساسات', 0, 0.18], ['الهيكل', 0.12, 0.55], ['الشبكات', 0.45, 0.78], ['التشطيب', 0.62, 1]],
          summary: [
            ['النوع', { maison: 'منزل فردي', villa: 'فيلا', duplex: 'دوبلكس', appart: 'شقّة', autre: 'نوع آخر' }[s.ptype]],
            ['الموقع', s.wilaya || 'صفاقس (افتراضي)'],
            ['المساحة', `${int(A)} م²`],
            ['الطوابق', FLOORS[s.floors].t],
          ],
        };
      },
      finishes: (s) => [
        { m: 'revetement', t: 'الأرضيات والجليز', tier: { p60: 'جليز بورسلان 60×60', p120: 'بورسلان كبير 60×120', marble: 'رخام تالة التونسي' }[s.floor], line: 'floor', ic: 'floor' },
        { m: 'aluminium', t: 'النوافذ والألومنيوم', tier: { tpr40: 'TPR سيري 40 مع ريدو', tpr67: 'TPR سيري 67 ولّا PVC', prestige: 'Prestige عازل' }[s.windows], line: 'windows', ic: 'door' },
        { m: 'menuiserie', t: 'الأبواب والنجارة', tier: { std: 'باب مصفّح وأبواب جاهزة', mid: 'باب مصفّح رفيع وأبواب خشب', trad: 'باب تونسي تقليدي' }[s.doors], line: 'doors', ic: 'door' },
        { m: 'peinture', t: 'الدهن', tier: LEVELS.find((l) => l.v === s.level).t, line: 'paint', ic: 'paint' },
        { m: 'sanitaire', t: 'الصحّي', tier: s.plumb === 'multi' ? 'Multicouche + SOPAL' : 'باقة عملية مضمونة', line: 'plumb', ic: 'faucet' },
        { m: 'cuisine', t: 'المطبخ', tier: LEVELS.find((l) => l.v === s.level).t, line: 'other', ic: 'faucet' },
        { m: 'eclairage', t: 'الإنارة', tier: s.shutters ? 'إنارة LED' : 'إنارة عادية', line: 'elec', ic: 'bulb' },
        { m: 'vitrerie', t: 'البلّار والمرايا', tier: s.windows === 'tpr40' ? 'بلّار عادي' : 'بلّار مزدوج', ic: 'shop' },
      ],
    },

    /* ---------------- سور ---------------- */
    cloture: {
      name: 'سور', ic: 'wall', unit: 'م.ط', per: 'للمتر الطولي', key: 'len',
      defaults: { wilaya: '', len: 60, h: '2', walls: 'bloc', coat: 'crepi', gate: 'none', chap: true },
      steps: [
        { t: 'القياس', title: 'قياس السور', lead: 'الطول الجملي للسور والعلو متاعو.', fields: [
          { id: 'wilaya', type: 'wilaya', label: 'الولاية (موقع الحضيرة)' },
          { id: 'len', type: 'range', label: 'طول السور', min: 10, max: 500, step: 5, unit: 'م', exact: 'ولّا اكتب الطول بالضبط' },
          { id: 'h', type: 'pills', label: 'العلو', options: [{ v: '1.5', t: `${ltr('1,5')} م` }, { v: '2', t: '2 م' }, { v: '2.5', t: `${ltr('2,5')} م` }, { v: '3', t: '3 م' }] },
        ] },
        { t: 'المادّة', title: 'المادّة والباب', lead: 'بشنوّة نبنيوه، كيفاش يتلبّس وشنوّة الباب.', fields: [
          { id: 'walls', type: 'cards', label: 'مادّة البناء', cols: 3, options: [{ v: 'bloc', t: 'بلوك إسمنتي مضغوط' }, { v: 'brique', t: 'آجر أحمر' }, { v: 'pierre', t: 'حجر' }] },
          { id: 'coat', type: 'cards', label: 'التلبيس', cols: 3, options: [{ v: 'none', t: 'بلا تلبيس' }, { v: 'crepi', t: 'كريبي ودهن' }, { v: 'pierre', t: 'تلبيس حجر' }] },
          { id: 'gate', type: 'cards', label: 'الباب', cols: 2, options: [{ v: 'none', t: 'بلا باب' }, { v: 'pieton', t: 'باب صغير للمترجّلين' }, { v: 'portail', t: 'بورتاي حديد' }, { v: 'motor', t: 'بورتاي بالموتور' }] },
          { type: 'toggles', label: '', items: [{ id: 'chap', t: `طابع فوق السور (${ltr('Chaperon')})`, s: 'يحمي السور من الماء ويعطيه شكل مكمّل.', ico: 'wall' }] },
        ] },
      ],
      compute(s) {
        const L = s.len;
        const h = Number(s.h);
        const fr = factorOf(s.wilaya);
        const hf = h / 2;
        const lots = [
          { n: 'الأساسات', sub: 'الحفر، الخرسانة والحديد', lines: [{ k: 'found', t: 'الحفر والأساسات', v: 75 * (0.6 + 0.2 * h) * L * fr }] },
          { n: 'البناء', sub: 'الحيط والطابع', lines: [
            { k: 'wall', t: { bloc: 'البناء بالبلوك', brique: 'البناء بالآجر', pierre: 'البناء بالحجر' }[s.walls], v: { bloc: 95, brique: 110, pierre: 185 }[s.walls] * hf * L * fr },
            s.chap && { k: 'chap', t: 'الطابع (Chaperon)', v: 18 * L * fr },
          ].filter(Boolean) },
          { n: 'التلبيس والبيبان', sub: 'الوجهين والباب', lines: [
            s.coat !== 'none' && { k: 'coat', t: s.coat === 'pierre' ? 'تلبيس حجر' : 'كريبي ودهن', v: { crepi: 60, pierre: 140 }[s.coat] * hf * L * fr },
            s.gate !== 'none' && { k: 'gate', t: { pieton: 'باب صغير للمترجّلين', portail: 'بورتاي حديد', motor: 'بورتاي بالموتور' }[s.gate], v: { pieton: 1400, portail: 3800, motor: 6900 }[s.gate] * fr },
          ].filter(Boolean) },
        ];
        const lo = Math.max(1, Math.round(L / 40 + h * 0.3));
        return {
          lots, qty: L, dur: [lo, lo + 1, 'أسبوع'],
          quantities: [
            [s.walls === 'pierre' ? 'حجر' : s.walls === 'brique' ? 'آجر' : 'بلوك', s.walls === 'pierre' ? `${int(L * h * 0.25)} م³` : `${int(L * h * (s.walls === 'brique' ? 16 : 10))} حبّة`],
            ['إسمنت', `${int(L * h * 0.9 + L * 0.35)} كيس`],
            ['رمل', `${int(L * h * 0.06 + L * 0.04)} م³`],
            ['حديد', `${int(L * 6)} كغ`],
          ],
          plan: [['الأساسات', 0, 0.35], ['البناء', 0.25, 0.8], ['التلبيس', 0.65, 1]],
          summary: [['الطول', `${int(L)} م`], ['العلو', `${String(h).replace('.', ',')} م`], ['الموقع', s.wilaya || 'صفاقس (افتراضي)'], ['المادّة', { bloc: 'بلوك', brique: 'آجر', pierre: 'حجر' }[s.walls]]],
        };
      },
      finishes: (s) => [
        { m: 'portails', t: 'البورتاي والموتور', tier: { none: 'بلا باب', pieton: 'باب صغير', portail: 'بورتاي حديد', motor: 'بورتاي بالموتور' }[s.gate], line: 'gate', ic: 'door' },
        { m: 'clotures', t: 'السياج', tier: 'حديد ولا شبكة فوق السور', ic: 'wall' },
        { m: 'peinture', t: 'الدهن والكريبي', tier: { none: 'بلا تلبيس', crepi: 'كريبي ودهن', pierre: 'تلبيس حجر' }[s.coat], line: 'coat', ic: 'paint' },
        { m: 'materiaux', t: 'موادّ البناء', tier: { bloc: 'بلوك إسمنتي', brique: 'آجر أحمر', pierre: 'حجر' }[s.walls], line: 'wall', ic: 'bricks' },
      ],
    },

    /* ---------------- تهيئة محلّ ---------------- */
    amenagement: {
      name: 'تهيئة محلّ', ic: 'shop', unit: 'م²', per: 'للمتر المربّع', key: 'area',
      defaults: { shop: 'cafe', wilaya: '', area: 80, cond: 'brut', level: 'mid', clim: true, facade: false },
      steps: [
        { t: 'نوع المحلّ', title: 'نوع المحلّ', lead: 'كلّ نشاط عندو شبكاتو وتشطيباتو.', fields: [
          { id: 'shop', type: 'cards', label: 'شنوّة باش يكون المحلّ؟', cols: 3, options: [
            { v: 'cafe', t: 'مقهى أو صالون شاي' }, { v: 'resto', t: 'مطعم' }, { v: 'commerce', t: 'محلّ تجاري' }, { v: 'expo', t: 'معرض (سيارات، أثاث…)' },
            { v: 'bureau', t: 'مكتب' }, { v: 'logement', t: 'شقّة أو دار' }, { v: 'autre', t: 'آخر' }] },
        ] },
        { t: 'المساحة', title: 'المساحة والمستوى', lead: 'قدّاش المحلّ، في أي حالة، وشنوّة المستوى اللي تحبّو.', fields: [
          { id: 'wilaya', type: 'wilaya', label: 'الولاية' },
          { id: 'area', type: 'range', label: 'مساحة المحلّ', min: 15, max: 1000, step: 5, unit: 'م²', exact: 'ولّا اكتب المساحة بالضبط' },
          { id: 'cond', type: 'cards', label: 'حالة المحلّ', cols: 2, options: [{ v: 'brut', t: 'محلّ جديد عالحيط' }, { v: 'old', t: 'فيه تشطيب قديم لازمو يتنحّى' }] },
          { id: 'level', type: 'cards', label: 'مستوى التهيئة', cols: 3, options: LEVELS },
          { type: 'toggles', label: 'زيد على مشروعك', items: [{ id: 'clim', t: 'تكييف وتهوئة', ico: 'equipment' }, { id: 'facade', t: 'واجهة بلّار وألومنيوم', ico: 'shop' }] },
        ] },
      ],
      compute(s) {
        const A = s.area;
        const k = factorOf(s.wilaya) * clamp(Math.pow(80 / A, 0.05), 0.9, 1.1);
        const tm = { cafe: { water: 1.6, hvac: 1.2, deco: 1.3, elec: 1.1 }, resto: { water: 2.2, hvac: 1.8, elec: 1.3, floor: 1.1 }, commerce: { water: 0.5, deco: 0.9, elec: 1.1 }, expo: { elec: 1.3, floor: 1.2, water: 0.4 }, bureau: { water: 0.6, deco: 0.8, elec: 1.15 }, logement: { water: 1.3 }, autre: {} }[s.shop] || {};
        const lv = { eco: [0.75, 0.9], mid: [1, 1], lux: [1.45, 1.15] }[s.level]; // [finishes, networks]
        const r = (key, rate, f = 1) => rate * (tm[key] || 1) * f * A * k;
        const lots = [
          { n: 'الأشغال والتحضير', sub: 'التنحية والحيوط', lines: [
            { k: 'demo', t: s.cond === 'old' ? 'تنحية التشطيب القديم والتحضير' : 'التحضير والتنظيف', v: r('demo', s.cond === 'old' ? 95 : 35) },
            { k: 'walls', t: 'الحيوط والجبس (Placo)', v: r('walls', 120) },
          ] },
          { n: 'الشبكات', sub: 'الكهرباء، الماء والتكييف', lines: [
            { k: 'elec', t: 'الكهرباء والإنارة', v: r('elec', 130, lv[1]) },
            { k: 'water', t: 'الماء والصحّي', v: r('water', 70, lv[1]) },
            s.clim && { k: 'hvac', t: 'التكييف والتهوئة', v: r('hvac', 90, lv[1]) },
          ].filter(Boolean) },
          { n: 'التشطيب والديكور', sub: 'الأرضيات، الدهن والنجارة', lines: [
            { k: 'floor', t: 'الأرضيات والجليز', v: r('floor', 140, lv[0]) },
            { k: 'paint', t: 'الدهن والسقف المعلّق', v: r('paint', 95, lv[0]) },
            { k: 'deco', t: 'النجارة والديكور', v: r('deco', 110, lv[0]) },
            s.facade && { k: 'facade', t: 'واجهة بلّار وألومنيوم', v: 6500 * factorOf(s.wilaya) },
          ].filter(Boolean) },
        ];
        const lo = Math.round(3 + A / 40);
        return {
          lots, qty: A, dur: [lo, lo + 2, 'أسبوع'],
          quantities: [['بلاكو (Placo)', `${int(A * 1.1)} م²`], ['جليز', `${int(A * 1.08)} م²`], ['دهن', `${int(A * 0.9)} لتر`], ['نقاط كهرباء', `${int(A / 4)} نقطة`]],
          plan: [['التحضير', 0, 0.3], ['الشبكات', 0.2, 0.6], ['التشطيب', 0.5, 1]],
          summary: [
            ['النوع', KINDS.amenagement.steps[0].fields[0].options.find((o) => o.v === s.shop).t],
            ['الموقع', s.wilaya || 'صفاقس (افتراضي)'], ['المساحة', `${int(A)} م²`], ['المستوى', LEVELS.find((l) => l.v === s.level).t],
          ],
        };
      },
      finishes: (s) => [
        { m: 'revetement', t: 'الأرضيات والجليز', tier: LEVELS.find((l) => l.v === s.level).t, line: 'floor', ic: 'floor' },
        { m: 'peinture', t: 'الدهن والسقف', tier: LEVELS.find((l) => l.v === s.level).t, line: 'paint', ic: 'paint' },
        { m: 'eclairage', t: 'الإنارة', tier: 'إنارة المحلّ', line: 'elec', ic: 'bulb' },
        { m: 'menuiserie', t: 'النجارة والديكور', tier: LEVELS.find((l) => l.v === s.level).t, line: 'deco', ic: 'door' },
        { m: 'mobilier', t: 'الأثاث', tier: 'طاولات، كراسي ومستلزمات', ic: 'house' },
        { m: 'vitrerie', t: 'الواجهة والبلّار', tier: s.facade ? 'واجهة بلّار وألومنيوم' : 'بلا واجهة جديدة', line: 'facade', ic: 'shop' },
        { m: 'sanitaire', t: 'الصحّي', tier: 'بيت الماء والمغسل', line: 'water', ic: 'faucet' },
        { m: 'climatisation', t: 'التكييف', tier: s.clim ? 'تكييف وتهوئة' : 'بلا تكييف', line: 'hvac', ic: 'house' },
      ],
    },
  };

  /* quote on the plan: what each building type asks before "الميزانية" and "البلان" */
  const DEVIS = {
    immeuble: { name: 'عمارة', ic: 'blueprint', defaults: { land: 400, levels: '3', units: 8, basement: '0', shops: false, lift: true }, measure: [
      { id: 'land', type: 'range', label: 'مساحة الأرض', min: 150, max: 5000, step: 10, unit: 'م²', exact: 'ولّا اكتب المساحة بالضبط' },
      { id: 'levels', type: 'pills', label: 'عدد الطوابق', options: Array.from({ length: 8 }, (_, i) => ({ v: String(i + 1), t: `أرضي + ${i + 1}` })) },
      { id: 'units', type: 'range', label: 'عدد الشقق (تقريباً)', min: 2, max: 80, step: 1, unit: 'شقّة', plural: 'شقق' },
      { id: 'basement', type: 'pills', label: 'طوابق تحت الأرض', options: [{ v: '0', t: 'بلا' }, { v: '1', t: 'طابق واحد' }, { v: '2', t: 'زوز طوابق' }] },
      { type: 'toggles', label: 'زيد على مشروعك', items: [{ id: 'shops', t: 'محلّات في الطابق الأرضي', ico: 'shop' }, { id: 'lift', t: 'مصعد', ico: 'apartment' }] },
    ] },
    usine: { name: 'مصنع', ic: 'factory', defaults: { land: 2000, covered: 1200, height: '8', frame: 'steel', offices: true, crane: false, dock: false }, measure: [
      { id: 'land', type: 'range', label: 'مساحة الأرض', min: 500, max: 50000, step: 50, unit: 'م²', exact: 'ولّا اكتب المساحة بالضبط' },
      { id: 'covered', type: 'range', label: 'المساحة المغطّاة', min: 200, max: 30000, step: 50, unit: 'م²', exact: 'ولّا اكتب المساحة بالضبط' },
      { id: 'height', type: 'pills', label: 'العلو تحت السقف', options: [{ v: '6', t: '6 م' }, { v: '8', t: '8 م' }, { v: '10', t: '10 م' }, { v: '12', t: '12 م ولّا أكثر' }] },
      { id: 'frame', type: 'cards', label: 'نوع الهيكل', cols: 3, options: [
        { v: 'steel', t: 'هيكل حديدي', s: 'أسرع وأخفّ، للمساحات الكبيرة' }, { v: 'concrete', t: 'خرسانة مسلّحة', s: 'متين ويقاوم الحريق' }, { v: 'precast', t: 'مسبق الصنع', s: 'آجال قصيرة على الحضيرة' }] },
      { type: 'toggles', label: 'زيد على مشروعك', items: [{ id: 'offices', t: 'مكاتب إدارية', ico: 'laptop' }, { id: 'crane', t: `رافعة جسرية (${ltr('Pont roulant')})`, ico: 'crane' }, { id: 'dock', t: 'رصيف تحميل للشاحنات', ico: 'equipment' }] },
    ] },
    extension: { name: 'توسعة', ic: 'extension', defaults: { ext: 'up', area: 60, age: 'lt10', oldplan: false }, measure: [
      { id: 'ext', type: 'cards', label: 'نوع التوسعة', cols: 3, options: [{ v: 'up', t: 'طابق فوق الدار', s: 'نطلعو للفوق على البناء الموجود' }, { v: 'side', t: 'بيوت جنب الدار', s: 'نوسّعو في الأرض اللي دايرة بالدار' }, { v: 'both', t: 'الزوز' }] },
      { id: 'area', type: 'range', label: 'المساحة اللي تحبّ تزيدها', min: 10, max: 400, step: 5, unit: 'م²', exact: 'ولّا اكتب المساحة بالضبط' },
      { id: 'age', type: 'pills', label: 'عمر البناء الموجود', options: [{ v: 'lt10', t: 'أقل من 10 سنين' }, { v: 'mid', t: '10 – 30 سنة' }, { v: 'gt30', t: 'أكثر من 30 سنة' }] },
      { type: 'toggles', label: '', items: [{ id: 'oldplan', t: 'عندي بلان الدار الموجودة', s: 'يعاوننا نعرفو إذا الأساسات تهزّ طابق آخر.', ico: 'blueprint' }] },
    ] },
    existant: { name: 'بناء موجود: نكمّل ولا نجدّد', short: 'بناء موجود', ic: 'paint', defaults: { goal: 'finish', state: 'gros', area: 150, works: ['tiles', 'paint'] }, measure: [
      { id: 'goal', type: 'cards', label: 'شنوّة تحبّ تعمل؟', cols: 3, options: [{ v: 'finish', t: 'نكمّل بناء ما كملش' }, { v: 'renov', t: 'نجدّد بناء قديم' }, { v: 'both', t: 'الزوز' }] },
      { id: 'state', type: 'cards', label: 'وين وصل البناء؟', cols: 3, options: [{ v: 'gros', t: 'الأشغال الكبرى كاملة', s: 'الهيكل والحيوط واقفين' }, { v: 'semi', t: 'نصف جاهز', s: 'فيه شبكات وتلبيس' }, { v: 'old', t: 'قديم ومسكون', s: 'يحتاج تجديد' }] },
      { id: 'area', type: 'range', label: 'المساحة', min: 20, max: 1500, step: 5, unit: 'م²', exact: 'ولّا اكتب المساحة بالضبط' },
      { id: 'works', type: 'cards', multi: true, label: 'الأشغال المطلوبة', hint: 'اختار كلّ ما تحتاج.', cols: 4, options: [
        { v: 'elec', t: 'الكهرباء' }, { v: 'plumb', t: 'السباكة' }, { v: 'water', t: 'العزل المائي' }, { v: 'tiles', t: 'الجليز والأرضيات' },
        { v: 'paint', t: 'الدهن' }, { v: 'wood', t: 'النجارة والأبواب' }, { v: 'alu', t: 'الألومنيوم والشبابيك' }, { v: 'facade', t: 'الواجهة' }] },
    ] },
  };
  const devisSteps = (T, type) => [
    { t: 'الموقع', title: 'وين المشروع؟', lead: 'الولاية والمدينة اللي باش نبنيو فيها.', fields: [
      { id: 'wilaya', type: 'wilaya', label: 'الولاية المطلوبة', req: true },
      { id: 'city', type: 'text', label: 'المدينة', opt: true, ph: 'مثلاً: ساقية الزيت' },
    ] },
    { t: 'القياس', title: 'القياس', lead: 'أرقام تقريبية تكفي، نثبّتوها مع بعضنا بعد.', fields: T.measure },
    { t: 'الميزانية', title: 'الميزانية', lead: 'باش نقترحولك الأشغال اللي تنجم تعملها توّا وشنوّة تكمّل بعد. الكلفة والآجال يتثبّتو بعد الدراسة.', fields: [
      { id: 'budget', type: 'cards', label: 'قدّاش الميزانية اللي عندك؟', cols: 3, options: [
        { v: 'lt100', t: 'أقل من 100 ألف د.ت' }, { v: 'b250', t: `${ltr('100 – 250')} ألف د.ت` }, { v: 'b500', t: `${ltr('250 – 500')} ألف د.ت` },
        { v: 'b1m', t: '500 ألف – مليون د.ت' }, { v: 'gt1m', t: 'أكثر من مليون د.ت' }, { v: 'unk', t: 'مازلت ما نعرفش' }] },
      { id: 'fund', type: 'pills', label: 'التمويل', options: [{ v: 'self', t: 'تمويل ذاتي' }, { v: 'bank', t: 'قرض بنكي' }, { v: 'mix', t: 'الزوز' }] },
      { id: 'start', type: 'pills', label: 'وقتاش تحبّ تبدا؟', options: [{ v: 'now', t: 'في أقرب وقت' }, { v: 'm3', t: 'خلال 3 شهور' }, { v: 'm6', t: 'خلال 6 شهور' }, { v: 'later', t: 'مازلت نخمّم' }] },
    ] },
    { t: 'البلان', title: 'البلان', lead: 'تبعثلنا البلان، ولا تختار معماري من اللَّبنة يعملّك البلان والتصوّر.', fields: [
      { id: 'plan', type: 'cards', label: 'عندك بلان؟', cols: 3, options: [{ v: 'yes', t: 'إي، عندي بلان', s: 'تبعثهولنا هنا' }, { v: 'sketch', t: 'عندي رسم أوّلي', s: 'كروكي ولّا فكرة مرسومة' }, { v: 'no', t: 'لا، نحتاج معماري', s: 'نعرّفوك بمعماري من اللَّبنة' }] },
      { id: 'files', type: 'upload', label: 'ابعثلنا البلان', show: (s) => s.plan !== 'no' },
      { id: 'archi', type: 'note', show: (s) => s.plan === 'no', html: `${ic3d('blueprint')}<span><b>نعرّفوك بمعماري</b>تختار معماري من اللَّبنة يعملّك البلان والتصوّر، ونكمّلو الطلب مع بعضنا. <a class="fin-link" href="partenaires.html?groupe=architectes&amp;from=devis-${type}">شوف المعماريين ${icon('arrow', 'i')}</a></span>` },
      { id: 'permit', type: 'pills', label: 'رخصة البناء', options: [{ v: 'ok', t: 'عندي رخصة' }, { v: 'wip', t: 'في الطريق' }, { v: 'no', t: 'مازال' }] },
    ] },
  ];
  const DEVIS_DEFAULTS = { wilaya: '', city: '', budget: '', fund: 'self', start: 'm3', plan: 'yes', files: [], permit: 'wip' };

  /* =========================================================
     STATE
     ========================================================= */
  let K; // the project config
  let kindKey;
  if (MODE === 'sim') {
    kindKey = KINDS[params.get('kind')] ? params.get('kind') : 'construction';
    K = KINDS[kindKey];
  } else {
    kindKey = DEVIS[params.get('type')] ? params.get('type') : 'immeuble';
    const T = DEVIS[kindKey];
    K = { name: T.name, short: T.short, ic: T.ic, defaults: { ...DEVIS_DEFAULTS, ...T.defaults }, steps: devisSteps(T, kindKey) };
  }
  const VIEWS = MODE === 'sim' ? ['data', 'estimate', 'finish', 'send', 'done'] : ['data', 'recap', 'send', 'done'];
  const KEY = `alb-${MODE}-${kindKey}`;
  const saved = store.get(KEY);
  const S = {
    s: { ...K.defaults, ...(saved && saved.s) },
    step: saved ? saved.step || 0 : 0,
    maxStep: saved ? saved.maxStep || 0 : 0,
    view: 'data',
    reached: saved ? saved.reached || 0 : 0,
    quotes: saved && saved.quotes ? saved.quotes : {},
    contact: saved && saved.contact ? saved.contact : {},
    touched: !!(saved && saved.touched), // you changed an answer: from here on the site says «كمّل مشروعك»
    ref: saved && saved.ref ? saved.ref : `AL-${String(new Date().getFullYear()).slice(2)}-${Math.floor(1000 + Math.random() * 9000)}`,
  };
  if (MODE === 'sim') S.maxStep = K.steps.length - 1; // the simulator has defaults everywhere: every step is open
  // a start link can bring the surface («لبنة بلبنة» → ?area=100): only on a new project, never over your own answers
  const pArea = Number(params.get('area'));
  if (MODE === 'sim' && !saved && 'area' in K.defaults && pArea >= 15 && pArea <= 1000) {
    S.s.area = Math.round(pArea / 5) * 5;
    if (K.presets) { const p = K.presets.find((pr) => Object.entries(pr.set).every(([k, v]) => S.s[k] === v)); S.s.preset = p ? p.id : null; } // your own size: no model lit
  }
  const save = () => {
    // the live estimate, for the account page (compte.html); calc() is declared further down, so not ready on the first save
    let est = 0, estW = '';
    if (MODE === 'sim') { try { const r = calc(); est = Math.round(r.ht); estW = moneyWords(est); } catch (e) { /* not ready yet */ } }
    store.set(KEY, { s: S.s, step: S.step, maxStep: S.maxStep, reached: S.reached, quotes: S.quotes, contact: S.contact, ref: S.ref, view: S.view, touched: S.touched, t: Date.now(), est, estW });
    window.dispatchEvent(new Event('alb-project')); // main.js repaints «كمّل مشروعك» in this tab (other tabs get 'storage')
  };
  const fieldsAll = K.steps.flatMap((st) => st.fields);
  const fieldOf = (id) => fieldsAll.find((f) => f.id === id);

  /* hero: the project's name and icon */
  $$('[data-kind-name]').forEach((el) => { el.textContent = K.name; });
  $$('[data-kind-ic]').forEach((el) => { // srcset first, so the swap fetches the small copy, not the 256px file
    el.srcset = `icons/ai/${K.ic}-64.webp 64w, icons/ai/${K.ic}-128.webp 128w, icons/ai/${K.ic}-192.webp 192w, icons/ai/${K.ic}.webp 256w`;
    el.src = `icons/ai/${K.ic}.webp`;
  });
  document.title = `${MODE === 'sim' ? `محاكي كلفة البناء: ${K.name}` : `${K.short || K.name}: ديفي على البلان`} — اللّبنة للبناء والإعمار`;

  /* =========================================================
     FIELDS → HTML
     ========================================================= */
  const hid = (f) => (f.show && !f.show(S.s) ? ' hidden' : '');
  const isOn = (f, v) => (f.multi ? (S.s[f.id] || []).includes(v) : String(S.s[f.id]) === String(v));
  const optNote = (f) => (f.opt ? ' <span class="wz-opt-note">(اختياري)</span>' : '');
  const legend = (f) => (f.label ? `<legend>${f.label}${optNote(f)}</legend>` : `<legend class="sr-only">اختيارات</legend>`);
  const pct = (f, v) => (((v - f.min) / (f.max - f.min)) * 100).toFixed(1);
  const R = {
    presets: () => `<div class="wz-q"><div class="pres-head"><span class="wz-label">نماذج مشاريع جاهزة</span><span>محيّنة وفق أسعار تونس ${new Date().getFullYear()}</span></div>
      <div class="pres" role="group" aria-label="نماذج مشاريع جاهزة">${K.presets.map((p) => `<button type="button" class="pre${S.s.preset === p.id ? ' is-on' : ''}" data-preset="${p.id}" aria-pressed="${S.s.preset === p.id}"><span class="pre-tag">${p.tag}</span><span class="pre-m"><bdi>${p.m}</bdi> <small>م²</small></span><span class="pre-n">${p.n}</span></button>`).join('')}</div></div>`,
    cards: (f) => `<fieldset class="wz-q" data-q="${f.id}"${hid(f)}>${legend(f)}${f.hint ? `<p class="wz-hint">${f.hint}</p>` : ''}
      <div class="opts" style="--cols:${f.cols || 3}">${f.options.map((o) => `<label class="opt${f.multi ? ' opt--multi' : ''}"><input type="${f.multi ? 'checkbox' : 'radio'}" name="${f.id}" value="${o.v}"${isOn(f, o.v) ? ' checked' : ''}><span class="opt-box">${o.ic ? `<span class="opt-ic">${ic3d(o.ic)}</span>` : ''}<span class="opt-t">${o.t}</span>${o.s ? `<span class="opt-s">${o.s}</span>` : ''}${o.badge ? `<span class="opt-badge">${o.badge}</span>` : ''}<span class="opt-check">${icon('check', 'i')}</span></span></label>`).join('')}</div></fieldset>`,
    pills: (f) => `<fieldset class="wz-q" data-q="${f.id}"${hid(f)}>${legend(f)}<div class="pills">${f.options.map((o) => `<label class="pill"><input type="radio" name="${f.id}" value="${o.v}"${isOn(f, o.v) ? ' checked' : ''}><span>${o.t}</span></label>`).join('')}</div></fieldset>`,
    toggles: (f) => `<fieldset class="wz-q"${hid(f)}>${legend(f)}<div class="tgls">${f.items.map((it) => `<label class="tgl">${it.ico ? `<span class="tgl-ic">${icon(it.ico)}</span>` : ''}<span class="tgl-t">${it.t}${it.badge ? `<span class="opt-badge">${icon('star', 'i')}${it.badge}</span>` : ''}${it.s ? `<small>${it.s}</small>` : ''}</span><input type="checkbox" role="switch" name="${it.id}" data-tg${S.s[it.id] ? ' checked' : ''}></label>`).join('')}</div></fieldset>`,
    range: (f) => { const v = S.s[f.id]; return `<div class="wz-q" data-q="${f.id}"${hid(f)}><label class="wz-label" for="q-${f.id}">${f.label}</label><div class="rng">
      <div class="rng-top"><span class="rng-val"><bdi data-rv="${f.id}">${int(v)}</bdi> <small data-ru="${f.id}">${unitOf(f, v)}</small></span></div>
      <input type="range" id="q-${f.id}" name="${f.id}" min="${f.min}" max="${f.max}" step="${f.step}" value="${clamp(v, f.min, f.max)}" style="--p:${pct(f, clamp(v, f.min, f.max))}%" aria-valuetext="${v} ${unitOf(f, v)}">
      <div class="rng-ends" aria-hidden="true"><span>${int(f.min)} ${unitOf(f, f.min)}</span><span>${int(f.max)} ${unitOf(f, f.max)}</span></div>
      ${f.exact ? `<div class="rng-exact"><label for="qx-${f.id}">${f.exact}</label><span class="num-in"><input type="number" id="qx-${f.id}" data-exact="${f.id}" min="${f.min}" max="${f.max}" step="1" value="${v}" inputmode="numeric"><span>${f.unit}</span></span></div>` : ''}
    </div></div>`; },
    wilaya: (f) => `<div class="wz-q" data-q="${f.id}"${hid(f)}><label class="wz-label" for="q-${f.id}">${f.label}</label><span class="fld">${icon('pin', 'ico ico-lead')}<select class="sel" id="q-${f.id}" name="${f.id}"${f.req ? ' required aria-describedby="err-wilaya"' : ''}><option value="">اختار الولاية</option>${WIL.map((w) => `<option${S.s[f.id] === w[0] ? ' selected' : ''}>${w[0]}</option>`).join('')}</select>${icon('chev', 'i i-chev')}</span>${f.req ? `<p class="wz-err" id="err-wilaya">${icon('close', 'i')}اختار الولاية باش نكمّلو</p>` : ''}</div>`,
    text: (f) => `<div class="wz-q" data-q="${f.id}"${hid(f)}><label class="wz-label" for="q-${f.id}">${f.label}${optNote(f)}</label><input class="inp" id="q-${f.id}" name="${f.id}" value="${esc(S.s[f.id])}" placeholder="${esc(f.ph || '')}" autocomplete="address-level2"></div>`,
    upload: (f) => `<div class="wz-q" data-q="${f.id}"${hid(f)}><span class="wz-label">${f.label} <span class="wz-opt-note">(اختياري)</span></span>
      <label class="drop" data-drop>${ic3d('upload', 'ic3d drop-ic')}<span class="drop-t">حطّ البلان هنا ولّا اختار ملفّ<small>${ltr('PDF')}، ${ltr('DWG')}، ${ltr('JPG')} ولّا ${ltr('PNG')}</small></span><input type="file" data-files multiple accept=".pdf,.dwg,.dxf,.jpg,.jpeg,.png,.webp"></label>
      <div class="files" data-filelist>${fileChips()}</div></div>`,
    note: (f) => `<div class="wz-q" data-q="${f.id}"${hid(f)}><p class="side-info">${f.html}</p></div>`,
  };
  const fileChips = () => (S.s.files || []).map((n, i) => `<span class="file">${icon('quote')}<bdi>${esc(n)}</bdi><button type="button" data-rmfile="${i}" aria-label="نحّي ${esc(n)}">${icon('close', 'i')}</button></span>`).join('');

  /* =========================================================
     THE "المعطيات" CARD: inner steps
     ========================================================= */
  const form = $('[data-form]');
  const sub = $('[data-sub]');
  const count = $('[data-count]');
  const nav = $('[data-nav]');
  const N = K.steps.length;

  const renderSub = () => {
    sub.style.setProperty('--n', N);
    sub.style.setProperty('--at', S.step);
    sub.innerHTML = K.steps.map((st, i) => `<li class="${i === S.step ? 'is-on' : i < S.step ? 'is-done' : ''}"><button type="button" data-step="${i}"${i > S.maxStep ? ' disabled' : ''}${i === S.step ? ' aria-current="step"' : ''}><b>${i + 1}</b><span>${st.t}</span></button></li>`).join('');
    count.innerHTML = `<b>${S.step + 1}</b> / ${N}`;
  };
  const paneHead = (st) => {
    if (st.lot !== undefined) return `<div class="wz-pane-head"><span class="wz-pane-n">0${st.lot + 1}</span><h2>${st.head || st.t}</h2><span class="wz-amt" data-lotamt="${st.lot}"></span></div>`;
    if (st.title) return `<div class="wz-pane-title"><h2>${st.title}</h2>${st.lead ? `<p>${st.lead}</p>` : ''}</div>`;
    return '';
  };
  const renderPane = (dir = 0) => {
    const st = K.steps[S.step];
    form.innerHTML = `<div class="wz-pane${dir ? ` is-enter${dir < 0 ? ' is-back' : ''}` : ''}">${paneHead(st)}${st.fields.map((f) => R[f.type](f)).join('')}</div>`;
    const last = S.step === N - 1;
    const nextLabel = last ? (MODE === 'sim' ? 'شوف التقدير المفصّل' : 'شوف الملخّص') : 'التالي';
    nav.innerHTML = `${S.step === 0
      ? `<a class="wz-back" href="commencer.html">${icon('arrow', 'i')}مشروع آخر</a>`
      : `<button class="wz-back" type="button" data-prev>${icon('arrow', 'i')}السابق</button>`}
      <button class="wz-next${last ? ' wz-next--dark' : ''}" type="button" data-next>${nextLabel}${arrowSwap}</button>`;
    renderSub();
    update(false);
  };
  const scrollIntoCard = () => {
    const card = form.closest('.wz-card');
    const top = card.getBoundingClientRect().top;
    if (top < 70) window.scrollTo({ top: window.scrollY + top - 100, behavior: reduce ? 'auto' : 'smooth' });
  };
  const validStep = () => {
    const st = K.steps[S.step];
    const bad = st.fields.find((f) => f.req && !S.s[f.id]);
    if (!bad) return true;
    const q = $(`[data-q="${bad.id}"]`, form);
    q.classList.add('has-err');
    const el = $('select, input', q);
    el.setAttribute('aria-invalid', 'true');
    el.focus();
    return false;
  };
  const goStep = (i) => {
    if (i === S.step || i < 0 || i >= N) return;
    const dir = i > S.step ? 1 : -1;
    S.step = i;
    S.maxStep = Math.max(S.maxStep, i);
    save();
    renderPane(dir);
    scrollIntoCard();
  };
  const next = () => {
    if (!validStep()) return;
    if (MODE === 'devis') { S.s.done = S.s.done || []; if (!S.s.done.includes(S.step)) S.s.done.push(S.step); }
    if (S.step < N - 1) goStep(S.step + 1);
    else go(VIEWS[1]);
  };

  /* reading the inputs */
  const syncInputs = () => {
    $$('input, select', form).forEach((el) => {
      const id = el.name;
      if (!id || !(id in S.s)) return;
      if (el.type === 'radio') el.checked = String(S.s[id]) === el.value;
      else if (el.type === 'checkbox' && el.hasAttribute('data-tg')) el.checked = !!S.s[id];
      else if (el.type === 'range') setRange(fieldOf(id), S.s[id], null);
      else if (el.tagName === 'SELECT') el.value = S.s[id];
    });
    $$('.pre', form).forEach((b) => { const on = b.dataset.preset === S.s.preset; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
  };
  const setRange = (f, v, from) => {
    const q = $(`[data-q="${f.id}"]`, form);
    if (!q) return;
    const r = $('input[type="range"]', q);
    const x = $('[data-exact]', q);
    const cv = clamp(v, f.min, f.max);
    if (r !== from) r.value = cv;
    r.style.setProperty('--p', `${pct(f, cv)}%`);
    r.setAttribute('aria-valuetext', `${v} ${unitOf(f, v)}`);
    if (x && x !== from) x.value = v;
    $(`[data-rv="${f.id}"]`, q).textContent = int(v);
    $(`[data-ru="${f.id}"]`, q).textContent = unitOf(f, v);
  };
  const matchPreset = () => {
    if (!K.presets) return;
    const p = K.presets.find((pr) => Object.entries(pr.set).every(([k, v]) => S.s[k] === v));
    S.s.preset = p ? p.id : null;
  };
  const changed = (id) => {
    if (K.link && K.link[id]) Object.assign(S.s, K.link[id][S.s[id]] || {});
    matchPreset();
    syncInputs();
    // fields that only show for some answers
    K.steps[S.step].fields.forEach((f) => { if (f.show) { const q = $(`[data-q="${f.id}"]`, form); if (q) q.hidden = !f.show(S.s); } });
    const q = $(`[data-q="${id}"]`, form);
    if (q && q.classList.contains('has-err') && S.s[id]) { q.classList.remove('has-err'); $('select, input', q).removeAttribute('aria-invalid'); }
    S.touched = true;
    save();
    update(true);
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); next(); });
  form.addEventListener('change', (e) => {
    const el = e.target;
    if (el.matches('[data-files]')) { addFiles(el.files); el.value = ''; return; }
    const id = el.name || el.dataset.exact;
    if (!id) return;
    const f = fieldOf(id);
    if (el.dataset.exact) {
      const v = Math.round(Number(el.value));
      S.s[id] = Number.isFinite(v) && v > 0 ? clamp(v, f.min, f.max) : S.s[id];
      el.value = S.s[id];
    } else if (el.type === 'radio') {
      S.s[id] = f && f.num ? Number(el.value) : el.value;
    } else if (el.type === 'checkbox' && el.hasAttribute('data-tg')) {
      S.s[id] = el.checked;
    } else if (el.type === 'checkbox') {
      const set = new Set(S.s[id] || []);
      if (el.checked) set.add(el.value); else set.delete(el.value);
      S.s[id] = f.options.map((o) => o.v).filter((v) => set.has(v));
    } else if (el.type !== 'range') {
      S.s[id] = el.value.trim();
    }
    changed(id);
  });
  form.addEventListener('input', (e) => {
    const el = e.target;
    if (el.type === 'range') {
      S.s[el.name] = Number(el.value);
      setRange(fieldOf(el.name), S.s[el.name], el);
      changed(el.name);
    } else if (el.dataset.exact) {
      const f = fieldOf(el.dataset.exact);
      const v = Number(el.value);
      if (v >= f.min && v <= f.max) { S.s[f.id] = Math.round(v); setRange(f, S.s[f.id], el); changed(f.id); }
    }
  });
  form.addEventListener('click', (e) => {
    const p = e.target.closest('[data-preset]');
    if (p) {
      Object.assign(S.s, K.presets.find((x) => x.id === p.dataset.preset).set);
      S.s.preset = p.dataset.preset;
      S.touched = true;
      syncInputs();
      save();
      update(true);
      return;
    }
    const rm = e.target.closest('[data-rmfile]');
    if (rm) { S.s.files.splice(Number(rm.dataset.rmfile), 1); $('[data-filelist]', form).innerHTML = fileChips(); S.touched = true; save(); update(true); }
  });
  /* plan files: the names are kept (no upload without a backend) */
  const addFiles = (list) => {
    S.s.files = [...(S.s.files || []), ...[...list].map((f) => f.name)].slice(0, 8);
    const box = $('[data-filelist]', form);
    if (box) box.innerHTML = fileChips();
    S.touched = true;
    save();
    update(true);
  };
  form.addEventListener('dragover', (e) => { const d = e.target.closest('[data-drop]'); if (d) { e.preventDefault(); d.classList.add('is-over'); } });
  form.addEventListener('dragleave', (e) => { const d = e.target.closest('[data-drop]'); if (d) d.classList.remove('is-over'); });
  form.addEventListener('drop', (e) => { const d = e.target.closest('[data-drop]'); if (d) { e.preventDefault(); d.classList.remove('is-over'); addFiles(e.dataTransfer.files); } });
  sub.addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b) goStep(Number(b.dataset.step)); });
  nav.addEventListener('click', (e) => {
    if (e.target.closest('[data-next]')) next();
    if (e.target.closest('[data-prev]')) goStep(S.step - 1);
  });

  /* =========================================================
     LIVE ESTIMATE (simulator)
     ========================================================= */
  const calc = () => {
    const r = K.compute(S.s);
    r.lots.forEach((l) => { l.ttc = l.lines.reduce((a, ln) => a + ln.v, 0); l.ht = l.ttc / (1 + TVA); });
    r.ttc = r.lots.reduce((a, l) => a + l.ttc, 0);
    r.ht = r.ttc / (1 + TVA);
    r.unitHt = r.ht / r.qty;
    return r;
  };
  const est = $('#est');
  const E = (k, root = document) => $(`[data-e="${k}"]`, root);
  let shown = null;
  let tween = 0;
  let liveT = 0;
  const countTo = (to) => {
    const el = E('total', est);
    const mini = E('mini');
    const from = shown === null ? to : shown;
    cancelAnimationFrame(tween);
    const put = (v) => { el.textContent = fmt(v); if (mini) mini.textContent = fmt(v); };
    if (reduce || Math.abs(from - to) < 0.001) { put(to); shown = to; return; }
    const t0 = performance.now();
    const D = 700;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / D);
      shown = from + (to - from) * (1 - Math.pow(1 - p, 3));
      put(shown);
      if (p < 1) tween = requestAnimationFrame(step); else shown = to;
    };
    tween = requestAnimationFrame(step);
    const box = el.parentElement;
    box.classList.remove('is-pop');
    void box.offsetWidth;
    box.classList.add('is-pop');
  };
  const renderEstimate = (animate) => {
    const r = calc();
    if (animate) countTo(r.ht); else { shown = r.ht; E('total', est).textContent = fmt(r.ht); const m = E('mini'); if (m) m.textContent = fmt(r.ht); }
    E('region', est).textContent = regionOf(S.s.wilaya);
    E('words', est).textContent = moneyWords(r.ht);
    E('unit', est).innerHTML = `${dt(r.unitHt)} ${K.per}`;
    E('ttc', est).innerHTML = dt(r.ttc);
    E('lo', est).innerHTML = dt(r.ht * 0.94);
    E('hi', est).innerHTML = dt(r.ht * 1.06);
    E('dur', est).innerHTML = `<bdi dir="ltr">${r.dur[0]} – ${r.dur[1]}</bdi> ${r.dur[2]}`;
    $$('span', E('bar', est)).forEach((sp, i) => { sp.style.flexGrow = r.lots[i] ? String(Math.max(0.0001, r.lots[i].ht)) : '0'; });
    E('lots', est).innerHTML = r.lots.map((l, i) => `<li><i class="c-${i + 1}" aria-hidden="true"></i><span>${l.n} <em>(<bdi dir="ltr">${Math.round((l.ht / r.ht) * 100) || 0} %</bdi>)</em></span><b>${dt(l.ht)}</b></li>`).join('');
    E('qty', est).innerHTML = r.quantities.map(([t, v]) => `<li>${t}<b><bdi>≈ ${v}</bdi></b></li>`).join('');
    $$('[data-lotamt]').forEach((el) => { el.innerHTML = `${dt(r.lots[Number(el.dataset.lotamt)].ht)}<small> · دون أداءات</small>`; });
    clearTimeout(liveT);
    liveT = setTimeout(() => { E('live', est).textContent = `التقدير: ${fmt(r.ht)} دينار دون أداءات`; }, 900);
    return r;
  };

  /* =========================================================
     SIDE CARD (quote on the plan)
     ========================================================= */
  const show = (f) => {
    const v = S.s[f.id];
    if (f.type === 'cards' || f.type === 'pills') {
      if (f.multi) return (v || []).map((x) => f.options.find((o) => o.v === x).t).join('، ') || 'ما اخترتش';
      const o = f.options.find((x) => String(x.v) === String(v));
      return o ? o.t : 'ما اخترتش';
    }
    if (f.type === 'range') return `${int(v)} ${unitOf(f, v)}`;
    if (f.type === 'upload') return (v || []).length ? `${v.length} ${v.length === 1 ? 'ملفّ' : 'ملفّات'}` : 'ما فمّاش ملفّات';
    if (f.type === 'toggles') return f.items.filter((it) => S.s[it.id]).map((it) => it.t).join('، ') || 'بلا';
    return v ? esc(v) : 'ما كتبتش';
  };
  const stepRows = (st) => st.fields.filter((f) => (f.id || f.type === 'toggles') && f.type !== 'note' && f.type !== 'presets' && !(f.show && !f.show(S.s)))
    .map((f) => [f.label || 'زيد', show(f)]);
  const stepLine = (i) => {
    const st = K.steps[i];
    if (i === 0) return S.s.wilaya ? `${S.s.wilaya}${S.s.city ? `، ${esc(S.s.city)}` : ''}` : '—';
    return stepRows(st).slice(0, 2).map((r) => r[1]).join(' · ');
  };
  const renderSide = () => {
    const done = S.s.done || [];
    const p = Math.round((done.length / N) * 100);
    E('pct').textContent = `${p}%`;
    E('bar').style.setProperty('--p', `${p}%`);
    E('list').innerHTML = K.steps.map((st, i) => `<li class="${done.includes(i) ? 'is-done' : ''}"><span class="side-dot"><em>${i + 1}</em>${icon('check', 'i')}</span><div><small>${st.t}</small><b>${done.includes(i) ? stepLine(i) : 'مازال'}</b></div></li>`).join('');
  };

  const update = (animate) => { if (MODE === 'sim') renderEstimate(animate); else renderSide(); };

  /* =========================================================
     OUTER VIEWS: المعطيات → التقدير → التشطيبات → ابعثلنا → done
     ========================================================= */
  const grid = $('[data-grid]');
  const views = Object.fromEntries($$('[data-view]').map((el) => [el.dataset.view, el]));
  const heroSteps = $$('.wz-steps li[data-v]');
  const inGrid = (v) => !!views[v] && grid.contains(views[v]);

  const renderHero = () => {
    const at = VIEWS.indexOf(S.view);
    const allDone = S.view === 'done';
    heroSteps.forEach((li) => {
      const i = VIEWS.indexOf(li.dataset.v);
      const btn = $('.wz-step', li);
      const on = !allDone && i === at;
      li.classList.toggle('is-on', on);
      li.classList.toggle('is-done', allDone || i < at);
      btn.disabled = allDone || i > S.reached || on;
      if (on) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  };

  const VIEW_HTML = {
    estimate: () => sheetHTML(),
    finish: () => finishHTML(),
    send: () => sendHTML(),
    recap: () => recapHTML(),
    done: () => doneHTML(),
  };

  const go = (v, opts = {}) => {
    if (!VIEWS.includes(v)) v = 'data';
    const from = VIEWS.indexOf(S.view);
    const to = VIEWS.indexOf(v);
    if (S.view === v && !opts.force) return;
    if (to > S.reached) S.reached = to;
    S.view = v;
    Object.entries(views).forEach(([k, el]) => { el.hidden = k !== v; });
    grid.hidden = !inGrid(v);
    // «ابعثلنا» has the estimate in its summary: the live card (and the bar pinned under it on phones) step aside
    if (est) { est.hidden = MODE === 'sim' && v === 'send'; grid.classList.toggle('is-solo', est.hidden); }
    document.documentElement.classList.toggle('wz-form-step', v === 'data' || v === 'send'); // phones: no «ارجع للفوق» over the fields
    const el = views[v];
    if (VIEW_HTML[v]) el.innerHTML = VIEW_HTML[v]();
    if (v === 'finish' || v === 'send') refreshPicks();
    if (v === 'data') renderPane(0);
    if (!opts.first) {
      el.classList.remove('is-enter', 'is-back');
      void el.offsetWidth;
      el.classList.add('is-enter');
      if (to < from) el.classList.add('is-back');
      const top = $('.wz .container').getBoundingClientRect().top;
      if (top < 70 || top > window.innerHeight * 0.55) window.scrollTo({ top: window.scrollY + top - 100, behavior: reduce ? 'auto' : 'smooth' });
    }
    if (opts.push !== false) {
      const url = new URL(location.href);
      if (v === 'data') url.searchParams.delete('etape'); else url.searchParams.set('etape', v);
      history[opts.first ? 'replaceState' : 'pushState']({ view: v }, '', url);
    }
    renderHero();
    update(false);
    if (v === 'done') { store.del(KEY); window.dispatchEvent(new Event('alb-project')); } else save();
    syncMini();
  };
  window.addEventListener('popstate', (e) => {
    const v = (e.state && e.state.view) || new URLSearchParams(location.search).get('etape') || 'data';
    go(VIEWS.indexOf(v) <= S.reached ? v : 'data', { push: false });
  });
  // a link to this project inside the sheet (the basket's «كمّل مشروعك» → ?etape=send) closed it: move to that step here
  window.addEventListener('alb-sheet-to', (e) => {
    const p = new URLSearchParams(e.detail);
    const k = p.get(MODE === 'sim' ? 'kind' : 'type');
    if (k && k !== kindKey) return; // another project: main.js loads that page
    e.preventDefault();
    const v = p.get('etape');
    if (v && VIEWS.includes(v) && v !== 'done') go(v);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) { e.preventDefault(); go(b.dataset.go); return; }
    const h = e.target.closest('.wz-steps li[data-v] .wz-step');
    if (h && !h.disabled) go(h.closest('li').dataset.v);
    const edit = e.target.closest('[data-edit]');
    if (edit) { S.step = Number(edit.dataset.edit); go('data'); scrollIntoCard(); }
    if (e.target.closest('[data-print]')) window.print();
    if (e.target.closest('[data-reset]')) {
      store.del(KEY);
      window.dispatchEvent(new Event('alb-project'));
      S.s = { ...K.defaults };
      S.step = 0; S.reached = 0; S.quotes = {}; S.touched = false;
      if (MODE === 'devis') S.maxStep = 0;
      go('data', { force: true });
    }
  });

  /* ---------- view: التقدير (detailed sheet) ---------- */
  const sheetHTML = () => {
    const r = calc();
    const span = r.dur[1];
    return `<article class="wz-card sheet" aria-labelledby="sheet-title">
      <header class="sheet-head">
        <div class="sheet-brand"><svg aria-hidden="true"><use href="#i-logo"/></svg><div><h2 id="sheet-title">التقدير المفصّل · ${K.name}</h2><p>تقدير تقريبي حسب أسعار السوق في تونس</p></div></div>
        <p class="sheet-meta"><span>التاريخ: <b><bdi dir="ltr">${today()}</bdi></b></span><span>المرجع: <b><bdi dir="ltr">${S.ref}</bdi></b></span><span>المنطقة: <b>${regionOf(S.s.wilaya)}</b></span></p>
      </header>
      <div class="sheet-sum">${r.summary.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
      <div class="sheet-layout">
        <div>${r.lots.map((l, i) => `<section class="lot" aria-label="${l.n}">
          <div class="lot-head"><span class="lot-n">0${i + 1}</span><h3>${l.n}<small>${l.off ? 'موش محسوب في هالمرحلة' : l.sub}</small></h3><b>${dt(l.ht)}</b></div>
          <div class="lot-bar"><i style="--w:${((l.ht / r.ht) * 100 || 0).toFixed(1)}%"></i></div>
          <ul>${l.lines.map((ln) => `<li${ln.v ? '' : ' class="is-off"'}><span>${ln.t}</span><b>${ln.v ? dt(ln.v / (1 + TVA)) : '—'}</b></li>`).join('')}</ul>
        </section>`).join('')}</div>
        <div>
          <ul class="totals">
            <li><span>المجموع دون أداءات</span><b>${dt(r.ht)}</b></li>
            <li><span>الأداء (<bdi dir="ltr">19 %</bdi>)</span><b>${dt(r.ttc - r.ht)}</b></li>
            <li class="is-big"><span>المجموع بالأداء</span><b>${dt(r.ttc)}</b></li>
          </ul>
          <div class="sheet-box"><h3>${icon('prices')}المدى في السوق</h3><p class="wz-hint">بين <b>${dt(r.ht * 0.94)}</b> و <b>${dt(r.ht * 1.06)}</b> دون أداءات، أي <b>${dt(r.unitHt)}</b> ${K.per}.</p></div>
          <div class="sheet-box"><h3>${icon('clock')}المدّة التقديرية: <bdi dir="ltr">${r.dur[0]} – ${r.dur[1]}</bdi> ${r.dur[2]}</h3>
            <ol class="plan">${r.plan.map(([t, a, b], k) => `<li><span>${t}</span><span class="plan-track"><i style="--s:${(a * 100).toFixed(1)}%;--w:${((b - a) * 100).toFixed(1)}%;--k:${k}"></i></span></li>`).join('')}</ol>
            <p class="plan-months" aria-hidden="true"><span>0</span><span>${Math.round(span / 2)}</span><span>${span} ${r.dur[2]}</span></p></div>
          <div class="sheet-box"><h3>${icon('bricks')}كمّيات الموادّ الأساسية (تقريبية)</h3><ul class="qty-grid">${r.quantities.map(([t, v]) => `<li>${t}<b><bdi>≈ ${v}</bdi></b></li>`).join('')}</ul></div>
        </div>
      </div>
      <p class="sheet-note">${icon('shield')}<span>هذا تقدير تقريبي باش تعرف وين ماشي، موش عرض سعر. فريق اللَّبنة يدرس مشروعك ويعطيك عرض أشغال واضح قبل التعاقد، والكلفة والآجال يتثبّتو بعد الدراسة.</span></p>
      <div class="sheet-acts">
        <button class="wz-back" type="button" data-go="data">${icon('arrow', 'i')}بدّل المعطيات</button>
        <button class="wz-back" type="button" data-print>${icon('quote')}اطبع ولّا خبّي ${ltr('PDF')}</button>
        <button class="wz-next" type="button" data-go="finish">التالي: التشطيبات${arrowSwap}</button>
      </div>
    </article>`;
  };

  /* ---------- view: التشطيبات (partners per finish) ---------- */
  const finishHTML = () => {
    const r = calc();
    const lineHt = (key) => { for (const l of r.lots) { const ln = l.lines.find((x) => x.k === key); if (ln) return ln.v / (1 + TVA); } return 0; };
    const items = K.finishes(S.s);
    return `<div class="wz-card">
      <div class="fin-intro">${ic3d('handshake')}<div><h2>التشطيبات: اختار من عند شركائنا</h2><p>تصفّح كتالوجاتهم بالأسعار، وعلّم وين تحبّ عروض أسعار مباشرة مع مشروعك.</p></div></div>
      <div class="fin-grid">${items.map((it, k) => {
        const n = partnersFor(it.m);
        const amt = it.line ? lineHt(it.line) : 0;
        return `<article class="fin" style="--k:${k}">
          <div class="fin-top"><span class="fin-ic">${ic3d(it.ic)}</span><div><h3>${it.t}</h3><p>${esc(it.tier)}</p></div></div>
          <p class="fin-amt"><span>${amt ? 'في تقديرك' : 'الصنف'}</span><b>${amt ? dt(amt) : metierName(it.m)}</b></p>
          <div class="fin-picks" data-fin-picks="${it.m}"></div>
          <div class="fin-acts">
            <a class="fin-link" href="partenaires.html?metier=${it.m}&amp;from=${kindKey}">${n ? 'شوف الشركاء' : 'تصفّح الشركاء'} <em>${n}</em>${icon('arrow', 'i')}</a>
            <label class="fin-sw"><input type="checkbox" data-quote="${it.m}"${S.quotes[it.m] ? ' checked' : ''}>نحبّ عروض</label>
          </div>
          ${TRADE_CAT[it.m] ? `<a class="fin-cat" href="choix.html?categorie=${TRADE_CAT[it.m]}">${icon('plus', 'i')}اختار قطع من الكاتالوغ</a>` : ''}
        </article>`;
      }).join('')}</div>
      <section class="fin-other" data-fin-other hidden></section>
      <div class="wz-nav"><button class="wz-back" type="button" data-go="estimate">${icon('arrow', 'i')}التقدير</button><button class="wz-next" type="button" data-go="send">التالي: ابعثلنا${arrowSwap}</button></div>
    </div>`;
  };
  document.addEventListener('change', (e) => {
    const q = e.target.closest('[data-quote]');
    if (q) { S.quotes[q.dataset.quote] = q.checked; save(); }
  });

  /* ---------- view: الملخّص (quote on the plan) ---------- */
  const recapHTML = () => `<div class="wz-card">
      <div class="send-head">${ic3d(K.ic)}<div><h2>ملخّص مشروعك</h2><p>ثبّت المعطيات قبل ما تبعث. تنجم تبدّل أي حاجة.</p></div></div>
      <div class="recap">${K.steps.map((st, i) => `<section class="recap-sec" style="--k:${i}"><div class="recap-head"><b>${i + 1}</b><h3>${st.t}</h3><button class="recap-edit" type="button" data-edit="${i}">${icon('paint', 'i')}بدّل</button></div>
        <dl>${stepRows(st).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></section>`).join('')}</div>
      <div class="wz-nav"><button class="wz-back" type="button" data-go="data">${icon('arrow', 'i')}المعطيات</button><button class="wz-next" type="button" data-go="send">التالي: ابعثلنا${arrowSwap}</button></div>
    </div>`;

  /* ---------- view: ابعثلنا ---------- */
  /* signed in (auth.js keeps the account in localStorage 'alb-account'): fill what is still empty, never overwrite */
  const account = () => { try { const a = JSON.parse(localStorage.getItem('alb-account') || sessionStorage.getItem('alb-account')); return a && (a.phone || a.email) ? a : null; } catch (e) { return null; } };
  const sendHTML = () => {
    const c = S.contact;
    const me = account();
    if (me) {
      const full = [me.first, me.last].filter(Boolean).join(' ');
      if (!c.name && full) c.name = full;
      if (!c.phone && me.phone) c.phone = me.phone;
      if (!c.mail && me.email) c.mail = me.email;
    }
    const starts = [['now', 'في أقرب وقت'], ['m3', 'خلال 3 شهور'], ['m6', 'خلال 6 شهور'], ['later', 'مازلت نخمّم']];
    const lead = me
      ? `إنت داخل${me.first ? ` باسم <b>${esc(me.first)}</b>` : ' في حسابك'}: عمّرنا معلوماتك، ثبّت فيهم وابعث. فريق اللَّبنة يتّصل بيك ويحضّرلك عرض واضح.`
      : 'تعمل حسابك باسمك وتليفونك وقت ما تبعث، موش قبل. فريق اللَّبنة يتّصل بيك ويحضّرلك عرض واضح.';
    const r = MODE === 'sim' ? calc() : null; // the quote on plan has no live price
    const asked = Object.keys(S.quotes || {}).filter((m) => S.quotes[m]).map((m) => metierName(m)).filter(Boolean);
    // your catalogue picks («مشروعي»): the simulator edits them on «التشطيبات», the quote page in the catalogue (in the sheet)
    const picksBlock = `<div class="ss-block">
          <div class="ss-head"><h4>${icon('check', 'i')}اختياراتك <em data-picks-n hidden></em></h4>${MODE === 'sim' ? '<button class="ss-edit" type="button" data-go="finish">بدّل</button>' : '<a class="ss-edit" href="choix.html">زيد ولا بدّل</a>'}</div>
          ${asked.length ? `<p class="ss-sub">تحبّ عروض أسعار في: <b>${asked.join('، ')}</b></p>` : ''}
          <div data-sum-picks></div>
        </div>`;
    const summary = MODE === 'sim' ? `<section class="send-sum" aria-labelledby="ss-title">
        <h3 class="ss-title" id="ss-title">ملخّص مشروعك: ${K.name}</h3>
        <div class="ss-block">
          <div class="ss-head"><h4>${icon('blueprint', 'i')}المعطيات</h4></div>
          ${K.steps.map((st, i) => `<div class="ss-step"><div class="ss-step-h"><b>${st.t}</b><button class="ss-edit" type="button" data-edit="${i}">بدّل</button></div>
            <dl>${stepRows(st).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>`).join('')}
        </div>
        <div class="ss-block ss-est">
          <div class="ss-head"><h4>${icon('prices', 'i')}التقدير</h4><button class="ss-edit" type="button" data-go="estimate">التفاصيل</button></div>
          <p class="ss-total">${dt(r.ht)}<small>دون أداءات</small></p>
          <p class="ss-sub ss-sub--2"><span>بالأداء: ${dt(r.ttc)}</span><span>${dt(r.unitHt)} ${K.per}</span></p>
        </div>
        ${picksBlock}
      </section>
      <h3 class="ss-title ss-title--contact">معلوماتك</h3>`
      // quote on plan: the picks only, and only when there are some (nothing you picked is lost on the way)
      : `<div data-picks-only${Object.keys(basket()).length ? '' : ' hidden'}><section class="send-sum" aria-label="اختياراتك من الكاتالوغ">${picksBlock}</section>
      <h3 class="ss-title ss-title--contact">معلوماتك</h3></div>`;
    return `<div class="wz-card">
      <div class="send-head">${ic3d('headset')}<div><h2>ابعثلنا مشروعك</h2><p>${lead}</p></div></div>
      ${summary}
      <form class="send-form" data-send novalidate>
        <div class="wz-row2">
          <div class="wz-q" data-q="name"><label class="wz-label" for="f-name">الاسم واللقب</label><input class="inp" id="f-name" name="name" autocomplete="name" value="${esc(c.name)}" aria-describedby="e-name"><p class="wz-err" id="e-name">${icon('close', 'i')}اكتب اسمك باش نعرفو شكون نكلّمو</p></div>
          <div class="wz-q" data-q="phone"><label class="wz-label" for="f-phone">التليفون</label><span class="fld fld-pre"><span>+216</span><input class="inp" id="f-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="98 124 111" value="${esc(c.phone)}" aria-describedby="e-phone"></span><p class="wz-err" id="e-phone">${icon('close', 'i')}النّمرة لازم تكون 8 أرقام</p></div>
        </div>
        <div class="wz-q"><label class="wz-label" for="f-mail">الإيمايل <span class="wz-opt-note">(اختياري)</span></label><input class="inp" id="f-mail" name="mail" type="email" autocomplete="email" dir="ltr" value="${esc(c.mail)}"></div>
        ${MODE === 'sim' ? `<fieldset class="wz-q"><legend>وقتاش تحبّ تبدا؟</legend><div class="pills">${starts.map(([v, t]) => `<label class="pill"><input type="radio" name="start" value="${v}"${(c.start || 'm3') === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>` : ''}
        <div class="wz-q"><label class="wz-label" for="f-note">حاجة أخرى تحبّ تقولهالنا؟ <span class="wz-opt-note">(اختياري)</span></label><textarea class="inp" id="f-note" name="note" rows="3" placeholder="مثلاً: الأرض موجودة، عندي رخصة، نحبّ نبدا بعد الصيف…">${esc(c.note)}</textarea></div>
        <div class="wz-q" data-q="ok"><label class="send-check"><input type="checkbox" name="ok"${c.ok ? ' checked' : ''} aria-describedby="e-ok"><span>نقبل <a href="conditions.html">شروط الاستخدام</a> و<a href="confidentialite.html">سياسة الخصوصية</a>، ونحبّ فريق اللَّبنة يتّصل بيّا على مشروعي.</span></label><p class="wz-err" id="e-ok">${icon('close', 'i')}لازم توافق باش نجّمو نتّصلو بيك</p></div>
        <div class="wz-nav"><button class="wz-back" type="button" data-go="${MODE === 'sim' ? 'finish' : 'recap'}">${icon('arrow', 'i')}السابق</button><button class="wz-next wz-next--dark" type="submit">ابعث مشروعك${arrowSwap}</button></div>
      </form>
    </div>`;
  };
  const readContact = (f) => {
    const d = new FormData(f);
    S.contact = { name: (d.get('name') || '').trim(), phone: (d.get('phone') || '').replace(/\D/g, ''), mail: (d.get('mail') || '').trim(), note: (d.get('note') || '').trim(), start: d.get('start') || S.contact.start, ok: d.get('ok') === 'on' };
    save();
  };
  document.addEventListener('input', (e) => { const f = e.target.closest('[data-send]'); if (f) { readContact(f); const q = e.target.closest('.wz-q.has-err'); if (q) q.classList.remove('has-err'); } });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-send]');
    if (!f) return;
    e.preventDefault();
    readContact(f);
    const c = S.contact;
    const bad = [['name', c.name.length < 3], ['phone', !/^[2-9]\d{7}$/.test(c.phone)], ['ok', !c.ok]].filter(([, b]) => b).map(([k]) => k);
    $$('.wz-q[data-q]', f).forEach((q) => q.classList.toggle('has-err', bad.includes(q.dataset.q)));
    if (bad.length) { const el = $(`[data-q="${bad[0]}"] input`, f); el.focus(); return; }
    /* no backend yet: this is where the request would be POSTed (S.s, S.contact, S.quotes, S.ref, and the picks: basket()) */
    // the picks went with the request: «مشروعي» starts empty for the next project
    S.sent = Object.keys(basket()).length;
    if (S.sent) { try { localStorage.removeItem('alb-basket'); } catch (err) { /* private mode */ } }
    // the project itself is cleared on 'done': keep a short record so the account page can say «مطلبك وصل»
    try {
      const r = MODE === 'sim' ? calc() : null;
      const est = r ? Math.round(r.ht) : 0;
      const rec = { ref: S.ref, mode: MODE, kind: kindKey, t: Date.now(), s: S.s, est, estW: est ? moneyWords(est) : '', picks: S.sent || 0 };
      const old = JSON.parse(localStorage.getItem('alb-sent') || '[]').filter((x) => x && x.ref !== S.ref);
      localStorage.setItem('alb-sent', JSON.stringify([rec, ...old].slice(0, 10)));
    } catch (err) { /* private mode */ }
    go('done');
  });

  /* ---------- view: done ---------- */
  const doneHTML = () => {
    const c = S.contact;
    const ph = c.phone ? `${c.phone.slice(0, 2)} ${c.phone.slice(2, 5)} ${c.phone.slice(5)}` : '';
    return `<div class="wz-card done" role="status">
      <div class="done-mark"><svg viewBox="0 0 48 48" aria-hidden="true"><path pathLength="1" d="M13 25l7 7 15-16"/></svg></div>
      <h2>وصلنا مشروعك، يعطيك الصحّة!</h2>
      <p>${c.name ? `شكراً ${esc(c.name.split(' ')[0])}. ` : ''}فريق اللَّبنة باش يتّصل بيك${ph ? ` على <bdi dir="ltr">${ph}</bdi>` : ''} باش ندرسو التفاصيل مع بعضنا.${S.sent ? ` واختياراتك من الكاتالوغ (<bdi>${S.sent}</bdi>) وصلت مع مشروعك.` : ''}</p>
      <p class="done-ref">رقم الطلب <b>${S.ref}</b></p>
      <ol class="done-steps">${[['نتّصلو بيك', 'في أقرب وقت، باش نفهمو مشروعك مليح.'], ['ندرسو التفاصيل', 'البلان، الأرض والميزانية: نثبّتو الكلفة والآجال.'], ['عرض واضح', 'عرض أشغال مفصّل قبل التعاقد، بلا مفاجآت.']]
        .map(([t, p], k) => `<li style="--k:${k}"><b>${k + 1}</b><div><h3>${t}</h3><p>${p}</p></div></li>`).join('')}</ol>
      <div class="done-acts"><a class="btn btn-primary" href="index.html">ارجع للرئيسية</a><a class="btn btn-outline-dark" href="commencer.html">مشروع آخر</a><a class="btn btn-outline-dark" href="partenaires.html">تصفّح الشركاء</a></div>
    </div>`;
  };

  /* =========================================================
     PHONES: a bar keeps the total in sight until the estimate card is on screen
     ========================================================= */
  const mini = $('.est-mini');
  let estSeen = false;
  let wzSeen = true;
  const syncMini = () => {
    if (!mini) return;
    const on = wzSeen && !estSeen && inGrid(S.view) && !(est && est.hidden) && window.innerWidth <= 1100;
    mini.classList.toggle('is-on', on);
    $('a', mini).tabIndex = on ? 0 : -1;
    mini.setAttribute('aria-hidden', String(!on));
  };
  if (mini && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { estSeen = en.isIntersecting; syncMini(); }, { rootMargin: '0px 0px -30% 0px' }).observe(est);
    new IntersectionObserver(([en]) => { wzSeen = en.isIntersecting; syncMini(); }).observe($('.wz'));
    window.addEventListener('resize', syncMini);
  }

  /* =========================================================
     START: restore where you were (URL ?etape= or the saved view)
     ========================================================= */
  const wanted = params.get('etape') || (saved && saved.view !== 'done' ? saved.view : 'data');
  const startView = VIEWS.indexOf(wanted) > 0 && wanted !== 'done' && (VIEWS.indexOf(wanted) <= S.reached || (MODE === 'sim' && saved)) ? wanted : 'data';
  if (startView === 'data') history.replaceState({ view: 'data' }, '', location.href);
  if (startView !== 'data') {
    // keep "المعطيات" as the page under it, so the back button returns there
    const base = new URL(location.href);
    base.searchParams.delete('etape');
    history.replaceState({ view: 'data' }, '', base);
    S.view = 'data';
    renderPane(0);
    go(startView, { first: false });
  } else {
    S.view = '';
    go('data', { first: true, push: false });
  }
})();
