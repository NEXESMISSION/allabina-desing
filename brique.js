/* «لبنة بلبنة» — the pocket calculator (one clear answer), the 20 bricks as a wall with an in-page detail panel
   (no popup), the starter packs, the crew, the print booklet.
   All wording is new (nothing copied from the old site). Costs are shares of the total
   (surface × level price) that give the live figures exactly: 100 m² × 1 380 = 138 000 → 2 070, 3 450, … */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LIVE = 'https://www.allabina.site/ar';
  const WA = 'https://wa.me/21698124111?text=';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nb = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const pad = (n) => String(n).padStart(2, '0');
  const bdi = (s) => `<bdi>${s}</bdi>`;
  const pc = (v) => `<bdi dir="ltr">${v}%</bdi>`;
  const ic3d = (n, lazy = true) => `<img class="ic3d" src="icons/ai/${n}.webp" srcset="icons/ai/${n}-64.webp 64w, icons/ai/${n}-128.webp 128w, icons/ai/${n}-192.webp 192w, icons/ai/${n}.webp 256w" sizes="${lazy ? 'auto, ' : ''}48px" alt="" width="256" height="256"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
  const ARROW = '<svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg>';

  /* ---------- who ---------- */
  const W = {
    team: { n: 'فريق اللّبنة', href: 'presentation.html#equipe', ic: 'team' },
    arch: { n: 'المعماري', href: 'architectes.html', ic: 'blueprint' },
    labs: { n: 'مكاتب الدراسات والمخابر', href: 'annuaire.html', ic: 'magnifier' },
    pros: { n: 'المزوّدون والحرفيّون', href: 'partenaires.html', ic: 'handshake' },
  };
  const cat = (n, s, ic) => ({ n, href: `choix.html?categorie=${s}`, ic });
  const DOORS = cat('الأبواب', 'portes', 'door');

  /* ---------- the 20 bricks ---------- */
  const PHASES = ['الساس', 'الهيكل والسطح', 'الشبكات والسكير', 'التشطيب'];
  const SAFE = [2, 5, 8, 10, 14, 15, 20];
  const S = [
    { t: 'قيس الأرض، الحدود ودراسة التربة', p: 1.5, d: 5, ic: 'compass',
      x: 'مهندس طوبوغرافي يحطّ حدود أرضك بالضبط، ومخبر يدرس التربة باش نعرفو أي ساس يلزمها.',
      m: ['رفع طوبوغرافي', 'أوتاد الحدود', 'تقرير التربة'], w: [W.team, W.labs],
      y: 'أوّل خطوة على الأرض وبكلفة صغيرة: الحلم ولّى عندو حدود وقياسات.' },
    { t: 'المثال، دراسة الخرسانة والرخصة', p: 2.5, d: 25, ic: 'blueprint',
      x: 'المعماري يرسم دارك بالـ 3D، مكتب الدراسات يحسب الحديد والخرسانة، ونخرّجو الرخصة من البلدية.',
      m: ['ملف المعماري', 'دراسة الخرسانة المسلّحة', 'رخصة البلدية'], w: [W.team, W.arch, W.labs],
      y: 'الأوراق والأمثلة حاضرين: تحفر وقت تحب، بلا خوف من المخالفات.' },
    { t: 'الحفر وخرسانة النظافة', p: 3, d: 5, ic: 'hardhat',
      x: 'نحفرو الخنادق للعمق الصحيح ونصبّو طبقة خرسانة نظافة تفصل الحديد على التراب والرطوبة.',
      m: ['حفر بالماكينة', 'قرش ورمل مغسول', 'إسمنت HRS للنظافة'], w: [W.team],
      y: 'الحضيرة تحلّت! من اليوم دارك بدات تبان على الأرض.' },
    { t: 'القواعد بإسمنت ضدّ الملح (HRS)', p: 6, d: 8, ic: 'toolbox',
      x: 'أقفاص حديد على كالات، وقواعد ورقاب مصبوبة بإسمنت HRS اللي ما ياكلوش الملح.',
      m: ['حديد FeE500', 'إسمنت HRS', 'كالات 4 سم'], w: [W.team],
      y: 'ساس يشدّ عشرات السنين، ليك ولصغارك.' },
    { t: 'الميدة والفرشة المسلّحة', p: 5, d: 7, ic: 'shield',
      x: 'الميدة تربط القواعد، التوفة تتردم وتتدكّ، قنوات الصرف تتعدّى، والفرشة تتصبّ على شبكة ملحومة.',
      m: ['ميدة مسلّحة', 'توفة مدكوكة وبلاستيك', 'شبكة ملحومة'], w: [W.team],
      y: 'أوّل محطة آمنة كبيرة: الساس مسكّر ومحمي، ترتاح وتلمّ على خاطرك.' },
    { t: 'الأعمدة', p: 5, d: 7, ic: 'crane',
      x: 'كوفراج مستقيم وكالات، وخرسانة تتصبّ وتترشّ بالماء باش تشدّ مليح.',
      m: ['حديد الأعمدة والكادرات', 'كوفراج وكالات', 'خرسانة 350 كغ/م³'], w: [W.team],
      y: 'العرص واقفة: تولّي تشوف علو دارك ومساحتها بعينك.' },
    { t: 'الحيوط وتقسيم البيوت', p: 6.5, d: 12, ic: 'bricks',
      x: 'الحيوط من برّا والتقسيم من داخل: صالون، بيوت وكوجينة، بالبلوك المضغوط وأعتاب مسلّحة للشبابيك.',
      m: ['بلوك مضغوط', 'إسمنت وجير', 'أعتاب مسلّحة'], w: [W.team],
      y: 'تدخل تمشي بين بيوتك وتشوف التقسيم في الواقع.' },
    { t: 'ضربان الضالة', p: 10, d: 14, ic: 'house',
      x: 'هوردي، أعصاب، حديد وكمرة دايرة، وبعد خرسانة جاهزة بالمضخّة.',
      m: ['هوردي وأعصاب', 'حديد الضالة', 'خرسانة B25 بالمضخّة'], w: [W.team],
      y: 'نهار كبير في كل بني تونسي: دارك ولّى عندها سقف.' },
    { t: 'السترة وميول السطح', p: 2.5, d: 6, ic: 'extension',
      x: 'سترة تحمي حافّة السطح، وخرسانة ميول تمشّي ماء المطر للمزاريب.',
      m: ['سترة بلوك وخرسانة', 'خرسانة ميول', 'صفّايات المطر'], w: [W.team],
      y: 'خطوة صغيرة في الفلوس، تحمي سطحك من كل قطرة.' },
    { t: 'عزل السطح والحمّامات', p: 4, d: 5, ic: 'shield',
      x: 'إمبرايمر، ورولوات Derbigum SP4 4mm بالحرق على السطح الكلّ، وعزل أرضيات الحمّامات.',
      m: ['Derbigum SP4 4mm', 'إمبرايمر بيتوميني', 'عزل سائل للحمّامات'], w: [W.team],
      y: 'محطة ذهبية: هيكل مسقّف ومعزول، يستنّاك قدّ ما تحب.' },
    { t: 'قنوات الماء والصرف', p: 4.5, d: 7, ic: 'faucet',
      x: 'ماء سخون وبارد بأنابيب Multicouche وموزّعات، قنوات PVC للصرف، وتجربة ضغط قبل ما نسكّرو.',
      m: ['Multicouche وموزّعات', 'PVC صرف وضغط', 'تحضير نحاس المكيّفات'], w: [W.team],
      y: 'الماء والصرف في بلاصتهم، بنظام يهنّيك من التسريب.' },
    { t: 'الكهرباء والكوابل', p: 4, d: 7, ic: 'bulb',
      x: 'قنوات وكوابل نحاس 1,5 و 2,5 مم² للضو والبريزات والتلفزة والإنترنت، ولوحة القواطع في بلاصتها.',
      m: ['كوابل نحاس', 'علب تفريع ولوحة قواطع', 'كوابل الريدو'], w: [W.team],
      y: 'كل ضو وكل بريزة في بلاصتهم الصحيحة.' },
    { t: 'اللياسة من داخل', p: 5.5, d: 12, ic: 'wall',
      x: 'طرطشة ولياسة بالقدّة وزوايا معدنية: الحيوط تولّي مستوية وتغطّي البلوك والقنوات.',
      m: ['رمل مغربل', 'إسمنت وجير', 'زوايا معدنية'], w: [W.team],
      y: 'الحيوط ملسة ومضوّية، جاهزة للتشطيب.' },
    { t: 'الواجهة من برّا', p: 4.5, d: 10, ic: 'palette',
      x: 'لياسة واجهات تصبر للشمس والملح، مع البروزات وإطارات الشبابيك.',
      m: ['لياسة واجهات معزولة', 'سقالة آمنة', 'كورنيش وبروزات'], w: [W.team],
      y: 'دارك لبست حلّتها من برّا، ومحمية من الشمس والملح.' },
    { t: 'الباب الكبير والشبابيك', p: 8.5, d: 8, ic: 'door',
      x: 'باب مدخل مصفّح، وشبابيك ألمنيوم TPR ولا PVC ببلّار مزدوج وريدو.',
      m: ['باب مصفّح بأقفال', 'ألمنيوم TPR وبلّار مزدوج', 'ريدو معزول'], w: [W.team, W.pros, DOORS, cat('الشبابيك', 'fenetres', 'house')],
      y: 'دارك تتسكّر بالمفتاح: ولّات خزنتك، وتكمّل الداخل على راحتك.' },
    { t: 'الجليز، الفايونس والرخام', p: 8.5, d: 12, ic: 'floor',
      x: 'بورسلان في الصالون والبيوت، فايونس في الحمّام والكوجينة، ورخام تالة للعتبات.',
      m: ['بورسلان 60×60 درجة أولى', 'لصاق C2 وفواصل', 'رخام تالة'], w: [W.team, W.pros, cat('الأرضيات', 'revetement-sol', 'floor'), cat('الفايونس', 'faience', 'wall')],
      y: 'الأرضية تلمع، والحمّام والكوجينة خذاو روحهم.' },
    { t: 'الجبس والأندوي', p: 4.5, d: 9, ic: 'paint',
      x: 'سقف جبس BA13 (أخضر ضدّ الرطوبة في الحمّامات)، بيوت ضو مخفية، وزوز طبقات أندوي.',
      m: ['Knauf BA13 وهياكل', 'أندوي طبقتين', 'بيوت ضو LED'], w: [W.team],
      y: 'سقف نظيف كيف الأوتيلات، والخيوط مخبّية.' },
    { t: 'الأبواب الداخلية والكوجينة', p: 6.5, d: 8, ic: 'wardrobe',
      x: 'أبواب البيوت والحمّامات بأقفالها، وخزائن الكوجينة الفوقانية والتحتانية مع رخامة الخدمة.',
      m: ['أبواب خشب ولا لاكي', 'كوجينة ضدّ الرطوبة', 'رخامة كوارتز ولا غرانيت'], w: [W.team, W.pros, DOORS, cat('المطبخ', 'cuisine', 'faucet')],
      y: 'الكوجينة مركّبة والبيوت بأبوابها: السكنى قربت برشا.' },
    { t: 'الصحّي، الضو والبريزات', p: 4, d: 5, ic: 'bathtub',
      x: 'كراسي وأحواض وخلاطات SOPAL ودوش، بريزات ومفاتيح، سبوتات LED وفوانيس برّا.',
      m: ['صحّي SANIMED وخلاطات SOPAL', 'بريزات وقواطع تفاضلية', 'سبوتات LED'], w: [W.team, W.pros, cat('الإنارة', 'eclairage', 'bulb'), cat('الصحّي', 'sanitaire', 'bathtub')],
      y: 'تضغط تشعل الضو، تحلّ السبّالة يجري الماء.' },
    { t: 'الدهن، التنظيف والمفتاح', p: 3.5, d: 7, ic: 'key',
      x: 'دهن داخلي يتغسل ودهن واجهة، تنظيف الحضيرة، شجرة البركة، وتسليم المفاتيح.',
      m: ['دهن حريري داخل وبرّا', 'تهيئة المدخل وتنظيف', 'محضر التسليم والضمان'], w: [W.team, W.pros, cat('الدهن', 'peinture', 'paint'), cat('الحديقة', 'jardin', 'olive')],
      y: 'مبروك! بنيتها لبنة بلبنة بلا كريدي يكسّر الظهر. هاك المفتاح.' },
  ];
  S.forEach((s, i) => { s.n = i + 1; s.ph = Math.floor(i / 5); s.safe = SAFE.includes(i + 1); });
  const cumP = [];
  S.reduce((a, s, i) => { cumP[i] = a + s.p; return cumP[i]; }, 0);
  const months = (m) => (m === 1 ? 'شهر' : m === 2 ? 'شهرين' : m <= 10 ? `${bdi(m)} أشهر` : `${bdi(m)} شهر`);

  /* ---------- state ---------- */
  const st = { s: 100, rate: 1380, cash: 24000, month: 900, sel: 0 };
  let calc = null;

  const compute = () => {
    const total = st.s * st.rate;
    const cum = cumP.map((p) => Math.round((total * p) / 100));
    const cost = cum.map((c, i) => c - (i ? cum[i - 1] : 0));
    const cash = Math.min(Math.max(0, st.cash), total);
    let covered = 0;
    while (covered < 20 && cum[covered] <= cash) covered += 1;
    const before = covered ? cum[covered - 1] : 0;
    const next = covered < 20 ? covered + 1 : null;
    const left = cash - before;
    const fill = next ? Math.min(99, Math.round((left / cost[next - 1]) * 100)) : 100;
    const pct = Math.min(100, Math.round((st.cash / total) * 100));
    const wait = (i) => { // months until brick i (1-based) is paid
      const need = cum[i - 1] - st.cash;
      if (need <= 0) return 0;
      return st.month > 0 ? Math.ceil(need / st.month) : Infinity;
    };
    return { total, cum, cost, covered, next, left, fill, pct, wait };
  };
  const statusOf = (i) => {
    if (i <= calc.covered) return { k: 'paid', t: 'مخلّصة بفلوسك اليوم', s: 'مخلّصة' };
    if (i === calc.next && calc.left > 0) return { k: 'part', t: `${pc(calc.fill)} منها مخلّصة`, s: `${pc(calc.fill)} مخلّصة` };
    const w = calc.wait(i);
    if (w === Infinity) return { k: 'plan', t: 'تلمّلها', s: 'تلمّلها' };
    return { k: 'plan', t: `تلمّلها: بعد ~${bdi(w)} شهر`, s: `بعد ~${bdi(w)} شهر` };
  };

  /* ---------- links that carry the numbers ---------- */
  const startHref = () => `${LIVE}/citoyen/entrer?next=${encodeURIComponent(
    `/ar/citoyen/demandes/nouvelle?travaux=construction&surface=${st.s}&budget=${st.cash}&lbina=${st.s}-${st.rate}-${st.cash}-${st.month}`)}`;
  const waHero = () => WA + encodeURIComponent(
    `السلام، جرّبت حاسبة «لبنة بلبنة»: دار ${st.s} م²، عندي توّا ${nb(st.cash)} د.ت (${calc.covered} لبنات من 20). نحب نبداو.`);
  const waStage = (s) => WA + encodeURIComponent(
    `السلام، دار ${st.s} م² وعندي توّا ${nb(st.cash)} د.ت. نحب نسأل على اللبنة ${s.n}: ${s.t} (حوالي ${nb(calc.cost[s.n - 1])} د.ت).`);

  /* ---------- the calculator's answer ---------- */
  const form = $('[data-form]');
  const cashIn = $('[data-cash-in]');
  const monthR = $('[data-month-r]');
  const set = (sel, html) => $$(sel).forEach((el) => { el.innerHTML = html; });

  const paintOut = () => {
    const c = calc;
    set('[data-total]', nb(c.total));
    set('[data-month-v]', `${bdi(nb(st.month))} د.ت`);
    monthR.style.setProperty('--fill', `${(st.month / Number(monthR.max)) * 100}%`);
    $$('[data-cash]').forEach((b) => b.classList.toggle('is-on', Number(b.dataset.cash) === st.cash));

    // how far today's money goes
    const n = $('[data-reach-n]');
    const t = $('[data-reach-t]');
    if (!c.next) {
      n.innerHTML = `اللبنة ${bdi(20)}`;
      t.innerHTML = 'الدار كاملة، من قيس الأرض للمفتاح.';
    } else if (!c.covered) {
      n.innerHTML = `${pc(c.fill)} من اللبنة ${bdi(1)}`;
      t.innerHTML = esc(S[0].t);
    } else {
      n.innerHTML = `اللبنة ${bdi(c.covered)}`;
      t.innerHTML = `${esc(S[c.covered - 1].t)}${c.left > 0 ? `<small>وزيد ${pc(c.fill)} من اللبنة ${bdi(c.next)}</small>` : ''}`;
    }
    $('[data-bar]').innerHTML = S.map((s) => {
      const k = statusOf(s.n).k;
      return `<li class="is-${k}${s.safe ? ' is-safe' : ''}"${k === 'part' ? ` style="--f:${c.fill}%"` : ''}></li>`;
    }).join('');
    set('[data-pct]', `${c.pct}%`);
    const goal = (i) => {
      const w = c.wait(i);
      if (!w) return 'مخلّصة';
      if (w === Infinity) return '—';
      return `بعد ~${bdi(w)} شهر`;
    };
    set('[data-close]', goal(15));
    set('[data-keys]', goal(20));

    let tip;
    if (!c.next) tip = `${ic3d('trophy', false)}<span><b>مبروك!</b> فلوسك تخلّص الـ ${bdi(20)} لبنة الكلّ.</span>`;
    else {
      const stop = SAFE.find((x) => x >= c.next);
      const extra = c.cum[stop - 1] - st.cash;
      const m = st.month ? Math.ceil(extra / st.month) : 0;
      tip = `${ic3d('flag', false)}<span>أقرب محطة آمنة: <b>اللبنة ${bdi(stop)}</b>. تلزمك ${bdi(nb(extra))} د.ت زايدين${st.month ? `، يعني ~${months(m)} تلمّ فيهم` : ''}.</span>`;
    }
    set('[data-tip]', tip);
    $$('[data-start]').forEach((a) => { a.href = startHref(); });
    $$('[data-wa]').forEach((a) => { a.href = waHero(); });
  };

  /* ---------- the wall of 20 ---------- */
  const wall = $('[data-wall]');
  const det = $('[data-det]');
  wall.innerHTML = PHASES.map((ph, p) => `
    <div class="bq-course">
      <p class="bq-course-t"><b>${ph}</b><small>${bdi(`${p * 5 + 1}–${p * 5 + 5}`)}</small></p>
      <ol class="bq-bricks" start="${p * 5 + 1}">
        ${S.slice(p * 5, p * 5 + 5).map((s) => `
        <li><button type="button" class="bq-brick${s.safe ? ' is-safe' : ''}" data-b="${s.n}" aria-label="اللبنة ${s.n}: ${esc(s.t)}" aria-pressed="false">
          <span class="bq-brick-n">${pad(s.n)}</span>
          <span class="bq-brick-ic">${ic3d(s.ic)}</span>
          <span class="bq-brick-t">${esc(s.t)}</span>
          <span class="bq-brick-c" data-c></span>
          ${s.safe ? `<span class="bq-brick-flag" title="محطة آمنة">${ic3d('flag')}</span>` : ''}
          <span class="bq-brick-fill" aria-hidden="true"></span>
        </button></li>`).join('')}
      </ol>
    </div>`).join('');
  const bricks = $$('.bq-brick', wall);

  const paintWall = () => {
    bricks.forEach((b) => {
      const n = Number(b.dataset.b);
      const s = statusOf(n);
      b.classList.remove('is-paid', 'is-part', 'is-plan');
      b.classList.add(`is-${s.k}`);
      b.style.setProperty('--f', s.k === 'part' ? `${calc.fill}%` : s.k === 'paid' ? '100%' : '0%');
      $('[data-c]', b).innerHTML = `${bdi(nb(calc.cost[n - 1]))} د.ت`;
      b.classList.toggle('is-sel', n === st.sel);
      b.setAttribute('aria-pressed', String(n === st.sel));
    });
  };

  const paintDet = () => {
    const n = st.sel;
    const s = S[n - 1];
    const stt = statusOf(n);
    const stop = SAFE.find((x) => x >= n);
    const rec = s.safe
      ? `<b>محطة آمنة.</b> تنجم توقف هنا ${bdi(3)} ولا ${bdi(6)} أشهر ولا عام كامل باش تلمّ، والبني ما يتضرّش والحديد ما يصدّيش.`
      : `<b>ما توقفش هنا مدّة طويلة.</b> كمّل حتى للّبنة ${bdi(stop)}، باش الخدمة والموادّ ما يتضرّوش.`;
    det.innerHTML = `
      <header class="bq-det-head">
        <span class="bq-det-ic">${ic3d(s.ic, false)}</span>
        <div>
          <small>اللبنة ${bdi(pad(n))} من ${bdi(20)} · ${PHASES[s.ph]}</small>
          <h3>${esc(s.t)}</h3>
        </div>
      </header>
      <p class="bq-det-tags"><span class="bq-det-st is-${stt.k}">${stt.t}</span>${s.safe ? `<span class="bq-det-safe">${ic3d('flag', false)}محطة آمنة</span>` : ''}</p>
      <dl class="bq-det-nums">
        <div><dt>تكلّف</dt><dd>${bdi(nb(calc.cost[n - 1]))} <small>د.ت</small></dd></div>
        <div><dt>المجموع لهنا</dt><dd>${bdi(nb(calc.cum[n - 1]))} <small>د.ت</small></dd></div>
        <div><dt>المدّة</dt><dd>${bdi(s.d)} <small>${s.d <= 10 ? 'أيام' : 'يوم'}</small></dd></div>
      </dl>
      <p class="bq-det-x">${esc(s.x)}</p>
      <div class="bq-det-cols">
        <div><h4>شنوّة فيها</h4><ul class="bq-det-m">${s.m.map((m) => `<li><svg class="i" aria-hidden="true"><use href="#i-check"/></svg>${esc(m)}</li>`).join('')}</ul></div>
        <div><h4>شكون يخدم فيها</h4><ul class="bq-det-who">${s.w.map((w) => `<li><a href="${w.href}">${ic3d(w.ic)}<span>${esc(w.n)}</span></a></li>`).join('')}</ul></div>
      </div>
      <p class="bq-det-rec is-${s.safe ? 'safe' : 'go'}">${rec}</p>
      <p class="bq-det-why">«${esc(s.y)}»</p>
      <footer class="bq-det-foot">
        <button type="button" class="bq-det-go" data-go="${n - 1}"${n === 1 ? ' disabled' : ''} aria-label="اللبنة اللي قبلها">${ARROW}</button>
        <a class="bq-det-wa" href="${waStage(s)}" target="_blank" rel="noopener">${ic3d('phone', false)}<span>اسأل على اللبنة ${bdi(n)}</span></a>
        <button type="button" class="bq-det-go bq-det-go--next" data-go="${n + 1}"${n === 20 ? ' disabled' : ''} aria-label="اللبنة اللي بعدها">${ARROW}</button>
      </footer>`;
  };

  const pick = (n, scroll) => {
    if (n < 1 || n > 20) return;
    st.sel = n;
    paintWall();
    paintDet();
    if (scroll) {
      const r = det.getBoundingClientRect();
      // on phones the panel sits under the wall: bring it up if it is out of view
      if (r.top > window.innerHeight * 0.75 || r.bottom < 80) det.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  };
  wall.addEventListener('click', (e) => {
    const b = e.target.closest('.bq-brick');
    if (b) pick(Number(b.dataset.b), true);
  });
  det.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b && !b.disabled) pick(Number(b.dataset.go), false);
  });
  // arrow keys move along the wall (RTL: left = next)
  wall.addEventListener('keydown', (e) => {
    const b = e.target.closest('.bq-brick');
    if (!b) return;
    const n = Number(b.dataset.b);
    const to = { ArrowLeft: n + 1, ArrowRight: n - 1, ArrowDown: n + 5, ArrowUp: n - 5 }[e.key];
    if (!to || to < 1 || to > 20) return;
    e.preventDefault();
    pick(to, false);
    bricks[to - 1].focus();
  });

  /* ---------- crew ---------- */
  const CREW = [
    { w: W.team, role: 'ينسّق ويتابع الحضيرة لبنة بلبنة', st: 'في الـ 20 لبنة', go: 'تعرّف علينا' },
    { w: W.arch, role: 'المثال، الـ 3D وملفّ الرخصة', st: 'اللبنة 02', go: 'اختار معماري' },
    { w: W.labs, role: 'القيس، التربة وحساب الخرسانة', st: 'اللبنات 01 · 02', go: 'دليل الشركات' },
    { w: W.pros, role: 'السلعة والتركيب، بكاتالوجاتهم وأسعارهم', st: 'اللبنات 15 · 16 · 18 · 19 · 20', go: 'شوف الشركاء' },
  ];
  $('[data-crew]').innerHTML = CREW.map((c) => `
    <li><a class="bq-crew-c" href="${c.w.href}">
      <span class="bq-crew-ic">${ic3d(c.w.ic)}</span>
      <b>${esc(c.w.n)}</b>
      <span class="bq-crew-r">${esc(c.role)}</span>
      <span class="bq-crew-st">${c.st.replace(/(\d+)/g, '<bdi>$1</bdi>')}</span>
      <span class="bq-crew-go">${esc(c.go)} ${ARROW}</span>
    </a></li>`).join('');

  /* ---------- starter packs ---------- */
  const PACKS = [
    { to: 2, tag: 'أسهل بداية', ic: 'blueprint', t: 'باقة الأوراق والأرض',
      x: 'قيس الأرض وحدودها، دراسة التربة، المثال بالـ 3D، دراسة الخرسانة والرخصة.' },
    { to: 5, tag: 'تنتهي في محطة آمنة', best: 'ننصحوك بيها', ic: 'shield', t: 'باقة الساس المتين',
      x: 'أرضك تولّي قاعدة مسلّحة: حفر، خرسانة نظافة، قواعد HRS، ميدة وفرشة.' },
    { to: 10, tag: 'مسقّفة ومعزولة', ic: 'house', t: 'باقة الدار الواقفة',
      x: 'عرص، حيوط بلوك، ضالة بخرسانة جاهزة، وعزل Derbigum SP4 ضدّ المطر.' },
  ];
  const packList = $('[data-packs]');
  const paintPacks = () => {
    packList.innerHTML = PACKS.map((p) => `
      <li class="bq-pack${p.best ? ' bq-pack--best' : ''}">
        <div class="bq-pack-top">
          <span class="bq-pack-ic">${ic3d(p.ic)}</span>
          <p><small>اللبنات ${bdi('01')} ← ${bdi(pad(p.to))}</small><b>${esc(p.tag)}</b></p>
          ${p.best ? `<span class="bq-pack-best">${p.best}</span>` : ''}
        </div>
        <h3>${esc(p.t)}</h3>
        <p class="bq-pack-x">${esc(p.x)}</p>
        <ol class="bq-pack-bar" aria-hidden="true">${S.map((s) => `<li class="${s.n <= p.to ? 'is-on' : ''}${s.safe ? ' is-safe' : ''}"></li>`).join('')}</ol>
        <p class="bq-pack-v"><b>${bdi(nb(calc.cum[p.to - 1]))}</b> د.ت <small>لدار ${bdi(st.s)} م² · TTC</small></p>
        <button type="button" class="bq-pack-go" data-pack="${p.to}">شوف لبناتها ${ARROW}</button>
      </li>`).join('');
  };
  packList.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pack]');
    if (!b) return;
    pick(Number(b.dataset.pack), false);
    $('#house').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------- print: the 20-stage booklet ---------- */
  const paintBooklet = () => {
    const lvl = $(`input[name="bq-l"][value="${st.rate}"]`).closest('label').querySelector('b').textContent;
    $('[data-booklet]').innerHTML = `
      <h2>خطّة الـ 20 لبنة — «لبنة بلبنة»</h2>
      <p>الدار: ${st.s} م² · التشطيب: ${esc(lvl)} (${nb(st.rate)} د.ت/م²) · الكلّ: ${nb(calc.total)} د.ت · عندك اليوم: ${nb(st.cash)} د.ت · كل شهر: ${nb(st.month)} د.ت</p>
      <table><thead><tr><th>اللبنة</th><th>شنوّة</th><th>الكلفة</th><th>المجموع</th><th>المدّة</th><th>وين وصلت</th></tr></thead><tbody>
      ${S.map((s) => `<tr${s.safe ? ' class="is-safe"' : ''}><td>${pad(s.n)}</td><td>${esc(s.t)}${s.safe ? ' — محطة آمنة' : ''}</td><td>${nb(calc.cost[s.n - 1])} د.ت</td><td>${nb(calc.cum[s.n - 1])} د.ت</td><td>${s.d} أيام</td><td>${statusOf(s.n).s.replace(/<[^>]+>/g, '')}</td></tr>`).join('')}
      </tbody></table>
      <p>أرقام تقريبية بالأداءات (TTC)، تتبدّل حسب المساحة والتشطيب. السوم النهائي يتثبّت في الديفي بعد الدراسة.</p>`;
  };
  $$('[data-print]').forEach((b) => b.addEventListener('click', () => { paintBooklet(); window.print(); }));
  window.addEventListener('beforeprint', paintBooklet);

  /* ---------- inputs ---------- */
  const parseCash = (v) => Number(String(v).replace(/[^\d]/g, '')) || 0;
  const update = () => {
    calc = compute();
    paintOut();
    paintWall();
    paintDet();
    paintPacks();
  };
  form.addEventListener('change', (e) => {
    if (e.target.name === 'bq-s') st.s = Number(e.target.value);
    if (e.target.name === 'bq-l') st.rate = Number(e.target.value);
    if (e.target.name === 'bq-s' || e.target.name === 'bq-l') update();
  });
  cashIn.addEventListener('input', () => {
    const pos = cashIn.value.length - cashIn.selectionStart;
    st.cash = Math.min(parseCash(cashIn.value), 9999999);
    cashIn.value = nb(st.cash);
    const p = Math.max(0, cashIn.value.length - pos);
    cashIn.setSelectionRange(p, p);
    update();
  });
  monthR.addEventListener('input', () => { st.month = Number(monthR.value); update(); });
  $$('[data-cash]').forEach((b) => b.addEventListener('click', () => { st.cash = Number(b.dataset.cash); cashIn.value = nb(st.cash); update(); }));

  cashIn.value = nb(st.cash);
  calc = compute();
  st.sel = calc.next || 20;
  update();
})();
